import type { ReplyLang } from "@/lib/transit/schema";

const BCP47_MAP: Record<ReplyLang, string> = {
  ta: "ta-IN",
  kn: "kn-IN",
  hi: "hi-IN",
  en: "en-IN",
};

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeAbort: AbortController | null = null;
let playbackSeq = 0;

export function toSpeechLocale(lang: ReplyLang): string {
  return BCP47_MAP[lang] ?? "en-IN";
}

function cleanupServerAudio(): void {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // Ignore cleanup errors on unmounted media elements.
    }
    activeAudio = null;
  }
  if (activeObjectUrl && typeof URL !== "undefined") {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

export function stopRouteSpeech(): void {
  playbackSeq += 1;
  cleanupServerAudio();
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors on restricted mobile browsers.
  }
}

async function resolveVoicesWithShortWait(
  synth: SpeechSynthesis
): Promise<SpeechSynthesisVoice[]> {
  const immediate = synth.getVoices?.() ?? [];
  if (immediate.length > 0) return immediate;

  return new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", finish);
      resolve(synth.getVoices?.() ?? []);
    };
    synth.addEventListener?.("voiceschanged", finish);
    window.setTimeout(finish, 140);
  });
}

function findMatchingVoice(
  voices: SpeechSynthesisVoice[],
  lang: ReplyLang
): SpeechSynthesisVoice | null {
  const locale = toSpeechLocale(lang).toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase().startsWith(locale));
  if (exact) return exact;
  const base = voices.find((v) =>
    v.lang.toLowerCase().startsWith(lang.toLowerCase())
  );
  return base ?? null;
}

function speakViaWebSpeech(
  script: string,
  lang: ReplyLang,
  voice: SpeechSynthesisVoice | null,
  onSpeakingChange?: (speaking: boolean) => void,
  onFallbackNeeded?: () => void
): boolean {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance === "undefined"
  ) {
    onSpeakingChange?.(false);
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = toSpeechLocale(lang);
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => onSpeakingChange?.(true);
    utterance.onend = () => onSpeakingChange?.(false);
    utterance.onerror = () => {
      onSpeakingChange?.(false);
      onFallbackNeeded?.();
    };

    synth.speak(utterance);
    return true;
  } catch {
    onSpeakingChange?.(false);
    return false;
  }
}

async function speakViaServerGeminiTts(
  script: string,
  lang: ReplyLang,
  seq: number,
  onSpeakingChange?: (speaking: boolean) => void
): Promise<boolean> {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    onSpeakingChange?.(false);
    return false;
  }

  cleanupServerAudio();
  const controller = new AbortController();
  activeAbort = controller;

  try {
    onSpeakingChange?.(true);
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({ text: script.slice(0, 480), lang }),
    });
    if (!res.ok || seq !== playbackSeq) {
      if (seq === playbackSeq) onSpeakingChange?.(false);
      return false;
    }

    const blob = await res.blob();
    if (seq !== playbackSeq || blob.size < 100) {
      if (seq === playbackSeq) onSpeakingChange?.(false);
      return false;
    }

    const url = URL.createObjectURL(blob);
    activeObjectUrl = url;
    const audio = new Audio(url);
    activeAudio = audio;

    audio.onended = () => {
      if (seq === playbackSeq) {
        onSpeakingChange?.(false);
        cleanupServerAudio();
      }
    };
    audio.onerror = () => {
      if (seq === playbackSeq) {
        onSpeakingChange?.(false);
        cleanupServerAudio();
      }
    };

    await audio.play();
    return true;
  } catch {
    if (seq === playbackSeq) {
      onSpeakingChange?.(false);
      cleanupServerAudio();
    }
    return false;
  }
}

export function speakRouteInstruction(
  script: string,
  lang: ReplyLang,
  onSpeakingChange?: (speaking: boolean) => void
): boolean {
  if (typeof window === "undefined" || !script.trim()) {
    onSpeakingChange?.(false);
    return false;
  }

  const seq = ++playbackSeq;
  cleanupServerAudio();

  const hasWebSpeech =
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined";

  void (async () => {
    if (hasWebSpeech) {
      const synth = window.speechSynthesis;
      const voices = await resolveVoicesWithShortWait(synth);
      if (seq !== playbackSeq) return;

      const matchingVoice = findMatchingVoice(voices, lang);
      // Native Indic voice available OR English voice -> use instant browser Web Speech first.
      if (matchingVoice || lang === "en") {
        const started = speakViaWebSpeech(
          script,
          lang,
          matchingVoice,
          onSpeakingChange,
          () => {
            if (seq === playbackSeq && lang !== "en") {
              void speakViaServerGeminiTts(script, lang, seq, onSpeakingChange);
            }
          }
        );
        if (started) return;
      }
    }

    // No native ta-IN / kn-IN / hi-IN voice installed (common on Windows/desktop) -> use Gemini WAV TTS!
    const playedServer = await speakViaServerGeminiTts(
      script,
      lang,
      seq,
      onSpeakingChange
    );
    if (!playedServer && seq === playbackSeq && hasWebSpeech) {
      speakViaWebSpeech(script, lang, null, onSpeakingChange);
    }
  })();

  return true;
}
