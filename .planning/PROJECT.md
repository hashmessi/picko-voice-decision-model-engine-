# Picko (BhashaRoute)

## What This Is

Picko ("Voice In, Decision Out") is a mobile-first, pan-India, voice-first multimodal commute decision engine built for the **Scaler × Wispr Flow ("India Runs on Voice")** 40-hour hackathon (Track 05: Everyday Access). It converts 5 seconds of noisy, code-mixed Indian street speech (Tanglish, Kanglish, Hinglish, or English) into **one executable hybrid transit move** (e.g., Metro + Last-Mile Rapido), spoken back in the commuter's mother tongue with one-tap execution and a live 30-minute crowdsourced street-truth moat.

## Core Value

Turn 5 seconds of messy, self-correcting Indian speech into **one crystal-clear, budget-and-time-aware hybrid commute decision** with native voice-back—eliminating the 4-app, 12-tap English struggle on Indian streets.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] **Wispr Flow Pro Dual-Channel Integration**: Native Wispr Flow Pro auto-submitting dictation surface (Android Flow Bubble / iOS Flow Keyboard / Desktop Flow Bar) + downloadable Chennai/Bengaluru Transit Dictionary & Snippets Pack, paired with an in-app `SpeechProvider` audio fallback (Groq Whisper / Gemini Audio + Web Speech backup).
- [ ] **No-Guess Code-Mixed Constraint Parser**: Parser-only `temp=0` LLM + Zod pipeline that strips fillers, resolves mid-sentence self-corrections (`₹60 → ₹80`), detects reply language (`ta`, `kn`, `hi`, `en`), and triggers 1-tap phonetic hub disambiguation rather than hallucinating destinations.
- [ ] **Deterministic Hybrid Route & Fare Arbitrage**: Combines curated Metro/Suburban Rail exit-gate corridors, published fare slabs, and optional live Google Routes augmentation with instant cached fallback (`Est.` badge) to score Direct Transit vs. Direct Auto/Rapido vs. Hybrid Stitch (`Metro + Last-Mile Rapido`).
- [ ] **LINE-Inspired Light Utility Mobile UI**: High-luminance sunlight-readable `#f7f8f9` / `#ffffff` / `#1e1e1e` / `#07b53b` interface built for 390px one-handed thumb reach, zero emojis, zero dark gradients, zero chat bubbles, 4px CTA buttons, and 48px minimum touch targets.
- [ ] **Native Voice-Back & Universal Execution**: Auto-played localized TTS instructions + universal deep-link execution (`rapido` / `uber` / `google maps` web fallbacks) + 1-tap copyable regional-script Driver Landmark Card.
- [ ] **30-Minute Expiring Street-Truth Moat**: 3-second voice crowd-report (`waterlogging`, `bus_passed`, `auto_surge`, `traffic_jam`) stored in Supabase PostgreSQL with 30-min TTL, factored live into route scoring and surfaced as an amber notice badge.

### Out of Scope

- User authentication, login walls, or profile management — zero-friction street entry is mandatory for Everyday Access.
- 7-city / 8-language breadth in v1 — cut to 2 deep showcase cities (`MAA` Chennai, `BLR` Bengaluru) and 3 core code-mixed profiles (`ta`, `kn`, `hi` + `en`) for 40-hour build reliability.
- In-app payment gateways or direct ticket checkout — handled via deep links until ONDC Beckn integration in v2.
- Turn-by-turn live GPS map rendering — delegated to Google Maps universal deep links; Picko is a decision instrument, not a map clone.
- Multi-turn open-ended AI chat history or chat-bubble UI — strictly forbidden by the Decision Instrument UX spec.
- Direct enterprise `platform.wisprflow.ai` API dependency as a single point of failure — hackathon participants receive a 1-month Wispr Flow Pro consumer trial (app/keyboard/bubble + Dictionary + Snippets), so integration must work natively with Wispr Flow Pro and support an API provider slot if a developer key is added later.

## Context

- **Hackathon Constraint:** 40-hour build window for **Scaler × Wispr Flow ("India Runs on Voice") — Track 05: Everyday Access**.
- **Wispr Flow Pro Reality Check:** Hackathon perks grant 1 month of **Wispr Flow Pro** (Windows/Mac Flow Bar, iOS Flow Keyboard, Android Flow Bubble, unlimited dictation, auto-edit, Personal Dictionary, and Snippets), whereas `platform.wisprflow.ai` developer API keys require separate approval. Picko leverages Wispr Flow Pro's real strengths via an auto-focused, auto-submitting Flow Dictation Surface + a custom Chennai/Bengaluru Transit Dictionary & Snippets Pack, while providing an in-app `MediaRecorder` → `SpeechProvider` fallback so standalone PWA demos never fail.
- **Resolved Spec Conflict:** The original build plan (`complete_build_plan_voice_first_multimodal_commute_decision_engine.md`) suggested dark mode + emojis, which the dedicated mobile architecture spec (`mobile_ui_ux_design_architecture_bhasharoute.md`) explicitly prohibits for outdoor Indian sunlight readability. The LINE-inspired light utility system is locked as the canonical UI spec.

## Constraints

- **Timeline**: 40 hours end-to-end — prioritize one airtight vertical slice (2 cities, live Wispr Flow Pro + mic fallback, deterministic hybrid scoring, live Supabase street reports) over shallow breadth.
- **Tech Stack**: Next.js App Router, TypeScript, Tailwind CSS, Zod, Supabase PostgreSQL (+ Realtime), Google Routes API (optional live augmentation over deterministic local corridor graph), Web Speech Synthesis / TTS.
- **Latency & Reliability**: ≤ 2.5s end-to-end decision latency; zero UI crash if Google Routes API times out (> 1800ms) or is unconfigured (automatic deterministic `Est.` fallback).
- **Security & Privacy**: Prompt-injection isolation (`"""TRANSCRIPT"""`), regex-stripping of phone numbers/UPI IDs before logging, zero PII storage, API keys strictly in Next.js Route Handlers.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Lock Picko (Track 05: Everyday Access) | Strongest differentiated wedge vs. generic chatbots/map clones; directly solves Indian multilingual commute friction | — Pending |
| Dual-Channel Wispr Flow Pro + SpeechProvider Fallback | Hackathon provides 1-month Wispr Flow Pro trial (app/keyboard/bubble + Dictionary/Snippets), not guaranteed `platform.wisprflow.ai` API keys | — Pending |
| Lock LINE-Inspired Light Utility UI (`#f7f8f9`/`#ffffff`/`#1e1e1e`/`#07b53b`) | Resolves dark-mode/emoji conflict in earlier draft; prevents outdoor sunlight glare and visual slop | — Pending |
| Scope v1 to 2 deep cities (`MAA`, `BLR`) + deterministic corridor graph | Guarantees ≤ 2.5s latency, real exit-gate awareness, and 100% live demo reliability inside 40 hours | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-26 after initialization*
