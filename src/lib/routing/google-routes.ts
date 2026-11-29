import { getServerEnv } from "@/lib/env";

export interface GoogleRoutesSnapshot {
  transitMinutes?: number;
  driveMinutes?: number;
  walkMinutes?: number;
}

const GOOGLE_ROUTES_ENDPOINT =
  "https://routes.googleapis.com/directions/v2:computeRoutes";
const GOOGLE_ROUTES_TIMEOUT_MS = 1800;

function parseGoogleDurationMinutes(rawDuration: string | undefined): number | undefined {
  if (!rawDuration) return undefined;
  const match = rawDuration.match(/^(\d+(?:\.\d+)?)s$/);
  if (!match) return undefined;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return undefined;
  return Math.max(1, Math.round(seconds / 60));
}

async function querySingleTravelMode(
  apiKey: string,
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  travelMode: "TRANSIT" | "DRIVE" | "WALK",
  signal: AbortSignal
): Promise<number | undefined> {
  try {
    const res = await fetch(GOOGLE_ROUTES_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.duration,routes.distanceMeters",
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: { latitude: origin.lat, longitude: origin.lng },
          },
        },
        destination: {
          location: {
            latLng: { latitude: destination.lat, longitude: destination.lng },
          },
        },
        travelMode,
        ...(travelMode === "DRIVE" ? { routingPreference: "TRAFFIC_AWARE" } : {}),
      }),
      signal,
    });

    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      routes?: Array<{ duration?: string }>;
    };
    return parseGoogleDurationMinutes(data.routes?.[0]?.duration);
  } catch {
    return undefined;
  }
}

export async function fetchGoogleRoutesSnapshot(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<GoogleRoutesSnapshot | null> {
  const env = getServerEnv();
  if (!env.GOOGLE_ROUTES_API_KEY) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GOOGLE_ROUTES_TIMEOUT_MS);

  try {
    const [transitMinutes, driveMinutes, walkMinutes] = await Promise.all([
      querySingleTravelMode(
        env.GOOGLE_ROUTES_API_KEY,
        origin,
        destination,
        "TRANSIT",
        controller.signal
      ),
      querySingleTravelMode(
        env.GOOGLE_ROUTES_API_KEY,
        origin,
        destination,
        "DRIVE",
        controller.signal
      ),
      querySingleTravelMode(
        env.GOOGLE_ROUTES_API_KEY,
        origin,
        destination,
        "WALK",
        controller.signal
      ),
    ]);

    if (
      transitMinutes === undefined &&
      driveMinutes === undefined &&
      walkMinutes === undefined
    ) {
      return null;
    }

    return { transitMinutes, driveMinutes, walkMinutes };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
