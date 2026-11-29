import { z } from "zod";
import { CityCodeSchema, ReplyLangSchema } from "@/lib/transit/schema";

export const CommuteConstraintSchema = z.enum([
  "rain",
  "low_walk",
  "elderly",
  "luggage",
  "no_surge",
]);
export type CommuteConstraint = z.infer<typeof CommuteConstraintSchema>;

export const ParsedIntentKindSchema = z.enum([
  "commute_query",
  "crowd_report",
  "unsupported",
]);
export type ParsedIntentKind = z.infer<typeof ParsedIntentKindSchema>;

export const LlmParsedIntentSchema = z.object({
  origin: z.string().trim().min(1).max(120).nullable(),
  destination: z.string().trim().min(1).max(120).nullable(),
  max_budget_inr: z.number().finite().nullable(),
  max_time_mins: z.number().finite().nullable(),
  constraints: z.array(CommuteConstraintSchema).default([]),
  reply_lang: ReplyLangSchema,
  intent: ParsedIntentKindSchema,
});
export type LlmParsedIntent = z.infer<typeof LlmParsedIntentSchema>;

export const ParseRequestSchema = z.object({
  transcript: z.string().trim().min(1).max(600),
  cityCode: CityCodeSchema,
  originHubId: z.string().min(2).optional(),
  gps: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  preferredLang: ReplyLangSchema.optional(),
  strictLang: z.boolean().optional(),
  asrConfidence: z.number().min(0).max(1).optional(),
});
export type ParseRequest = z.infer<typeof ParseRequestSchema>;

export const HubSummarySchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  localName: z.string().min(1),
  line: z.string().min(2),
});
export type HubSummary = z.infer<typeof HubSummarySchema>;

export const ParseResolutionStatusSchema = z.enum([
  "resolved",
  "ambiguous",
  "missing_destination",
  "low_asr_confidence",
  "crowd_report",
  "unsupported",
]);
export type ParseResolutionStatus = z.infer<typeof ParseResolutionStatusSchema>;

export const ParseResponseSchema = z.object({
  status: ParseResolutionStatusSchema,
  parsed: LlmParsedIntentSchema,
  originHub: HubSummarySchema,
  destinationHub: HubSummarySchema.nullable(),
  clarificationCandidates: z.array(HubSummarySchema).max(2),
  tags: z.array(z.string()),
  parserSource: z.enum(["groq_llm", "gemini_llm", "deterministic_fallback"]),
  originSource: z.enum(["transcript", "gps", "selected", "city_default"]),
  warningMessage: z.string().nullable(),
  sanitizedTranscript: z.string(),
});
export type ParseResponse = z.infer<typeof ParseResponseSchema>;
