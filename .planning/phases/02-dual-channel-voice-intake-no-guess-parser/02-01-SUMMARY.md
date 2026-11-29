---
phase: 02-dual-channel-voice-intake-no-guess-parser
plan: 01
subsystem: parser
tags: [zod, phonetic-matching, prompt-injection, self-correction, api]
requires:
  - phase: 01-foundation-light-utility-system-wispr-flow-pack
    provides: city_fares.json hubs, corridors.ts, pii.ts, env.ts
provides:
  - Zod contracts for parse requests, LLM extraction, and no-guess responses
  - Indian-English/Indic phonetic hub matcher with top-2 ambiguity detection
  - temp=0 LLM + deterministic fallback parser with triple-quote injection isolation
  - POST /api/parse Route Handler
affects: [phase-03-hybrid-arbitrage, phase-04-street-truth-moat]
key-files:
  created:
    - src/lib/parser/schema.ts
    - src/lib/parser/phonetic.ts
    - src/lib/parser/parse-transcript.ts
    - src/app/api/parse/route.ts
metrics:
  completed: 2026-11-27
---

# Phase 2 Plan 01: No-Guess Parser & `POST /api/parse` Summary

Implemented the deterministic + `temp=0` LLM multilingual transit constraint parser and `POST /api/parse` endpoint with strict Zod schemas, triple-quote prompt-injection isolation, self-correction resolution, GPS/city default origin injection, and Indian phonetic hub ambiguity detection.

## Key Outcomes
- `src/lib/parser/schema.ts`: Enforces `ParseRequestSchema`, `LlmParsedIntentSchema`, and `ParseResponseSchema` (`resolved`, `ambiguous`, `missing_destination`, `low_asr_confidence`, `crowd_report`, `unsupported`).
- `src/lib/parser/phonetic.ts`: Normalizes Indic suffixes (`-la`, `-irundhu`, `-inda`, `-se`) and South-Indian phonetic equivalents (`th/t`, `dh/d`, `zh/l`, `oo/u`, `ee/i`), handles budget/destination self-corrections (`illa`/`alla`/`nahi`), and surfaces top-2 ambiguous candidates instead of guessing.
- `src/lib/parser/parse-transcript.ts` & `src/app/api/parse/route.ts`: Wraps transcripts in `"""..."""`, runs Groq/Gemini at `temperature: 0.0` (1200ms timeout + 1x retry) with deterministic fallback, strips PII before logging, auto-adds `low_walk` for `elderly`, and clamps budget `>= 10` and time `>= 5`.
