# Phase 6: Bold White/Green Indo-Utility Visual World, Comp-First Design & iPhone 18 Pro 60/40 Shell - Context

**Gathered:** 2026-11-28
**Status:** Context Locked (Ready for Comp-First Visual Round after Phase 5)

<domain>
## Phase Boundary

Rebuild the UI/UX from the current austere/generic layout into a bold, planned **Duolingo / Rapido White & Green** visual world fused with **Traditional Indian kolam/mandala ornamentation and transit illustrations**, wrapped on desktop in a **60% Live Functioning iPhone 18 Pro curved-bezel shell / 40% Traditional Indian Picko Showcase**, and supporting a full multi-screen mobile flow (**Splash + Quote + Enter** → **3-card Quick User Guide** → **Live Listening / Decision / Report screens**).

</domain>

<decisions>
## Implementation Decisions

### Visual Build Contract
- **D-01 (Comp-First):** `.impeccable/config.json` sets `"buildPath": "comp"`. Generate 3 distinct high-res north-star visual comps under `.impeccable/mocks/` anchored on the user's attached reference photo, present them for explicit user approval, and build Phase 6 to match the approved comp before authoring `DESIGN.md`.

### Palette, Typography & Craft
- **D-02:** High-contrast crisp White ground + energetic Duolingo/Rapido Greens (bold primary green CTA/accents, deep accessible forest green ink/borders, warm amber hazard alerts) with zero generic dark-mode slop.
- **D-03:** Replace generic system sans styling with bold expressive geometric display typography paired with crisp body + Indic fonts (`Noto Sans Tamil`, `Noto Sans Kannada`, `Noto Sans Devanagari`) self-hosted or cleanly loaded via `next/font`.
- **D-04:** Traditional Indian kolam/mandala corner motifs (authored clean vector/raster assets) and high-craft Metro/Bus/Auto-Rickshaw/Motorbike Taxi illustrations for the 40% showcase panel and Splash screen.

### Desktop 60/40 Shell & Multi-Screen Mobile Flow
- **D-05:** Desktop (`>= 1024px`) renders centered `picko` brand header (`Voice-First Indian Transit Decider` + `Bengaluru` | `Chennai` switcher), left **60%** live functioning app inside a curved Flutter-style **iPhone 18 Pro bezel** (Dynamic Island, status bar, curved edges), and right **40%** Traditional Indian White/Green Picko guide & quotes showcase. Mobile (`< 768px`) runs the live app full-bleed without outer bezel clutter.
- **D-06:** Fresh sessions inside the live app open on **Splash Screen** (Picko logo + traditional Indo motif + short neat quote + bold `Enter` button) → **3-card Quick User Guide** (`Skip` / `Next` / `Start Speaking`, replayable anytime via header `Guide` button) → **Live Voice Intake** (with audio-reactive green concentric waveform) → **Decision Card** & **Street Delay Report**.

</decisions>

<canonical_refs>
## Canonical References

- `PRODUCT.md` — Product truth & brand commitments
- `.impeccable/config.json` — `"buildPath": "comp"`
- User uploaded reference image (`media_1795883486089_94bcafbe.jpg`) — 60/40 iPhone 18 Pro + Traditional Indian White/Green layout target
- `C:\Users\Hashvanth\.gemini\config\skills\impeccable\reference\new-work.md`, `visualize.md`, `craft-floor.md`

</canonical_refs>
