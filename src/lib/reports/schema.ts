import { z } from "zod";
import { resolveHubCandidates } from "@/lib/parser/phonetic";
import {
  StreetEventTypeSchema,
  StreetSeveritySchema,
  type StreetEventType,
  type StreetSeverity,
} from "@/lib/routing/schema";
import { findNearestHub, getCityConfig } from "@/lib/transit/corridors";
import { CityCodeSchema, ReplyLangSchema, type CityCode } from "@/lib/transit/schema";

export const CreateStreetReportRequestSchema = z.object({
  cityCode: CityCodeSchema,
  transcript: z.string().trim().min(2).max(400).optional(),
  eventType: StreetEventTypeSchema.optional(),
  hubId: z.string().min(2).optional(),
  gps: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  severity: StreetSeveritySchema.optional(),
  replyLang: ReplyLangSchema.optional(),
});
export type CreateStreetReportRequest = z.infer<
  typeof CreateStreetReportRequestSchema
>;

export const StreetReportRecordSchema = z.object({
  id: z.string().min(4),
  cityCode: CityCodeSchema,
  eventType: StreetEventTypeSchema,
  locationText: z.string().min(2).max(160),
  hubId: z.string().min(2),
  hubName: z.string().min(2),
  hazardLabel: z.string().min(2),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  severity: StreetSeveritySchema,
  createdAt: z.string(),
  expiresAt: z.string(),
  storageSource: z.enum(["supabase", "memory_fallback"]),
});
export type StreetReportRecord = z.infer<typeof StreetReportRecordSchema>;

export const HAZARD_LABEL_BY_EVENT: Record<StreetEventType, string> = {
  waterlogging: "Waterlogging",
  bus_passed: "Bus Passed",
  auto_surge: "Auto Surge",
  traffic_jam: "Traffic Jam",
};

export function inferEventTypeFromText(text: string): StreetEventType {
  const lower = text.toLowerCase();
  if (
    /\b(?:waterlog(?:ging)?|flood(?:ed|ing)?|water|rain|mazhai|neeru|pani)\b/i.test(
      lower
    ) ||
    text.includes("தண்ணீர்") ||
    text.includes("ನೀರು") ||
    text.includes("जलभराव")
  ) {
    return "waterlogging";
  }
  if (
    /\b(?:auto\s+surge|surge|kelthidare|double|overcharg)\b/i.test(lower) ||
    /\b(?:asking|charging)\s+\d{2,4}\b/i.test(lower) ||
    (/\b(?:auto|driver)\b/i.test(lower) &&
      /\b(?:150|200|250|300|400|500)\b(?!\s*(?:ft|feet|foot|m\b|meters?|metres?|bus))/i.test(
        lower
      ))
  ) {
    return "auto_surge";
  }
  if (
    /\b(?:bus\s+passed|just\s+left|bus\s+went|missed\s+bus|21g|volvo)\b/i.test(
      lower
    ) ||
    (/\bbus\b/i.test(lower) && /\b500[a-z]?\b/i.test(lower)) ||
    text.includes("பஸ்") ||
    text.includes("ಬಸ್")
  ) {
    return "bus_passed";
  }
  return "traffic_jam";
}

export function inferSeverityFromText(
  text: string,
  eventType: StreetEventType
): StreetSeverity {
  const lower = text.toLowerCase();
  if (/\b(?:full|heavy|severe|blocked|jammed|150|200|flood)\b/i.test(lower)) {
    return "high";
  }
  if (eventType === "waterlogging" || eventType === "auto_surge") {
    return "high";
  }
  return "medium";
}

export function resolveReportLocation(input: {
  cityCode: CityCode;
  transcript?: string;
  hubId?: string;
  gps?: { lat: number; lng: number };
}) {
  const city = getCityConfig(input.cityCode);

  if (input.hubId) {
    const explicit = city.hubs.find((h) => h.id === input.hubId);
    if (explicit) return explicit;
  }

  if (input.transcript) {
    const matched = resolveHubCandidates(input.cityCode, input.transcript);
    if (matched.bestHub) return matched.bestHub;
    if (matched.scored[0] && matched.scored[0].score >= 0.7) {
      return matched.scored[0].hub;
    }
  }

  if (input.gps) {
    return findNearestHub(input.cityCode, input.gps.lat, input.gps.lng).hub;
  }

  return city.hubs.find((h) => h.id === city.defaultHubId) ?? city.hubs[0];
}
