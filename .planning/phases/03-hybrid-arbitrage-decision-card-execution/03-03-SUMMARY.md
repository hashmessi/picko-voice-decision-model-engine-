---
phase: 03-hybrid-arbitrage-decision-card-execution
plan: 03
subsystem: ui-decision-card
tags: [decision-card, light-utility-ui, tts-auto, swap-options, tests]
requires:
  - phase: 03-hybrid-arbitrage-decision-card-execution
    provides: POST /api/route, tts.ts, deeplinks.ts
provides:
  - Screen 2 DecisionCard implementing Light Utility visual contract
  - Seamless Screen 1 <-> Screen 2 orchestration in VoiceCanvasShell
  - Automated Phase 3 unit and integration test suite
affects: [phase-04-street-truth-moat]
key-files:
  created:
    - src/components/DecisionCard.tsx
    - tests/phase3.test.ts
  modified:
    - src/components/VoiceCanvasShell.tsx
metrics:
  completed: 2026-11-27
---

# Phase 3 Plan 03: Screen 2 Decision Card & Verification Summary

Built the LINE-inspired Light Utility Screen 2 (`DecisionCard`), wired `VoiceCanvasShell` to `POST /api/route` with auto-TTS voice-back and 1-tap execution, and verified the complete Phase 3 suite.

## Key Outcomes
- `src/components/DecisionCard.tsx`: Renders `BEST MOVE` (`36px` bold `tabular-nums` ETA & Fare, 2-leg vertical connector, `#047826` savings mark, `Est.` badge, single `48px` `#1e1e1e` CTA, Driver Landmark Card copy + Maps/Rapido/Uber/Metro QR links, `48px` `Replay Audio` + `< New Voice Query`, and 150ms `Cheapest`/`Fastest` swap cards).
- `src/components/VoiceCanvasShell.tsx`: Dispatches `POST /api/route` on destination resolution (from Wispr dictation, mic capture, examples, clarification buttons, or hub picker) and transitions into Screen 2.
- `tests/phase3.test.ts`: 5 tests verifying hybrid scoring, `CrowdReportPenalty`, 1800ms Google Routes timeout fallback, budget/time clamps & PII stripping, and deep links / TTS locales.
