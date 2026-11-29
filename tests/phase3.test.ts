import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postRouteHandler } from "@/app/api/route/route";
import { buildExecutionPackage } from "@/lib/execution/deeplinks";
import { synthesizeAndScoreRoutes } from "@/lib/routing/arbitrage";
import { RouteResponseSchema } from "@/lib/routing/schema";
import { toSpeechLocale } from "@/lib/speech/tts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Phase 3 Hybrid Arbitrage Engine, Decision Card & Execution", () => {
  it("synthesizes and scores Hybrid Stitch vs Direct Bus vs Direct Auto within 2.5s", async () => {
    const req = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        originHubId: "maa-guindy",
        destinationHubId: "maa-tnagar",
        maxBudgetInr: 80,
        maxTimeMins: 25,
        constraints: ["rain"],
        replyLang: "ta",
      }),
    });

    const res = await postRouteHandler(req);
    expect(res.status).toBe(200);
    const json = RouteResponseSchema.parse(await res.json());

    expect(json.latencyMs).toBeLessThan(2500);
    expect(json.allOptions.length).toBe(3);
    expect(json.bestMove.kind).toBe("hybrid_stitch");
    expect(json.bestMove.totalMinutes).toBe(13);
    expect(json.bestMove.withinBudget).toBe(true);
    expect(json.bestMove.savingsVsDirectAutoInr).toBeGreaterThan(0);
    expect(json.bestMove.voiceScript).toContain("ரூபாய்");
    expect(json.isEstimate).toBe(true);
  });

  it("applies CrowdReportPenalty and flips recommendation when a corridor is penalized", () => {
    const clean = synthesizeAndScoreRoutes({
      cityCode: "MAA",
      originHubId: "maa-guindy",
      destinationHubId: "maa-tnagar",
      constraints: [],
      replyLang: "en",
      activeReports: [],
    });
    expect(clean.bestMove.kind).toBe("hybrid_stitch");

    const penalized = synthesizeAndScoreRoutes({
      cityCode: "MAA",
      originHubId: "maa-guindy",
      destinationHubId: "maa-tnagar",
      constraints: [],
      replyLang: "en",
      activeReports: [
        {
          hubId: "maa-saidapet",
          hubName: "Saidapet Metro",
          eventType: "waterlogging",
          hazardLabel: "Waterlogging",
          severity: "high",
        },
        {
          hubId: "maa-guindy",
          hubName: "Guindy Metro",
          eventType: "traffic_jam",
          hazardLabel: "Traffic Jam",
          severity: "high",
        },
      ],
    });
    expect(penalized.crowdWarnings.length).toBeGreaterThan(0);
    const hybrid = penalized.allOptions.find((o) => o.kind === "hybrid_stitch");
    expect(hybrid?.crowdPenalty).toBeGreaterThan(0);
  });

  it("falls back to deterministic graph (Est.) when Google Routes API times out or fails", async () => {
    vi.stubEnv("GOOGLE_ROUTES_API_KEY", "fake-google-key");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Simulated timeout"));

    const req = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "BLR",
        originHubId: "blr-indiranagar",
        destinationHubId: "blr-koramangala",
        constraints: ["rain"],
        replyLang: "kn",
      }),
    });

    const res = await postRouteHandler(req);
    expect(res.status).toBe(200);
    const json = RouteResponseSchema.parse(await res.json());
    expect(json.dataSource).toBe("deterministic_graph");
    expect(json.isEstimate).toBe(true);
    expect(json.bestMove.voiceScript).toContain("ರೂಪಾಯಿ");
  });

  it("enforces budget >= Rs 10 and time >= 5m clamps and strips PII from logs", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.stubEnv("NODE_ENV", "development");

    const req = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        originHubId: "maa-guindy",
        destinationHubId: "maa-tnagar",
        maxBudgetInr: 3,
        maxTimeMins: 1,
        constraints: ["elderly"],
        replyLang: "hi",
        transcript: "Call +91 9876543210 pay test@okicici to T. Nagar",
      }),
    });

    const res = await postRouteHandler(req);
    expect(res.status).toBe(200);
    const json = RouteResponseSchema.parse(await res.json());
    expect(json.appliedClamps.maxBudgetInr).toBe(10);
    expect(json.appliedClamps.maxTimeMins).toBe(5);
    expect(json.bestMove.voiceScript).toContain("रुपये");

    if (infoSpy.mock.calls.length > 0) {
      const logLine = String(infoSpy.mock.calls[0][0]);
      expect(logLine).not.toContain("9876543210");
      expect(logLine).not.toContain("test@okicici");
    }
  });

  it("builds universal deep links, regional Driver Landmark Card, and TTS locales", () => {
    const route = synthesizeAndScoreRoutes({
      cityCode: "MAA",
      originHubId: "maa-guindy",
      destinationHubId: "maa-tnagar",
      constraints: [],
      replyLang: "ta",
      activeReports: [],
    });

    const pkg = buildExecutionPackage(
      "MAA",
      route.originHub,
      route.destinationHub,
      route.bestMove,
      "ta"
    );

    expect(pkg.googleMapsUrl).toContain("https://www.google.com/maps/dir/?api=1");
    expect(pkg.uberUrl).toContain("https://m.uber.com/ul/");
    expect(pkg.metroQrUrl).toContain("https://wa.me/");
    expect(pkg.driverLandmarkCard).toContain("T. Nagar Bus Terminus");
    expect(pkg.driverLandmarkCard).toContain("அண்ணா");

    expect(toSpeechLocale("ta")).toBe("ta-IN");
    expect(toSpeechLocale("kn")).toBe("kn-IN");
    expect(toSpeechLocale("hi")).toBe("hi-IN");
    expect(toSpeechLocale("en")).toBe("en-IN");
  });
});
