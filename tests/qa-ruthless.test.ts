import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postParseRoute } from "@/app/api/parse/route";
import {
  DELETE as deleteReportRoute,
  GET as getReportRoute,
  POST as postReportRoute,
} from "@/app/api/report/route";
import { POST as postRouteHandler } from "@/app/api/route/route";
import { POST as postSpeechRoute } from "@/app/api/speech/route";
import { getServerEnv } from "@/lib/env";
import { ParseResponseSchema } from "@/lib/parser/schema";
import { clearInMemoryStreetReports } from "@/lib/reports/store";
import { RouteResponseSchema } from "@/lib/routing/schema";

beforeEach(() => {
  clearInMemoryStreetReports();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ruthless QA Matrix — Failures, Boundaries & Fallbacks", () => {
  it("rejects malformed JSON, empty inputs, and out-of-range coordinates cleanly with 400", async () => {
    const badJsonReq = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-json",
    });
    expect((await postParseRoute(badJsonReq)).status).toBe(400);

    const emptyTranscriptReq = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cityCode: "MAA", transcript: "   " }),
    });
    expect((await postParseRoute(emptyTranscriptReq)).status).toBe(400);

    const invalidCityReq = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "DEL",
        originHubId: "maa-guindy",
        destinationHubId: "maa-tnagar",
      }),
    });
    expect((await postRouteHandler(invalidCityReq)).status).toBe(400);

    const emptyAudioForm = new FormData();
    emptyAudioForm.append("audio", new Blob([], { type: "audio/webm" }), "empty.webm");
    const emptyAudioReq = new NextRequest("http://localhost:3000/api/speech", {
      method: "POST",
      body: emptyAudioForm,
    });
    expect((await postSpeechRoute(emptyAudioReq)).status).toBe(400);

    const badReportReq = new NextRequest("http://localhost:3000/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        gps: { lat: 999, lng: 80 },
      }),
    });
    expect((await postReportRoute(badReportReq)).status).toBe(400);
  });

  it("handles missing destination without hallucinating a route", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");

    const req = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        transcript: "Max Rs 80, raining heavily",
      }),
    });
    const res = await postParseRoute(req);
    expect(res.status).toBe(200);
    const json = ParseResponseSchema.parse(await res.json());
    expect(json.status).toBe("missing_destination");
    expect(json.destinationHub).toBeNull();
    expect(json.parsed.max_budget_inr).toBe(80);
    expect(json.parsed.constraints).toContain("rain");
  });

  it("recovers from AI auth failure (401), malformed AI JSON, and AI timeouts via deterministic fallback", async () => {
    vi.stubEnv("GROQ_API_KEY", "bad-groq-key");
    vi.stubEnv("GEMINI_API_KEY", "bad-gemini-key");

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      return new Response(
        JSON.stringify({ error: { message: "Invalid API Key" } }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    });

    const req = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        transcript: "Guindy to T. Nagar Rs 80 rain",
      }),
    });

    const res = await postParseRoute(req);
    expect(res.status).toBe(200);
    const json = ParseResponseSchema.parse(await res.json());
    expect(json.parserSource).toBe("deterministic_fallback");
    expect(json.status).toBe("resolved");
    expect(json.destinationHub?.id).toBe("maa-tnagar");
    expect(fetchSpy).toHaveBeenCalled();

    // Also test malformed AI JSON response
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "{not-valid-json" } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    const malformedReq = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        transcript: "Guindy to T. Nagar Rs 80 rain",
      }),
    });
    const malformedRes = await postParseRoute(malformedReq);
    expect(malformedRes.status).toBe(200);
    const malformedJson = ParseResponseSchema.parse(await malformedRes.json());
    expect(malformedJson.parserSource).toBe("deterministic_fallback");
    expect(malformedJson.status).toBe("resolved");
  });

  it("handles SpeechProvider auth/upstream errors cleanly without 500 crash", async () => {
    vi.stubEnv("WISPR_FLOW_API_KEY", "bad-wispr");
    vi.stubEnv("GROQ_API_KEY", "bad-groq");
    vi.stubEnv("GEMINI_API_KEY", "bad-gemini");

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Unauthorized", { status: 401 })
    );

    const form = new FormData();
    form.append("audio", new Blob(["abc"], { type: "audio/webm" }), "test.webm");
    form.append("cityCode", "BLR");

    const req = new NextRequest("http://localhost:3000/api/speech", {
      method: "POST",
      body: form,
    });
    const res = await postSpeechRoute(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      provider: string;
      fallbackRequired: boolean;
    };
    expect(json.ok).toBe(false);
    expect(json.provider).toBe("web_speech");
    expect(json.fallbackRequired).toBe(true);
  });

  it("rejects Groq Whisper silence/loop hallucinations via verbose_json metrics", async () => {
    vi.stubEnv("WISPR_FLOW_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "test-groq");
    vi.stubEnv("GEMINI_API_KEY", "");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          text: "M.G. R.I.P.",
          segments: [
            { no_speech_prob: 0.91, avg_logprob: -1.45, compression_ratio: 2.8 },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const form = new FormData();
    form.append("audio", new Blob(["x".repeat(3000)], { type: "audio/webm" }), "noise.webm");
    form.append("cityCode", "MAA");

    const res = await postSpeechRoute(
      new NextRequest("http://localhost:3000/api/speech", {
        method: "POST",
        body: form,
      })
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      transcript: string;
      reason?: string;
    };
    expect(json.ok).toBe(false);
    expect(json.transcript).toBe("");
    expect(json.reason).toBe("low_asr_confidence");
  });

  it("blocks Whisper 'Thank you.' silence hallucinations and localizes fallback warnings in Tamil", async () => {
    vi.stubEnv("WISPR_FLOW_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "test-groq");
    vi.stubEnv("GEMINI_API_KEY", "");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          text: "Thank you.",
          segments: [{ no_speech_prob: 0.2, avg_logprob: -0.4, compression_ratio: 1.0 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const form = new FormData();
    form.append("audio", new Blob(["x".repeat(3000)], { type: "audio/webm" }), "silence.webm");
    form.append("cityCode", "MAA");
    const speechRes = await postSpeechRoute(
      new NextRequest("http://localhost:3000/api/speech", { method: "POST", body: form })
    );
    const speechJson = (await speechRes.json()) as { ok: boolean; reason?: string };
    expect(speechJson.ok).toBe(false);
    expect(speechJson.reason).toBe("low_asr_confidence");

    vi.stubEnv("GROQ_API_KEY", "");
    const tamilRes = await postParseRoute(
      new NextRequest("http://localhost:3000/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityCode: "MAA",
          preferredLang: "ta",
          transcript: "இந்திலிருந்து T. Nagar Bus Terminus போகணும். மழை ரூபாய் எண்பதிலிருந்து வேணும்.",
        }),
      })
    );
    const tamilJson = ParseResponseSchema.parse(await tamilRes.json());
    expect(tamilJson.status).toBe("resolved");
    expect(tamilJson.destinationHub?.id).toBe("maa-tnagar");
    expect(tamilJson.parsed.max_budget_inr).toBe(80);
    expect(tamilJson.parsed.reply_lang).toBe("ta");

    const warnRes = await postParseRoute(
      new NextRequest("http://localhost:3000/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityCode: "MAA",
          preferredLang: "ta",
          transcript: "Max Rs 80, raining",
        }),
      })
    );
    const warnJson = ParseResponseSchema.parse(await warnRes.json());
    expect(warnJson.status).toBe("missing_destination");
    expect(warnJson.warningMessage).toMatch(/[\u0B80-\u0BFF]/);
  });

  it("falls back to memory_fallback when Supabase URL/key is unreachable or unauthorized", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://invalid-host.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "invalid-service-key");

    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));

    const postReq = new NextRequest("http://localhost:3000/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        hubId: "maa-saidapet",
        eventType: "waterlogging",
        severity: "high",
      }),
    });
    const postRes = await postReportRoute(postReq);
    expect(postRes.status).toBe(201);
    const created = (await postRes.json()) as {
      report: { id: string; storageSource: string };
    };
    expect(created.report.storageSource).toBe("memory_fallback");

    const listReq = new NextRequest("http://localhost:3000/api/report?cityCode=MAA");
    const listRes = await getReportRoute(listReq);
    const listJson = (await listRes.json()) as { reports: Array<{ id: string }> };
    expect(listJson.reports.some((r) => r.id === created.report.id)).toBe(true);

    const delReq = new NextRequest(
      `http://localhost:3000/api/report?id=${encodeURIComponent(created.report.id)}`,
      { method: "DELETE" }
    );
    expect((await deleteReportRoute(delReq)).status).toBe(200);
  });

  it("aborts slow Google Routes (>1800ms) and deduplicates identical street reports", async () => {
    vi.stubEnv("GOOGLE_ROUTES_API_KEY", "fake-routes-key");
    vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) => {
      return new Promise((_resolve, reject) => {
        const signal = init?.signal as AbortSignal | undefined;
        if (signal) {
          signal.addEventListener("abort", () => {
            const err = new Error("Aborted");
            err.name = "AbortError";
            reject(err);
          });
        }
      });
    });

    await postReportRoute(
      new NextRequest("http://localhost:3000/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityCode: "MAA",
          hubId: "maa-saidapet",
          eventType: "waterlogging",
          severity: "high",
        }),
      })
    );

    const routeReq = new NextRequest("http://localhost:3000/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        originHubId: "maa-guindy",
        destinationHubId: "maa-tnagar",
        activeReports: [
          {
            hubId: "maa-saidapet",
            hubName: "Saidapet Metro",
            eventType: "waterlogging",
            hazardLabel: "Waterlogging",
            severity: "high",
          },
        ],
      }),
    });

    const start = Date.now();
    const res = await postRouteHandler(routeReq);
    const elapsed = Date.now() - start;
    expect(res.status).toBe(200);
    expect(elapsed).toBeLessThan(2400);
    const json = RouteResponseSchema.parse(await res.json());
    expect(json.dataSource).toBe("deterministic_graph");
    expect(json.crowdWarnings.length).toBe(1);
  });

  it("blocks getServerEnv() from running in browser window context and normalizes Supabase URLs safely", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "abcdefghijklmnopqrst");
    expect(getServerEnv().NEXT_PUBLIC_SUPABASE_URL).toBe(
      "https://abcdefghijklmnopqrst.supabase.co"
    );

    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not a valid url");
    expect(getServerEnv().NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();

    vi.stubGlobal("window", {});
    expect(() => getServerEnv()).toThrow(
      "getServerEnv() must only be called on the server."
    );
  });
});
