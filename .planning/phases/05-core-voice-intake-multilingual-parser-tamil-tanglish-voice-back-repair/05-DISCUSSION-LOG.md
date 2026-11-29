# Phase 5: Discussion Log

**Date:** 2026-11-28
**Mode:** Brutal Product Engine + GSD Discuss Phase + Impeccable Init

## Live-Test Evidence & Root Causes Discovered
1. **Wispr Flow Capture Loss:** `VoiceCanvasShell.tsx` only auto-focused `<textarea id="picko-wispr-dictation">` once on mount and unmounted it during `isListening || isTranscribing`.
2. **`"Tap Speak again"` Loop:** `client.ts` rejected `<2000B` audio blobs; `VoiceCanvasShell.tsx` ran `startWebSpeechFallback()` after `MediaRecorder` stopped; `provider.ts` exited early on Groq `low_asr_confidence` without trying `gemini_audio`; `gemini-flash-latest` aborted past 5000ms.
3. **English-Only Response & Single-Dest Failure:** Live Groq probe (`qwen/qwen3.8-27b`) returned `{"origin":"T. Nagar","destination":null,"intent":"unsupported"}` for `"T. Nagar"`; `preferredLang` was omitted from LLM prompts; `arbitrage.ts` hardcoded English leg labels/CTAs/warnings; `tts.ts` lacked a server audio fallback when Windows/mobile browsers lack `ta-IN` voices.

## Decisions Confirmed with User (ask_question round)
- **Cities Scope:** Keep `MAA` + `BLR` deep (verified 30+ hubs, no synthetic HYD).
- **Tamil/Tanglish Output & Voice-Back:** Bilingual Tamil + Tanglish text + server Gemini TTS fallback when browser lacks native `ta-IN` voice.
- **Onboarding Cadence (for Phase 6):** Splash + 3-card Quick Guide on every fresh session with instant Skip/Enter + top-bar Guide replay.
- **Visual Build Path (for Phase 6):** Comp-first (`buildPath: "comp"`).
