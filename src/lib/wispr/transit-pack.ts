import { getCityDataset } from "@/lib/transit/corridors";
import { CityCode } from "@/lib/transit/schema";

export interface WisprDictionaryEntry {
  term: string;
  phoneticHints: string[];
  city: CityCode | "PAN";
  category: "hub" | "transit_brand" | "code_mix_phrase";
}

export interface WisprSnippetEntry {
  trigger: string;
  expansion: string;
  city: CityCode | "PAN";
  description: string;
}

export interface WisprFlowPack {
  packName: string;
  version: string;
  cities: CityCode[];
  dictionary: WisprDictionaryEntry[];
  snippets: WisprSnippetEntry[];
}

const BRAND_AND_CODE_MIX_TERMS: WisprDictionaryEntry[] = [
  { term: "CMRL", phoneticHints: ["see em ar el", "chennai metro"], city: "MAA", category: "transit_brand" },
  { term: "MTC", phoneticHints: ["em tee see", "chennai bus"], city: "MAA", category: "transit_brand" },
  { term: "MRTS", phoneticHints: ["em ar tee es", "beach velachery train"], city: "MAA", category: "transit_brand" },
  { term: "Namma Metro", phoneticHints: ["namma metro", "bms metro"], city: "BLR", category: "transit_brand" },
  { term: "BMTC", phoneticHints: ["bee em tee see", "bengaluru bus"], city: "BLR", category: "transit_brand" },
  { term: "Rapido", phoneticHints: ["rapido", "bike taxi"], city: "PAN", category: "transit_brand" },
  { term: "irundhu", phoneticHints: ["irundu", "from"], city: "MAA", category: "code_mix_phrase" },
  { term: "poganum", phoneticHints: ["poganom", "need to go"], city: "MAA", category: "code_mix_phrase" },
  { term: "mazhai", phoneticHints: ["malai", "rain"], city: "MAA", category: "code_mix_phrase" },
  { term: "illa", phoneticHints: ["illai", "correction no"], city: "MAA", category: "code_mix_phrase" },
  { term: "hathra", phoneticHints: ["hatra", "near"], city: "BLR", category: "code_mix_phrase" },
  { term: "hogbeku", phoneticHints: ["hogabeku", "want to go"], city: "BLR", category: "code_mix_phrase" },
  { term: "kelthidare", phoneticHints: ["keltidare", "asking fare"], city: "BLR", category: "code_mix_phrase" },
  { term: "rupees", phoneticHints: ["roopai", "rupai"], city: "PAN", category: "code_mix_phrase" },
];

const CURATED_SNIPPETS: WisprSnippetEntry[] = [
  {
    trigger: "picko guindy",
    expansion: "Guindy-la irundhu T. Nagar poganum, mazhai, Rs 60 illa Rs 80 ok, 30 mins-la reach aaganum",
    city: "MAA",
    description: "Tanglish self-correction commute query (Guindy to T. Nagar in rain)",
  },
  {
    trigger: "picko velachery",
    expansion: "Velachery-la irundhu Saidapet Metro poganum, budget Rs 70, no long walk",
    city: "MAA",
    description: "Chennai south corridor query with walking constraint",
  },
  {
    trigger: "picko indiranagar",
    expansion: "Indiranagar metro inda Koramangala 4th Block hogbeku, max 70 rupees",
    city: "BLR",
    description: "Kanglish Metro + Last-Mile commute query",
  },
  {
    trigger: "picko silkboard",
    expansion: "Silk Board hathra full waterlogging ide, auto avru 150 kelthidare",
    city: "BLR",
    description: "3-second Kanglish live street-truth waterlogging & auto-surge alert",
  },
  {
    trigger: "picko saidapet rain",
    expansion: "Saidapet Gate 2 near heavy waterlogging and traffic jam",
    city: "MAA",
    description: "3-second Chennai street delay voice alert",
  },
  {
    trigger: "picko hinglish",
    expansion: "Majestic se Jayanagar jaana hai, barish ho rahi hai, 50 rupaye ke andar",
    city: "BLR",
    description: "Hinglish rain & budget-constrained commute query",
  },
];

export function getWisprPack(cityFilter: CityCode | "ALL" = "ALL"): WisprFlowPack {
  const dataset = getCityDataset();
  const cityCodes: CityCode[] = cityFilter === "ALL" ? ["MAA", "BLR"] : [cityFilter];

  const hubEntries: WisprDictionaryEntry[] = [];
  for (const code of cityCodes) {
    const city = dataset.cities[code];
    for (const hub of city.hubs) {
      hubEntries.push({
        term: hub.name,
        phoneticHints: hub.aliases,
        city: code,
        category: "hub",
      });
    }
  }

  const extraTerms = BRAND_AND_CODE_MIX_TERMS.filter(
    (entry) => cityFilter === "ALL" || entry.city === "PAN" || entry.city === cityFilter
  );

  const snippets = CURATED_SNIPPETS.filter(
    (snippet) => cityFilter === "ALL" || snippet.city === "PAN" || snippet.city === cityFilter
  );

  return {
    packName: "Picko India Transit Dictionary & Snippets Pack",
    version: dataset.version,
    cities: cityCodes,
    dictionary: [...hubEntries, ...extraTerms],
    snippets,
  };
}

function escapeCsvCell(value: string): string {
  const sanitized = value.replace(/\r?\n/g, " ");
  if (sanitized.includes(",") || sanitized.includes('"')) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function serializeDictionaryCsv(entries: WisprDictionaryEntry[]): string {
  // Wispr Flow bulk import expects NO header row and strictly 1-column (word)
  // or 2-column (misspelling,correction) rows, max 60 chars in col1, max 1000 rows.
  const rows: string[] = [];
  const seenWords = new Set<string>();

  for (const entry of entries) {
    const canonical = entry.term.trim().slice(0, 60);
    if (!canonical) continue;

    const canonicalKey = canonical.toLowerCase();
    if (!seenWords.has(canonicalKey)) {
      seenWords.add(canonicalKey);
      rows.push(escapeCsvCell(canonical));
    }

    for (const rawHint of entry.phoneticHints) {
      const hint = rawHint.trim().slice(0, 60);
      if (!hint) continue;
      const hintKey = hint.toLowerCase();
      if (hintKey === canonicalKey || seenWords.has(hintKey)) continue;
      seenWords.add(hintKey);
      rows.push(`${escapeCsvCell(hint)},${escapeCsvCell(canonical)}`);
      if (rows.length >= 950) break;
    }

    if (rows.length >= 950) break;
  }

  return rows.join("\n");
}

export function serializeSnippetsJson(pack: WisprFlowPack): string {
  // Wispr Flow Snippets bulk import expects a top-level array of { name, text } objects.
  const wisprSnippets = pack.snippets.map((snippet) => ({
    name: snippet.trigger.trim().slice(0, 60),
    text: snippet.expansion.trim().slice(0, 4000),
  }));
  return JSON.stringify(wisprSnippets, null, 2);
}

export function serializeAllTermsText(entries: WisprDictionaryEntry[]): string {
  return entries.map((entry) => entry.term).join("\n");
}
