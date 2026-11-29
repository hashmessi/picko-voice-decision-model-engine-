<!-- GSD:project-start source:PROJECT.md -->
## Project

**Picko (BhashaRoute)**

Picko ("Voice In, Decision Out") is a mobile-first, pan-India, voice-first multimodal commute decision engine built for the **Scaler × Wispr Flow ("India Runs on Voice")** 40-hour hackathon (Track 05: Everyday Access). It converts 5 seconds of noisy, code-mixed Indian street speech (Tanglish, Kanglish, Hinglish, or English) into **one executable hybrid transit move** (e.g., Metro + Last-Mile Rapido), spoken back in the commuter's mother tongue with one-tap execution and a live 30-minute crowdsourced street-truth moat.

**Core Value:** Turn 5 seconds of messy, self-correcting Indian speech into **one crystal-clear, budget-and-time-aware hybrid commute decision** with native voice-back—eliminating the 4-app, 12-tap English struggle on Indian streets.

### Constraints

- **Timeline**: 40 hours end-to-end — prioritize one airtight vertical slice (2 cities, live Wispr Flow Pro + mic fallback, deterministic hybrid scoring, live Supabase street reports) over shallow breadth.
- **Tech Stack**: Next.js App Router, TypeScript, Tailwind CSS, Zod, Supabase PostgreSQL (+ Realtime), Google Routes API (optional live augmentation over deterministic local corridor graph), Web Speech Synthesis / TTS.
- **Latency & Reliability**: ≤ 2.5s end-to-end decision latency; zero UI crash if Google Routes API times out (> 1800ms) or is unconfigured (automatic deterministic `Est.` fallback).
- **Security & Privacy**: Prompt-injection isolation (`"""TRANSCRIPT"""`), regex-stripping of phone numbers/UPI IDs before logging, zero PII storage, API keys strictly in Next.js Route Handlers.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->
## Technology Stack

Technology stack not yet documented. Will populate after codebase mapping or first phase.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
