import { getServerEnv } from "@/lib/env";
import { getCityConfig } from "@/lib/transit/corridors";
import type { CityCode } from "@/lib/transit/schema";

export type SpeechProviderName =
  | "wispr_flow_api"
  | "groq_whisper"
  | "gemini_audio"
  | "web_speech";

export interface SpeechTranscriptionInput {
  audioBuffer: Buffer;
  mimeType: string;
  cityCode: CityCode;
  langHint?: string;
}

export interface SpeechTranscriptionResult {
  ok: boolean;
  transcript: string;
  provider: SpeechProviderName;
  fallbackRequired: boolean;
  reason?: string;
}

export function getAvailableSpeechProviders(): SpeechProviderName[] {
  const env = getServerEnv();
  const providers: SpeechProviderName[] = [];
  if (env.WISPR_FLOW_API_KEY) providers.push("wispr_flow_api");
  if (env.GROQ_API_KEY) providers.push("groq_whisper");
  if (env.GEMINI_API_KEY) providers.push("gemini_audio");
  providers.push("web_speech");
  return providers;
}

async function transcribeViaWisprApi(
  apiKey: string,
  input: SpeechTranscriptionInput
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(input.audioBuffer)], {
      type: input.mimeType || "audio/webm",
    });
    form.append("audio", blob, "speech.webm");
    if (input.langHint) form.append("language", input.langHint);

    const res = await fetch("https://api.wisprflow.ai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string; transcript?: string };
    const text = (data.text ?? data.transcript ?? "").trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

const WHISPER_HALLUCINATIONS = new Set([
  "thank you",
  "thank you very much",
  "thank you for listening",
  "thanks",
  "thanks for watching",
  "thank you for watching",
  "bye",
  "goodbye",
  "you",
  "you you",
  "subtitles by",
  "transcribed by",
  "amara org",
  "please subscribe",
  "like and subscribe",
  "subscribe",
  "music",
  "silence",
  "mbc",
  "sbs",
  "m g r i p",
  "k r i p",
]);

function isWhisperHallucination(text: string): boolean {
  const strippedTags = text.replace(/\[[^\]]*\]|\([^)]*\)/g, " ").trim();
  const normalized = strippedTags
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const hasIndicChars = /[\u0B80-\u0BFF\u0C80-\u0CFF\u0900-\u097F]/.test(strippedTags);
  if (!normalized && !hasIndicChars) return true;
  if (WHISPER_HALLUCINATIONS.has(normalized)) return true;
  if (
    /^(?:thank you|thanks for watching|thank you for listening|subtitles|transcribed by|amara)\b/.test(
      normalized
    )
  ) {
    return true;
  }
  return false;
}

function resolveBaseAudioMime(mimeType: string): string {
  const clean = (mimeType || "audio/webm").split(";")[0].trim().toLowerCase();
  if (clean === "audio/mp4" || clean === "audio/m4a") return "audio/mp4";
  if (clean === "audio/ogg") return "audio/ogg";
  if (clean === "audio/wav" || clean === "audio/wave") return "audio/wav";
  if (clean === "audio/mpeg" || clean === "audio/mp3") return "audio/mp3";
  return "audio/webm";
}

async function transcribeViaGroqWhisper(
  apiKey: string,
  input: SpeechTranscriptionInput
): Promise<{ text: string | null; lowConfidence?: boolean }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const shortHubPrompt =
      input.cityCode === "MAA"
        ? "Guindy, Saidapet, T. Nagar, Adyar, Velachery, Anna Nagar, Tambaram, Koyambedu, irundhu, poganum, mazhai, illa, rupees"
        : "Indiranagar, Koramangala, Silk Board, Majestic, Whitefield, Jayanagar, Hebbal, inda, hogbeku, kelthidare, rupees";

    const form = new FormData();
    const baseMime = resolveBaseAudioMime(input.mimeType);
    const ext = baseMime.includes("mp4")
      ? "mp4"
      : baseMime.includes("ogg")
        ? "ogg"
        : baseMime.includes("wav")
          ? "wav"
          : "webm";
    const blob = new Blob([new Uint8Array(input.audioBuffer)], {
      type: input.mimeType || baseMime,
    });
    form.append("file", blob, `voice.${ext}`);
    form.append("model", "whisper-large-v3-turbo");
    form.append("response_format", "verbose_json");
    form.append("temperature", "0");
    form.append("prompt", shortHubPrompt);

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) return { text: null };
    const data = (await res.json()) as {
      text?: string;
      segments?: Array<{
        no_speech_prob?: number;
        avg_logprob?: number;
        compression_ratio?: number;
      }>;
    };
    const text = (data.text ?? "").trim();
    if (!text || isWhisperHallucination(text)) {
      return { text: null, lowConfidence: true };
    }

    const segments = data.segments ?? [];
    if (segments.length > 0) {
      const avgNoSpeech =
        segments.reduce((sum, s) => sum + (s.no_speech_prob ?? 0), 0) /
        segments.length;
      const maxCompression = Math.max(
        ...segments.map((s) => s.compression_ratio ?? 1)
      );
      const minLogProb = Math.min(...segments.map((s) => s.avg_logprob ?? 0));
      // Only discard genuine silence/looping; code-mixed Indian accents naturally score around -0.8 to -1.25.
      if (
        avgNoSpeech > 0.78 ||
        maxCompression > 2.4 ||
        (avgNoSpeech > 0.52 && minLogProb < -1.15) ||
        minLogProb < -1.4
      ) {
        return { text: null, lowConfidence: true };
      }
    }

    return { text };
  } catch {
    return { text: null };
  } finally {
    clearTimeout(timeout);
  }
}

async function transcribeViaGeminiAudio(
  apiKey: string,
  input: SpeechTranscriptionInput
): Promise<{ text: string | null; lowConfidence?: boolean }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const city = getCityConfig(input.cityCode);
    const hubNames = city.hubs.slice(0, 18).map((h) => h.name).join(", ");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const base64Audio = input.audioBuffer.toString("base64");
    const mimeType = resolveBaseAudioMime(input.mimeType);

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: [
                  `Transcribe this short Indian transit voice clip for ${city.cityName} (${input.cityCode}).`,
                  `Common transit stops: ${hubNames}.`,
                  "Preserve Tamil, Tanglish (Tamil words in Roman letters such as irundhu, poganum, illa, mazhai, evlo), Kannada/Kanglish, Hindi/Hinglish, and English stop names accurately.",
                  "If the audio contains only background noise or silence with no speech, reply with literally __SILENCE__.",
                  "Otherwise output ONLY the transcript text with no markdown or quotes.",
                ].join(" "),
              },
              {
                inlineData: {
                  mimeType,
                  data: base64Audio,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.0,
          maxOutputTokens: 200,
          thinkingConfig: { thinkingLevel: "minimal" },
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return { text: null };
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = (data.candidates?.[0]?.content?.parts?.[0]?.text ?? "")
      .replace(/^["'`]+|["'`]+$/g, "")
      .trim();
    if (!rawText || rawText.includes("__SILENCE__") || isWhisperHallucination(rawText)) {
      return { text: null, lowConfidence: true };
    }
    return { text: rawText };
  } catch {
    return { text: null };
  } finally {
    clearTimeout(timeout);
  }
}

export async function transcribeWithSpeechProvider(
  input: SpeechTranscriptionInput
): Promise<SpeechTranscriptionResult> {
  const env = getServerEnv();
  const providers = getAvailableSpeechProviders();
  let sawLowConfidence = false;
  let lastLowConfidenceProvider: SpeechProviderName = "groq_whisper";

  for (const provider of providers) {
    if (provider === "wispr_flow_api" && env.WISPR_FLOW_API_KEY) {
      const text = await transcribeViaWisprApi(env.WISPR_FLOW_API_KEY, input);
      if (text) {
        return {
          ok: true,
          transcript: text,
          provider: "wispr_flow_api",
          fallbackRequired: false,
        };
      }
    }

    if (provider === "groq_whisper" && env.GROQ_API_KEY) {
      const groqRes = await transcribeViaGroqWhisper(env.GROQ_API_KEY, input);
      if (groqRes.text) {
        return {
          ok: true,
          transcript: groqRes.text,
          provider: "groq_whisper",
          fallbackRequired: false,
        };
      }
      if (groqRes.lowConfidence) {
        // Record low confidence and continue to Gemini Multimodal Audio before giving up.
        sawLowConfidence = true;
        lastLowConfidenceProvider = "groq_whisper";
      }
    }

    if (provider === "gemini_audio" && env.GEMINI_API_KEY) {
      const geminiRes = await transcribeViaGeminiAudio(env.GEMINI_API_KEY, input);
      if (geminiRes.text) {
        return {
          ok: true,
          transcript: geminiRes.text,
          provider: "gemini_audio",
          fallbackRequired: false,
        };
      }
      if (geminiRes.lowConfidence) {
        sawLowConfidence = true;
        lastLowConfidenceProvider = "gemini_audio";
      }
    }
  }

  if (sawLowConfidence) {
    return {
      ok: false,
      transcript: "",
      provider: lastLowConfidenceProvider,
      fallbackRequired: false,
      reason: "low_asr_confidence",
    };
  }

  return {
    ok: false,
    transcript: "",
    provider: "web_speech",
    fallbackRequired: true,
    reason:
      "No server STT provider transcribed the audio; use browser Web Speech or hub picker fallback.",
  };
}
