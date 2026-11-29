import { getCityConfig } from "@/lib/transit/corridors";
import type { CityCode, TransitHub } from "@/lib/transit/schema";

export interface ScoredHubCandidate {
  hub: TransitHub;
  score: number;
  matchedTerm: string;
}

export interface HubResolutionResult {
  matchType: "exact" | "ambiguous" | "none";
  bestHub: TransitHub | null;
  candidates: TransitHub[];
  scored: ScoredHubCandidate[];
}

const SUFFIX_STRIP_REGEX =
  /(?:-(?:la|ku|kku|ge|inda|irundhu|irundu|se|mein|me|nu|da|na|va|le)|(?:kku|irundhu|irundu|inda|mein))$/i;

const ASR_PHONETIC_REWRITES: Array<[RegExp, string]> = [
  [/\b(?:tea|thee|ti)\s*nagar\b/gi, "t nagar"],
  [/\b(?:side\s*pet|sayda\s*pet|saitha\s*pettai|sai\s*pet)\b/gi, "saidapet"],
  [/\b(?:kindly|gindi|gindy|kindi)\b/gi, "guindy"],
  [/\b(?:velacheri|velacherry|vela\s*chery)\b/gi, "velachery"],
  [/\b(?:thambaram|tamaram|tambaran)\b/gi, "tambaram"],
  [/\b(?:adiyar|adaiyar|adeyar)\b/gi, "adyar"],
  [/\b(?:koyambedu|koimbedu|coyambedu)\b/gi, "koyambedu"],
  [/\b(?:kora\s*mangala|kormangala|koramangla)\b/gi, "koramangala"],
  [/\b(?:indra\s*nagar|indira\s*nagara)\b/gi, "indiranagar"],
  [/\b(?:silk\s*board|silkboard)\b/gi, "silk board"],
  [/\b(?:magestic|majestik)\b/gi, "majestic"],
  [/\b(?:white\s*field)\b/gi, "whitefield"],
  [/\b(?:marathalli|marthahalli|maratahalli)\b/gi, "marathahalli"],
];

function applyAsrPhoneticRewrites(raw: string): string {
  let out = raw;
  for (const [pattern, replacement] of ASR_PHONETIC_REWRITES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function normalizeAsciiPhonetic(raw: string): string {
  const lowered = applyAsrPhoneticRewrites(raw)
    .toLowerCase()
    .replace(/[.,!?'"`()[\]{}:;/\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!lowered) return "";

  const tokens = lowered.split(" ").map((token) => {
    const stripped =
      token.length > 4 || token.includes("-")
        ? token.replace(SUFFIX_STRIP_REGEX, "")
        : token;
    return stripped
      .replace(/ph/g, "f")
      .replace(/th/g, "t")
      .replace(/dh/g, "d")
      .replace(/bh/g, "b")
      .replace(/kh/g, "k")
      .replace(/gh/g, "g")
      .replace(/zh/g, "l")
      .replace(/sh/g, "s")
      .replace(/oo/g, "u")
      .replace(/ee/g, "i")
      .replace(/aa/g, "a")
      .replace(/ou/g, "o")
      .replace(/au/g, "o")
      .replace(/w/g, "v")
      .replace(/([a-z])\1+/g, "$1");
  });

  return tokens.join(" ").trim();
}

function normalizePlain(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,!?'"`()[\]{}:;/\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

function stringSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 0;
  const dist = levenshteinDistance(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

const STOPWORD_QUERIES = new Set([
  "and",
  "the",
  "for",
  "all",
  "are",
  "can",
  "not",
  "now",
  "you",
  "from",
  "with",
  "please",
  "ok",
]);

const GENERIC_TRANSIT_TOKENS = new Set([
  "metro",
  "bus",
  "rail",
  "train",
  "station",
  "stop",
  "stand",
  "terminus",
  "junction",
  "road",
  "rd",
  "gate",
  "park",
  "temple",
  "mall",
  "market",
  "circle",
  "flyover",
  "bridge",
  "lake",
  "phase",
  "block",
  "stage",
  "layout",
  "cross",
  "main",
  "tower",
  "east",
  "west",
  "north",
  "south",
  "city",
  "town",
  "new",
  "old",
  "chennai",
  "bengaluru",
  "bangalore",
  "fare",
  "check",
  "public",
  "total",
  "generic",
  "nearest",
  "anywhere",
  "somewhere",
  "place",
]);

function hasWordBoundaryMatch(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`).test(haystack);
}

function scoreHubAgainstQuery(hub: TransitHub, query: string): ScoredHubCandidate {
  const plainQuery = normalizePlain(query);
  const phoneticQuery = normalizeAsciiPhonetic(query);
  const queryTokens = phoneticQuery.split(" ").filter((t) => t.length >= 2);
  const distinctiveQueryTokens = queryTokens.filter(
    (t) => !GENERIC_TRANSIT_TOKENS.has(t)
  );

  // Reject queries composed solely of generic words (e.g. "temple", "public", "bus station").
  if (queryTokens.length > 0 && distinctiveQueryTokens.length === 0) {
    return { hub, score: 0, matchedTerm: hub.name };
  }

  const terms = [hub.name, hub.localName, ...hub.aliases];
  let bestScore = 0;
  let matchedTerm = hub.name;

  for (const term of terms) {
    const plainTerm = normalizePlain(term);
    const phoneticTerm = normalizeAsciiPhonetic(term);
    if (!plainTerm) continue;

    let score = 0;
    const isShortTerm = plainTerm.length <= 5;
    const termMatchesInsideQuery = isShortTerm
      ? hasWordBoundaryMatch(plainQuery, plainTerm) ||
        (phoneticTerm.length >= 2 && hasWordBoundaryMatch(phoneticQuery, phoneticTerm))
      : plainTerm.length >= 3 &&
        (plainQuery.includes(plainTerm) ||
          (phoneticTerm.length >= 3 && phoneticQuery.includes(phoneticTerm)));

    if (plainQuery === plainTerm || (phoneticQuery && phoneticQuery === phoneticTerm)) {
      score = 1.0;
    } else if (termMatchesInsideQuery) {
      score = 0.94 + Math.min(0.04, plainTerm.length / 250);
    } else if (
      plainQuery.length >= 3 &&
      (plainTerm.includes(plainQuery) ||
        (phoneticQuery.length >= 3 && phoneticTerm.includes(phoneticQuery)))
    ) {
      const coverage = Math.min(1, plainQuery.length / Math.max(plainTerm.length, 1));
      score = 0.72 + coverage * 0.14;
    } else {
      const wholeSim = Math.max(
        stringSimilarity(plainQuery, plainTerm),
        stringSimilarity(phoneticQuery, phoneticTerm)
      );
      let bestTokenSim = wholeSim;
      const termTokens = phoneticTerm
        .split(" ")
        .filter((t) => t.length >= 2 && !GENERIC_TRANSIT_TOKENS.has(t));
      for (const qTok of distinctiveQueryTokens) {
        for (const tTok of termTokens) {
          if (tTok.startsWith(qTok) && qTok.length >= 3) {
            bestTokenSim = Math.max(bestTokenSim, 0.74 + 0.12 * (qTok.length / tTok.length));
          } else {
            bestTokenSim = Math.max(bestTokenSim, stringSimilarity(qTok, tTok));
          }
        }
      }
      score = bestTokenSim;
    }

    if (score > bestScore) {
      bestScore = score;
      matchedTerm = term;
    }
  }

  return {
    hub,
    score: Number(bestScore.toFixed(4)),
    matchedTerm,
  };
}

export function resolveHubCandidates(
  cityCode: CityCode,
  query: string,
  excludeHubId?: string
): HubResolutionResult {
  const cleaned = query.trim();
  if (
    !cleaned ||
    cleaned.length < 2 ||
    STOPWORD_QUERIES.has(cleaned.toLowerCase())
  ) {
    return { matchType: "none", bestHub: null, candidates: [], scored: [] };
  }

  const hubs = getCityConfig(cityCode).hubs.filter((h) => h.id !== excludeHubId);
  const scored = hubs
    .map((hub) => scoreHubAgainstQuery(hub, cleaned))
    .filter((entry) => entry.score >= 0.56)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return { matchType: "none", bestHub: null, candidates: [], scored: [] };
  }

  const top1 = scored[0];
  const top2 = scored[1];

  const isCloseAmbiguity =
    Boolean(top2) &&
    top2.score >= 0.56 &&
    (top1.score - top2.score < 0.08 || (top1.score < 0.85 && top2.score >= 0.65));

  if (isCloseAmbiguity && top2) {
    return {
      matchType: "ambiguous",
      bestHub: null,
      candidates: [top1.hub, top2.hub],
      scored: scored.slice(0, 4),
    };
  }

  if (top1.score >= 0.72) {
    return {
      matchType: "exact",
      bestHub: top1.hub,
      candidates: [top1.hub],
      scored: scored.slice(0, 4),
    };
  }

  if (top2 && top2.score >= 0.5) {
    return {
      matchType: "ambiguous",
      bestHub: null,
      candidates: [top1.hub, top2.hub],
      scored: scored.slice(0, 4),
    };
  }

  return {
    matchType: "none",
    bestHub: null,
    candidates: [],
    scored: scored.slice(0, 4),
  };
}

const SELF_CORRECTION_SPLIT_REGEX =
  /\b(?:illa|alla|nahi|wait|actually|sorry|instead|no\s+wait)\b|இல்ல|அல்ல|नहीं/i;

const INDIC_DIRECTIONAL_SPLIT_REGEX =
  /(?:\b(?:irundhu|irundu|se|inda)\b|(?:த்திலிருந்து|யிலிலிருந்து|யிலிருந்து|லிருந்து|இருந்து|ದಿಂದ|से))/i;

function cleanNonLocationTokens(raw: string): string {
  return raw
    .replace(/(?:rs\.?|₹|\?|rupees?|rupaye|roopai|rupai|ரூ\.?|ரூபாய்|ರೂ)\s*\d{1,4}/gi, " ")
    .replace(/\d{1,4}\s*(?:rs\.?|₹|\?|rupees?|rupaye|roopai|rupai|ரூ\.?|ரூபாய்|ರೂ|mins?|minutes?)/gi, " ")
    .replace(/\b(?:under|below|within|max|budget)\s+\d{1,4}\b/gi, " ")
    .replace(/\b\d+\b/g, " ")
    .replace(
      /\b(?:i|am|want|need|would|like|get|take|me|go|going|reach|head|heading|travel|commute|towards|for|the|a|an|in|on|at|near|from|to|ok|please|pls|poganum|poganom|hogbeku|hogabeku|jaana|hai|chahiye|venum|beku|aaganum|varanum|under|below|within|max|budget|only|rain|raining|heavily|heavy|badly|very|too|much|urgently|urgent|immediately|now|mazhai|malai|barish|male|elderly|senior|citizen|passenger|amma|appa|luggage|bags|less|low|walk|fast|quick|cheap|cheapest|fastest|best|route|vazhi|sollu|sollunga|epdi|eppo|podu|metro|bus|auto|rapido|bike|cab|train|station|stop|stand|fare|check|public|total|machan|machi|bro|sir|bhai|yaar|la|ku|kku|kitta|pakka|namma)\b/gi,
      " "
    )
    .replace(/மழை|போகணும்|போகவேண்டும்|வேணும்|வேண்டும்|வழி|சொல்லு|சொல்லுங்கள்|பஸ்|மெட்ரோ|ஆட்டோ|ராபிடோ|ಮಳೆ|ಹೋಗಬೇಕು|बारिश|जाना|चाहिए/g, " ")
    .replace(/[.,!?]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function pickLastSubstantiveClause(segments: string[]): string | null {
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const cleaned = cleanNonLocationTokens(segments[i]);
    if (/[\p{L}]{2,}/u.test(cleaned)) {
      return cleaned;
    }
  }
  return null;
}

function resolveSelfCorrectedOrigin(rawOriginSegment: string): string | null {
  const originSegments = rawOriginSegment
    .replace(/^from\s+/i, "")
    .split(SELF_CORRECTION_SPLIT_REGEX)
    .map((p) => p.trim())
    .filter(Boolean);
  return pickLastSubstantiveClause(
    originSegments.length > 0 ? originSegments : [rawOriginSegment]
  );
}

export function extractOriginAndDestClauses(transcript: string): {
  originClause: string | null;
  destinationClause: string | null;
} {
  // 1. Handle explicit English "from <origin> to <dest>" first (avoids splitting on "want to" / "need to").
  const fromToMatch = transcript.match(
    /\bfrom\s+(.+?)\s+\bto\b\s+(.+)$/i
  );
  if (fromToMatch) {
    const originClause = resolveSelfCorrectedOrigin(fromToMatch[1]);
    const destSegments = fromToMatch[2]
      .split(SELF_CORRECTION_SPLIT_REGEX)
      .map((p) => p.trim())
      .filter(Boolean);
    const finalDest = pickLastSubstantiveClause(
      destSegments.length > 0 ? destSegments : [fromToMatch[2]]
    );
    return { originClause, destinationClause: finalDest };
  }

  // 2. Handle English "<dest> from <origin>" (e.g. "Need to reach Koramangala from Indiranagar").
  const destFromMatch = transcript.match(/^(.+?)\s+\bfrom\b\s+(.+)$/i);
  if (destFromMatch) {
    const rawLeft = destFromMatch[1].trim();
    const rawRight = destFromMatch[2].trim();
    // If right side does not contain "to", right side is origin and left side is destination.
    if (!/\bto\b/i.test(rawRight)) {
      const originClause = resolveSelfCorrectedOrigin(rawRight);
      const destSegments = rawLeft
        .split(SELF_CORRECTION_SPLIT_REGEX)
        .map((p) => p.trim())
        .filter(Boolean);
      const finalDest = pickLastSubstantiveClause(
        destSegments.length > 0 ? destSegments : [rawLeft]
      );
      return { originClause, destinationClause: finalDest };
    }
  }

  // 3. Handle Indic directional markers (irundhu, inda, se, இருந்து, ದಿಂದ, से) or single "to".
  const indicParts = transcript
    .split(INDIC_DIRECTIONAL_SPLIT_REGEX)
    .map((p) => p.trim())
    .filter(Boolean);

  if (indicParts.length >= 2) {
    const originClause = resolveSelfCorrectedOrigin(indicParts[0]);
    const rawDestGroup = indicParts.slice(1).join(" ").trim();
    const destSegments = rawDestGroup
      .split(SELF_CORRECTION_SPLIT_REGEX)
      .map((p) => p.trim())
      .filter(Boolean);
    const finalDest = pickLastSubstantiveClause(
      destSegments.length > 0 ? destSegments : [rawDestGroup]
    );

    return {
      originClause,
      destinationClause: finalDest,
    };
  }

  // 4. Fallback English "X to Y" only when left side is a substantive non-verb location phrase.
  const enToParts = transcript.split(/\bto\b/i).map((p) => p.trim()).filter(Boolean);
  if (enToParts.length >= 2) {
    const originClause = resolveSelfCorrectedOrigin(enToParts[0]);
    const rawDestGroup = enToParts.slice(1).join(" ").trim();
    const destSegments = rawDestGroup
      .split(SELF_CORRECTION_SPLIT_REGEX)
      .map((p) => p.trim())
      .filter(Boolean);
    const finalDest = pickLastSubstantiveClause(
      destSegments.length > 0 ? destSegments : [rawDestGroup]
    );
    return {
      originClause,
      destinationClause: finalDest,
    };
  }

  const correctionParts = transcript
    .split(SELF_CORRECTION_SPLIT_REGEX)
    .map((p) => p.trim())
    .filter(Boolean);
  const lastClause = pickLastSubstantiveClause(
    correctionParts.length > 0 ? correctionParts : [transcript]
  );

  return {
    originClause: null,
    destinationClause: lastClause,
  };
}
