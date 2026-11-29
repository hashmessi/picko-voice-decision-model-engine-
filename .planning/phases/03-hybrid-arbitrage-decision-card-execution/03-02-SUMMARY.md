---
phase: 03-hybrid-arbitrage-decision-card-execution
plan: 02
subsystem: execution-and-tts
tags: [web-speech-tts, deep-links, driver-landmark-card]
requires:
  - phase: 01-foundation-light-utility-system-wispr-flow-pack
    provides: Exit gate landmarks and regional hub names
provides:
  - Native Web Speech Synthesis TTS helper (ta-IN, kn-IN, hi-IN, en-IN)
  - Universal web-safe execution deep links (Google Maps, Uber, Rapido, Metro WhatsApp QR)
  - 1-tap copyable regional-script Driver Landmark Card builder
affects: [phase-03-decision-card, phase-04-e2e]
key-files:
  created:
    - src/lib/speech/tts.ts
    - src/lib/execution/deeplinks.ts
metrics:
  completed: 2026-11-27
---

# Phase 3 Plan 02: Native TTS Voice-Back & Universal Deep-Link Execution Summary

Built the localized browser TTS wrapper and universal execution deep-link + Driver Landmark Card generator.

## Key Outcomes
- `src/lib/speech/tts.ts`: Speaks route instructions in `ta-IN`/`kn-IN`/`hi-IN`/`en-IN`, cancels prior utterances cleanly, and safely no-ops when `speechSynthesis` is absent.
- `src/lib/execution/deeplinks.ts`: Generates pre-filled Google Maps `dir`, Uber mobile web, Rapido, and CMRL/Namma Metro WhatsApp QR URLs alongside localized Tamil/Kannada/Hindi/English Driver Landmark Cards.
