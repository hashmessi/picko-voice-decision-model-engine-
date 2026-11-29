---
phase: 04-30-minute-street-truth-moat-demo-hardening
plan: 01
subsystem: street-reports
tags: [supabase, ttl-30m, spatial-query, route-flip, api]
requires:
  - phase: 03-hybrid-arbitrage-decision-card-execution
    provides: Hybrid arbitrage scoring engine and POST /api/route
provides:
  - 3-second voice alert parser and hub/GPS location snapper
  - Supabase street_reports store with automatic bounded in-memory 30m TTL fallback
  - POST / GET / DELETE /api/report Route Handler
  - 1.5km spatial penalty querying inside POST /api/route triggering live route flips
affects: [demo-readiness]
key-files:
  created:
    - src/lib/reports/schema.ts
    - src/lib/reports/store.ts
    - src/app/api/report/route.ts
  modified:
    - src/lib/routing/arbitrage.ts
    - src/app/api/route/route.ts
metrics:
  completed: 2026-11-27
---

# Phase 4 Plan 01: 30-Minute Street-Truth Moat Backend Summary

Built the 3-second voice Street Report persistence pipeline and integrated live 1.5km spatial penalty lookup directly into `POST /api/route`.

## Key Outcomes
- `src/lib/reports/schema.ts` & `src/lib/reports/store.ts`: Parses voice alerts (`waterlogging`, `bus_passed`, `auto_surge`, `traffic_jam`), snaps to nearest hub or GPS, enforces 30-minute expiry (`expires_at = now() + 30m`), persists to Supabase `street_reports` when configured, and falls back seamlessly to a bounded in-memory TTL store.
- `src/app/api/report/route.ts`: Exposes `POST`, `GET`, and `DELETE` with PII-stripped logging and localized confirmation scripts (`ta`/`kn`/`hi`/`en`).
- `src/app/api/route/route.ts` & `src/lib/routing/arbitrage.ts`: Queries active reports within 1.5km of route corridor hubs and applies `CrowdReportPenalty`, visibly flipping `Best Move` away from disrupted corridors.
