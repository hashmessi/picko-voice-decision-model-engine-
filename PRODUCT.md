# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Daily urban commuters in Chennai (`MAA`) and Bengaluru (`BLR`), including gig/office commuters, students, elders, and riders switching between Metro, Suburban Rail, Bus, Auto, and Rapido bike-taxis—often outdoors, one-handed, under rain or street noise, speaking code-mixed Tamil/Tanglish, Kannada/Kanglish, Hindi/Hinglish, or English.

## Product Purpose

Picko ("Voice In, Decision Out") turns 5 seconds of messy, self-correcting street speech into one clear, budget- and time-aware hybrid commute decision (such as CMRL/Namma Metro + Last-Mile Rapido), spoken back in the commuter's native language with one-tap execution and a live 30-minute crowdsourced street-truth layer.

## Positioning

Unlike map clones or multi-turn chatbots that require 4 apps and 12 taps in English, Picko is a zero-login, voice-first hybrid transit decision instrument built around Indian exit gates, hyper-local fare curves, mid-sentence self-correction parsing, and crowdsourced street hazards.

## Operating Context

- Evaluated and demonstrated on desktop web (showing the live mobile application inside an iPhone 18 Pro frame alongside a showcase explaining how Picko works for Indian commuters) and used directly on mobile browsers/PWA (`390x844`+).
- Supports dual voice intake: Wispr Flow Pro dictation (desktop/mobile keyboard & bubble injection + downloadable Chennai/Bengaluru Transit Dictionary & Snippets Pack) and built-in microphone capture (`MediaRecorder` -> `SpeechProvider` -> Web Speech).
- Fresh sessions open through an intentional welcome splash (Picko brand, traditional Indian motif, short quote, Enter) and a 3-card Quick Guide (always skippable and replayable from the top bar) before entering live Voice Intake, Decision Card, Clarification, and Street Delay Reporting screens.

## Capabilities and Constraints

- **Active Cities:** Scoped strictly to verified datasets for Chennai (`MAA`) and Bengaluru (`BLR`) with 30+ hubs, Metro/Bus fare slabs, and Auto/Rapido fare curves (`src/data/city_fares.json`). No fabricated cities or synthetic route endpoints.
- **Voice & Parser Reliability:** Must capture both Wispr Flow Pro bursts and in-app microphone audio cleanly, avoid false retry loops (`"Tap Speak again"`), handle single-destination utterances (`"T. Nagar"`), and resolve mid-sentence self-corrections deterministically with prompt-injection isolation (`"""TRANSCRIPT"""`) and PII stripping.
- **Bilingual Tamil & Tanglish Output + Audio Fallback:** When Tamil or Tanglish is spoken (or Tamil mode is active), route summaries, instructions, and UI guidance appear in bilingual Tamil + Tanglish and play spoken audio via native Web Speech (`ta-IN`/`kn-IN`/`hi-IN`) backed by server-side Gemini TTS when local device voices are unavailable.
- **Latency & Fallbacks:** Target `<= 2.5s` parse + route decision; automatic deterministic graph fallback (`Est.`) if Google Routes API is unconfigured or exceeds 1800ms; bounded in-memory 30-minute street report fallback if Supabase is unreachable.

## Brand Commitments

- **Name & Tagline:** `Picko` — *Voice-First Indian Transit Decider* ("Voice In, Decision Out").
- **Color & Tone:** Crisp white and energetic green palette (high-energy utility clarity inspired by Duolingo / Rapido) paired with traditional Indian geometric corner motifs (kolam/mandala) and clean Indian transit illustrations (Metro, city bus, auto-rickshaw, motorbike taxi).
- **Zero-Login Entry:** No authentication wall before voice intake.

## Evidence on Hand

- Verified Chennai (`MAA`) and Bengaluru (`BLR`) dataset (`src/data/city_fares.json`), Wispr Flow India Transit Dictionary CSV (`public/wispr-flow/picko-india-transit-dictionary.csv`), and Snippets JSON (`public/wispr-flow/picko-india-transit-snippets.json`).
- User-provided visual reference layout (`60%` live iPhone 18 Pro functioning app / `40%` traditional Indian white/green Picko showcase cards).
- Working API keys configured locally for Groq (`qwen/qwen3.8-27b`, `whisper-large-v3-turbo`), Gemini (`gemini-2.5-flash`, `gemini-2.5-flash-preview-tts`), and Supabase. `GOOGLE_ROUTES_API_KEY` and `WISPR_FLOW_API_KEY` are currently empty, so live demo paths rely on deterministic `Est.` graph routing and Wispr Flow Pro desktop/keyboard + `SpeechProvider`.

## Product Principles

1. **One Decision, Zero Clutter:** Surface one authoritative Best Move plus Cheapest/Fastest alternatives—never multi-turn chat bubbles.
2. **No-Guess Safety:** Never hallucinate a destination on noisy or ambiguous speech; offer 1-tap phonetic hub confirmation.
3. **Mother-Tongue First:** Respond and speak back in the commuter's spoken Tamil/Tanglish, Kannada/Kanglish, Hindi/Hinglish, or English—never trap regional queries in English-only output.
4. **Sunlit Outdoor Legibility:** Maintain crisp white-and-green contrast, bold readable type, and `>= 48px` tap targets.

## Accessibility & Inclusion

- Minimum `48px` touch targets across primary and recovery actions on mobile viewports (`390x844`+).
- Keyboard-accessible focus states, `aria-live` status updates for listening/transcribing/routing states, and non-voice 1-tap hub fallback when mic permissions are blocked.
