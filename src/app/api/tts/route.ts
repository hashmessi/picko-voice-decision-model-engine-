import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { stripPiiForLogging } from "@/lib/security/pii";
import { parsePcmSampleRate, pcm16ToWavBuffer } from "@/lib/speech/wav";
import { ReplyLangSchema } from "@/lib/transit/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 25;

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(480),
  lang: ReplyLangSchema.default("ta"),
});

const globalForTts = globalThis as unknown as {
  __pickoTtsCache?: Map<string, Buffer>;
};

function getTtsCache(): Map<string, Buffer> {
  if (!globalForTts.__pickoTtsCache) {
    globalForTts.__pickoTtsCache = new Map();
  }
  return globalForTts.__pickoTtsCache;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues.map((i) => i.message) },
      { status: 400 }
    );
  }

  const env = getServerEnv();
  if (!env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "Server TTS unconfigured" },
      { status: 503 }
    );
  }

  const { text, lang } = parsed.data;
  const cacheKey = `${lang}:${text}`;
  const cache = getTtsCache();
  const cached = cache.get(cacheKey);
  if (cached) {
    return new NextResponse(new Uint8Array(cached), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=300",
        "X-Picko-Tts-Cache": "hit",
      },
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
      env.GEMINI_API_KEY
    )}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text }],
          },
        ],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: lang === "ta" || lang === "kn" ? "Kore" : "Aoede",
              },
            },
          },
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Upstream TTS unavailable" },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
    };

    const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) {
      return NextResponse.json(
        { error: "No audio returned by TTS model" },
        { status: 502 }
      );
    }

    const pcm = Buffer.from(inline.data, "base64");
    const wav = inline.mimeType?.includes("wav")
      ? pcm
      : pcm16ToWavBuffer(pcm, parsePcmSampleRate(inline.mimeType));

    if (cache.size >= 40) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }
    cache.set(cacheKey, wav);

    if (process.env.NODE_ENV === "development") {
      console.info(
        `[picko:tts] lang=${lang} bytes=${wav.length} text="${stripPiiForLogging(text)}"`
      );
    }

    return new NextResponse(new Uint8Array(wav), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=300",
        "X-Picko-Tts-Cache": "miss",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "TTS synthesis timed out" },
      { status: 504 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
