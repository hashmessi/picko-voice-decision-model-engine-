# Vercel Live App Deployment Guide — Picko (BhashaRoute)

## Included Deployment Dependencies & Files

- `package.json`: Pins `"engines": { "node": ">=20.0.0" }`, includes `vercel` CLI in `devDependencies`, and adds `deploy:check`, `deploy:preview`, and `deploy:prod` scripts.
- `vercel.json`: Sets `"framework": "nextjs"`, `"regions": ["bom1"]` (Mumbai for low-latency Chennai `MAA` / Bengaluru `BLR` responses), `Permissions-Policy: microphone=(self), geolocation=(self)`, security headers, and `no-store` caching on dynamic API routes.
- `.vercelignore`: Excludes `.env*.local`, `.planning/`, `.impeccable/`, `tests/`, and non-runtime design docs from deployment uploads.
- `next.config.ts`: Disables `X-Powered-By` header, sets `images: { unoptimized: true }` for static transit illustrations, and serves `/sw.js` with `no-cache`.
- `src/app/page.tsx` & `src/app/api/*`: Explicit `runtime = "nodejs"`, `dynamic = "force-dynamic"`, and `maxDuration` (`15s`–`25s`) so runtime Vercel env vars and upstream STT/TTS timeouts work cleanly.
- `src/app/api/health/route.ts`: Non-secret readiness check (`GET /api/health`).

## Environment Variables to Configure in Vercel

Add these in **Vercel Project Settings -> Environment Variables** (for **Production** and **Preview**):

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | Recommended (at least one of Groq/Gemini) | Whisper STT + fast Llama transcript parsing |
| `GEMINI_API_KEY` | Recommended (at least one of Groq/Gemini) | Gemini Multimodal Audio fallback, LLM parser fallback, and `/api/tts` Tamil/Indic WAV synthesis |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional (needed for persistent 30m street reports) | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-side Supabase write/delete access for `/api/report` |
| `GOOGLE_ROUTES_API_KEY` | Optional | Live transit/drive duration augmentation (falls back to deterministic `Est.` graph when unset) |
| `WISPR_FLOW_API_KEY` | Optional | Direct Wispr Flow transcription API (desktop/keyboard dictation works without it) |

If Supabase env vars are set, ensure [`supabase/migrations/001_street_reports.sql`](supabase/migrations/001_street_reports.sql) has been applied to your Supabase project.

## Deploy Commands

```bash
# 1. Verify config, build, tests, and local env summary
npm run deploy:check
npm test
npm run typecheck
npm run lint
npm run build

# 2. Authenticate & link project (first time)
npx vercel login
npx vercel link

# 3. Deploy preview or production
npm run deploy:preview
npm run deploy:prod
```

## Post-Deploy Verification

Check the live health endpoint after deployment:

```bash
curl https://<your-vercel-domain>/api/health
```

Verify `ok: true`, `region: "bom1"`, and expected `capabilities` flags, then test microphone access over HTTPS on desktop and mobile.
