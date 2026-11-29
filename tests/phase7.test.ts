import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postParseRoute } from "@/app/api/parse/route";
import { resolveHubCandidates } from "@/lib/parser/phonetic";
import { ParseResponseSchema } from "@/lib/parser/schema";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Phase 7 Fine-Tuning: ASR Phonetic Rewrites & Real-Speech Robustness", () => {
  it("resolves common Whisper/Indic ASR misspellings to canonical MAA and BLR hubs", () => {
    expect(resolveHubCandidates("MAA", "tea nagar").bestHub?.id).toBe("maa-tnagar");
    expect(resolveHubCandidates("MAA", "side pet").bestHub?.id).toBe("maa-saidapet");
    expect(resolveHubCandidates("MAA", "gindi").bestHub?.id).toBe("maa-guindy");
    expect(resolveHubCandidates("MAA", "velacheri").bestHub?.id).toBe("maa-velachery");
    expect(resolveHubCandidates("BLR", "kora mangala").bestHub?.id).toBe("blr-koramangala");
    expect(resolveHubCandidates("BLR", "indra nagar").bestHub?.id).toBe("blr-indiranagar");
    expect(resolveHubCandidates("BLR", "magestic").bestHub?.id).toBe("blr-majestic");
  });

  it("parses messy Tanglish/Kanglish ASR transcripts end-to-end under fallback mode cleanly", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");

    const req = new NextRequest("http://localhost:3000/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityCode: "MAA",
        preferredLang: "ta",
        transcript: "gindi irundhu tea nagar route sollu 70 rupees",
      }),
    });
    const res = await postParseRoute(req);
    expect(res.status).toBe(200);
    const json = ParseResponseSchema.parse(await res.json());
    expect(json.status).toBe("resolved");
    expect(json.originHub.id).toBe("maa-guindy");
    expect(json.destinationHub?.id).toBe("maa-tnagar");
    expect(json.parsed.max_budget_inr).toBe(70);
    expect(json.parsed.reply_lang).toBe("ta");
  });
});
