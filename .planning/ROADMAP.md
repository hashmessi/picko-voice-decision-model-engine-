# Roadmap: Picko (BhashaRoute)

## Overview

A 40-hour hackathon execution roadmap for **Picko** ("Voice In, Decision Out") at **Scaler × Wispr Flow ("India Runs on Voice")**. Phases 1–4 shipped the v1 vertical slice (`MAA`/`BLR` transit dataset, Wispr Flow Pack, `SpeechProvider`, Zod parser, hybrid arbitrage engine, and 30-min street-truth store). Phases 5–7 address live-testing findings: repairing end-to-end voice capture & Tamil/Tanglish output/TTS, executing a Comp-first Duolingo/Rapido + Traditional Indian White/Green 60/40 iPhone 18 Pro UI rebuild, and fine-tuning model accuracy & end-to-end verification.

## Phases

- [x] **Phase 1: Foundation, Light Utility System & Wispr Flow Pack** - Next.js PWA scaffold, LINE-inspired Light Utility tokens, Supabase schema, 2-city transit/fare data, and downloadable Wispr Flow Pro Dictionary & Snippets Pack.
- [x] **Phase 2: Dual-Channel Voice Intake & No-Guess Parser** - Screen 1 Voice Canvas with Wispr Flow Pro auto-submitting dictation surface + `SpeechProvider` audio fallback and `temp=0` Zod code-mixed parser.
- [x] **Phase 3: Hybrid Arbitrage Engine, Decision Card & Execution** - Deterministic Metro+Rapido stitcher, Google Routes augmentation with `Est.` fallback, Screen 2 Decision Card, native TTS voice-back, and deep links.
- [x] **Phase 4: 30-Minute Street-Truth Moat & Demo Hardening** - 3-second voice Street Report ingestion, live penalty route flipping, Recovery bottom sheet, automated test gate, and 390px E2E verification.
- [x] **Phase 5: Core Voice Intake, Multilingual Parser & Tamil/Tanglish Voice-Back Repair** - Fix Wispr Flow capture loss, remove false `"Tap Speak again"` fallback loops, repair Whisper->Gemini Audio chain + single-destination/Tanglish LLM parsing, and add bilingual Tamil + Tanglish route copy & server Gemini TTS fallback.
- [x] **Phase 6: Bold White/Green Indo-Utility Visual World, Comp-First Design & iPhone 18 Pro 60/40 Shell** - `impeccable` Comp-first exploration & approval (`Comp 3 — Bold Modular Grid + Kolam Halo`), bold `Lexend` + `Manrope` + Noto Indic typography, White/Green kolam/transit illustration showcase (`60%` live iPhone 18 Pro app / `40%` Picko guide), `DESIGN.md`, and in-app Splash -> 3-card Quick Guide -> Live Voice/Decision screens.
- [x] **Phase 7: Model Fine-Tuning, Supabase Live Moat & Full End-to-End QA** - Tune STT prompts, phonetic aliases, and few-shot multilingual parsing (`<= 2.5s`), verify live Supabase persistence, and pass `vitest` (`36/36`), `detect.mjs` (`[]`), `impeccable` Finish Reviewer (`disposition: ship`), and real-browser `60/40` & `390x844` E2E QA.

## Phase Details

### Phase 1–4 (Complete — v1 Baseline)
All 4 v1 phases completed 2026-11-27 (`30/30` unit/integration tests passing).

### Phase 5: Core Voice Intake, Multilingual Parser & Tamil/Tanglish Voice-Back Repair
**Goal**: Eliminate live-tested voice capture failures, false `"Tap Speak again"` fallback loops, and English-only locking so Wispr Flow Pro, built-in `TAP TO SPEAK`, Tamil/Tanglish parsing, and Tamil/Tanglish voice-back work reliably end-to-end.
**Depends on**: Phase 4
**Requirements**: FIX-01, FIX-02, FIX-03, FIX-04, FIX-05
**UI hint**: no
**Success Criteria** (what must be TRUE):
  1. Wispr Flow Pro dictation bursts and clipboard pastes are captured reliably anywhere on the Voice Intake canvas without losing text when focus shifts or while states update.
  2. Tapping `TAP TO SPEAK` captures voice with silence-aware auto-stop (VAD) and routes through `SpeechProvider` (`groq_whisper` -> `gemini_audio` via `gemini-3-flash-preview` minimal thinking) without aborting early on Whisper low-confidence or spawning a ghost `WebSpeechRecognition` session after stopping.
  3. Speaking single-destination (`"T. Nagar"`) or Tanglish/Tamil (`"Guindy-la irundhu T. Nagar poganum 80 rs"`) queries resolves accurately with `reply_lang: "ta"` and bilingual Tamil + Tanglish route instructions, leg labels, warnings, and CTAs.
  4. Voice-back speaks real Tamil/Kannada/Hindi audio via browser Web Speech when a native voice is present and seamlessly uses `POST /api/tts` (`gemini-2.5-flash-preview-tts` WAV) when the OS lacks that voice.
**Plans**: `05-01-PLAN.md`

### Phase 6: Bold White/Green Indo-Utility Visual World, Comp-First Design & iPhone 18 Pro 60/40 Shell
**Goal**: Replace generic typography and flat styling with a bold, planned Duolingo/Rapido-inspired White & Green visual world enriched with traditional Indian kolam/mandala accents and Indian transit illustrations—verified Comp-first and built into a desktop `60%` live iPhone 18 Pro shell / `40%` Picko showcase with Splash + 3-card User Guide + live Voice/Decision screens.
**Depends on**: Phase 5
**Requirements**: UIX-01, UIX-02, UIX-03, UIX-04, UIX-05
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. Three high-res visual comps under `.impeccable/mocks/` are presented and approved before UI code is rewritten, and `DESIGN.md` records the built design system.
  2. Desktop (`>= 1024px`) presents centered `picko` branding + `MAA`/`BLR` switcher, `60%` live functioning curved iPhone 18 Pro device frame on the left, and `40%` Traditional Indian White/Green Picko showcase (kolam corner motifs, Metro/Bus/Auto illustrations, How Picko Works, Everyday Access For All, Catchy Quotes) on the right.
  3. Fresh sessions inside the live app walk cleanly from **Splash Screen** (Picko logo + traditional Indo design + neat quote + `Enter`) → **3-card Quick User Guide** (`Skip` / `Start Speaking`, replayable anytime from top bar) → **Live Voice Intake** (with audio-reactive concentric green waveform) → **Decision Card** & **Street Delay Report**.
  4. Mobile viewports (`390x844`) render the live app full-bleed with zero horizontal overflow, bold readable typography, and `>= 48px` tap targets.
**Plans**: TBD (Comp approval -> `06-01-PLAN.md`)

### Phase 7: Model Fine-Tuning, Supabase Live Moat & Full End-to-End QA
**Goal**: Fine-tune multilingual speech/parser accuracy across messy Indian street speech, verify live Supabase `street_reports` read/write reliability, and pass full automated, visual (`impeccable` detector + finish reviewer), and real-browser end-to-end QA.
**Depends on**: Phase 6
**Requirements**: TUNE-01, TUNE-02, TUNE-03
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. Expanded phonetic aliases, Tanglish/Tamil/Kanglish/Hinglish few-shot prompt tuning, and Whisper multilingual prompts achieve high accuracy on messy real-world utterances under `<= 2.5s` end-to-end latency.
  2. Live Supabase `street_reports` insert, 1.5km query, route flip, and delete execute reliably against the configured project without silent timeouts.
  3. `vitest`, `tsc --noEmit`, `eslint`, `next build`, `impeccable` detector + finish reviewer, and real-browser E2E flows pass cleanly on desktop `60/40` and `390x844` mobile.
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation, Light Utility System & Wispr Flow Pack | 3/3 | Complete | 2026-11-27 |
| 2. Dual-Channel Voice Intake & No-Guess Parser | 3/3 | Complete | 2026-11-27 |
| 3. Hybrid Arbitrage Engine, Decision Card & Execution | 3/3 | Complete | 2026-11-27 |
| 4. 30-Minute Street-Truth Moat & Demo Hardening | 3/3 | Complete | 2026-11-27 |
| 5. Core Voice Intake, Multilingual Parser & Tamil/Tanglish Voice-Back Repair | 1/1 | Complete | 2026-11-28 |
| 6. Bold White/Green Indo-Utility Visual World, Comp-First Design & iPhone 18 Pro 60/40 Shell | 1/1 | Complete | 2026-11-28 |
| 7. Model Fine-Tuning, Supabase Live Moat & Full End-to-End QA | 1/1 | Complete | 2026-11-28 |
