import type { CityCode } from "@/lib/transit/schema";
import type { SpeechTranscriptionResult } from "./provider";

export type ClientAudioErrorCode =
  | "mic_unavailable"
  | "mic_blocked"
  | "empty_audio"
  | "network_error";

export interface CaptureMetrics {
  durationMs: number;
  peakLevel: number;
  hadSpeech: boolean;
}

export interface ActiveAudioCapture {
  stop: () => Promise<Blob>;
  cancel: () => void;
  getMetrics: () => CaptureMetrics;
}

export interface StartCaptureOptions {
  onAutoStop?: (blob: Blob, metrics: CaptureMetrics) => void;
  onAudioLevel?: (level: number) => void;
  maxDurationMs?: number;
  silenceStopMs?: number;
}

export function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

export function canUseMediaRecorder(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export async function startClientAudioCapture(
  onAutoStopOrOpts?:
    | ((blob: Blob, metrics: CaptureMetrics) => void)
    | StartCaptureOptions,
  legacyMaxDurationMs = 9000
): Promise<ActiveAudioCapture> {
  if (!canUseMediaRecorder()) {
    throw new Error("mic_unavailable");
  }

  const options: StartCaptureOptions =
    typeof onAutoStopOrOpts === "function"
      ? { onAutoStop: onAutoStopOrOpts, maxDurationMs: legacyMaxDurationMs }
      : (onAutoStopOrOpts ?? {});

  const maxDurationMs = options.maxDurationMs ?? 9000;
  const silenceStopMs = options.silenceStopMs ?? 1350;

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      throw new Error("mic_blocked");
    }
    throw new Error("mic_unavailable");
  }

  const mimeType = pickSupportedAudioMimeType();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  const startedAt = Date.now();
  let finished = false;
  let stopResolver: ((blob: Blob) => void) | null = null;
  let peakLevel = 0;
  let hadSpeech = false;
  let speechFrames = 0;
  let lastVoiceAt = Date.now();

  let audioCtx: AudioContext | null = null;
  let levelTimer: number | null = null;

  const stopMeter = () => {
    if (levelTimer !== null) {
      window.clearInterval(levelTimer);
      levelTimer = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    options.onAudioLevel?.(0);
  };

  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtxCtor) {
      audioCtx = new AudioCtxCtor();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.fftSize);

      levelTimer = window.setInterval(() => {
        if (recorder.state !== "recording") return;
        analyser.getByteTimeDomainData(buffer);
        let sumSq = 0;
        for (let i = 0; i < buffer.length; i += 1) {
          const centered = (buffer[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / buffer.length);
        const normalized = Math.min(1, rms * 4.2);
        if (normalized > peakLevel) peakLevel = normalized;
        options.onAudioLevel?.(normalized);

        const now = Date.now();
        if (rms >= 0.015) {
          speechFrames += 1;
          lastVoiceAt = now;
          if (speechFrames >= 2) {
            hadSpeech = true;
          }
        } else if (
          hadSpeech &&
          now - startedAt >= 1200 &&
          now - lastVoiceAt >= silenceStopMs &&
          recorder.state === "recording"
        ) {
          recorder.stop();
        }
      }, 80);
    }
  } catch {
    // Web Audio metering is optional; MediaRecorder continues cleanly without it.
  }

  const cleanupTracks = () => {
    stopMeter();
    for (const track of stream.getTracks()) {
      track.stop();
    }
  };

  const buildMetrics = (): CaptureMetrics => ({
    durationMs: Date.now() - startedAt,
    peakLevel: Number(peakLevel.toFixed(3)),
    hadSpeech: hadSpeech || peakLevel >= 0.06,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const maxTimer = window.setTimeout(() => {
    if (recorder.state === "recording") {
      recorder.stop();
    }
  }, maxDurationMs);

  recorder.onstop = () => {
    window.clearTimeout(maxTimer);
    cleanupTracks();
    const blob = new Blob(chunks, {
      type: recorder.mimeType || mimeType || "audio/webm",
    });
    const metrics = buildMetrics();
    if (stopResolver) {
      stopResolver(blob);
      stopResolver = null;
    } else if (!finished && options.onAutoStop) {
      options.onAutoStop(blob, metrics);
    }
    finished = true;
  };

  recorder.start(200);

  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        if (recorder.state === "inactive") {
          cleanupTracks();
          resolve(
            new Blob(chunks, {
              type: recorder.mimeType || mimeType || "audio/webm",
            })
          );
          return;
        }
        stopResolver = resolve;
        recorder.stop();
      }),
    cancel: () => {
      finished = true;
      window.clearTimeout(maxTimer);
      stopResolver = null;
      if (recorder.state !== "inactive") {
        recorder.stop();
      } else {
        cleanupTracks();
      }
    },
    getMetrics: buildMetrics,
  };
}

export async function uploadSpeechAudio(
  audioBlob: Blob,
  cityCode: CityCode,
  langHint?: string
): Promise<SpeechTranscriptionResult> {
  if (!audioBlob || audioBlob.size < 400) {
    return {
      ok: false,
      transcript: "",
      provider: "web_speech",
      fallbackRequired: true,
      reason: "empty_audio",
    };
  }

  const form = new FormData();
  const ext = audioBlob.type.includes("mp4")
    ? "mp4"
    : audioBlob.type.includes("ogg")
      ? "ogg"
      : "webm";
  form.append("audio", audioBlob, `capture.${ext}`);
  form.append("cityCode", cityCode);
  if (langHint) form.append("langHint", langHint);

  try {
    const res = await fetch("/api/speech", {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      return {
        ok: false,
        transcript: "",
        provider: "web_speech",
        fallbackRequired: true,
        reason: `http_${res.status}`,
      };
    }
    return (await res.json()) as SpeechTranscriptionResult;
  } catch {
    return {
      ok: false,
      transcript: "",
      provider: "web_speech",
      fallbackRequired: true,
      reason: "network_error",
    };
  }
}
