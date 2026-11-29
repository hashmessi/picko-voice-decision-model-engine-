import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import type { ActiveStreetPenalty } from "@/lib/routing/schema";
import { getCityConfig, haversineDistanceKm } from "@/lib/transit/corridors";
import type { CityCode } from "@/lib/transit/schema";
import {
  HAZARD_LABEL_BY_EVENT,
  StreetReportRecordSchema,
  type StreetReportRecord,
} from "./schema";

const THIRTY_MINUTES_MS = 30 * 60 * 1000;

interface MemoryReportEntry extends StreetReportRecord {
  expiresAtMs: number;
}

const globalForReports = globalThis as unknown as {
  __pickoStreetReports?: MemoryReportEntry[];
};

function getMemoryBucket(): MemoryReportEntry[] {
  if (!globalForReports.__pickoStreetReports) {
    globalForReports.__pickoStreetReports = [];
  }
  const now = Date.now();
  globalForReports.__pickoStreetReports =
    globalForReports.__pickoStreetReports.filter((r) => r.expiresAtMs > now);
  return globalForReports.__pickoStreetReports;
}

const SUPABASE_TIMEOUT_MS = 2800;

function getSupabaseServerClient() {
  const env = getServerEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const timedFetch: typeof fetch = async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS);
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch },
  });
}

async function withDbTimeout<T>(promise: PromiseLike<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), SUPABASE_TIMEOUT_MS);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function clearInMemoryStreetReports(): void {
  globalForReports.__pickoStreetReports = [];
}

export async function createStreetReport(input: {
  cityCode: CityCode;
  eventType: StreetReportRecord["eventType"];
  locationText: string;
  hubId: string;
  hubName: string;
  lat: number;
  lng: number;
  severity: StreetReportRecord["severity"];
}): Promise<StreetReportRecord> {
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + THIRTY_MINUTES_MS).toISOString();
  const hazardLabel = HAZARD_LABEL_BY_EVENT[input.eventType];

  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const result = await withDbTimeout(
        supabase
          .from("street_reports")
          .insert({
            city_code: input.cityCode,
            event_type: input.eventType,
            location_text: input.locationText.slice(0, 160),
            hub_id: input.hubId,
            lat: input.lat,
            lng: input.lng,
            severity: input.severity,
            expires_at: expiresAt,
          })
          .select("id, created_at, expires_at")
          .single()
      );

      if (result && !result.error && result.data) {
        return StreetReportRecordSchema.parse({
          id: result.data.id,
          cityCode: input.cityCode,
          eventType: input.eventType,
          locationText: input.locationText.slice(0, 160),
          hubId: input.hubId,
          hubName: input.hubName,
          hazardLabel,
          lat: input.lat,
          lng: input.lng,
          severity: input.severity,
          createdAt: result.data.created_at ?? createdAt,
          expiresAt: result.data.expires_at ?? expiresAt,
          storageSource: "supabase",
        });
      }
    } catch {
      // Fall through cleanly to bounded in-memory TTL store when Supabase is unreachable.
    }
  }

  const record: MemoryReportEntry = {
    id: `mem-${now}-${Math.random().toString(36).slice(2, 8)}`,
    cityCode: input.cityCode,
    eventType: input.eventType,
    locationText: input.locationText.slice(0, 160),
    hubId: input.hubId,
    hubName: input.hubName,
    hazardLabel,
    lat: input.lat,
    lng: input.lng,
    severity: input.severity,
    createdAt,
    expiresAt,
    expiresAtMs: now + THIRTY_MINUTES_MS,
    storageSource: "memory_fallback",
  };

  const bucket = getMemoryBucket();
  bucket.unshift(record);
  if (bucket.length > 200) {
    bucket.length = 200;
  }

  return StreetReportRecordSchema.parse(record);
}

export async function listActiveStreetReports(
  cityCode: CityCode
): Promise<StreetReportRecord[]> {
  const supabase = getSupabaseServerClient();
  const city = getCityConfig(cityCode);

  if (supabase) {
    try {
      const nowIso = new Date().toISOString();
      const result = await withDbTimeout(
        supabase
          .from("street_reports")
          .select(
            "id, city_code, event_type, location_text, hub_id, lat, lng, severity, created_at, expires_at"
          )
          .eq("city_code", cityCode)
          .gt("expires_at", nowIso)
          .order("created_at", { ascending: false })
          .limit(50)
      );

      if (result && !result.error && Array.isArray(result.data)) {
        return result.data.map((row) => {
          const hub = city.hubs.find((h) => h.id === row.hub_id);
          return StreetReportRecordSchema.parse({
            id: row.id,
            cityCode: row.city_code,
            eventType: row.event_type,
            locationText: row.location_text,
            hubId: row.hub_id ?? city.defaultHubId,
            hubName: hub?.name ?? row.location_text,
            hazardLabel:
              HAZARD_LABEL_BY_EVENT[
                row.event_type as StreetReportRecord["eventType"]
              ] ?? "Traffic Jam",
            lat: row.lat,
            lng: row.lng,
            severity: row.severity,
            createdAt: row.created_at,
            expiresAt: row.expires_at,
            storageSource: "supabase",
          });
        });
      }
    } catch {
      // Fall back to in-memory active reports below.
    }
  }

  return getMemoryBucket()
    .filter((entry) => entry.cityCode === cityCode)
    .map((entry) => StreetReportRecordSchema.parse(entry));
}

export async function deleteStreetReport(id: string): Promise<boolean> {
  if (!id) return false;
  const supabase = getSupabaseServerClient();
  if (supabase && !id.startsWith("mem-")) {
    try {
      const result = await withDbTimeout(
        supabase.from("street_reports").delete().eq("id", id).select("id")
      );
      if (result && !result.error) {
        return Array.isArray(result.data) && result.data.length > 0;
      }
    } catch {
      // Also clean memory store below.
    }
  }

  const before = getMemoryBucket().length;
  globalForReports.__pickoStreetReports = getMemoryBucket().filter(
    (entry) => entry.id !== id
  );
  return getMemoryBucket().length < before;
}

export async function queryActiveReportsWithinRadius(
  cityCode: CityCode,
  anchors: Array<{ lat: number; lng: number }>,
  radiusKm = 1.5
): Promise<ActiveStreetPenalty[]> {
  const active = await listActiveStreetReports(cityCode);
  if (active.length === 0 || anchors.length === 0) return [];

  const matched: ActiveStreetPenalty[] = [];
  for (const report of active) {
    const withinRadius = anchors.some(
      (anchor) =>
        haversineDistanceKm(anchor.lat, anchor.lng, report.lat, report.lng) <=
        radiusKm
    );
    if (!withinRadius) continue;
    matched.push({
      hubId: report.hubId,
      hubName: report.hubName,
      eventType: report.eventType,
      hazardLabel: report.hazardLabel,
      severity: report.severity,
    });
  }
  return matched;
}
