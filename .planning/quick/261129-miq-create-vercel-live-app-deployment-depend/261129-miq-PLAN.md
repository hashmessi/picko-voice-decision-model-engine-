---
phase: quick-261129-miq
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - package.json
  - package-lock.json
  - vercel.json
  - .vercelignore
  - next.config.ts
  - src/app/page.tsx
  - src/app/api/health/route.ts
  - src/app/api/parse/route.ts
  - src/app/api/speech/route.ts
  - src/app/api/tts/route.ts
  - src/app/api/route/route.ts
  - src/app/api/report/route.ts
  - scripts/check-vercel-deploy.mjs
  - VERCEL_DEPLOYMENT.md
  - tests/vercel-deploy.test.ts
autonomous: true
must_haves:
  truths:
    - "Vercel deployment configuration (vercel.json, .vercelignore, engines.node, next.config.ts) is complete and valid."
    - "Vercel CLI is installed as a project devDependency with deploy/check npm scripts."
    - "App Router page and API routes have explicit Node runtime, dynamic rendering, and serverless duration/payload limits safe for Vercel."
    - "GET /api/health returns 200 readiness status and capability flags without exposing secrets."
    - "npm test, npm run typecheck, npm run lint, npm run build, and npm run deploy:check all pass."
  artifacts:
    - vercel.json
    - .vercelignore
    - src/app/api/health/route.ts
    - scripts/check-vercel-deploy.mjs
    - VERCEL_DEPLOYMENT.md
    - tests/vercel-deploy.test.ts
---

# Quick Plan 261129-miq: Create Vercel Live App Deployment Dependencies

## Objective
Add all dependencies, runtime configurations, security/permissions headers, health endpoint, and preflight checks required to deploy and run Picko (BhashaRoute) live on Vercel.

## Tasks

### Task 1: Install Vercel CLI devDependency and configure `package.json`
- Add `"engines": { "node": ">=20.0.0" }`.
- Install `vercel` CLI via `npm install --save-dev vercel`.
- Add `"deploy:check"`, `"deploy:preview"`, and `"deploy:prod"` scripts.

### Task 2: Create `vercel.json`, `.vercelignore`, and update `next.config.ts`
- Create `vercel.json` pinned to `nextjs` framework and `bom1` (Mumbai) region, with `Permissions-Policy: microphone=(self), geolocation=(self)`, security headers, and `no-store` cache headers for dynamic API routes.
- Create `.vercelignore` excluding `.planning/`, `.impeccable/`, `tests/`, `.env*.local`, and non-runtime design docs.
- Update `next.config.ts` with `poweredByHeader: false` and `images: { unoptimized: true }`.

### Task 3: Harden Next.js runtime/SSR configs, add `/api/health`, preflight script, docs, and tests
- Set `export const dynamic = "force-dynamic";` in `src/app/page.tsx` so runtime env capabilities are not frozen at build time.
- Export `runtime = "nodejs"`, `dynamic = "force-dynamic"`, and explicit `maxDuration` in API routes (`parse`, `speech`, `tts`, `route`, `report`), and align `MAX_AUDIO_BYTES` in `speech` to `4 * 1024 * 1024` (within Vercel's 4.5MB serverless payload cap).
- Create `src/app/api/health/route.ts` returning non-secret deployment readiness and capability flags.
- Create `scripts/check-vercel-deploy.mjs` and `VERCEL_DEPLOYMENT.md`.
- Add `tests/vercel-deploy.test.ts` verifying `/api/health`, `vercel.json`, and `next.config.ts`/env contracts.
