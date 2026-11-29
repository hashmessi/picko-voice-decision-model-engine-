---
phase: 01-foundation-light-utility-system-wispr-flow-pack
plan: 02
subsystem: transit-data-and-wispr-pack
tags: [zod, transit-data, maa, blr, wispr-flow]
requires: []
provides:
  - 2-city transit dataset (32 MAA hubs, 32 BLR hubs) with exit gates and phonetic aliases
  - Zod schema validation and deterministic fare/corridor helpers
  - Wispr Flow Pro India Transit Dictionary (78 terms CSV) and Snippets (6 triggers JSON) API + static exports
affects: [phase-2, phase-3, phase-4]
tech-stack:
  added: []
  patterns: [zod-validated static config, deterministic distance slab & curve pricing]
key-files:
  created:
    - src/data/city_fares.json
    - src/lib/transit/schema.ts
    - src/lib/transit/corridors.ts
    - src/lib/wispr/transit-pack.ts
    - src/app/api/wispr-pack/route.ts
    - public/wispr-flow/picko-india-transit-dictionary.csv
    - public/wispr-flow/picko-india-transit-snippets.json
  modified: []
decisions:
  - Encoded 32 hubs each for Chennai (MAA) and Bengaluru (BLR) with CMRL/Namma Metro/MTC/BMTC slabs and Auto/Rapido curves.
metrics:
  completed: "2026-11-27"
---

# Phase 1 Plan 02: 2-City Transit Dataset & Wispr Flow Pack Summary

Built and validated `city_fares.json` covering 32 hubs each for Chennai (`MAA`) and Bengaluru (`BLR`), deterministic corridor/fare helpers, and the downloadable Wispr Flow Pro Dictionary & Snippets Pack (`/api/wispr-pack` + static assets).

## Self-Check: PASSED
- `npx vitest run` verified `MAA` (>=30 hubs), `BLR` (>=30 hubs), fare math, nearest hub lookup, and CSV/JSON pack exports.
