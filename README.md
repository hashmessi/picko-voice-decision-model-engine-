<p align="center">
  <img src="docs/assets/picko-hero-banner.svg" alt="Picko (BhashaRoute) — Voice In, Decision Out" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Scaler%20%C3%97%20Wispr%20Flow-Track%2005%3A%20Everyday%20Access-047826?style=for-the-badge" alt="Scaler x Wispr Flow Track 05" />
  <img src="https://img.shields.io/badge/Next.js-15.5%20App%20Router-0F2417?style=for-the-badge&logo=nextdotjs" alt="Next.js 15.5" />
  <img src="https://img.shields.io/badge/Cities-Chennai%20(MAA)%20%7C%20Bengaluru%20(BLR)-07B53B?style=for-the-badge" alt="Chennai and Bengaluru" />
  <img src="https://img.shields.io/badge/Vitest-46%2F46%20Passing-047826?style=for-the-badge" alt="46/46 Tests Passing" />
</p>

> **TL;DR for Judges & Developers:** Speak 5 seconds of messy, self-correcting Tamil/Tanglish, Kannada/Kanglish, Hindi/Hinglish, or English (*"Guindy-la irundhu T. Nagar poganum, mazhai, Rs 60 illa Rs 80 ok"*) via **Wispr Flow Pro** or one mic tap. Picko strips PII, isolates prompt injections, extracts constraints into strict Zod JSON, and deterministically stitches **Metro/Rail/Bus + Last-Mile Rapido/Auto** into **one Best Move** with native voice-back, one-tap execution links, and a **30-minute crowdsourced street-truth layer**.

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Problem](#2-problem)
3. [Solution](#3-solution)
4. [Key Features](#4-key-features)
5. [Architecture](#5-architecture)
6. [Tech Stack](#6-tech-stack)
7. [AI Architecture](#7-ai-architecture)
8. [Database](#8-database)
9. [API & Integrations](#9-api--integrations)
10. [Local Setup](#10-local-setup)
11. [Environment Variables](#11-environment-variables)
12. [Deployment](#12-deployment)
13. [Testing](#13-testing)
14. [Known Limitations](#14-known-limitations)
15. [Future Improvements](#15-future-improvements)

---

## 1. Product Overview

**Picko (BhashaRoute)** is a zero-login, mobile-first progressive web app (PWA) built for the **Scaler × Wispr Flow ("India Runs on Voice")** hackathon under **Track 05: Everyday Access**.

- **Desktop Presentation (`>= 1024px`):** A 60/40 sunlit white-and-emerald **Comp 3 — Bold Modular Grid + Kolam Halo** layout (`Picko` header + `MAA | BLR` city switcher), framing the live interactive mobile app inside an **iPhone 18 Pro** shell on the left (`60%`) beside an illustrated transit guide on the right (`40%`).
- **Mobile Runtime (`390x844`+):** Full-bleed responsive PWA with `>= 48px` outdoor tap targets, `Splash -> 3-Card Quick Guide -> Voice Intake -> Decision Card -> Street Delay Report` flow, and an installable offline app shell (`public/sw.js`).
- **Grounded Coverage:** Strictly scoped to **64 verified transit hubs and 37 corridor edges** across **Chennai (`MAA`: 32 hubs, 19 corridors)** and **Bengaluru (`BLR`: 32 hubs, 18 corridors)** in [`src/data/city_fares.json`](src/data/city_fares.json).

---

## 2. Problem

Daily Indian urban commuters outdoors—often one-handed in rain, traffic noise, or harsh sunlight—face a four-way breakdown in existing transit tools:

1. **4 Apps, 12 Taps:** Deciding whether to take Metro + Rapido vs. Direct Auto vs. Bus requires juggling Google Maps, Metro QR apps, bus guides, and ride-hailing apps manually.
2. **English-Only Typing Friction:** Standard search bars fail when commuters think and speak in code-mixed **Tanglish, Kanglish, or Hinglish** (*"Silk Board hathra waterlogging ide, auto avru 150 kelthidare"*).
3. **Self-Correction & Noise Failures:** Spoken queries frequently revise budget or stops mid-sentence (*"Rs 60 illa Rs 80 ok"*) or omit the origin stop (*"T. Nagar"*). Chatbots either hallucinate stops or trap users in multi-turn back-and-forth.
4. **Blindness to Ephemeral Street Reality:** Static routing graphs miss 20–30 minute street events—localized waterlogging, sudden auto surges, or a bus that just left.

---

## 3. Solution

Picko flips the interaction model from **searching across apps** to **Voice In, Decision Out**:

- **Dual-Channel Voice Intake:** Captures both **Wispr Flow Pro** desktop/keyboard dictation bursts (backed by a downloadable Chennai & Bengaluru Transit Dictionary CSV + Snippets JSON Pack) and in-app **MediaRecorder** audio with silence-aware auto-stop (VAD).
- **No-Guess Safety:** LLMs never invent fares, routes, or ETAs. They extract structured JSON constraints only; ambiguous or noisy stops trigger a **1-tap phonetic `ClarificationSheet`** instead of guessing.
- **Deterministic Hybrid Arbitrage:** Combines local Metro/Suburban Rail/Bus fare slabs with Auto/Rapido fare curves (`src/data/city_fares.json`) and active 1.5 km street-truth hazards to output **one Best Move** plus `Cheapest` and `Fastest` alternatives.
- **Mother-Tongue Execution:** Speaks instructions back in Tamil (`ta-IN`), Kannada (`kn-IN`), Hindi (`hi-IN`), or Indian English (`en-IN`), displays a **Driver Landmark Card** in local script, and launches **Google Maps, Uber, Rapido, or CMRL/Namma Metro WhatsApp QR** in one tap.

---

## 4. Key Features

| Capability | Implementation Details | Source |
| :--- | :--- | :--- |
| **Wispr Flow Pro Pack** | Downloadable headerless 2-column CSV dictionary (`<= 950` rows of hubs, brand terms & code-mix cues) + JSON snippets (`picko guindy`, `picko silkboard`, etc.) | [`src/lib/wispr/transit-pack.ts`](src/lib/wispr/transit-pack.ts), [`src/app/api/wispr-pack/route.ts`](src/app/api/wispr-pack/route.ts) |
| **Resilient Speech Chain** | `wispr_flow_api` (optional) → `groq_whisper` (`whisper-large-v3-turbo`) → `gemini_audio` (`gemini-3-flash-preview`) → browser `web_speech`, with Whisper hallucination/silence filtering | [`src/lib/speech/provider.ts`](src/lib/speech/provider.ts), [`src/lib/speech/client.ts`](src/lib/speech/client.ts) |
| **Mid-Sentence Self-Correction & Single-Stop Parsing** | Resolves final spoken values (*"Rs 60... illa Rs 80 ok"* → `80`) and maps single-place queries (*"T. Nagar"*) to `destination` using GPS/selected/city-default origin | [`src/lib/parser/parse-transcript.ts`](src/lib/parser/parse-transcript.ts), [`src/lib/parser/phonetic.ts`](src/lib/parser/phonetic.ts) |
| **Hybrid Route Stitching & Scoring** | Scores `Hybrid (Metro/Rail + Rapido/Auto)`, `Direct Transit (Metro/Rail/Bus)`, and `Direct Ride (Rapido/Auto)` with rain/low-walk, budget/time overrun, and street-hazard penalties | [`src/lib/routing/arbitrage.ts`](src/lib/routing/arbitrage.ts), [`src/lib/transit/corridors.ts`](src/lib/transit/corridors.ts) |
| **Bilingual Voice-Back + Gemini WAV Fallback** | Uses native browser `SpeechSynthesis` when OS Indic voices exist; falls back seamlessly to server-side `gemini-2.5-flash-preview-tts` PCM16→WAV synthesis with a 40-entry LRU cache | [`src/lib/speech/tts.ts`](src/lib/speech/tts.ts), [`src/app/api/tts/route.ts`](src/app/api/tts/route.ts), [`src/lib/speech/wav.ts`](src/lib/speech/wav.ts) |
| **30-Minute Street-Truth Moat** | 3-second voice/tap hazard alerts (`waterlogging`, `bus_passed`, `auto_surge`, `traffic_jam`) stored in Supabase with 30-min TTL + Realtime subscription + in-memory fallback | [`src/app/api/report/route.ts`](src/app/api/report/route.ts), [`src/lib/reports/store.ts`](src/lib/reports/store.ts) |
| **Security & Zero-PII Guard** | Regex-redacts Indian phone numbers, UPI handles (`@ybl`, `@okicici`, etc.), and emails before logging; strips prompt-injection patterns and fences transcripts in `"""TRANSCRIPT"""` | [`src/lib/security/pii.ts`](src/lib/security/pii.ts), [`src/lib/parser/parse-transcript.ts`](src/lib/parser/parse-transcript.ts) |

---

## 5. Architecture

<p align="center">
  <img src="docs/assets/picko-system-architecture.svg" alt="Picko Full-Stack System Architecture" width="100%" />
</p>

### End-to-End Request Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Commuter (MAA / BLR)
    participant UI as VoiceCanvasShell (PWA / iPhone Frame)
    participant Speech as /api/speech (Node.js)
    participant Parse as /api/parse (Zod + PII Fence)
    participant Route as /api/route (Arbitrage Engine)
    participant DB as Supabase street_reports (30m TTL)
    participant TTS as Web Speech / /api/tts (WAV)

    User->>UI: Dictate via Wispr Flow Pro OR Tap Speak (<= 9s VAD)
    alt Audio Blob Captured
        UI->>Speech: POST multipart audio (<= 4MB)
        Speech-->>UI: Transcript (Wispr -> Groq Whisper -> Gemini Audio)
    end
    UI->>Parse: POST { cityCode, transcript, gps, preferredLang }
    Parse-->>UI: exact (originHub, destHub, clamps) OR ambiguous candidates
    alt Exact Destination Resolved
        UI->>Route: POST { originHubId, destinationHubId, constraints, activeReports }
        par Live Augmentation & Spatial Hazards
            Route->>DB: Query active reports within 1.5 km
            DB-->>Route: Active waterlogging / surge / jam penalties
        end
        Route-->>UI: Best Move + Cheapest + Fastest + Driver Card + Deep Links
        UI->>TTS: Speak route in ta / kn / hi / en
    end
```

---

## 6. Tech Stack

| Layer | Technology | Role in Repository |
| :--- | :--- | :--- |
| **Framework & UI** | **Next.js `^15.5.0`** (App Router), **React `^19.0.0`**, **TypeScript `^5.7.3`** | Full-stack SSR/dynamic UI (`src/app/page.tsx`) and Node.js API Route Handlers (`src/app/api/*`) |
| **Styling & Design System** | **Tailwind CSS v4** (`@tailwindcss/postcss`), `lucide-react`, Google Fonts (`Lexend`, `Manrope`, `Noto Sans Tamil/Kannada/Devanagari`) | Sunlit White & Emerald Kolam tokens, 60/40 desktop shell, `390x844` mobile layout |
| **Validation & Contracts** | **Zod `^3.24.2`** | Request/response schemas for env, parser, routing, street reports, and `city_fares.json` |
| **Speech & LLM Inference** | **Groq REST API** (`whisper-large-v3-turbo`, `qwen/qwen3.8-27b`), **Google Gemini REST API** (`gemini-3-flash-preview`, `gemini-2.5-flash-preview-tts`), **Wispr Flow** | Dual-channel STT, deterministic JSON intent extraction, and server Indic TTS WAV fallback |
| **Database & Realtime** | **Supabase** (`@supabase/supabase-js ^2.49.1`, PostgreSQL + RLS + Realtime) | Persistent 30-minute expiring `street_reports` table with 2800 ms timeout & in-memory fallback |
| **Routing Augmentation** | **Google Routes API v2** (optional, `1800ms` abort) + Deterministic Corridor Graph | Optional live `TRANSIT`/`DRIVE`/`WALK` duration overlay on deterministic `Est.` graph |
| **Testing & Tooling** | **Vitest `^3.0.7`**, **ESLint 9** (`eslint-config-next`), **Vercel CLI `^68.0.0`** | 9 test files (46 tests), strict `tsc --noEmit`, and `bom1` Vercel deployment pipeline |

---

## 7. AI Architecture

<p align="center">
  <img src="docs/assets/picko-ai-pipeline.svg" alt="Picko AI Voice Intake and Deterministic Arbitrage Pipeline" width="100%" />
</p>

### Design Decisions That Prevent Hallucinations & Latency Spikes

1. **Strict Separation of LLM Parsing vs. Deterministic Computation:**
   - LLMs (`qwen/qwen3.8-27b` on Groq with `2200ms` timeout; `gemini-3-flash-preview` with `thinkingLevel: "minimal"` and `2600ms` timeout; both at `temperature: 0.0`) **only** extract `origin`, `destination`, `max_budget_inr`, `max_time_mins`, `constraints`, `reply_lang`, and `intent`.
   - If both external LLM APIs time out or keys are absent, `parseDeterministicTranscript()` immediately extracts budgets, Indic number words (`எண்பது`, `ಎಂಬತ್ತು`, `अस्सी`), time clamps, constraints (`rain`, `low_walk`, `elderly`, `luggage`, `no_surge`), and origin/destination clauses offline.
2. **Phonetic Indian Transit Normalization (`src/lib/parser/phonetic.ts`):**
   - Applies ASR phonetic rewrites (`"tea nagar"` → `"t nagar"`, `"side pet"` → `"saidapet"`, `"kindly"` → `"guindy"`, `"kora mangala"` → `"koramangala"`) and strips agglutinative suffixes (`-la`, `-ku`, `-kku`, `-irundhu`, `-inda`, `-se`, `-mein`) before scoring hubs.
   - Returns `exact`, `ambiguous` (triggers 1-tap `ClarificationSheet`), or `none` (`missing_destination`).
3. **Deterministic Arbitrage Scoring (`src/lib/routing/arbitrage.ts`):**
   ```text
   score = totalMinutes * 1.0
         + totalFareInr * 0.4
         + (isRaining || isLowWalk ? walkMinutes * 2.5 : 0)
         + crowdPenalty               // from 1.5km active street_reports (scaled by severity & mode)
         + budgetOverrunPenalty       // (totalFareInr - maxBudgetInr) * 1.5
         + timeOverrunPenalty         // (totalMinutes - maxTimeMins) * 1.5
   ```
   The lowest-scoring option becomes **Best Move**, alongside dedicated **Cheapest** and **Fastest** slots and `savingsVsDirectAutoInr`.

---

## 8. Database

Picko uses **Supabase PostgreSQL** (`supabase/migrations/001_street_reports.sql`) strictly for ephemeral, anonymous **30-minute street-truth hazards**—zero user accounts or PII tables exist.

```mermaid
erDiagram
    STREET_REPORTS {
        uuid id PK "gen_random_uuid()"
        text city_code "CHECK IN ('MAA', 'BLR')"
        street_event_type event_type "waterlogging | bus_passed | auto_surge | traffic_jam"
        text location_text "2..160 chars (PII stripped)"
        text hub_id "Resolved transit hub id"
        double precision lat "-90..90"
        double precision lng "-180..180"
        street_severity severity "low | medium | high"
        timestamptz created_at "DEFAULT now()"
        timestamptz expires_at "DEFAULT now() + 30 min (max 45m)"
    }
```

- **Indexes:** `idx_street_reports_active (city_code, expires_at DESC)` and `idx_street_reports_geo (city_code, lat, lng)`.
- **Row-Level Security (RLS):** Public `SELECT` restricted to `expires_at > now()`; anonymous `INSERT` restricted to `city_code IN ('MAA', 'BLR')` and `expires_at <= now() + interval '35 minutes'`.
- **Realtime & Cleanup:** Added to `supabase_realtime` publication with `cleanup_expired_street_reports()` PL/pgSQL function.
- **Zero-Crash Fallback:** `src/lib/reports/store.ts` enforces a `2800ms` timeout on Supabase queries and transparently falls back to a bounded in-memory 30-minute TTL store (`storageSource: "memory_fallback"`, max 200 entries) whenever Supabase env vars are unset or unreachable.

---

## 9. API & Integrations

All Route Handlers run on `runtime = "nodejs"` with `dynamic = "force-dynamic"` and explicit `maxDuration` bounds.

| Endpoint | Methods | Max Duration / Limits | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Dynamic, `no-store` | Returns `{ ok, service, environment, region, capabilities }` without exposing secrets |
| `/api/speech` | `POST` | `25s`, `4 MB` max `multipart/form-data` audio | Transcribes audio via `wispr_flow_api` → `groq_whisper` → `gemini_audio` with hallucination guard |
| `/api/parse` | `POST` | `25s` | Sanitizes transcript, parses constraints (`Groq` → `Gemini` → deterministic), resolves hubs |
| `/api/route` | `POST` | `15s` | Synthesizes & scores 3 route candidates, querying 1.5 km street reports & optional Google Routes |
| `/api/report` | `GET`, `POST`, `DELETE` | `15s` | Lists, creates (30m TTL + localized audio confirmation script), and deletes street reports |
| `/api/tts` | `POST` | `25s`, `480` char limit | Synthesizes Indic/English WAV via `gemini-2.5-flash-preview-tts` (`Kore`/`Aoede`) with 40-entry LRU cache |
| `/api/wispr-pack` | `GET` | `public, max-age=3600` | Exports Wispr Flow Pack as `?format=csv` (dictionary), `?format=json` (snippets), or `?format=bundle` |

### External Integrations & One-Tap Execution Deep Links
- **Google Routes API v2** (`routes.googleapis.com/directions/v2:computeRoutes`): Optional `TRANSIT`/`DRIVE`/`WALK` duration lookup with `1800ms` abort; falls back automatically to `dataSource: "deterministic_graph"` (`isEstimate: true`).
- **Deep-Link Package (`src/lib/execution/deeplinks.ts`):** Generates ready-to-launch URLs for **Google Maps Directions**, **Uber Universal Link**, **Rapido Web**, and **CMRL (`+91 83000 86000`) / Namma Metro (`+91 81055 56677`) WhatsApp QR** ticketing.

---

## 10. Local Setup

### Prerequisites
- **Node.js `>= 20.0.0`** (tested on `v24.14.1`) and **npm**

### Install & Run

```bash
# 1. Clone the repository and enter the project directory
git clone <your-repo-url>
cd Voice-First_Multimodal-Dec-Engi

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local and add GROQ_API_KEY and/or GEMINI_API_KEY (and optional Supabase keys)

# 4. (Optional) Apply Supabase schema in your Supabase SQL Editor
# Run contents of: supabase/migrations/001_street_reports.sql

# 5. Start the development server
npm run dev
```

Open `http://localhost:3000` (desktop shows the 60/40 iPhone 18 Pro + showcase shell; resize to `390x844` or open on mobile for the full-bleed PWA view).

---

## 11. Environment Variables

Defined and validated via Zod in [`src/lib/env.ts`](src/lib/env.ts) (template in [`.env.example`](.env.example)):

| Variable | Scope | Required? | Behavior When Unset |
| :--- | :--- | :--- | :--- |
| `GROQ_API_KEY` | Server | Recommended | Skips `groq_whisper` & `qwen/qwen3.8-27b`; falls back to Gemini or deterministic parser |
| `GEMINI_API_KEY` | Server | Recommended | Skips `gemini_audio`, `gemini-3-flash-preview` parser & `/api/tts` (`503`); Web Speech handles voice-back |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Server | Optional | Accepts full URL or project ref slug; when unset, street reports use 30m in-memory store |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Server | Optional | Disables client/anon Supabase access; falls back cleanly to in-memory store |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Optional | Server `/api/report` uses anon key if set, or in-memory store if unconfigured |
| `GOOGLE_ROUTES_API_KEY` | Server | Optional | Automatically uses deterministic `Est.` corridor durations (`dataSource: "deterministic_graph"`) |
| `WISPR_FLOW_API_KEY` | Server | Optional | Skips server Wispr API call; Wispr Flow Pro desktop/keyboard dictation + Whisper/Gemini still work |

---

## 12. Deployment

Picko is pre-configured for **Vercel** in [`vercel.json`](vercel.json), [`.vercelignore`](.vercelignore), [`next.config.ts`](next.config.ts), and [`VERCEL_DEPLOYMENT.md`](VERCEL_DEPLOYMENT.md):

- **Region & Headers:** Pinned to **Mumbai (`bom1`)** for low latency in Chennai & Bengaluru, with `Permissions-Policy: microphone=(self), geolocation=(self)` so browser voice capture and GPS work over HTTPS.
- **Dynamic Runtime Capabilities:** `src/app/page.tsx` exports `dynamic = "force-dynamic"` so Vercel runtime environment flags are evaluated per request rather than frozen at build time.
- **Audio Payload Limit:** `/api/speech` enforces `4 MB` (`4 * 1024 * 1024` bytes) to stay safely under Vercel Serverless Functions' `4.5 MB` request body limit.

```bash
# Run preflight check (verifies Node engine, vercel.json, assets, and env capabilities)
npm run deploy:check

# Authenticate, link, and deploy to Vercel
npx vercel login
npx vercel link
npm run deploy:prod

# Smoke-check live deployment
curl https://<your-vercel-domain>/api/health
```

---

## 13. Testing

All automated checks run offline with deterministic mocks/fallbacks via **Vitest**, **TypeScript**, **ESLint**, and **Next.js production build**:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm test            # vitest run (9 test files, 46 tests)
npm run build       # next build
```

| Test Suite | Coverage |
| :--- | :--- |
| [`tests/phase1.test.ts`](tests/phase1.test.ts) | Dataset schema (`MAA`/`BLR` hubs & corridors), fare slabs/curves, and Wispr Flow CSV/JSON pack exports |
| [`tests/phase2.test.ts`](tests/phase2.test.ts) | Speech provider fallback chain, prompt-injection fencing, self-correction parsing, and phonetic clarification |
| [`tests/phase3.test.ts`](tests/phase3.test.ts) | Hybrid Metro+Rapido stitching, Google Routes `Est.` fallback, scoring, and deep-link generation |
| [`tests/phase4.test.ts`](tests/phase4.test.ts) | 30-min street-truth report ingestion, PII stripping, 1.5 km hazard route flipping, and report deletion |
| [`tests/phase5.test.ts`](tests/phase5.test.ts) | Whisper low-confidence -> Gemini Audio fallback, single-destination Tanglish resolution, bilingual Tamil/Tanglish TTS |
| [`tests/phase7.test.ts`](tests/phase7.test.ts) | ASR phonetic rewrites (`"tea nagar"`, `"side pet"`, `"kindly"`) and real-speech robustness |
| [`tests/ai-eval.test.ts`](tests/ai-eval.test.ts) | 7-category AI evaluation matrix (normal, difficult, ambiguous, adversarial, empty, long, unexpected) |
| [`tests/qa-ruthless.test.ts`](tests/qa-ruthless.test.ts) | Failure boundaries: unreachable Supabase `memory_fallback`, slow Google Routes abort (`> 1800ms`), oversized/empty audio |
| [`tests/vercel-deploy.test.ts`](tests/vercel-deploy.test.ts) | `/api/health` secret-free payload, `vercel.json` `bom1` & `Permissions-Policy`, `.vercelignore` exclusions |

---

## 14. Known Limitations

- **City & Corridor Scope:** Verified data covers **Chennai (`MAA`)** and **Bengaluru (`BLR`)** only (`32` hubs each); queries for other cities return an unsupported/clarification prompt rather than fabricating stops.
- **Live External APIs vs. Fallbacks:** Without `GOOGLE_ROUTES_API_KEY`, ETAs and fares come from the deterministic corridor graph (`Est.`). Without `WISPR_FLOW_API_KEY`, Wispr Flow works via desktop/keyboard dictation and the downloadable Pack, while in-app mic audio routes through Groq Whisper / Gemini Audio.
- **Transient Upstream TTS Latency:** Server-side `POST /api/tts` (`gemini-2.5-flash-preview-tts`) has a `15s` timeout and can experience transient upstream `502` responses; client TTS automatically falls back to browser `SpeechSynthesis` when available.
- **Serverless In-Memory State:** If Supabase env vars are omitted on Vercel, `street_reports` fall back to per-instance in-memory storage, which is not shared across cold-started serverless instances.
- **Serverless Audio Cap:** `/api/speech` caps uploads at `4 MB` (`4 * 1024 * 1024` bytes) to fit Vercel's `4.5 MB` serverless payload limit (client recording auto-stops at `9s`).
- **Browser E2E Not in `npm test`:** `npm test` covers unit, integration, AI-eval, and route-handler boundaries; headless browser / mobile mic E2E verification is manual or external.

---

## 15. Future Improvements

- **Multi-City Transit Graph Expansion:** Add verified hub/gate datasets and fare curves for Hyderabad, Mumbai, and Delhi NCR using the existing `CityFaresDatasetSchema` contract.
- **Automated Playwright E2E Suite:** Add CI-runnable Playwright checks covering `390x844` mobile & `60/40` desktop flows, Splash/Guide skip/replay, and mocked MediaRecorder + TTS states.
- **Live GTFS / Metro Headway & Scheduled Cleanup:** Integrate real-time CMRL/Namma Metro train headways and schedule periodic `cleanup_expired_street_reports()` execution via Supabase `pg_cron`.
- **Confidence-Weighted Street Reports:** Add commuter upvote/confirm actions on active 30-minute hazards to decay false reports faster without requiring user accounts.
