import { NextRequest, NextResponse } from "next/server";
import { queryActiveReportsWithinRadius } from "@/lib/reports/store";
import { synthesizeAndScoreRoutes } from "@/lib/routing/arbitrage";
import { fetchGoogleRoutesSnapshot } from "@/lib/routing/google-routes";
import { RouteRequestSchema, type ActiveStreetPenalty } from "@/lib/routing/schema";
import { stripPiiForLogging } from "@/lib/security/pii";
import { getCityConfig } from "@/lib/transit/corridors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const parsedInput = RouteRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsedInput.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const city = getCityConfig(parsedInput.data.cityCode);
  const originHub = city.hubs.find((h) => h.id === parsedInput.data.originHubId);
  const destHub = city.hubs.find(
    (h) => h.id === parsedInput.data.destinationHubId
  );

  if (!originHub || !destHub) {
    return NextResponse.json(
      { error: "Invalid originHubId or destinationHubId for city" },
      { status: 400 }
    );
  }
  if (originHub.id === destHub.id) {
    return NextResponse.json(
      { error: "Origin and destination hubs must differ" },
      { status: 400 }
    );
  }

  // Include connected corridor hubs along the route so 1.5km spatial lookups catch transfer hubs
  const connectedHubIds = new Set<string>([originHub.id, destHub.id]);
  for (const edge of city.corridors) {
    if (edge.fromHubId === originHub.id) connectedHubIds.add(edge.toHubId);
    if (edge.toHubId === originHub.id) connectedHubIds.add(edge.fromHubId);
    if (edge.fromHubId === destHub.id) connectedHubIds.add(edge.toHubId);
    if (edge.toHubId === destHub.id) connectedHubIds.add(edge.fromHubId);
  }
  const anchors = city.hubs
    .filter((h) => connectedHubIds.has(h.id))
    .map((h) => ({ lat: h.lat, lng: h.lng }));

  const [googleSnapshot, storeReports] = await Promise.all([
    fetchGoogleRoutesSnapshot(
      { lat: originHub.lat, lng: originHub.lng },
      { lat: destHub.lat, lng: destHub.lng }
    ),
    queryActiveReportsWithinRadius(parsedInput.data.cityCode, anchors, 1.5),
  ]);

  const mergedReports: ActiveStreetPenalty[] = [...parsedInput.data.activeReports];
  for (const rep of storeReports) {
    const exists = mergedReports.some(
      (r) => r.hubId === rep.hubId && r.eventType === rep.eventType
    );
    if (!exists) mergedReports.push(rep);
  }

  const response = synthesizeAndScoreRoutes(
    { ...parsedInput.data, activeReports: mergedReports },
    googleSnapshot
  );

  if (process.env.NODE_ENV === "development") {
    const safeTranscript = parsedInput.data.transcript
      ? stripPiiForLogging(parsedInput.data.transcript)
      : "";
    console.info(
      `[picko:route] city=${response.cityCode} origin=${response.originHub.id} dest=${response.destinationHub.id} best=${response.bestMove.id} source=${response.dataSource} transcript="${safeTranscript}"`
    );
  }

  return NextResponse.json(response, { status: 200 });
}
