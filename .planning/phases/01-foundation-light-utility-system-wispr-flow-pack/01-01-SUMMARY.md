---
phase: 01-foundation-light-utility-system-wispr-flow-pack
plan: 01
subsystem: foundation
tags: [nextjs, tailwind, pwa, supabase, security]
requires: []
provides:
  - Next.js 15 App Router TypeScript PWA scaffold
  - Light Utility design tokens (--bg-ground, --bg-card, --ink-primary, --ink-muted, --accent-signal, --accent-accessible)
  - Supabase street_reports migration (001_street_reports.sql) with 30-min TTL & RLS
  - Server-only env guard and PII regex stripper
affects: [phase-2, phase-3, phase-4]
tech-stack:
  added: [next@15.5.29, react@19, zod, lucide-react, @supabase/supabase-js, vitest, tailwindcss@4]
  patterns: [light-locked CSS tokens, server-only env boundary, PWA manifest + service worker]
key-files:
  created:
    - package.json
    - tsconfig.json
    - next.config.ts
    - src/app/globals.css
    - src/app/layout.tsx
    - src/app/manifest.ts
    - public/sw.js
    - src/lib/env.ts
    - src/lib/security/pii.ts
    - supabase/migrations/001_street_reports.sql
  modified: []
decisions:
  - Removed build-time Google Fonts network dependency in layout.tsx in favor of local/OS Indic-safe font stack so builds succeed deterministically offline.
  - Tightened --ink-muted to #666666 and --accent-accessible to #047826 to clear WCAG AA 4.5:1 on both #ffffff and #f7f8f9.
metrics:
  completed: "2026-11-27"
---

# Phase 1 Plan 01: Foundation, Light Utility Tokens & Schema Summary

Established the Next.js 15 App Router PWA scaffold, light-locked LINE-inspired Light Utility tokens, Supabase `street_reports` migration SQL, and server-only environment + PII stripping helpers.

## Deviations from Plan

- Replaced `next/font/google` in `src/app/layout.tsx` with local/OS Indic-safe font stacks because `fonts.googleapis.com` failed with `ECONNRESET` during `next build`.
- Adjusted `--ink-muted` (`#666666`) and `--accent-accessible` (`#047826`) in `src/app/globals.css` after live contrast audit flagged `#777777` (4.21–4.48:1) and `#058a2d` on `#f7f8f9` (4.22:1) below WCAG AA 4.5:1.

## Self-Check: PASSED
- `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited 0.
