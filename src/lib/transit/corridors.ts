import rawCityFares from "@/data/city_fares.json";
import {
  CityCode,
  CityConfig,
  CityFaresDataset,
  CityFaresDatasetSchema,
  CorridorEdge,
  DistanceFareSlab,
  TransitHub,
  VehicleCurve,
} from "./schema";

let cachedDataset: CityFaresDataset | null = null;

export function getCityDataset(): CityFaresDataset {
  if (!cachedDataset) {
    cachedDataset = CityFaresDatasetSchema.parse(rawCityFares);
  }
  return cachedDataset;
}

export function getCityConfig(cityCode: CityCode): CityConfig {
  return getCityDataset().cities[cityCode];
}

export function getCityHubs(cityCode: CityCode): TransitHub[] {
  return getCityConfig(cityCode).hubs;
}

export function getConnectedCorridors(cityCode: CityCode, hubId: string): CorridorEdge[] {
  return getCityConfig(cityCode).corridors.filter(
    (edge) => edge.fromHubId === hubId || edge.toHubId === hubId
  );
}

function lookupSlabFare(slabs: DistanceFareSlab[], distanceKm: number): number {
  const safeDistance = Math.max(0.1, distanceKm);
  for (const slab of slabs) {
    if (safeDistance <= slab.maxKm) {
      return slab.fareInr;
    }
  }
  return slabs[slabs.length - 1].fareInr;
}

export function calculateTransitFare(
  cityCode: CityCode,
  mode: "metro" | "suburban_rail" | "bus",
  distanceKm: number
): number {
  const city = getCityConfig(cityCode);
  if (mode === "bus") {
    return lookupSlabFare(city.busSlabs, distanceKm);
  }
  if (mode === "suburban_rail") {
    // Chennai/Bengaluru suburban rail is capped at low flat/short slabs (Rs 5-15)
    return distanceKm <= 10 ? 5 : distanceKm <= 20 ? 10 : 15;
  }
  return lookupSlabFare(city.metroSlabs, distanceKm);
}

function computeCurveFare(
  curve: VehicleCurve,
  distanceKm: number,
  opts?: { isRaining?: boolean; isNight?: boolean }
): number {
  const extraKm = Math.max(0, distanceKm - curve.baseKm);
  let fare = curve.baseFareInr + extraKm * curve.perKmInr;
  if (opts?.isRaining) {
    fare *= curve.rainSurgeFactor;
  }
  if (opts?.isNight) {
    fare *= curve.nightMultiplier;
  }
  return Math.max(curve.minFareInr, Math.round(fare));
}

export function calculateLastMileFare(
  cityCode: CityCode,
  mode: "auto" | "rapido",
  distanceKm: number,
  opts?: { isRaining?: boolean; isNight?: boolean }
): number {
  const city = getCityConfig(cityCode);
  const curve = mode === "auto" ? city.autoCurve : city.rapidoCurve;
  return computeCurveFare(curve, distanceKm, opts);
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(3));
}

export function findNearestHub(
  cityCode: CityCode,
  lat: number,
  lng: number
): { hub: TransitHub; distanceKm: number } {
  const hubs = getCityHubs(cityCode);
  let bestHub = hubs[0];
  let bestDistance = haversineDistanceKm(lat, lng, bestHub.lat, bestHub.lng);

  for (let i = 1; i < hubs.length; i += 1) {
    const candidate = hubs[i];
    const dist = haversineDistanceKm(lat, lng, candidate.lat, candidate.lng);
    if (dist < bestDistance) {
      bestHub = candidate;
      bestDistance = dist;
    }
  }

  return { hub: bestHub, distanceKm: bestDistance };
}
