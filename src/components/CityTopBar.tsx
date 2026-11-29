"use client";

import { BookOpen, ChevronDown, Globe, MapPin } from "lucide-react";
import type { CityCode, ReplyLang } from "@/lib/transit/schema";

export type UiLangChoice = "auto" | ReplyLang;

interface CityTopBarProps {
  cityCode: CityCode;
  langChoice: UiLangChoice;
  resolvedLang: ReplyLang;
  onCityChange: (city: CityCode) => void;
  onLangChange: (lang: UiLangChoice) => void;
  onOpenGuide?: () => void;
}

const CITY_OPTIONS: Array<{ code: CityCode; label: string }> = [
  { code: "MAA", label: "Chennai - MAA" },
  { code: "BLR", label: "Bengaluru - BLR" },
];

const AUTO_LANG_HINT: Record<ReplyLang, string> = {
  ta: "Auto · தமிழ்",
  kn: "Auto · ಕನ್ನಡ",
  hi: "Auto · हिंदी",
  en: "Auto · EN",
};

const LANG_OPTIONS: Array<{ value: UiLangChoice; label: string; lang: string }> = [
  { value: "ta", label: "தமிழ் (TA)", lang: "ta" },
  { value: "kn", label: "ಕನ್ನಡ (KN)", lang: "kn" },
  { value: "hi", label: "हिंदी (HI)", lang: "hi" },
  { value: "en", label: "English", lang: "en" },
];

export function CityTopBar({
  cityCode,
  langChoice,
  resolvedLang,
  onCityChange,
  onLangChange,
  onOpenGuide,
}: CityTopBarProps) {
  return (
    <header className="pt-2 pb-1.5 space-y-2">
      {/* Primary In-Phone Brand Row: Guide button + Picko logo + Language selector */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onOpenGuide ? (
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Open Picko Welcome and Guide"
              title="Open Picko Welcome & Guide"
              className="min-h-12 min-w-12 px-2.5 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-emerald)] text-[var(--ink-primary)] hover:bg-[var(--accent-mint-soft)] inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
            >
              <BookOpen className="h-4 w-4 text-[var(--accent-accessible)]" strokeWidth={2.2} aria-hidden="true" />
              <span className="text-[12px] font-bold hidden sm:inline">Guide</span>
            </button>
          ) : null}

          <span className="font-display text-[25px] leading-none font-bold tracking-tight text-[var(--ink-primary)]">
            pi<span className="text-[var(--accent-signal)]">ck</span>o
          </span>
        </div>

        <div className="relative shrink-0 min-w-[126px]">
          <label htmlFor="picko-lang-select" className="sr-only">
            Select Interface Language
          </label>
          <Globe
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--accent-accessible)]"
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <select
            id="picko-lang-select"
            value={langChoice}
            onChange={(e) => onLangChange(e.target.value as UiLangChoice)}
            className="w-full min-h-12 appearance-none bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[12.5px] font-bold pl-8 pr-7 rounded-[12px] border border-[var(--border-emerald)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-accessible)] cursor-pointer"
          >
            <option value="auto" lang={resolvedLang}>
              {AUTO_LANG_HINT[resolvedLang]}
            </option>
            {LANG_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} lang={opt.lang}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-secondary)]"
            strokeWidth={2.2}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Mobile-only city selector (desktop uses the top hero pill switcher) */}
      <div className="relative lg:hidden">
        <label htmlFor="picko-city-select" className="sr-only">
          Select City
        </label>
        <MapPin
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--accent-accessible)]"
          strokeWidth={2.2}
          aria-hidden="true"
        />
        <select
          id="picko-city-select"
          value={cityCode}
          onChange={(e) => onCityChange(e.target.value as CityCode)}
          className="w-full min-h-12 appearance-none bg-[var(--bg-card)] text-[var(--ink-primary)] text-[14px] font-bold pl-9 pr-8 rounded-[12px] border border-[var(--border-emerald)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-accessible)] cursor-pointer"
        >
          {CITY_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-secondary)]"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </div>
    </header>
  );
}
