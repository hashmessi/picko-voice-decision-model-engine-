---
phase: 02-dual-channel-voice-intake-no-guess-parser
plan: 03
subsystem: ui-voice-intake
tags: [wispr-flow, dictation-surface, constraint-chips, clarification, tests]
requires:
  - phase: 02-dual-channel-voice-intake-no-guess-parser
    provides: POST /api/parse, POST /api/speech, SpeechProvider client
provides:
  - Auto-submitting Wispr Flow Pro Dictation Surface in Screen 1 Transcript Card
  - Live /api/parse wiring with AbortController race protection and 4px constraint chips
  - Inline 2-option phonetic clarification buttons and LOW_ASR_CONFIDENCE retry banner
  - Automated Phase 2 unit and route integration test suite
affects: [phase-03-decision-card, phase-04-street-truth-moat]
key-files:
  modified:
    - src/app/page.tsx
    - src/components/VoiceCanvasShell.tsx
  created:
    - tests/phase2.test.ts
metrics:
  completed: 2026-11-27
---

# Phase 2 Plan 03: Screen 1 Dictation Surface, Live Chips & Verification Summary

Upgraded Screen 1 (`VoiceCanvasShell`) with the auto-submitting Wispr Flow Pro Dictation Surface, `SpeechProvider` 16kHz audio capture, `/api/parse` integration, GPS origin snap, and no-guess 2-option phonetic clarification UI.

## Key Outcomes
- `src/app/page.tsx` & `src/components/VoiceCanvasShell.tsx`: Added `#picko-wispr-dictation` inside the white Transcript Card with paste/burst detection and 750ms end-of-utterance auto-submit, wired `TAP TO SPEAK` through `SpeechProvider` (`MediaRecorder` -> `/api/speech` -> `web_speech` fallback), and rendered 4px constraint tags, 2-option 48px clarification buttons, and amber `LOW_ASR_CONFIDENCE` retry banners.
- `tests/phase2.test.ts`: Added 6 integration/unit tests covering self-corrections, GPS origin injection, elderly/clamp rules, prompt-injection & PII stripping, phonetic ambiguity / low-confidence noise, `SpeechProvider` ordering, and `temp=0` triple-quote LLM calls.
