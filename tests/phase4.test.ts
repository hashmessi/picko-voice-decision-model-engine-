import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as postParseRoute } from "@/app/api/parse/route";
import {
  DELETE as deleteReportRoute,
  GET as getReportRoute,
  POST as postReportRoute,
} from "@/app/api/report/route";
import { POST as postRouteHandler } from "@/app/api/route/route";
import { ParseResponseSchema } from "@/lib/parser/schema";
import { StreetReportRecordSchema } from "@/lib/reports/schema";
import { clearInMemoryStreetReports } from "@/lib/reports/store";
import { RouteResponseSchema } from "@/lib/routing/schema";

beforeEach(() => {
  clearInMemoryStreetReports();
});

describe("Phase 4 30-Minute Street-Truth Moat & E2E Flow", () => {
  it("parses 3-second voice street alerts, snaps to hub, strips PII, and persists 30-min TTL", async () => {
    const req = new NextRequest("http://localhost:3000/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "BLR",
        transcript:
          "Silk Board hathra full waterlogging ide, auto avru 150 kelthidare, call +91 9876543210",
        replyLang: "kn",
      }),
    });

    const res = await postReportRoute(req);
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      report: unknown;
      confirmationScript: string;
    };

    const report = StreetReportRecordSchema.parse(body.report);
    expect(report.hubId).toBe("blr-silk-board");
    expect(report.eventType).toBe("waterlogging");
    expect(report.severity).toBe("high");
    expect(report.locationText).not.toContain("9876543210");
    expect(body.confirmationScript).toContain("30");

    const ttlMs = Date.parse(report.expiresAt) - Date.parse(report.createdAt);
    expect(ttlMs).toBeGreaterThanOrEqual(29 * 60 * 1000);
    expect(ttlMs).toBeLessThanOrEqual(31 * 60 * 1000);

    const listReq = new NextRequest("http://localhost:3000/api/report?cityCode=BLR");
    const listRes = await getReportRoute(listReq);
    const listJson = (await listRes.json()) as { reports: Array<{ id: string }> };
    expect(listJson.reports.some((r) => r.id === report.id)).toBe(true);

    const delReq = new NextRequest(
      `http://localhost:3000/api/report?id=${encodeURIComponent(report.id)}`,
      { method: "DELETE" }
    );
    const delRes = await deleteReportRoute(delReq);
    expect(((await delRes.json()) as { deleted: boolean }).deleted).toBe(true);
  });

  it("executes the full demo loop: Query -> Hybrid Card -> 3s Street Report -> Live Route Flip", async () => {
    // 1. Voice query with Tanglish self-correction
    const parseReq = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        transcript: "Guindy-la irundhu T. Nagar, ₹60... illa ₹80 ok",
      }),
    });
    const parseJson = ParseResponseSchema.parse(
      await (await postParseRoute(parseReq)).json()
    );
    expect(parseJson.status).toBe("resolved");
    expect(parseJson.originHub.id).toBe("maa-guindy");
    expect(parseJson.destinationHub?.id).toBe("maa-tnagar");

    // 2. Baseline route before street report -> Hybrid Metro+Rapido wins
    const baseRouteReq = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        originHubId: parseJson.originHub.id,
        destinationHubId: parseJson.destinationHub!.id,
        maxBudgetInr: parseJson.parsed.max_budget_inr,
        constraints: parseJson.parsed.constraints,
        replyLang: parseJson.parsed.reply_lang,
      }),
    });
    const baseRoute = RouteResponseSchema.parse(
      await (await postRouteHandler(baseRouteReq)).json()
    );
    expect(baseRoute.bestMove.kind).toBe("hybrid_stitch");
    expect(baseRoute.crowdWarnings).toEqual([]);

    // 3. Submit 3-second Street Report at transfer hub Saidapet Metro
    const reportReq = new NextRequest("http://localhost:3000/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        transcript: "Saidapet full waterlogging heavy flood",
        hubId: "maa-saidapet",
        eventType: "waterlogging",
        severity: "high",
        replyLang: "ta",
      }),
    });
    const reportRes = await postReportRoute(reportReq);
    expect(reportRes.status).toBe(201);

    // 4. Re-run same route query -> automatically queries 1.5km active reports & flips Best Move
    const flippedRouteReq = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        originHubId: parseJson.originHub.id,
        destinationHubId: parseJson.destinationHub!.id,
        maxBudgetInr: parseJson.parsed.max_budget_inr,
        constraints: parseJson.parsed.constraints,
        replyLang: parseJson.parsed.reply_lang,
      }),
    });
    const flippedRoute = RouteResponseSchema.parse(
      await (await postRouteHandler(flippedRouteReq)).json()
    );
    expect(flippedRoute.bestMove.kind).not.toBe("hybrid_stitch");
    expect(flippedRoute.crowdWarnings.length).toBeGreaterThan(0);
    expect(flippedRoute.crowdWarnings[0]).toContain("Saidapet Metro");
  });

  it("ignores distant street reports (> 1.5km away) on unrelated corridors", async () => {
    const distantReportReq = new NextRequest("http://localhost:3000/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        hubId: "maa-tambaram",
        eventType: "waterlogging",
        severity: "high",
      }),
    });
    await postReportRoute(distantReportReq);

    const routeReq = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        originHubId: "maa-guindy",
        destinationHubId: "maa-tnagar",
        constraints: [],
        replyLang: "en",
      }),
    });
    const route = RouteResponseSchema.parse(
      await (await postRouteHandler(routeReq)).json()
    );
    expect(route.crowdWarnings).toEqual([]);
    expect(route.bestMove.kind).toBe("hybrid_stitch");
  });
});
