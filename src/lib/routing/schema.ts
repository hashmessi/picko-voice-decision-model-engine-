import { z } from "zod";
import { CommuteConstraintSchema } from "@/lib/parser/schema";
import {
  CityCodeSchema,
  ReplyLangSchema,
  TransitModeSchema,
} from "@/lib/transit/schema";

export const StreetEventTypeSchema = z.enum([
  "waterlogging",
  "bus_passed",
  "auto_surge",
  "traffic_jam",
]);
export type StreetEventType = z.infer<typeof StreetEventTypeSchema>;

export const StreetSeveritySchema = z.enum(["low", "medium", "high"]);
export type StreetSeverity = z.infer<typeof StreetSeveritySchema>;

export const ActiveStreetPenaltySchema = z.object({
  hubId: z.string().min(2).optional(),
  hubName: z.string().min(2),
  eventType: StreetEventTypeSchema,
  hazardLabel: z.string().min(2),
  corridorTag: z.string().optional(),
  severity: StreetSeveritySchema.default("medium"),
});
export type ActiveStreetPenalty = z.infer<typeof ActiveStreetPenaltySchema>;

export const RouteRequestSchema = z.object({
  cityCode: CityCodeSchema,
  originHubId: z.string().min(2),
  destinationHubId: z.string().min(2),
  maxBudgetInr: z.number().finite().nullable().optional(),
  maxTimeMins: z.number().finite().nullable().optional(),
  constraints: z.array(CommuteConstraintSchema).default([]),
  replyLang: ReplyLangSchema.default("en"),
  transcript: z.string().max(600).optional(),
  activeReports: z.array(ActiveStreetPenaltySchema).default([]),
});
export type RouteRequest = z.infer<typeof RouteRequestSchema>;

export const RouteLegSchema = z.object({
  mode: TransitModeSchema,
  label: z.string().min(2),
  localLabel: z.string().optional(),
  fromName: z.string().min(2),
  localFromName: z.string().optional(),
  toName: z.string().min(2),
  localToName: z.string().optional(),
  landmarkHint: z.string().optional(),
  minutes: z.number().int().positive(),
  fareInr: z.number().int().nonnegative(),
  distanceKm: z.number().nonnegative(),
});
export type RouteLeg = z.infer<typeof RouteLegSchema>;

export const RouteCandidateKindSchema = z.enum([
  "hybrid_stitch",
  "direct_transit",
  "direct_ride",
]);
export type RouteCandidateKind = z.infer<typeof RouteCandidateKindSchema>;

export const RouteOptionSchema = z.object({
  id: z.string().min(2),
  kind: RouteCandidateKindSchema,
  title: z.string().min(2),
  localTitle: z.string().optional(),
  ctaLabel: z.string().min(2),
  localCtaLabel: z.string().optional(),
  totalMinutes: z.number().int().positive(),
  totalFareInr: z.number().int().nonnegative(),
  walkMinutes: z.number().int().nonnegative(),
  crowdPenalty: z.number().nonnegative(),
  score: z.number(),
  savingsVsDirectAutoInr: z.number().int().nonnegative(),
  withinBudget: z.boolean(),
  withinTime: z.boolean(),
  legs: z.array(RouteLegSchema).min(1),
  voiceScript: z.string().min(5),
  tanglishSummary: z.string().optional(),
});
export type RouteOption = z.infer<typeof RouteOptionSchema>;

export const RouteResponseSchema = z.object({
  cityCode: CityCodeSchema,
  replyLang: ReplyLangSchema,
  originHub: z.object({
    id: z.string(),
    name: z.string(),
    localName: z.string(),
    lat: z.number(),
    lng: z.number(),
  }),
  destinationHub: z.object({
    id: z.string(),
    name: z.string(),
    localName: z.string(),
    lat: z.number(),
    lng: z.number(),
    exitGateLandmark: z.string(),
    exitGateLocalLabel: z.string(),
  }),
  bestMove: RouteOptionSchema,
  cheapest: RouteOptionSchema,
  fastest: RouteOptionSchema,
  allOptions: z.array(RouteOptionSchema).min(3),
  directAutoBaselineInr: z.number().int().nonnegative(),
  dataSource: z.enum(["google_routes", "deterministic_graph"]),
  isEstimate: z.boolean(),
  crowdWarnings: z.array(z.string()),
  appliedClamps: z.object({
    maxBudgetInr: z.number().int().nullable(),
    maxTimeMins: z.number().int().nullable(),
  }),
  latencyMs: z.number().nonnegative(),
});
export type RouteResponse = z.infer<typeof RouteResponseSchema>;
