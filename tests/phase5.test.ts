import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postParseRoute } from "@/app/api/parse/route";
import { POST as postSpeechRoute } from "@/app/api/speech/route";
import { POST as postTtsRoute } from "@/app/api/tts/route";
import { pcm16ToWavBuffer } from "@/lib/speech/wav";
import { synthesizeAndScoreRoutes } from "@/lib/routing/arbitrage";
import { ParseResponseSchema } from "@/lib/parser/schema";
import { RouteResponseSchema } from "@/lib/routing/schema";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Phase 5 Live-Test Fixes: Voice Chain, Single-Dest Tanglish Parser & Gemini TTS", () => {
  it("falls through from Groq Whisper low-confidence to Gemini Multimodal Audio instead of aborting early", async () => {
    vi.stubEnv("WISPR_FLOW_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "test-groq");
    vi.stubEnv("GEMINI_API_KEY", "test-gemini");

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            text: "Thank you.",
            segments: [{ no_speech_prob: 0.72, avg_logprob: -1.1, compression_ratio: 1.2 }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: "Guindy-la irundhu T. Nagar poganum 80 rupees" }],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const form = new FormData();
    form.append("audio", new Blob(["x".repeat(1200)], { type: "audio/webm" }), "voice.webm");
    form.append("cityCode", "MAA");

    const res = await postSpeechRoute(
      new NextRequest("http://localhost:3000/api/speech", { method: "POST", body: form })
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      provider: string;
      transcript: string;
      fallbackRequired: boolean;
    };
    expect(json.ok).toBe(true);
    expect(json.provider).toBe("gemini_audio");
    expect(json.transcript).toBe("Guindy-la irundhu T. Nagar poganum 80 rupees");
    expect(json.fallbackRequired).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain("gemini-3-flash-preview");
  });

  it("recovers when LLM misclassifies single-destination query as origin + unsupported and enforces Tamil reply_lang", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-groq");
    vi.stubEnv("GEMINI_API_KEY", "");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  origin: "T. Nagar",
                  destination: null,
                  max_budget_inr: null,
                  max_time_mins: null,
                  constraints: [],
                  reply_lang: "en",
                  intent: "unsupported",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await postParseRoute(
      new NextRequest("http://localhost:3000/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityCode: "MAA",
          preferredLang: "ta",
          transcript: "T. Nagar",
        }),
      })
    );
    expect(res.status).toBe(200);
    const json = ParseResponseSchema.parse(await res.json());
    expect(json.status).toBe("resolved");
    expect(json.destinationHub?.id).toBe("maa-tnagar");
    expect(json.parsed.reply_lang).toBe("ta");
  });

  it("outputs bilingual Tamil + Tanglish leg labels, CTA, warnings, and Tamil-hub voice script", () => {
    const route = RouteResponseSchema.parse(
      synthesizeAndScoreRoutes({
        cityCode: "MAA",
        originHubId: "maa-guindy",
        destinationHubId: "maa-tnagar",
        constraints: ["rain"],
        replyLang: "ta",
        activeReports: [
          {
            hubId: "maa-saidapet",
            hubName: "Saidapet Metro",
            eventType: "waterlogging",
            hazardLabel: "Waterlogging",
            severity: "high",
          },
        ],
      })
    );

    expect(route.bestMove.voiceScript).toContain("கிண்டி");
    const hybrid = route.allOptions.find((opt) => opt.kind === "hybrid_stitch");
    expect(route.bestMove.voiceScript).toContain("ரூபாய்");
    expect(route.bestMove.tanglishSummary).toContain("mins");
    expect(route.bestMove.localCtaLabel).toMatch(/[\u0B80-\u0BFF]/);
    expect(hybrid?.localCtaLabel).toContain("Start Move");
    expect(route.bestMove.legs[0].localLabel).toBeTruthy();
    expect(route.crowdWarnings[0]).toContain("தண்ணீர் தேக்கம்");
    expect(route.crowdWarnings[0]).toContain("Saidapet Metro");
  });

  it("wraps PCM16 audio in a valid RIFF/WAV header and serves playable WAV from POST /api/tts", async () => {
    const rawPcm = Buffer.from([1, 0, 2, 0, 3, 0, 4, 0]);
    const wav = pcm16ToWavBuffer(rawPcm, 24000);
    expect(wav.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(wav.subarray(8, 12).toString("ascii")).toBe("WAVE");
    expect(wav.length).toBe(44 + rawPcm.length);

    vi.stubEnv("GEMINI_API_KEY", "test-gemini");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: "audio/L16;codec=pcm;rate=24000",
                      data: rawPcm.toString("base64"),
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await postTtsRoute(
      new NextRequest("http://localhost:3000/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "கிண்டி மெட்ரோ எடுத்து தி. நகர் செல்லுங்கள்.",
          lang: "ta",
        }),
      })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("audio/wav");
    const audioBuf = Buffer.from(await res.arrayBuffer());
    expect(audioBuf.subarray(0, 4).toString("ascii")).toBe("RIFF");
  });
});
