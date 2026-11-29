---
phase: 02-dual-channel-voice-intake-no-guess-parser
plan: 02
subsystem: speech
tags: [mediarecorder, speech-provider, wispr-flow, groq-whisper, gemini-audio, web-speech]
requires:
  - phase: 01-foundation-light-utility-system-wispr-flow-pack
    provides: env.ts, pii.ts, city_fares.json
provides:
  - Server SpeechProvider priority chain (wispr_flow_api -> groq_whisper -> gemini_audio -> web_speech)
  - POST /api/speech multipart audio Route Handler
  - Client 16kHz MediaRecorder audio capture and upload helper
affects: [phase-04-street-truth-moat]
key-files:
  created:
    - src/lib/speech/provider.ts
    - src/app/api/speech/route.ts
    - src/lib/speech/client.ts
metrics:
  completed: 2026-11-27
---

# Phase 2 Plan 02: `SpeechProvider` Abstraction & `POST /api/speech` Summary

Built the server and client `SpeechProvider` pipeline supporting `wispr_flow_api`, `groq_whisper`, `gemini_audio`, and automatic `web_speech` fallback signaling.

## Key Outcomes
- `src/lib/speech/provider.ts`: Orders active server providers strictly (`wispr_flow_api` → `groq_whisper` → `gemini_audio` → `web_speech`) with 4500ms timeouts and structured `fallbackRequired` signaling when no keys are configured.
- `src/app/api/speech/route.ts`: Validates `multipart/form-data` audio uploads (`1B`–`8MB`), logs only PII-stripped transcripts, and never returns unhandled 500s or leaks server keys.
- `src/lib/speech/client.ts`: Captures 16kHz mono audio via `MediaRecorder` with an 8s safety guard and typed mic error handling (`mic_unavailable`, `mic_blocked`).
