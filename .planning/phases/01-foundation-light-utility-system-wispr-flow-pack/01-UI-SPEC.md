---
phase: 1
slug: foundation-light-utility-system-wispr-flow-pack
status: approved
shadcn_initialized: false
preset: none
created: 2026-11-26
updated: 2026-11-27
---

# Phase 1 — UI Design Contract

> Canonical LINE-inspired Light Utility Design Contract aligned with `mobile_ui_ux_design_architecture_bhasharoute.md` and `REQUIREMENTS.md`.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | Tailwind CSS v4 + CSS Custom Properties (`:root` light-locked) |
| Preset | LINE-Inspired Light Utility (Anti-Slop, Zero-Dark-Mode, Zero-Emoji) |
| Component library | None (custom accessible primitives with 48px minimum hit areas) |
| Icon library | `lucide-react` (strictly 2px stroke geometric vector icons, zero emojis) |
| Font | `Inter`, `Noto Sans`, `Noto Sans Tamil`, `Nirmala UI`, `Noto Sans Kannada`, `Noto Sans Devanagari`, sans-serif |

---

## Spacing Scale

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps, inline tag padding (`rounded-[4px]` for primary CTA & constraint tags) |
| sm | 8px | Compact element spacing, chip gaps |
| md | 16px | Page outer horizontal gutter (`px-4`), secondary control radius (`10px` on `sm` controls) |
| lg | 24px | Internal card padding (`p-6`), bottom sheet padding |
| xl | 32px | Major vertical rhythm |
| 2xl | 48px | Minimum interactive tap target floor (`min-h-12 min-w-12`) |

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Display Metric | 36px | 700 | 42px (`tabular-nums`) |
| Screen Headline | 28px | 700 | 34px (`text-wrap: balance`) |
| Card Title / Sheet Header | 18px–20px | 700 | 24px–28px |
| Body / Transcript | 16px | 400 | 24px (Indic-safe 1.5 ratio) |
| Small / Label / Button | 13px–15px | 500–600 | 20px–22px |

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Page Ground | `#f7f8f9` | Full-viewport background (`color-scheme: light`) |
| Card Canvas | `#ffffff` | Primary cards, bottom sheets, secondary buttons |
| Primary Ink | `#1e1e1e` | Headlines, primary metrics, primary CTA fill (`#ffffff` text, 16.8:1 contrast) |
| Secondary Ink | `#616161` | Subtitles, route leg descriptions, helper copy (`>= 5.8:1`) |
| Muted Ink | `#666666` | Placeholders, `Est.` disclaimers, micro-labels (`>= 5.39:1` on `#f7f8f9`) |
| Signature Green | `#07b53b` | Non-text live voice signal dot and active listening border |
| Accessible Green | `#047826` | Green text on `#ffffff` (`5.54:1`) and `#f7f8f9` (`5.20:1`) surfaces |
| Hairline Border | `#e6e8eb` | 1px card framing and internal dividers |
| Alert Amber | `#b45309` / `#fef3c7` | Street crowd-report notices and noise retry banners (`4.51:1`) |

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Top Bar City Options | `Chennai - MAA`, `Bengaluru - BLR` |
| Top Bar Language Switcher | `Auto`, `தமிழ்`, `ಕನ್ನಡ`, `हिंदी`, `EN` |
| Screen 1 Headline | `Where are you heading now?` (with regional subtitle when non-EN selected) |
| Screen 1 Subhead | `Speak your destination, budget, or rain constraint in your language.` |
| Origin Selector Label | `From:` (defaults to active city's primary hub, switchable across all 32 city hubs) |
| Card Header Setup Trigger | `Wispr Flow Setup` (`min-h-12`, opens `Wispr Flow Pro Transit Pack` sheet) |
| Primary Thumb Trigger | `TAP TO SPEAK` |
| Secondary Thumb Trigger | `Report Street Delay (3s)` |
| Wispr Flow Sheet Actions | `Download Dictionary (CSV)`, `Download Snippets (JSON)`, `Copy All Terms` |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS (Zero emojis, zero dark gradients, 2px Lucide icons)
- [x] Dimension 3 Color: PASS (`#f7f8f9`/`#ffffff`/`#1e1e1e`/`#07b53b`/`#047826`/`#666666`)
- [x] Dimension 4 Typography: PASS (Indic-safe font stacks + per-element `lang` attributes)
- [x] Dimension 5 Spacing: PASS (16px page padding, 24px card padding, 48px touch floor)
- [x] Dimension 6 Registry Safety: PASS (Zero third-party UI registries)

**Approval:** approved 2026-11-27
