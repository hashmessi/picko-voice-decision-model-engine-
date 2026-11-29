# Requirements: Picko (BhashaRoute)

**Defined:** 2026-11-26 (Updated 2026-11-28 for v1.5 Live-Test Repair & Comp-First Redesign)
**Core Value:** Turn 5 seconds of messy, self-correcting Indian speech into one crystal-clear, budget-and-time-aware hybrid commute decision with native voice-back.

## v1 Requirements (Complete)

Requirements for the 40-hour Scaler × Wispr Flow Hackathon MVP.

### Foundation & Wispr Flow Pro Pack

- [x] **CORE-01**: App serves as a Next.js App Router TypeScript PWA with zero-login entry and city selector (`Chennai - MAA`, `Bengaluru - BLR`).
- [x] **CORE-02**: Curated `city_fares.json` and corridor graph encode published Metro/Bus fare slabs, Auto/Rapido base + per-km curves, and 30+ verified transit hubs with exit gates and phonetic aliases per city.
- [x] **FLOW-01**: Downloadable `Wispr Flow India Transit Dictionary & Snippets Pack` (importable CSV/JSON for Wispr Flow Pro Personal Dictionary & Snippets) is bundled and accessible from a subtle info/setup sheet for Chennai & Bengaluru transit terms and voice triggers.

### Dual-Channel Voice Intake & Constraint Parser

- [x] **FLOW-02**: Screen 1 Transcript Card operates as an auto-focused Wispr Flow Pro Dictation Surface that detects pasted/injected dictation bursts and auto-submits after end-of-utterance pause (~750ms) without extra taps.
- [x] **FLOW-03**: Primary `TAP TO SPEAK` button captures 16kHz audio via `MediaRecorder` and routes through a `SpeechProvider` abstraction (`wispr_flow_api` if configured → `groq_whisper`/`gemini_audio` → `web_speech` fallback).
- [x] **PARSE-01**: `POST /api/parse` runs a `temp=0` parser-only LLM wrapped with triple-quote injection isolation and Zod validation to extract `{origin, destination, max_budget_inr, max_time_mins, constraints, reply_lang, intent}`.
- [x] **PARSE-02**: Parser accurately resolves mid-sentence self-corrections (`"₹60... illa ₹80 ok"` → `80`) and injects live GPS / city default when `origin` is omitted.
- [x] **PARSE-03**: Ambiguous or noisy transcripts never hallucinate a route; phonetic hub matcher returns top 2 large tap-to-confirm options or triggers `LOW_ASR_CONFIDENCE` retry prompt.

### Hybrid Arbitrage, Decision Card & Execution

- [x] **ROUTE-01**: `POST /api/route` synthesizes Direct Public Transit, Direct Auto/Rapido, and Hybrid Stitch (`Metro/Rail + Last-Mile Rapido/Auto`) candidates using deterministic scoring `Score = (ETA × 1.0) + (EstFare × 0.4) + (WalkMins × 2.5 if rain/elderly) + CrowdReportPenalty`.
- [x] **ROUTE-02**: Optional live Google Routes API (`TRANSIT` / `WALK` / `DRIVE`) augments corridor ETAs with an 1800ms timeout that seamlessly falls back to the deterministic corridor graph (`Est.` badge) with zero UI error.
- [x] **ROUTE-03**: Server strips any phone numbers or UPI IDs via regex before logging and enforces budget/time clamps (`>= ₹10`, `>= 5m`).
- [x] **VOICE-01**: Native TTS speaks the concise winning instruction script in `reply_lang` (`ta-IN`, `kn-IN`, `hi-IN`, `en-IN`) within 500ms of Decision Card render, with a 48px `Replay Audio` button.
- [x] **EXEC-01**: Primary 48px `#1e1e1e` CTA launches universal web-safe deep links (`Google Maps` / `Rapido` / `Uber` / `Metro WhatsApp QR`) and provides a 1-tap copyable regional-script Driver Landmark Card.

### Mobile Light Utility UI (v1 Baseline)

- [x] **UI-01**: Styling strictly enforces the LINE-inspired Light Utility Design System (`#f7f8f9` ground, `#ffffff` cards, `#1e1e1e` ink, `#07b53b` signal green, `#058a2d` accessible green, `#e6e8eb` hairline borders), zero emojis, zero dark gradients, and Lucide 2px icons.
- [x] **UI-02**: Screen 1 (Voice Canvas) renders top city/language bar, headline, white live-transcript + constraint-chip card (`4px` tags), and bottom-45% thumb-zone `TAP TO SPEAK` + `Report Street Delay (3s)` buttons.
- [x] **UI-03**: Screen 2 (Decision Card) renders compact constraint strip, `BEST MOVE` card (`36px` bold ETA/Fare, 2-leg vertical connector, savings mark, single `48px` `#1e1e1e` CTA), and `Cheapest` / `Fastest` swap cards with 150ms transition.
- [x] **UI-04**: Overlay 3 (Recovery & Clarification Bottom Sheet) handles ambiguous 2-choice landmark confirmation (`48px` buttons, spoken aloud) and amber traffic-noise retry banners.

### 30-Minute Street-Truth Moat & Hardening (v1 Baseline)

- [x] **REPORT-01**: Secondary `Report Street Delay (3s)` flow parses voice alerts (`waterlogging`, `bus_passed`, `auto_surge`, `traffic_jam`), geocodes/snaps to nearest hub, and persists to Supabase `street_reports` with `expires_at = now() + 30m`.
- [x] **REPORT-02**: `POST /api/route` queries active (`expires_at > now()`) reports within 1.5km, applies `CrowdReportPenalty` to affected corridors, and renders the `#fef3c7` / `#b45309` live warning badge on the Decision Card.
- [x] **QA-01**: Automated unit/integration tests verify Zod parser self-corrections, prompt-injection safety, hybrid arbitrage scoring, crowd-report route flipping, and Google Routes timeout fallback.
- [x] **QA-02**: Real-browser verification at `390x844` mobile viewport confirms zero horizontal overflow, `>= 48px` tap targets, and complete live demo flow (Query → Hybrid Card → 3s Street Report → Route Flip).

---

## v1.5 Live-Test Repair, Redesign & Model Fine-Tuning (Phases 5–7)

Added after live user testing uncovered Wispr Flow capture loss, false `"Tap Speak again"` fallback loops, English-only route/TTS locking, and generic UI design.

### Phase 5 — Core Voice Intake, Multilingual Parser & Tamil/Tanglish Voice-Back Repair

- [x] **FIX-01**: Wispr Flow Pro capture stays active across clicks/focus shifts (persistent dictation input, global paste/dictation burst recovery, and unobstructed dictation bar).
- [x] **FIX-02**: In-app `TAP TO SPEAK` mic capture uses real-time audio-level / silence VAD auto-stop, accepts short crisp commands (`>= 400B`), and never triggers a ghost `WebSpeechRecognition` loop after recording already stopped.
- [x] **FIX-03**: `SpeechProvider` falls through from Groq Whisper to `gemini_audio` (`gemini-3-flash-preview` with minimal thinking) whenever Whisper returns low-confidence/empty/hallucination—never aborting the chain early or using hanging `gemini-flash-latest`.
- [x] **FIX-04**: `POST /api/parse` respects `preferredLang`, detects Tanglish/Tamil/Kanglish/Hinglish accurately, and never misclassifies single-destination utterances (e.g. `"T. Nagar"`) as `origin` + `unsupported`.
- [x] **FIX-05**: Bilingual Tamil + Tanglish route output (leg labels, summaries, CTAs, warnings, voice scripts) + server-backed Gemini TTS (`/api/tts` using `gemini-2.5-flash-preview-tts` PCM→WAV) when browser `speechSynthesis` lacks native `ta-IN`/`kn-IN`/`hi-IN` voices.

### Phase 6 — Bold White/Green Indo-Utility Visual World, Comp-First Design & iPhone 18 Pro 60/40 Shell

- [x] **UIX-01**: Complete `impeccable` Comp-First visual exploration (3 generated north-star comps under `.impeccable/mocks/`, user approval, `DESIGN.md` documentation).
- [x] **UIX-02**: Replace generic UI fonts/slop with bold expressive geometric display + Indic typography and energetic Duolingo/Rapido White & Green visual system paired with traditional Indian kolam/mandala corner motifs and bespoke Metro/Bus/Auto illustrations.
- [x] **UIX-03**: Desktop `60%` Live Functioning App (curved Flutter-style iPhone 18 Pro frame with Dynamic Island + status bar) paired with `40%` Traditional Indian White/Green Picko overview, illustrations, and quotes panel; full-bleed mobile UX on `< 768px` viewports.
- [x] **UIX-04**: Multi-screen onboarding flow inside the live app on every fresh session: Traditional Indo Splash (`Picko` logo + motif + short quote + bold `Enter` button) → 3-card interactive Quick User Guide (`Skip` / `Start Speaking`) → Live Functioning Voice Intake / Decision / Street Report screens, with a top-bar `Guide` button to replay anytime.
- [x] **UIX-05**: Real-time audio-reactive concentric waveform visualizer during `Listening...` inside the phone frame matching the approved comp.

### Phase 7 — Model Fine-Tuning, Supabase Live Moat & Full End-to-End QA

- [x] **TUNE-01**: Tune multilingual STT prompts, phonetic alias coverage (`city_fares.json`, `phonetic.ts`, Wispr Dictionary CSV), and few-shot Tanglish/Tamil/Kanglish/Hinglish parser accuracy within `<= 2.5s` end-to-end latency.
- [x] **TUNE-02**: Verify live Supabase `street_reports` persistence, read/query, and cleanup against configured instance (with tuned timeout and zero silent failures).
- [x] **TUNE-03**: Full automated verification (`vitest`, `tsc`, `eslint`, `next build`), `impeccable` detector + finish reviewer audit, and live Playwright/browser verification across desktop `60/40` and `390x844` mobile screens including end-to-end voice/parse/route/TTS/report flows.

## v2 Requirements (Deferred)

- **SCALE-01**: Expand to Hyderabad (`HYD`) + 6 other Indian cities and 8 Indic languages.
- **SCALE-02**: Direct ONDC Mobility (Beckn protocol) in-app Metro QR & bike-taxi booking.
- **SCALE-03**: WhatsApp Voice-Note Bot distribution channel.
- **SCALE-04**: Native Wispr Flow Voice Interface API (`platform.wisprflow.ai` `/ws` streaming) when developer API credentials are provisioned.

## Out of Scope

| Feature | Reason |
|---------|--------|
| User accounts, login, or profiles | Destroys zero-friction street entry in emergencies/rain |
| Dark-mode UI & Unicode emojis | Violates outdoor Indian sunlight contrast & white/green design brief |
| Chat-bubble conversational UI | Picko is a single-card decision instrument, not a chatbot |
| Turn-by-turn live GPS navigation maps | Delegated to Google Maps universal deep links |
| Synthetic Hyderabad (`HYD`) routes without verified fare dataset | Locked to `MAA` + `BLR` verified hubs & curves (A1) |

---
*Last updated: 2026-11-28 after v1.5 enhancement phases planning*
