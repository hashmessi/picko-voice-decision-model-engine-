---
name: Picko (BhashaRoute)
description: Sunlit White & Emerald Indo-Utility design system for Picko's voice-first Indian multimodal commute engine.
colors:
  primary-accessible: "#047826"
  primary-signal: "#07B53B"
  primary-depth: "#03541B"
  primary-mint-soft: "#E2F6E9"
  accent-rapido-amber: "#F59E0B"
  alert-bg: "#FEF3C7"
  alert-ink: "#92400E"
  neutral-ground: "#F4FBF6"
  neutral-surface: "#EAF7EE"
  neutral-card: "#FFFFFF"
  ink-primary: "#0F2417"
  ink-secondary: "#324F3C"
  ink-muted: "#4B6755"
  ink-on-dark: "#FFFFFF"
  border-hairline: "#D4EBDC"
  border-emerald: "#6FD390"
typography:
  display:
    fontFamily: "Lexend, Noto Sans Tamil, Noto Sans Kannada, Noto Sans Devanagari, Manrope, system-ui, sans-serif"
    fontSize: "clamp(1.4375rem, 2.5vw, 2.625rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Lexend, Noto Sans Tamil, Noto Sans Kannada, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "1.5625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Manrope, Noto Sans Tamil, Noto Sans Kannada, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.26
  body:
    fontFamily: "Manrope, Noto Sans Tamil, Noto Sans Kannada, Noto Sans Devanagari, Nirmala UI, Segoe UI, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "Manrope, Noto Sans Tamil, Noto Sans Kannada, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  chip: "10px"
  control: "12px"
  cta: "14px"
  hero-cta: "16px"
  card: "22px"
  bezel: "48px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-tactile-green:
    backgroundColor: "{colors.primary-accessible}"
    textColor: "{colors.ink-on-dark}"
    rounded: "{rounded.cta}"
    padding: "12px 16px"
    height: "48px"
  button-tactile-green-hover:
    backgroundColor: "{colors.primary-depth}"
  button-tactile-white:
    backgroundColor: "{colors.neutral-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.cta}"
    padding: "12px 14px"
    height: "48px"
  voice-orb-hero:
    backgroundColor: "{colors.primary-accessible}"
    textColor: "{colors.ink-on-dark}"
    rounded: "{rounded.pill}"
    width: "108px"
    height: "108px"
  city-pill-active:
    backgroundColor: "{colors.primary-accessible}"
    textColor: "{colors.ink-on-dark}"
    rounded: "{rounded.pill}"
    padding: "6px 16px"
    height: "40px"
  wispr-dictation-surface:
    backgroundColor: "{colors.neutral-ground}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  kolam-showcase-card:
    backgroundColor: "{colors.neutral-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "24px"
---

# Design System: Picko (BhashaRoute)

## Overview

**Creative North Star: "Sunlit Kolam Decision Engine"**

Picko pairs bright, high-contrast outdoor legibility with South Indian geometric warmth. Designed for commuters speaking under harsh tropical sunlight in Chennai (`MAA`) and Bengaluru (`BLR`), every surface rests on pure white (`#FFFFFF`) and crisp sunlit alabaster (`#F4FBF6`) anchored by tactile Duolingo-style emerald controls and Rapido amber highlights. Traditional South Indian pulli-kolam arches, corner lotus motifs, and a concentric radial mandala halo frame the experience without crowding interactive targets.

On desktop (`>= 1024px`), Picko follows the approved **Comp 3 — Bold Modular Grid + Kolam Halo** architecture: a horizontal header bar (`picko` wordmark + tagline on the left, `Chennai · MAA | Bengaluru · BLR` city switcher on the right) sits above a 60/40 split. The left 60% presents the live interactive **iPhone 18 Pro** curved bezel floating inside a `620px` radial mint kolam halo (`Splash` -> `3-Card Guide` -> `Voice Intake` -> `Best Move`), while the right 40% explains everyday access through emerald-bordered kolam showcase cards with unboxed white-ground Metro Rail, City Bus, Bike Taxi, and Auto illustrations. On mobile (`< 1024px`), the live phone app fills 100% of the viewport cleanly with zero outer chrome.

Confirmed visual rejections: no dark mode surfaces, no all-caps UI kickers or eyebrows above headings, no nested bordered card-inside-card boxes around illustrations, no generic stock icons replacing bespoke transit art, and zero emoji clutter inside chrome.

**Key Characteristics:**
- Tactile sunlit contrast: `#047826` forest-green primary actions (`>= 5.3:1` white text contrast) paired with `#03541B` 3D push-edge borders.
- Culturally anchored restraint: pulli-kolam corners, temple lotus arches, and a `620px` mandala halo framed neatly outside tap zones.
- Multilingual Indic parity: equal typographic crispness across English, Tamil (`தமிழ்`), Kannada (`ಕನ್ನಡ`), and Hindi (`हिंदी`).
- Single-viewport Decision Card clarity: `Best Move`, bilateral legs, native + Tanglish voice summary, primary execution CTA, driver landmark card, deep-link trio, alternatives, and street-report trigger fit inside the `768px` phone viewport without fold clipping.

## Colors

The palette stays strictly light-mode, pairing sunlit mint neutrals with emerald transit greens and warm Rapido amber reserved for bike/auto highlights and live street alerts.

### Primary
- **Accessible Forest Green** (`#047826`): All solid green primary buttons (`.btn-tactile-green`), active city pills, `Best Move` pill, and voice orb core (`5.73:1` contrast with pure white text).
- **Signal Emerald** (`#07B53B`): Wordmark accent (`pi[ck]o`), radial `KolamHalo`, concentric orb pulse rings, active border accents (`#07B53B/75`), and Splash temple arch filigree. Never used as a solid fill behind white body text.
- **Pressed Forest Depth** (`#03541B`): `4px` bottom tactile edge on `.btn-tactile-green` and `.btn-tactile-white` press states.
- **Mint Halo Tint** (`#E2F6E9`): Hover highlights on white action surfaces and subtle ambient wash.

### Secondary
- **Rapido Amber** (`#F59E0B` / `#FEF3C7` surface / `#92400E` ink): Reserved strictly for Bike Taxi / Auto-rickshaw mode badges and 30-minute live crowdsourced street warning banners.

### Neutral
- **Sunlit Alabaster** (`#F4FBF6`): Desktop canvas background (`--bg-ground`) and Wispr Flow dictation tray.
- **Soft Mint Surface** (`#EAF7EE`): Voice summary boxes, Quote benefit strips, Guide card containers, and secondary chips (`--bg-surface`).
- **Pure White** (`#FFFFFF`): iPhone screen interior, Decision Cards, and Desktop Showcase card bases (`--bg-card`) so `mix-blend-multiply` vehicle illustrations float seamlessly.
- **Deep Forest Ink** (`#0F2417`), **Slate Pine** (`#324F3C`), **Muted Pine** (`#4B6755`): High-contrast text hierarchy across Latin and Indic glyphs.
- **Hairline Mint** (`#D4EBDC`) and **Emerald Frame** (`#6FD390`): Card borders and vertical leg connectors.

### Named Rules
**The Outdoor Emerald Contrast Rule.** Any solid green surface carrying white text or icons MUST use `#047826` (`--accent-accessible`) or darker (`#03541B`); bright `#07B53B` (`--accent-signal`) is strictly reserved for strokes, logo accents (`ck`), halos, and ring pulses.

**The Single-Amber Signal Rule.** Amber tones (`#FEF3C7` / `#F59E0B` / `#92400E`) mark only two concepts: last-mile bike/auto modes and live 30-minute street hazards. Do not dilute amber onto generic decorative badges.

## Typography

**Display Font:** `Lexend` (`600`, `700`, `800`), paired with `Noto Sans Tamil`, `Noto Sans Kannada`, and `Noto Sans Devanagari`.
**Body Font:** `Manrope` (`500`, `600`, `700`, `800`), paired with Indic Noto Sans fonts and `"Nirmala UI"`.

**Character:** Wide, geometric, open-counter apertures from `Lexend` keep display numerals (`18 mins`, `Est. ₹55`) and lowercase `picko` wordmarks steady at a glance on moving buses and motorcycles, while `Manrope` handles dense multi-script leg names and voice scripts cleanly.

### Hierarchy
- **Display** (`800` / `clamp(1.4375rem, 2.5vw, 2.625rem)` / `1.0–1.15` line-height, `-0.02em` to `-0.03em` tracking): Desktop `picko` (`42px`), Splash `picko` (`44px`), and primary ETA/Fare metrics (`23px–28px`, `.tabular-metrics`).
- **Headline** (`700` / `19px–25px` / `1.2` line-height): Desktop card headings (`Everyday Access For All`) and Voice Intake prompts (`இப்போது எங்கே போக வேண்டும்?`).
- **Title** (`700` / `13px–16px` / `1.3`): Card subheads, transit leg labels, and button labels.
- **Body** (`500–600` / `11px–14px` / `1.45–1.5`): Bilingual voice scripts (`Tamil` / `Tanglish` / `Kannada` / `Hindi`), driver landmark cards, and guide copy.
- **Label** (`700` / `10.5px–12.5px`): Sentence/Title Case tags, city selectors, and route chips. Always avoid uppercase micro-kickers above headings.

### Named Rules
**The Bilingual Case & Script Integrity Rule.** Keep UI labels in clean Sentence Case or Title Case (`Live Functioning App`, `Tap to Speak`, `Quick phrases`, `Best Move`)—never apply CSS `text-transform: uppercase` tracking kickers over Indic or Latin headings, and always pair Tamil/Kannada/Hindi strings with explicit `lang="ta" | "kn" | "hi" | "en"` attributes and `tabular-nums` on numbers.

## Layout

- **Desktop Split Grid (`>= 1024px`, `max-w-[1220px]`):**
  - Top Header Bar (`px-8 pt-6 pb-4`): Horizontal flex bar with `picko` wordmark + `Voice-First Indian Transit Decider` on left, `Chennai · MAA | Bengaluru · BLR` city switcher pill on right.
  - Main Workspace (`grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-10 items-center`): Left 60% hosts the interactive `390px × 768px` curved iPhone 18 Pro frame over a centered `620px` radial `KolamHalo`; right 40% stacks `Everyday Access For All` and `Speak your destination...` quote cards with `20px` (`gap-5`) vertical cadence.
- **Phone Viewport & Mobile (`< 1024px` or inside `Iphone18ProFrame`):**
  - Edge-to-edge vertical flex stack with generous `>= 48px` (`min-h-12`) interactive tap targets everywhere.
  - All primary Decision Card sections (`Back/Replay`, `Best Move` card, `Voice Script`, optional crowd warning, primary CTA, driver card, 3 deep-link buttons, `Cheapest`/`Fastest` swap grid, `Report Street Delay (3s)`) pack cleanly into the `768px` inner viewport without bottom clipping.

## Elevation & Depth

Picko relies on **crisp emerald perimeter strokes and physical 3D press-edges** rather than heavy murky drop shadows:
- **Ambient Surface Shadow** (`0 14px 34px -16px rgba(7, 181, 59, 0.20)`): Whisper-light mint halo separating desktop showcase cards from `#F4FBF6`.
- **Hardware Chassis Shadow** (`0 28px 60px -20px rgba(15, 36, 23, 0.34)`): Grounds the dark titanium iPhone 18 Pro outer bezel on desktop.
- **Tactile Button Ledge** (`border-bottom: 4px solid #03541B` + `0 8px 18px -6px rgba(4, 120, 38, 0.36)`): Depresses (`translateY(2px)`, `border-bottom-width: 2px`) on click/tap for crisp Duolingo-inspired physical feedback.
- **Flat-By-Default Interiors:** Within cards and inputs, hierarchy is created through background tints (`#FFFFFF` vs `#EAF7EE` vs `#F4FBF6`) and `1px–2px` emerald borders—not stacked elevation shadows.

## Shapes

- **Curved Hardware Silhouette (`48px` outer / `40px` inner bezel):** Smooth continuous radii mimicking the iPhone 18 Pro edge-to-edge OLED frame.
- **Soft Architectural Containers (`18px–24px`):** Decision Card, Quick Guide card, BottomSheet (`rounded-t-[24px]`), and Desktop Showcase cards.
- **Interactive Controls (`10px–16px` + Pill `9999px`):** Buttons (`14px`–`16px`), selects and dictation tray (`12px`), Quick Phrases (`12px`), step chips/voice orb/city switcher (`9999px`).
- **Kolam SVG Filigree (`KolamArt.tsx`):** `1.5px–2px` stroke geometry with pulli dots, sikku corner loops (`KolamCorner`), temple crown lotus arches (`KolamArch`), and 16-petal concentric radial `KolamHalo` positioned clear of interactive button edges.

## Components

Tactile buttons, emerald-framed cards, and uncluttered dictation surfaces prioritize rapid 5-second voice action.

### Tactile Green Primary CTA (`.btn-tactile-green`)
- **Shape:** `14px` radius (`16px` on Splash `Enter Picko`), `min-h-12` (`48px`–`52px`).
- **Colors:** `#047826` fill, `#FFFFFF` text, `4px` bottom `#03541B` depth edge.
- **States:** Hover darkens to `#036921`; active translates `2px` down with `2px` edge. Focus uses `2px` `#047826` outline with offset.

### Tactile White Secondary Action (`.btn-tactile-white`)
- **Shape:** `10px–14px` radius, `min-h-12` (`48px`).
- **Colors:** `#FFFFFF` fill, `#0F2417` text, `2px` `#D4EBDC` border with `4px` bottom edge.
- **Hover / Active:** Shifts background to `#EAF7EE`, border to `#6FD390`, compresses `2px` on tap.

### Hero Concentric Voice Orb (`VoiceCanvasShell`)
- **Structure:** Single unified `<button>` uniting a `108px × 108px` radial pulse (`kolam-orb-pulse`) + `74px` `#047826` core (Mic + dynamic audio-level EQ bars) + integrated `"பேச தட்டவும் · Tap to Speak"` tactile pill directly beneath. Never pairs with a redundant duplicate speak button elsewhere on the screen.

### Wispr Flow Dictation Surface (`#picko-wispr-dictation`)
- **Style:** `#F4FBF6` inset tray, `12px` radius, `1px` `#6FD390` border, `rows={2}` wrap so Indic placeholders never clip mid-word.
- **Focus:** `caret-color: #047826`, focus indicator ring (`#07B53B/25`), auto-submits cleanly ~750ms after dictation burst pause.

### Showcase & Decision Cards
- **Desktop Showcase (`DesktopShowcasePanel`):** `22px` card radius, `2px` `#07B53B/75` perimeter border, `64px` corner `KolamCorner` filigree in `#047826/65`, and unboxed `mix-blend-multiply` vehicle art directly on `#FFFFFF`.
- **Decision Card (`DecisionCard`):** `18px` outer card with compact leg rows, Tamil+Tanglish voice guidance tray, optional `#FEF3C7` crowd alert banner, `48px` primary deep link, landmark copy bar, `Rapido | Uber | Metro QR` grid, `Cheapest`/`Fastest` swap tiles, and `Report Street Delay (3s)`.

## Do's and Don'ts

### Do:
- **Do** use `#047826` (`--accent-accessible`) for every solid green surface containing white text (`>= 5.3:1` WCAG AA compliance outdoors).
- **Do** keep `48px` (`min-h-12`) minimum height on all mobile/in-phone tap targets including dropdowns, quick phrases, alternate route cards, and deep links.
- **Do** place flat-shaded vehicle illustrations directly on `#FFFFFF` with `mix-blend-multiply` rather than wrapping each vehicle inside a miniature bordered box.
- **Do** give every localized phrase an explicit `lang` attribute (`ta`, `kn`, `hi`, `en`) and test both `Chennai · MAA` and `Bengaluru · BLR` city switches.

### Don't:
- **Don't** place uppercase micro-eyebrows/kickers above headings or section titles (`text-transform: uppercase` + tracked `11px` labels fail accessibility/slop checks).
- **Don't** overlap `KolamCorner` SVGs behind full-width action buttons (`Enter Picko` stays clear with generous bottom breathing room).
- **Don't** truncate dynamic Indic leg titles or driver landmark instructions with `truncate` / ellipses inside primary decision blocks.
- **Don't** re-introduce a second competing `"Tap to Speak"` CTA alongside the hero concentric voice orb.
