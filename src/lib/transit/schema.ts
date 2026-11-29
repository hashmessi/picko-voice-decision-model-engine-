import { z } from "zod";

export const CityCodeSchema = z.enum(["MAA", "BLR"]);
export type CityCode = z.infer<typeof CityCodeSchema>;

export const ReplyLangSchema = z.enum(["ta", "kn", "hi", "en"]);
export type ReplyLang = z.infer<typeof ReplyLangSchema>;

export const TransitModeSchema = z.enum([
  "metro",
  "suburban_rail",
  "bus",
  "auto",
  "rapido",
  "walk",
]);
export type TransitMode = z.infer<typeof TransitModeSchema>;

export const ExitGateSchema = z.object({
  code: z.string().min(1),
  landmark: z.string().min(2),
  localLabel: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type ExitGate = z.infer<typeof ExitGateSchema>;

export const TransitHubSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  localName: z.string().min(1),
  modes: z.array(TransitModeSchema).min(1),
  line: z.string().min(2),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isInterchange: z.boolean(),
  exitGates: z.array(ExitGateSchema).min(1),
  aliases: z.array(z.string().min(2)).min(2),
});
export type TransitHub = z.infer<typeof TransitHubSchema>;

export const DistanceFareSlabSchema = z.object({
  maxKm: z.number().positive(),
  fareInr: z.number().int().positive(),
});
export type DistanceFareSlab = z.infer<typeof DistanceFareSlabSchema>;

export const VehicleCurveSchema = z.object({
  baseFareInr: z.number().nonnegative(),
  baseKm: z.number().positive(),
  perKmInr: z.number().positive(),
  minFareInr: z.number().int().positive(),
  nightMultiplier: z.number().min(1),
  rainSurgeFactor: z.number().min(1),
});
export type VehicleCurve = z.infer<typeof VehicleCurveSchema>;

export const CorridorEdgeSchema = z.object({
  fromHubId: z.string().min(2),
  toHubId: z.string().min(2),
  mode: TransitModeSchema,
  minutes: z.number().int().positive(),
  distanceKm: z.number().positive(),
  corridorTag: z.string().min(2),
  fareOverrideInr: z.number().int().positive().optional(),
});
export type CorridorEdge = z.infer<typeof CorridorEdgeSchema>;

export const CityConfigSchema = z.object({
  cityCode: CityCodeSchema,
  cityName: z.string().min(2),
  displayLabel: z.string().min(4),
  primaryLang: ReplyLangSchema,
  defaultHubId: z.string().min(2),
  examplePrompts: z.array(z.string().min(5)).length(2),
  metroSlabs: z.array(DistanceFareSlabSchema).min(4),
  busSlabs: z.array(DistanceFareSlabSchema).min(4),
  autoCurve: VehicleCurveSchema,
  rapidoCurve: VehicleCurveSchema,
  hubs: z.array(TransitHubSchema).min(30),
  corridors: z.array(CorridorEdgeSchema).min(15),
});
export type CityConfig = z.infer<typeof CityConfigSchema>;

export const CityFaresDatasetSchema = z.object({
  version: z.string().min(1),
  updatedAt: z.string().min(8),
  cities: z.object({
    MAA: CityConfigSchema,
    BLR: CityConfigSchema,
  }),
});
export type CityFaresDataset = z.infer<typeof CityFaresDatasetSchema>;
