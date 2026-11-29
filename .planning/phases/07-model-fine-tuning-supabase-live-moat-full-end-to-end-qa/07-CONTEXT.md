# Phase 7: Model Fine-Tuning, Supabase Live Moat & Full End-to-End QA - Context

**Gathered:** 2026-11-28
**Status:** Context Locked

<domain>
## Phase Boundary

Fine-tune multilingual ASR + LLM prompt engineering and phonetic alias coverage for messy Tanglish/Tamil/Kanglish/Hinglish speech, verify live Supabase `street_reports` persistence under real network bounds, and run complete automated + `impeccable` finish review + real-browser E2E verification across desktop 60/40 and `390x844` mobile viewports.

</domain>

<decisions>
## Implementation Decisions

- **D-01 (Model & Phonetic Fine-Tuning):** Expand `city_fares.json`, `picko-india-transit-dictionary.csv`, `phonetic.ts`, and few-shot parser prompts from common live-speech phonetic misspellings (e.g. Whisper's Tamil/Tanglish transliterations of Chennai & Bengaluru hubs) while keeping total parse + route decision latency `<= 2.5s`.
- **D-02 (Supabase Live Verification):** Verify live `POST /api/report` -> `GET /api/report` -> `POST /api/route` route flip -> `DELETE /api/report` round-trip against the configured Supabase `street_reports` table and tune timeout bounds cleanly.
- **D-03 (Full Quality Gate):** Pass `npx vitest run`, `npm run typecheck`, `npm run lint`, `npm run build`, `impeccable` `detect.mjs` + fresh `impeccable-finish-reviewer` + `DESIGN.md` documentation, and live browser screenshot/interaction verification on desktop and `390x844` mobile.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/REQUIREMENTS.md` — `TUNE-01` through `TUNE-03`
- `src/data/city_fares.json`, `src/lib/parser/phonetic.ts`, `src/lib/parser/parse-transcript.ts`, `src/lib/speech/provider.ts`
- `src/lib/reports/store.ts` & `supabase/migrations/001_street_reports.sql`

</canonical_refs>
