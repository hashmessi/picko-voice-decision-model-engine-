# Phase 5: Core Voice Intake, Multilingual Parser & Tamil/Tanglish Voice-Back Repair - Context

**Gathered:** 2026-11-28
**Status:** Ready for execution

<domain>
## Phase Boundary

Fix all core live-tested functional failures without changing the Phase 6 visual shell yet: Wispr Flow Pro dictation capture, in-app `TAP TO SPEAK` mic recording + `SpeechProvider` fallback chain, `POST /api/parse` multilingual & single-destination intent parsing, bilingual Tamil + Tanglish route responses, and server-backed Gemini TTS fallback (`POST /api/tts`) when native OS voices are missing.

</domain>

<decisions>
## Implementation Decisions

### City & Dataset Scope
- **D-01:** Keep cities locked to `Chennai - MAA` and `Bengaluru - BLR` verified 30+ hubs and fare curves (do not fabricate Hyderabad routes).

### Voice Capture & Wispr Flow Pro Reliability
- **D-02:** Keep the Wispr Flow dictation input mounted at all times, recover focus cleanly on card/key interaction, and attach a window-level paste/dictation listener on Voice Intake so Wispr Flow Pro bursts/pastes are never lost even when focus moves.
- **D-03:** Upgrade `startClientAudioCapture` (`src/lib/speech/client.ts`) with Web Audio `AnalyserNode` live volume tracking and silence-after-speech auto-stop (VAD) so short commands stop cleanly without recording trailing silence, lower minimum blob gate (`400B`), and never launch a post-hoc `WebSpeechRecognition` session after `MediaRecorder` already finished.

### SpeechProvider & Parser Pipeline
- **D-04:** In `src/lib/speech/provider.ts`, never short-circuit `gemini_audio` when Groq Whisper returns low-confidence/empty/hallucination—always fall through to Gemini Multimodal Audio (`gemini-3-flash-preview` with minimal thinking) instead of `gemini-flash-latest` (which timed out >5s in live probing).
- **D-05:** In `src/lib/parser/parse-transcript.ts`, pass `preferredLang` into LLM parsing, switch Gemini parser fallback from `gemini-flash-latest` to `gemini-3-flash-preview`, add single-destination + Tanglish few-shot prompt rules, and add a deterministic recovery guard so single valid hub utterances (e.g. `"T. Nagar"`) never return `origin: <hub>, intent: "unsupported"`.

### Bilingual Tamil + Tanglish Output & Voice-Back TTS
- **D-06:** Deliver **bilingual Tamil + Tanglish** output (Tamil script primary + clear Tanglish/English secondary line) across route legs, summary, CTA, warnings, and voice scripts whenever Tamil/Tanglish is spoken or `ta` is selected.
- **D-07:** Add `POST /api/tts` backed by `gemini-2.5-flash-preview-tts` (converting 24kHz PCM `audio/L16` to playable `audio/wav` with in-memory LRU caching) as an automatic fallback in `src/lib/speech/tts.ts` whenever browser `window.speechSynthesis` lacks a native `ta-IN`/`kn-IN`/`hi-IN` voice or errors.

</decisions>

<canonical_refs>
## Canonical References

- `PRODUCT.md` — Product truth, city scope, bilingual Tamil + Tanglish requirement
- `.planning/REQUIREMENTS.md` — `FIX-01` through `FIX-05`
- `src/components/VoiceCanvasShell.tsx` — Live UI state, Wispr Flow surface, mic controls
- `src/lib/speech/client.ts` & `src/lib/speech/provider.ts` & `src/lib/speech/tts.ts` — Audio capture, STT provider chain, TTS
- `src/lib/parser/parse-transcript.ts` & `src/lib/parser/phonetic.ts` — Code-mixed parser & phonetic hub matcher
- `src/lib/routing/arbitrage.ts` & `src/components/DecisionCard.tsx` — Bilingual route generation & display

</canonical_refs>

<deferred>
## Deferred Ideas

- Full Duolingo/Rapido White & Green visual redesign, Splash + 3-card User Guide, and desktop 60/40 iPhone 18 Pro frame → **Phase 6**.
- Broader corpus fine-tuning and Playwright visual/mobile QA → **Phase 7**.

</deferred>
