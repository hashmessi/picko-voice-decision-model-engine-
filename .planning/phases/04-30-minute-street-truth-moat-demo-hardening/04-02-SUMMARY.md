---
phase: 04-30-minute-street-truth-moat-demo-hardening
plan: 02
subsystem: ui-recovery-and-moat
tags: [clarification-sheet, bottom-sheet, tts, route-flip-ui]
requires:
  - phase: 04-30-minute-street-truth-moat-demo-hardening
    provides: POST /api/report, live 1.5km route flipping
provides:
  - Overlay 3 ClarificationSheet (2-option spoken 48px confirmation + amber traffic-noise retry)
  - Screen 2 DecisionCard 3s Street Report trigger with live route-flip refresh
  - End-to-end /api/report persistence and Undo delete from UI
affects: [demo-readiness]
key-files:
  created:
    - src/components/ClarificationSheet.tsx
  modified:
    - src/components/DecisionCard.tsx
    - src/components/VoiceCanvasShell.tsx
metrics:
  completed: 2026-11-27
---

# Phase 4 Plan 02: Overlay 3 & Live Route-Flip UI Summary

Implemented Overlay 3 (`ClarificationSheet`) and connected `Report Street Delay (3s)` end-to-end across both Screen 1 and Screen 2.

## Key Outcomes
- `src/components/ClarificationSheet.tsx`: Light Utility focus-trapped bottom sheet rendering two spoken `48px` phonetic confirmation buttons when ambiguous, or an amber `#fef3c7`/`#b45309` retry banner with `Speak Destination Again` + 1-tap hub chips under traffic noise.
- `src/components/DecisionCard.tsx` & `src/components/VoiceCanvasShell.tsx`: Persists voice/tapped street delays via `POST /api/report`, speaks localized 30-min confirmation, supports `Undo` (`DELETE /api/report`), and immediately re-scores Screen 2 when a report is submitted from the Decision Card.
