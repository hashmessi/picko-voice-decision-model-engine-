---
phase: 03-hybrid-arbitrage-decision-card-execution
plan: 01
subsystem: routing
tags: [hybrid-arbitrage, google-routes, deterministic-scoring, api]
requires:
  - phase: 02-dual-channel-voice-intake-no-guess-parser
    provides: Resolved origin/destination hubs and constraints
provides:
  - Zod contracts for routing requests, legs, options, and active street penalties
  - 1800ms-bounded Google Routes v2 client with automatic deterministic fallback
  - Deterministic Hybrid Stitcher (Metro/Rail + Last-Mile Rapido/Auto) & scoring engine
  - POST /api/route Route Handler with PII stripping and >=Rs10 / >=5m clamps
affects: [phase-04-street-truth-moat]
key-files:
  created:
    - src/lib/routing/schema.ts
    - src/lib/routing/google-routes.ts
    - src/lib/routing/arbitrage.ts
    - src/app/api/route/route.ts
metrics:
  completed: 2026-11-27
---

# Phase 3 Plan 01: Hybrid Arbitrage Engine & `POST /api/route` Summary

Implemented deterministic multimodal route synthesis (`Hybrid Stitch`, `Direct Public Transit`, `Direct Auto/Rapido`) with optional 1800ms-bounded Google Routes API augmentation and automatic `Est.` fallback.

## Key Outcomes
- `src/lib/routing/arbitrage.ts`: Synthesizes 2-hop Metro/Rail + Last-Mile Rapido/Auto hybrid legs from `city_fares.json` corridors (and dynamic nearest-rail hub stitching for any pair), scores via `(ETA * 1.0) + (EstFare * 0.4) + (WalkMins * 2.5 if rain/elderly) + CrowdReportPenalty`, and generates localized voice scripts in `ta`/`kn`/`hi`/`en`.
- `src/lib/routing/google-routes.ts`: Queries `TRANSIT`, `DRIVE`, and `WALK` in parallel with an `1800ms` timeout, falling back to `deterministic_graph` (`isEstimate: true`) with zero UI errors.
- `src/app/api/route/route.ts`: Validates payloads with Zod, enforces `maxBudgetInr >= 10` and `maxTimeMins >= 5` clamps, and strips PII before dev logging.
