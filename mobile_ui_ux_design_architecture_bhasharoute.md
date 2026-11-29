# Mobile-First UI/UX Design Architecture: Picko 

**Design System Base:** LINE-Inspired Light Utility System (Pale Gray Ground, Pure White Cards, Near-Black Ink, Sparing Signature Green)  
**Target Viewport:** 390 x 844 px (Mobile-First PWA, iOS & Android)  
**Design Posture:** Anti-Generic, High-Utility, Zero-Clutter Transit Instrument

---

## 1. The Anti-Slop Design Manifesto

Most hackathon AI apps fail visually because they default to generic dark-mode SaaS templates, neon gradients, floating chat bubbles, and emoji-cluttered cards. This architecture explicitly rejects those patterns in favor of a **light, airy, Japanese-inspired utility aesthetic** built for direct Indian sunlight and stressed, one-handed street use.

### Strict Prohibitions
* **Zero Emojis:** Never use Unicode emojis for transit modes, weather, or alerts. Use crisp, uniform 2px-stroke geometric vector icons (Lucide or Material Symbols).
* **Zero Dark Gradients or Glassmorphism:** No translucent blurs, no glowing drop shadows, no purple/blue AI gradients. Depth is created strictly through surface contrast (`#f7f8f9` page ground vs. `#ffffff` card canvas) and hairline `1px` structural borders (`#e6e8eb`).
* **Zero Pill-Shaped Primary Buttons:** Primary actions use crisp `4px` corners (`rounded-xs`) at `48px` height—never full-radius pills.
* **Zero Chat-Bubble Interfaces:** This is a decision instrument, not a chatbot. Never render conversational message threads.

---

## 2. Design Tokens & Contrast Engineering

### Color System
| Role | Hex Value | Usage Rule |
| :--- | :--- | :--- |
| **Page Ground** | `#f7f8f9` | Full-viewport background behind all cards (`color-scheme: light`). |
| **Card Canvas** | `#ffffff` | Primary content containers, decision cards, bottom sheets. |
| **Primary Ink** | `#1e1e1e` | Headlines, primary metrics (`14 min`, `Rs 65`), primary CTA fill (`16.8:1` on `#ffffff`). |
| **Secondary Ink** | `#616161` | Route leg descriptions, timestamps, secondary labels (`5.82:1` on `#f7f8f9`, `6.19:1` on `#ffffff`). |
| **Muted Ink** | `#666666` | Placeholders, disclaimers (`Est.`), micro-labels (`5.39:1` on `#f7f8f9`, `5.74:1` on `#ffffff` — WCAG AA verified). |
| **Signature Green** | `#07b53b` | **Used sparingly.** Active voice indicator dot, live transit status dot, active listening border. |
| **Accessible Green** | `#047826` | Used for green text on `#ffffff` (`5.54:1`) and `#f7f8f9` (`5.20:1`) surfaces (passes WCAG AA `>= 4.5:1`). |
| **Hairline Border** | `#e6e8eb` | 1px card framing and horizontal dividers inside cards. |
| **Alert Amber** | `#b45309` | Street crowd-report indicator and traffic-noise retry banner on `#fef3c7` tint (`4.51:1`). |

> **Accessibility Fix (LINE Contrast Gap):** White text on `#07b53b` measures ~2.7:1 (below WCAG AA 4.5:1), while `#777777` and `#058a2d` dip to `4.21:1`–`4.49:1` on `#f7f8f9`/`#ffffff`. Primary CTA buttons use **Near-Black (`#1e1e1e`) with Pure White (`#ffffff`) text (16.8:1 contrast)**, muted text uses `#666666`, accessible green text uses `#047826`, and `#07b53b` is reserved strictly for non-text signal dots and active listening borders.

### Typography Scale (Mobile-Adapted for 390px + Indic Scripts)
* **Font Stack:** `'Inter', 'Noto Sans', 'Noto Sans Tamil', 'Nirmala UI', 'Noto Sans Kannada', 'Tunga', 'Noto Sans Telugu', 'Noto Sans Devanagari', 'Mangal', 'Segoe UI', 'Roboto', system-ui, sans-serif` (offline-resilient system Indic fallback stack; every non-English block declares explicit `lang="ta" | "kn" | "hi"`).
* **Display Metric (Route Time / Fare):** `36px` / `42px` line-height, Weight `700`, Tracking `-0.02em`, `tabular-nums`, Color `#1e1e1e`.
* **Screen Headline:** `28px` / `34px` line-height, Weight `700`, Tracking `-0.02em`, `text-wrap: balance`, Color `#1e1e1e`.
* **Card Title / Leg Name:** `18px` / `24px` line-height, Weight `700`, Color `#1e1e1e`.
* **Body / Voice Transcript:** `16px` / `24px` line-height, Weight `400`, Color `#1e1e1e`.
* **Small / Metadata / Buttons:** `14px` / `20px` line-height, Weight `500` (buttons `600`), Color `#616161`.

### Shape & Spacing Scale
* **Corner Radii:** `xs: 4px` (Primary buttons, constraint tags), `sm: 10px` (Secondary controls, city/language selectors, alternative route rows), `md: 16px` (Primary cards, bottom sheets).
* **Spacing Grid:** `sm: 8px`, `md: 16px`, `lg: 24px`. Page outer horizontal padding is strictly `16px`; internal card padding is strictly `24px`.
* **Browser Surfaces:** Custom text selection (`#1e1e1e` bg / `#ffffff` text), visible `2px solid #1e1e1e` `focus-visible` outline (`2px` offset), `prefers-reduced-motion` support, and safe-area bottom padding (`pb-[max(1.5rem,env(safe-area-inset-bottom))]`).

---

## 3. Screen-by-Screen Mobile Architecture (390px)

### Screen 1: Voice Canvas (Entry & Listening State)
**Purpose:** Zero-friction voice capture with visible origin verification, bilingual controls, and 1-tap runnable examples for loud traffic.

```text
+---------------------------------------+
|  [Chennai - MAA v]  [Auto · தமிழ் v]  |  <- 56px Top Bar (#f7f8f9)
|---------------------------------------|
|                                       |
|  Where are you                        |  <- 28px Weight 700 (#1e1e1e)
|  heading now?                         |     (+ subtle regional sub-label)
|                                       |
|  Speak your destination, budget,      |  <- 16px Weight 400 (#616161)
|  or rain constraint in your language. |
|                                       |
|  +---------------------------------+  |
|  | From: [Guindy Metro v] [Wispr]  |  |  <- Origin selector + Setup trigger
|  | ------------------------------- |  |
|  |  "Guindy-la irundhu T. Nagar,   |  |  <- White Card (#ffffff, 16px radius)
|  |   Rs 80 ok, mazhai..."          |  |     Live transcript / 1-tap examples
|  |                                 |  |
|  |  [T. Nagar] [Max Rs 80] [Rain]  |  |  <- 4px radius tags (#f7f8f9 fill)
|  +---------------------------------+  |
|                                       |
|---------------------------------------|  <- Sticky Bottom Thumb Zone
|  +---------------------------------+  |
|  |  [●]  TAP TO SPEAK              |  |  <- 56px Primary Trigger (#1e1e1e)
|  +---------------------------------+  |     Green dot (#07b53b) pulses on rec
|                                       |
|  [ Report Street Delay (3s) ]         |  <- 48px Secondary Button (#ffffff)
+---------------------------------------+
```

* **Idle State:** Shows the verifiable **Origin Hub selector** (`From: Guindy Metro v`), a compact `48px` `Wispr` setup icon trigger inside the card header, and two **1-tap runnable example phrases** in the active city's local script (`lang="ta"` / `"kn"`) for instant loud-street or judge testing.
* **Listening State:** The white transcript card shows a `2px` `#047826` focus ring (`ring-2 ring-[var(--accent-accessible)]` with zero 1px layout shift). A crisp 4-bar linear equalizer animates next to the live text (respecting `prefers-reduced-motion`). Constraint tags (`4px` radius) pop into place as the parser resolves them.
* **Bilingual Chrome:** Selecting Tamil (`ta`), Kannada (`kn`), or Hindi (`hi`) in the top-right language switcher renders localized UI sub-labels under key headings and buttons so non-English-first commuters never face an English-only wall.

---

### Screen 2: The Decision Card (Result & Execution State)
**Purpose:** Replace 10-row route spreadsheets with **one authoritative decision** and one-tap execution.

```text
+---------------------------------------+
|  < New Voice Query     [Replay Audio] |  <- 56px Top Bar (48px tap targets)
|---------------------------------------|
|  [T. Nagar] [Max Rs 80] [Rain]        |  <- Compact horizontal constraint strip
|                                       |
|  +---------------------------------+  |  <- Primary Decision Card
|  |  BEST MOVE         Saves Rs 80  |  |     #ffffff, 16px radius, 24px pad
|  |  -------------------------------|  |     "Saves Rs 80" in #047826
|  |                                 |  |
|  |  14 min          Est. Rs 65     |  |  <- 36px Weight 700 (#1e1e1e)
|  |                                 |  |
|  |  [Metro Icon] Guindy -> Saidapet|  |  <- Leg 1: 6 min | Rs 20
|  |       |                         |  |     Crisp 1px vertical connector
|  |  [Bike Icon]  Gate 2 -> T. Nagar|  |  <- Leg 2: 8 min | Est. Rs 45
|  |                                 |  |
|  |  [!] Avoided Anna Salai (Rain)  |  |  <- Live 30m Crowd-Report notice
|  |                                 |  |     (#fef3c7 bg, #b45309 text, 4px)
|  |  +---------------------------+  |  |
|  |  | Start Metro + Book Rapido |  |  |  <- 48px Primary CTA (#1e1e1e, 4px)
|  |  +---------------------------+  |  |
|  +---------------------------------+  |
|                                       |
|  OTHER OPTIONS                        |  <- 12px Uppercase #666666
|  +---------------+ +---------------+  |
|  | Cheapest      | | Fastest       |  |  <- Two compact white cards
|  | Bus  42m      | | Rapido  12m   |  |     (10px radius, 16px pad,
|  | Rs 15         | | Est. Rs 145   |  |     1px #e6e8eb border)
|  +---------------+ +---------------+  |
+---------------------------------------+
```

* **Visual Hierarchy:** Eye travels strictly from `14 min | Est. Rs 65` (36px bold) -> 2-step vector leg diagram -> single black `48px` CTA button.
* **Interactive Alternatives:** Tapping `Cheapest` or `Fastest` swaps that option into the primary card with a crisp `150ms` transition—no page reload.

---

### Overlay 3: Recovery, Clarification & Non-Voice Fallback Sheet
**Purpose:** Handle street noise, mic permission denial, and ambiguous destinations in one tap without trapping users in voice loops.

* **Container:** `#ffffff` surface, `16px` top-left/top-right radius, `24px` padding, subtle `#1e1e1e` 25% backdrop scrim, full modal focus trap + `Escape` dismiss + focus restoration.
* **Ambiguous Landmark State:**
  * Headline (`20px`, Weight `700`): *"Confirm your destination"*
  * Two stacked `48px` white buttons (`10px` radius, `1px #1e1e1e` border) displaying the top 2 phonetic hub matches (e.g., `Saidapet Metro` / `Saligramam`). Both are read aloud automatically.
* **Traffic Noise / Mic-Denied / Non-Voice Fallback State:**
  * Compact `#fef3c7` notice strip (`4px` radius) with `#b45309` text: *"Traffic noise was too loud — say just your destination, or pick a hub below."*
  * Displays quick-tap `48px` destination hub chips (`T. Nagar`, `Saidapet`, `Velachery`, `Adyar` / `Koramangala`, `Indiranagar`, `Silk Board`, `Whitefield`) and a `48px` searchable destination selector so commuters on loud buses or denied mics still complete their route in 2 taps.

---

### Overlay 4: 3-Second Street Report Sheet
**Purpose:** Let any commuter log a 30-minute expiring street hazard in 1 voice burst or 2 taps without leaving the main screen.

* **Container:** Light Utility bottom sheet (`#ffffff`, `16px` top radius, `24px` padding, focus-trapped).
* **Controls:**
  * Hub selector defaulting to current Origin (`Guindy Metro` / `Silk Board Junction`).
  * Four `48px` tactile hazard type buttons (`Waterlogging`, `Bus Passed`, `Auto Surge`, `Traffic Jam`) plus a 3-second voice trigger (`Speak 3s Alert`).
  * Submitting triggers a non-blocking `#fef3c7` / `#b45309` confirmation strip (*"Alert active for 30 minutes near Saidapet Metro"*).

---

## 4. Component Implementation Specs (Tailwind CSS)

Use these exact utility classes to guarantee visual consistency across builders:

* **Page Wrapper:** `min-h-dvh bg-[var(--bg-ground)] text-[var(--ink-primary)] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-between`
* **Primary Decision Card:** `bg-[var(--bg-card)] rounded-[16px] p-6 border border-[var(--border-hairline)]`
* **Primary CTA Button (No Pills):** `w-full h-12 bg-[var(--ink-primary)] text-white text-[15px] font-semibold rounded-[4px] active:scale-[0.99] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] flex items-center justify-center`
* **Secondary Button:** `w-full h-12 bg-[var(--bg-card)] text-[var(--ink-primary)] text-[15px] font-medium rounded-[4px] border border-[var(--border-hairline)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] flex items-center justify-center`
* **Constraint Tag:** `inline-flex items-center px-2.5 py-1 bg-[var(--bg-ground)] text-[var(--ink-primary)] text-[13px] font-medium rounded-[4px] border border-[var(--border-hairline)]`
* **Savings / Live Signal Badge:** `inline-flex items-center gap-1.5 text-[var(--accent-accessible)] text-[13px] font-semibold` (preceded by a `6px` `var(--accent-signal)` circle dot).

---

## 5. Mobile Ergonomics & Accessibility Checklist

1. **Thumb-Zone Discipline:** The primary voice trigger, street-report button, and route execution CTA all sit in the bottom 45% of the 390px viewport for effortless one-handed use while standing on a bus or holding an umbrella.
2. **Touch Target Floor:** Every interactive element (back arrow, audio replay, city/language selectors, Origin selector, Wispr Setup button, CTA, alternative card) enforces a strict `48px x 48px` minimum hit area.
3. **Indic Script Safe Line-Height:** All body and button text uses generous line-height (`1.45`–`1.5`) with explicit `lang` attributes (`ta`/`kn`/`hi`/`en-IN`) so tall ascenders and descenders in Tamil, Kannada, Telugu, and Devanagari never clip and screen readers pronounce regional stops cleanly.
4. **Sunlight Glare & WCAG AA Verification:** High-luminance `#ffffff` cards on `#f7f8f9` with `#1e1e1e` (`16.8:1`), `#616161` (`5.82:1+`), `#666666` (`5.39:1+`), and `#047826` (`5.20:1+`) pass WCAG AA `>= 4.5:1` across every light surface.
