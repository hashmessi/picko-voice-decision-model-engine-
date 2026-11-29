---
phase: quick-261129-miq
plan: 01
subsystem: deployment
tags: [vercel, nextjs, serverless, healthcheck, permissions-policy]
provides:
  - "Vercel CLI devDependency (`vercel` ^68.0.0) and deploy scripts in package.json"
  - "vercel.json (bom1 region, Permissions-Policy for mic/GPS, security & API cache headers)"
  - ".vercelignore excluding local env, tests, and planning artifacts"
  - "GET /api/health readiness endpoint and Node.js runtime/maxDuration route configs"
  - "scripts/check-vercel-deploy.mjs preflight checker and VERCEL_DEPLOYMENT.md runbook"
affects: [package.json, next.config.ts, src/app/page.tsx, src/app/api]
tech-stack:
  added: [vercel]
  patterns: [force-dynamic runtime env reading, bom1 serverless region, no-store API cache headers]
key-files:
  created:
    - vercel.json
    - .vercelignore
    - src/app/api/health/route.ts
    - scripts/check-vercel-deploy.mjs
    - VERCEL_DEPLOYMENT.md
    - tests/vercel-deploy.test.ts
  modified:
    - package.json
    - package-lock.json
    - next.config.ts
    - src/app/page.tsx
    - src/app/api/parse/route.ts
    - src/app/api/speech/route.ts
    - src/app/api/tts/route.ts
    - src/app/api/route/route.ts
    - src/app/api/report/route.ts
    - src/app/api/wispr-pack/route.ts
completed: 2026-11-29
---

# Quick Task 261129-miq Summary

Created Vercel live app deployment dependencies, serverless configuration, and preflight checks for Picko (BhashaRoute).

## Key Changes
- Added `"vercel": "^68.0.0"` to `devDependencies`, `"engines": { "node": ">=20.0.0" }`, and `deploy:check`, `deploy:preview`, `deploy:prod` scripts in `package.json`.
- Created `vercel.json` targeting `nextjs` in `bom1` (Mumbai) with `Permissions-Policy: microphone=(self), geolocation=(self)` and `no-store` API headers, plus `.vercelignore`.
- Updated `next.config.ts` (`poweredByHeader: false`, `images: { unoptimized: true }`).
- Marked `src/app/page.tsx` `dynamic = "force-dynamic"` so runtime Vercel env capability flags are evaluated per request, added Node runtime + `maxDuration` exports across API routes, aligned `MAX_AUDIO_BYTES` in `/api/speech` to `4 * 1024 * 1024` (within Vercel's 4.5MB serverless request cap), and added `GET /api/health`.
- Added `scripts/check-vercel-deploy.mjs`, `VERCEL_DEPLOYMENT.md`, and `tests/vercel-deploy.test.ts`.

## Verification
- `npm run deploy:check` -> passed
- `npm run typecheck` -> passed
- `npm run lint` -> passed
- `npm test` -> `9/9` test files, `46/46` tests passed
- `npm run build` -> passed (`/` and all 7 `/api/*` routes built cleanly)
