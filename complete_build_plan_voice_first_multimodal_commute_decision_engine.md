# Master Build Plan: Pan-India Voice-First Multimodal Commute Decision Engine
**Working Title:** Picko ("Voice In, Decision Out")  
**Hackathon Track:** Scaler × Wispr Flow — Track 05 (Everyday Access)  
**Target Build Window:** 48-Hour Round 2 MVP (Next.js App Router, TypeScript, Tailwind CSS, Supabase, Google Routes API)

---

# PART 1: PRODUCT SPECIFICATION ENGINE

## 1. Core Definitions

* **PRODUCT:** A mobile-first, pan-India, voice-first multimodal commute decision engine that converts 5 seconds of noisy, code-mixed Indian speech into **one executable hybrid transit move** (e.g., Metro + Last-Mile Rapido), spoken back in the commuter's mother tongue with one-tap deep-link execution.
* **TARGET USER:** Non-English-first daily commuters, migrant workers, delivery partners, and elders across major Indian transit hubs (Bengaluru, Chennai, Hyderabad, Mumbai, Delhi, Kolkata, Pune) who rely on buses, metros, suburban rail, autos, and bike-taxis.
* **CORE PROBLEM:** 89% of Indians do not speak English, yet navigating an Indian city requires juggling four English-heavy apps (Google Maps, local bus trackers, Metro ticketing, Rapido/Uber) while standing in traffic or rain—leading to decision paralysis, missed connections, and routinely overpaying ₹120–150 for direct autos.
* **VALUE PROPOSITION:** Collapses a 4-app, 12-tap commute struggle into a single 5-second voice note in Kannada, Telugu, Tamil, Hindi, Marathi, Bengali, Malayalam, Gujarati, or code-mixed speech—delivering **one optimal, budget-and-time-aware hybrid route** with native voice-back and one-tap execution.
* **PRIMARY USER JOURNEY:**
  1. **Entry:** User opens mobile PWA (zero login, zero search forms).
  2. **Voice Input:** User taps the central 72px mic button and speaks constraints naturally (*"Guindy-la irundhu T. Nagar poganum, mazhai, ₹60—illa ₹80 ok, 30 mins-la reach aaganum"*).
  3. **Constraint Verification:** Live chips render immediately (`[Guindy → T. Nagar] [Max ₹80] [30m] [Rain]`).
  4. **Decision & Voice-Back:** Within 2.5 seconds, ONE primary "Best Move" Card appears (*Metro Guindy → Saidapet + Rapido Gate 2 | 14m | Est. ₹65*) while auto-TTS speaks the exact physical instructions in Tamil.
  5. **Execution:** User taps the single green CTA button to launch Rapido/Uber with pre-filled pickup/drop coordinates or open Metro WhatsApp QR ticketing.

---

## 2. Core Features (Detailed Engineering Spec)

### Feature 1: Zero-Form Multilingual Voice Intake & Constraint Parser
* **INPUT:** Raw audio stream (Web Speech API / Wispr Flow desktop dictation) + client context (`city_code`, `current_time_ist`, `gps_landmark`).
* **PROCESS:** LLM (`temperature: 0.0`, `max_tokens: 250`, Structured Outputs) strips filler words, resolves mid-sentence self-corrections, detects `reply_lang`, classifies intent (`commute_query`, `crowd_report`, `unsupported`), and outputs a Zod-validated JSON payload.
* **OUTPUT:** Validated JSON constraint object + live visual constraint chips on the UI.
* **SUCCESS CONDITION:** 100% Zod schema pass rate; final self-corrected values extracted accurately in ≤ 700ms P95.
* **FAILURE CONDITION:** Malformed JSON, timeout (> 1200ms), or missing destination. Triggers 1x retry at `temp=0`, or localized 8-word voice clarification (*"Where do you need to go?"*).

### Feature 2: Deterministic Hybrid Route & Fare Arbitrage Engine
* **INPUT:** Validated constraint JSON + live GPS `(lat, lng)` + active `street_reports` within 1.5 km.
* **PROCESS:**
  1. Queries Google Routes API in parallel for `TRANSIT`, `WALK`, and `DRIVE` legs.
  2. Synthesizes 3 candidates: (A) Direct Public Transit, (B) Direct Auto/Rapido, (C) **Hybrid Stitch** (Metro/Rail to nearest hub + Last-Mile Rapido/Auto).
  3. Applies city-specific JSON fare slabs (published Metro/Bus fares + Auto/Rapido base/per-km curve).
  4. Scores each candidate deterministically:
     $$\text{Score} = (\text{ETA} \times 1.0) + (\text{EstFare} \times 0.4) + (\text{WalkMins} \times 2.5 \text{ if rain/elderly}) + \text{CrowdReportPenalty}$$
* **OUTPUT:** Ranked array: 1 Primary "Best Move" Card + 2 compact fallback pills (`Cheapest`, `Fastest`).
* **SUCCESS CONDITION:** Hybrid or optimal route returned within 2.5s total end-to-end latency, respecting `max_budget_inr` and `max_time_mins`.
* **FAILURE CONDITION:** Google Routes API timeout (> 1800ms) or zero routes found. Seamlessly falls back to a pre-cached deterministic corridor graph + published fare slabs (transparently labeled `Est.`).

### Feature 3: Native Voice-Back & One-Tap Deep-Link Execution
* **INPUT:** Winning "Best Move" route object + `reply_lang`.
* **PROCESS:** Generates a concise, natural-language instruction script in `reply_lang` and triggers Web Speech Synthesis / TTS. Constructs platform deep links (`rapido://`, `uber://`, `whatsapp://` for Metro QR, or `https://www.google.com/maps/dir/`).
* **OUTPUT:** Automatic audio playback of physical steps + single high-contrast CTA button.
* **SUCCESS CONDITION:** Audio plays within 500ms of card render; tapping CTA opens target app with pre-filled pickup/drop coordinates.
* **FAILURE CONDITION:** Target app not installed or TTS voice unavailable. Falls back to universal Google Maps web deep link + large copyable landmark card for auto drivers.

### Feature 4: 3-Second Crowdsourced Street Report Moat
* **INPUT:** 3-second voice note via secondary "Street Report" button (e.g., *"Silk Board hathra full waterlogging ide, auto avru 150 kelthidare"*).
* **PROCESS:** Parser extracts `{event_type, location_text, severity}`. Backend geocodes location (or injects live GPS), assigns a 30-minute TTL (`expires_at = now() + 30m`), and writes to Supabase PostgreSQL.
* **OUTPUT:** Realtime toast + native voice confirmation (*"Silk Board waterlogging alert added for 30 minutes"*). Immediately factored into routing penalties for all nearby commuters.
* **SUCCESS CONDITION:** Alert persisted and queryable via Supabase Realtime within 1.5s.
* **FAILURE CONDITION:** Unresolvable location → defaults to user's live GPS landmark.

---

## 3. Scope Boundaries

* **MVP FEATURES (Build in 48 Hours):**
  * Single-screen dark-mode PWA with 72px mic button + city selector (`MAA`, `BLR`, `HYD`, `BOM`, `DEL`).
  * Full Wispr Flow + Web Speech multilingual parser with Zod validation and self-correction handling.
  * Live Google Routes API + deterministic Hybrid Stitcher + city JSON fare slabs (deepest corridor: Chennai Guindy ↔ T. Nagar; city-switcher demo for Bengaluru).
  * One-card "Best Move" UI + Cheapest/Fastest pills + native TTS voice-back + Rapido/Maps/WhatsApp deep links.
  * Supabase 30-minute expiring `street_reports` table integrated into live route scoring.
* **OUT-OF-SCOPE FEATURES (Explicitly Excluded):**
  * User authentication / login walls / profile management.
  * In-app payment gateways or native ticket purchasing (handled via deep links until ONDC integration).
  * Turn-by-turn live GPS navigation maps (delegated to Google Maps deep link).
  * Multi-turn open-ended AI chat history.

---

## 4. State Machine Specification

* **USER STATES:** `Idle (Ready)` → `Listening (Recording)` → `Verifying (Viewing Chips)` → `Deciding (Viewing Best Move)` → `Executing (Deep-Linked)` → `Reporting (3-Sec Alert)`.
* **SYSTEM STATES:** `READY` → `CAPTURING_AUDIO` → `PARSING_INTENT` → `FETCHING_ROUTES_AND_REPORTS` → `SCORING_HYBRID` → `RENDERING_AND_SPEAKING` → `DEGRADED_CACHE_MODE`.
* **FAILURE STATES:**
  * `LOW_ASR_CONFIDENCE`: Yellow retry banner + voice prompt (*"Traffic noise was too loud. Say just your destination again."*).
  * `MISSING_DESTINATION`: Skips routing; speaks 8-word localized question and auto-reopens mic.
  * `UNRESOLVABLE_LANDMARK`: Phonetic/fuzzy match against local city hub table; displays 2 large tap-to-confirm buttons.
  * `API_TIMEOUT`: Switches to cached corridor graph with `Est.` badge.
  * `UNSUPPORTED_INPUT`: Static localized redirect without external API calls.

---

## 5. Data, AI, Integrations & Security Requirements

* **DATA REQUIREMENTS:**
  * **Supabase Table `street_reports`:** `id (uuid)`, `city_code (text)`, `event_type (enum)`, `location_text (text)`, `lat (float8)`, `lng (float8)`, `severity (enum)`, `created_at (timestamptz)`, `expires_at (timestamptz)`.
  * **Static Config `city_fares.json`:** Published Metro slabs, Bus slabs, Auto/Rapido base + per-km rates, and local hub phonetic lookup tables per `city_code`.
* **AI REQUIREMENTS:**
  * **Parser-Only Architecture:** LLM (`temperature: 0.0`, `top_p: 1.0`, `max_tokens: 250`) is strictly forbidden from generating routes, ETAs, or fares.
  * **Deterministic Post-Processing:** Zod layer enforces intent exclusivity, injects GPS when `origin` is null, auto-appends `low_walk` when `elderly` is detected, and clamps impossible budgets (< ₹10) or times (< 5m).
* **INTEGRATIONS:** Google Routes API (live `TRANSIT`/`WALK`/`DRIVE`), Google Geocoding API, Supabase Realtime, Web Speech API / TTS, Wispr Flow (desktop dictation & build workflow), Deep Links (Rapido, Uber, CMRL/BMRCL WhatsApp, Google Maps).
* **SECURITY REQUIREMENTS:**
  * Prompt injection defense: `TRANSCRIPT` wrapped in triple quotes (`"""`) and treated strictly as untrusted speech data.
  * Zero PII storage: Regex-strip phone numbers and UPI IDs before logging. Anonymous crowd-reports auto-purged after 30 minutes.
  * API keys isolated in Next.js server-side Route Handlers (`/api/parse`, `/api/route`).

---

## 6. Acceptance Criteria (Demo-Ready Gate)

1. Dictating a messy Tanglish/Kanglish sentence with a mid-sentence budget self-correction (`₹60 → ₹80`) renders the exact corrected chips and a hybrid recommendation in **≤ 2.5 seconds**.
2. Submitting a 3-second voice crowd-report (`waterlogging` at a transit hub) visibly alters the recommended route or adds a live warning badge on the very next query.
3. Disconnecting or timing out the Google Routes API cleanly triggers the cached corridor fallback with zero UI crash.
4. Every interactive element is ≥ 48px, readable in high contrast, and usable without reading English.

---

# PART 2: DIFFERENTIATION ENGINE

**Competitors / Alternatives:** Google Maps, Chennai-One, Chartr (Delhi), Tummoc, Mappls, Rapido/Uber.

## 1. Eight-Dimension Differentiation Matrix

| Dimension | Existing Competitors | BhashaRoute Differentiation |
| :--- | :--- | :--- |
| **Functional** | Passive route directories or single-mode booking apps. | Active **constraint-driven decision engine** that arbitrages time vs. money across modes. |
| **Workflow** | 4 apps, 12+ taps, typing in English while standing in traffic. | **1 voice note (5 sec) → 1 Decision Card → 1 tap** to execute. |
| **UX** | Cluttered maps, 10-row route spreadsheets, English-first UI. | **Zero-Form, Single-Card "Voice In, Decision Out"** with auto native TTS voice-back. |
| **Data** | Static GTFS schedules; blind to hyper-local chaos (waterlogging, auto gouging). | **30-minute expiring Voice Crowd-Reports** ("Waze for Indian Public Transit"). |
| **AI** | Generic chatbots that hallucinate bus numbers and fares. | **Parser-only deterministic LLM** handling code-mixed street speech + self-corrections; zero route hallucination. |
| **Automation** | Stops at showing information; forces manual app switching. | **Executable deep links** pre-filling pickup/drop coordinates into Rapido/Uber or Metro WhatsApp QR. |
| **Technical** | Heavy native apps requiring 100MB+ downloads and login. | Lightweight, zero-login **Next.js PWA** with city-agnostic JSON fare adapters and graceful offline corridor fallback. |
| **Distribution** | Requires app-store discovery and English onboarding. | Built for **ONDC Mobility (Beckn)** plug-in and **WhatsApp Voice-Note Bot** distribution across Bharat. |

## 2. Why a Judge Will Remember This Product 24 Hours After the Demo

> *"Because it didn't show me another map or a chatbot—it took five seconds of messy, self-correcting Tanglish in simulated rain, stitched together a Metro + Rapido hybrid route that beat both the bus and a direct cab, spoke the answer back in Tamil, and updated its own routing live when someone reported waterlogging by voice."*

## 3. Three Signature Product Mechanisms

### Mechanism 1: The Hybrid Leg Stitcher (Time-vs-Money Arbitrage)
* **WHAT IT DOES:** Automatically combines public transit (Metro/Rail) for the congested trunk leg with a private bike-taxi/auto for the last mile—and explicitly quantifies the trade-off.
* **WHY IT MATTERS:** Google Maps rarely stitches Metro + Rapido together, leaving commuters trapped between a slow 45-minute bus and an overpriced ₹150 direct cab.
* **HOW IT WORKS:** Queries `TRANSIT` legs to identify the nearest Metro/Rail hub to the destination, calculates a `DRIVE` last-mile leg from that hub's exit gate, sums deterministic fare slabs, and scores against the user's `max_budget_inr` and `max_time_mins`.
* **WHY IT IS HARDER TO COPY:** Requires localized exit-gate awareness, city-specific multimodal fare modeling, and constraint-weighted scoring rather than raw shortest-path routing.
* **HOW TO PROTOTYPE IT FAST:** Use Google Routes API for the trunk + last-mile segments and a 60-line TypeScript scoring function backed by `city_fares.json`.

### Mechanism 2: The 30-Minute Voice Street-Truth Moat
* **WHAT IT DOES:** Lets any commuter drop a 3-second voice alert (*"21G just left Guindy"*, *"Waterlogging at Silk Board"*) that immediately penalizes affected routes for everyone nearby.
* **WHY IT MATTERS:** Solves the #1 flaw of Indian transit apps—stale schedules that ignore real-world street chaos—while creating a defensible, self-improving data moat.
* **HOW IT WORKS:** Voice transcript → `crowd_report` JSON → Supabase PostgreSQL insert with `expires_at = now() + 30m` → bounding-box spatial query during every route-scoring call.
* **WHY IT IS HARDER TO COPY:** Requires frictionless regional voice intake; typing street reports while walking or holding an umbrella fails in India.
* **HOW TO PROTOTYPE IT FAST:** One Supabase table, one `/api/report` endpoint, and a live Realtime badge on the Decision Card showing *"Avoided Saidapet due to 2 live rain reports."*

### Mechanism 3: Self-Correcting Street-Speech Parser ("No-Guess" Guardrail)
* **WHAT IT DOES:** Handles real Indian speech patterns—Tanglish/Kanglish code-mixing, filler words, and mid-sentence mind changes (*"₹60... illa ₹80 ok"*)—while strictly refusing to hallucinate destinations under traffic noise.
* **WHY IT MATTERS:** Standard voice assistants break immediately on Indian streets, causing commuters to abandon voice after one bad guess.
* **HOW IT WORKS:** Strict JSON schema (`temperature: 0.0`) + Zod post-processor + phonetic local hub matcher that presents 2 large tap-to-confirm buttons when a landmark is ambiguous.
* **WHY IT IS HARDER TO COPY:** Engineered specifically around Indian phonetic/code-mix failure modes rather than clean English dictation.
* **HOW TO PROTOTYPE IT FAST:** System prompt with 2 code-mixed few-shot examples + a 30-entry local hub phonetic array in TypeScript.

---

# PART 3: USER FLOW & UX ARCHITECT

## 1. The Single "Aha Moment"

**The Aha Moment:** The exact second a commuter finishes speaking a messy, stressed, code-mixed sentence—and **without touching a keyboard or reading a map**, the screen locks onto **ONE crystal-clear hybrid move** (`Metro → Rapido | 14 mins | Est. ₹65`) while speaking the exact next step back in their mother tongue.

*Every screen, component, and interaction exists solely to reach this moment in under 8 seconds.*

---

## 2. Shortest Path Architecture

`ENTRY (Zero-Login Home)` → `FIRST VALUE (Live Constraint Chips)` → `CORE ACTION (5-Sec Voice Input)` → `RESULT (1 Best Move Card + Native Voice-Back)` → `NEXT ACTION (1-Tap Deep Link)`

---

## 3. Screen-by-Screen Specification (Strict Minimalism — 2 Core States, 1 Overlay)

### Screen 1: The Voice Canvas (Home & Active Listening)
* **Justification:** Eliminates 100% of search bars, forms, and menu clutter.
* **Components:**
  * Top Bar: Compact City Pill (`Chennai - MAA ▾`) + Language Indicator (`Auto-Detect`).
  * Center Hero: Single **72px high-contrast Mic Button** (pulsing ring when listening) + live audio waveform.
  * Bottom Secondary Action: Tactile pill button — **"3-Sec Street Report"** (amber accent) + **"Missed My Bus"** panic pill.
* **Empty State:** Shows 2 subtle rotating example prompts in regional scripts (*"Say: Guindy to T. Nagar, under ₹80, raining"*).
* **Loading State:** Mic morphs into a sleek progress bar showing live **Constraint Chips** popping in (`[Dest: T. Nagar] [Max: ₹80] [Rain]`) so the user feels instant responsiveness while routes compute.

### Screen 2: The Decision Card (Result & Execution)
* **Justification:** Replaces 10-row route tables with a single zero-friction decision.
* **Components:**
  * **Constraint Strip (Top):** Editable/dismissible chips from the voice input + live Crowd-Report badge if an alert influenced the route.
  * **Primary "Best Move" Card (Center):** Maximum 3 high-contrast data points:
    1. **Visual Mode Flow:** Large icons (`[🚇 Metro] → [🏍️ Rapido]`).
    2. **Core Metrics:** Bold `14 mins` | `Est. ₹65` (with savings tag: *"Saves ₹80 vs Direct Auto"*).
    3. **Primary Action CTA:** Full-width, 56px green button (`Start Metro + Pre-fill Rapido`).
  * **Audio Replay Button:** Prominent speaker icon to replay native-language voice instructions.
  * **Secondary Actions (Bottom):** Two compact toggle pills (`Cheapest: Bus ₹15 / 42m` | `Fastest: Rapido ₹145 / 12m`) + floating Mic button to re-speak.

### Overlay: Clarification / Recovery Sheet (Error & Ambiguity State)
* **Justification:** Keeps errors recoverable in 1 tap without forcing the user to start over.
* **States:**
  * **Ambiguous Landmark:** Bottom sheet with 2 oversized 56px buttons (*"Did you mean: [Saidapet] or [Saligramam]?"*) read aloud via TTS.
  * **Traffic Noise / Retry:** High-contrast yellow banner + auto-reopened mic.
  * **Street Report Confirmation:** Non-blocking green toast confirming 30-minute alert expiry.

---

## 4. Navigation, Mobile Behavior & Accessibility

* **Navigation:** Zero hamburger menus, zero bottom tab bars. Linear single-thumb flow (`Voice Canvas ↔ Decision Card`) with a simple back/re-speak trigger.
* **Mobile Behavior:**
  * Designed strictly for **one-handed thumb reach** (all primary actions anchored in the bottom 45% of the viewport).
  * PWA-ready with instant load and minimal data footprint for spotty 4G street connections.
* **Accessibility Considerations:**
  * **Zero-Literacy Friendly:** Every critical route instruction is spoken aloud in the user's detected language; icons (`🚇`, `🚌`, `🏍️`, `₹`) carry meaning without English text.
  * **Outdoor Street Readability:** High-contrast dark-mode palette (WCAG AAA contrast ratios) for glare visibility under direct Indian sunlight.
  * **Motor Accessibility:** Minimum **48px–72px tap targets** for users walking, holding bags, or standing on moving buses.