import {
  calculateLastMileFare,
  calculateTransitFare,
  getCityConfig,
  haversineDistanceKm,
} from "./corridors";
import type { CityCode, TransitHub } from "./schema";

export interface RoutePreviewResult {
  originName: string;
  destinationName: string;
  summary: string;
  etaMinutes: number;
  estFareInr: number;
  directAutoInr: number;
  savingsInr: number;
  tags: string[];
}

function findBestHubMatchInSlice(
  hubs: TransitHub[],
  textSlice: string,
  excludeHubId?: string
): TransitHub | null {
  const normalized = textSlice.toLowerCase().trim();
  if (!normalized) return null;

  let bestMatch: { hub: TransitHub; score: number } | null = null;
  for (const hub of hubs) {
    if (hub.id === excludeHubId) continue;
    const candidates = [hub.name, hub.localName, ...hub.aliases];
    for (const candidate of candidates) {
      const needle = candidate.toLowerCase().trim();
      if (needle.length >= 2 && normalized.includes(needle)) {
        const score = needle.length;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { hub, score };
        }
      }
    }
  }
  return bestMatch?.hub ?? null;
}

export function matchHubInTranscript(
  cityCode: CityCode,
  transcript: string,
  excludeHubId?: string
): TransitHub | null {
  const normalized = transcript.toLowerCase().trim();
  if (!normalized) return null;

  const hubs = getCityConfig(cityCode).hubs;

  // Prefer the destination clause after directional prepositions ("to", "irundhu", "se", "inda", Tamil/Kannada markers)
  const directionalSplit = normalized.split(
    /\b(?:to|irundhu|irundu|se|inda)\b|இருந்து|ದಿಂದ/i
  );
  if (directionalSplit.length > 1) {
    const destinationClause = directionalSplit.slice(1).join(" ");
    const destMatch = findBestHubMatchInSlice(hubs, destinationClause, excludeHubId);
    if (destMatch) return destMatch;
  }

  return findBestHubMatchInSlice(hubs, normalized, excludeHubId);
}

export function parseSimpleConstraints(transcript: string): {
  maxBudgetInr?: number;
  isRaining: boolean;
} {
  const normalized = transcript.toLowerCase();
  const isRaining =
    /\b(rain|raining|mazhai|malai|barish|male)\b/i.test(normalized) ||
    transcript.includes("மழை") ||
    transcript.includes("ಮಳೆ") ||
    transcript.includes("बारिश");

  // Match both prefix ("Rs 80", "₹80", "ரூ.80") and suffix ("70 rupees", "50 rupaye", "80 rs")
  const prefixMatches = [
    ...transcript.matchAll(/(?:rs\.?|₹|rupees?|rupaye|ரூ\.?)\s*(\d{2,4})/gi),
  ].map((m) => ({ index: m.index ?? 0, value: Number(m[1]) }));

  const suffixMatches = [
    ...transcript.matchAll(/(\d{2,4})\s*(?:rs\.?|₹|rupees?|rupaye|ரூ\.?|ರೂ)/gi),
  ].map((m) => ({ index: m.index ?? 0, value: Number(m[1]) }));

  const allMatches = [...prefixMatches, ...suffixMatches].sort((a, b) => a.index - b.index);
  const maxBudgetInr =
    allMatches.length > 0 ? allMatches[allMatches.length - 1].value : undefined;

  return { maxBudgetInr, isRaining };
}

export function buildDeterministicRoutePreview(
  cityCode: CityCode,
  originHubId: string,
  destinationHubId: string,
  opts?: { maxBudgetInr?: number; isRaining?: boolean }
): RoutePreviewResult {
  const city = getCityConfig(cityCode);
  const origin =
    city.hubs.find((hub) => hub.id === originHubId) ?? city.hubs[0];
  let destination =
    city.hubs.find((hub) => hub.id === destinationHubId) ??
    city.hubs.find((hub) => hub.id !== origin.id) ??
    city.hubs[0];

  if (destination.id === origin.id) {
    destination = city.hubs.find((hub) => hub.id !== origin.id) ?? destination;
  }

  const distanceKm = Math.max(
    1.2,
    haversineDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng)
  );
  const trunkKm = Number((distanceKm * 0.65).toFixed(2));
  const lastMileKm = Number(Math.max(1.0, distanceKm * 0.35).toFixed(2));

  const metroFare = calculateTransitFare(cityCode, "metro", trunkKm);
  const rapidoFare = calculateLastMileFare(cityCode, "rapido", lastMileKm, {
    isRaining: opts?.isRaining,
  });
  const estFareInr = metroFare + rapidoFare;
  const directAutoInr = calculateLastMileFare(cityCode, "auto", distanceKm, {
    isRaining: opts?.isRaining,
  });
  const savingsInr = Math.max(0, directAutoInr - estFareInr);
  const etaMinutes = Math.max(10, Math.round(distanceKm * 3.1 + 4));

  const tags = [destination.name.replace(/\s+(Metro|Junction|Bus Terminus)$/i, "")];
  if (opts?.maxBudgetInr) tags.push(`Max Rs ${opts.maxBudgetInr}`);
  if (opts?.isRaining) tags.push("Rain");

  return {
    originName: origin.name,
    destinationName: destination.name,
    summary: `Metro + Rapido · ${etaMinutes} min · Est. Rs ${estFareInr}`,
    etaMinutes,
    estFareInr,
    directAutoInr,
    savingsInr,
    tags,
  };
}
