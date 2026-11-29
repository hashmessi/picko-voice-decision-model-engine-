"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Mic, ShieldAlert, Sparkles, Volume2 } from "lucide-react";
import type { CityCode, ReplyLang } from "@/lib/transit/schema";
import { KolamArch, KolamCorner } from "./KolamArt";

interface SplashAndGuideFlowProps {
  stage: "splash" | "guide";
  cityCode: CityCode;
  lang: ReplyLang;
  onEnterFromSplash: () => void;
  onSkipToApp: () => void;
  onCompleteGuide: () => void;
}

const SPLASH_LOCALIZED: Record<
  ReplyLang,
  { quote: string; enterSuffix: string; startSuffix: string }
> = {
  ta: {
    quote: "உங்கள் வழியைச் சொல்லுங்கள் · எளிய பயணம்!",
    enterSuffix: "· உள்ளே செல்",
    startSuffix: "· பேசத் தொடங்கு",
  },
  kn: {
    quote: "ನಿಮ್ಮ ದಾರಿಯನ್ನು ಹೇಳಿ · ಸುಲಭ ಪ್ರಯಾಣ!",
    enterSuffix: "· ಒಳಗೆ ಬನ್ನಿ",
    startSuffix: "· ಮಾತನಾಡಿ",
  },
  hi: {
    quote: "अपना रास्ता बोलें · स्मार्ट सफ़र चुनें!",
    enterSuffix: "· प्रवेश करें",
    startSuffix: "· बोलना शुरू करें",
  },
  en: {
    quote: "Voice in, smartest hybrid transit move out.",
    enterSuffix: "",
    startSuffix: "",
  },
};

const GUIDE_CARDS: Array<{
  id: string;
  title: string;
  localByLang: Record<ReplyLang, string>;
  body: string;
  image: string;
  imageAlt: string;
  badge: string;
  icon: typeof Mic;
}> = [
  {
    id: "voice",
    title: "Speak Naturally in Your Tongue",
    localByLang: {
      ta: "தமிழ், Tanglish, ಕನ್ನಡ, हिंदी-ல் பேசுங்கள்",
      kn: "ಕನ್ನಡ, Kanglish, தமிழ், हिंदीಯಲ್ಲಿ ಮಾತನಾಡಿ",
      hi: "हिंदी, Hinglish, தமிழ் या ಕನ್ನಡ में बोलें",
      en: "Speak in Tamil, Tanglish, Kannada, Hindi or English",
    },
    body: "Tap Speak or use Wispr Flow Pro. Self-correct anytime—say 'Rs 60... illa Rs 80 ok, mazhai' and Picko locks your exact constraint.",
    image: "/illustrations/metro-train.jpg",
    imageAlt: "Modern green and white Indian Metro train",
    badge: "Wispr Flow + Mic",
    icon: Mic,
  },
  {
    id: "hybrid",
    title: "Beat Auto Surge with Hybrid Moves",
    localByLang: {
      ta: "மெட்ரோ + ராபிடோ வழியால் பணம் மிச்சம்",
      kn: "ಮೆಟ್ರೋ + ರಾಪಿಡೋ ಮೂಲಕ ಹಣ ಉಳಿಸಿ",
      hi: "मेट्रो + रैपिडो से किराया और समय बचाएं",
      en: "Save up to 60% vs direct autos",
    },
    body: "Picko stitches Metro/Suburban Rail with Last-Mile Rapido or Auto, shows exit gates, and speaks directions in your mother tongue.",
    image: "/illustrations/rapido-bike.jpg",
    imageAlt: "Green and amber motorbike taxi",
    badge: "Save up to 60%",
    icon: Volume2,
  },
  {
    id: "street",
    title: "Live 30-Minute Street Truth",
    localByLang: {
      ta: "3 வினாடி சாலை தாமத எச்சரிக்கை",
      kn: "3 ಸೆಕೆಂಡ್ ರಸ್ತೆ ತಡೆ ಎಚ್ಚರಿಕೆ",
      hi: "3 सेकंड लाइव रास्ता देरी अलर्ट",
      en: "Crowdsourced 30-minute hazard rerouting",
    },
    body: "Waterlogging at Saidapet or auto surge at Silk Board? Report in 3 seconds and Picko reroutes commuters around that hub for 30 minutes.",
    image: "/illustrations/auto-rickshaw.jpg",
    imageAlt: "Green and yellow Indian auto-rickshaw",
    badge: "30m Crowd Moat",
    icon: ShieldAlert,
  },
];

export function SplashAndGuideFlow({
  stage,
  cityCode,
  lang,
  onEnterFromSplash,
  onSkipToApp,
  onCompleteGuide,
}: SplashAndGuideFlowProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const effectiveSplashLang: ReplyLang =
    lang === "en" && cityCode === "BLR" ? "kn" : lang;
  const splashCopy = SPLASH_LOCALIZED[effectiveSplashLang];

  if (stage === "splash") {
    return (
      <main className="flex-1 flex flex-col justify-between bg-[var(--bg-card)] text-[var(--ink-primary)] px-5 py-5 relative overflow-hidden min-h-dvh lg:min-h-full">
        {/* Top Skip button clear of top-left kolam corner */}
        <KolamCorner
          position="tl"
          className="absolute top-1 left-1 w-11 h-11 text-[var(--accent-signal)]/35"
        />
        <div className="relative z-20 flex items-center justify-end">
          <button
            type="button"
            onClick={onSkipToApp}
            className="min-h-12 px-3 text-[13px] font-bold text-[var(--accent-accessible)] hover:bg-[var(--bg-surface)] rounded-[12px] cursor-pointer"
          >
            Skip to Voice &rarr;
          </button>
        </div>

        {/* Center Hero: Full-width Temple Kolam Arch + Picko Emblem + Short Neat Quote */}
        <div className="relative z-10 flex flex-col items-center text-center px-1 my-auto">
          <KolamArch className="w-full max-w-[330px] text-[var(--accent-signal)] -mb-6" />

          <div className="h-16 w-16 rounded-[20px] bg-[var(--accent-accessible)] text-white flex items-center justify-center shadow-[0_4px_0_var(--accent-depth),0_10px_24px_-6px_rgba(4,120,38,0.45)]">
            <Mic className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
          </div>

          <h1 className="mt-3.5 font-display text-[44px] leading-[48px] font-extrabold tracking-[-0.03em] text-[var(--ink-primary)]">
            pi<span className="text-[var(--accent-signal)]">ck</span>o
          </h1>
          <p className="mt-1 text-[14px] font-bold text-[var(--accent-accessible)]">
            Voice In, Decision Out
          </p>

          <blockquote className="mt-4 rounded-[18px] bg-[var(--bg-surface)] border border-[var(--border-emerald)] px-4 py-3 max-w-[310px]">
            <p className="font-display text-[16px] leading-[22px] font-semibold text-[var(--ink-primary)]">
              &ldquo;Speak your destination in 5 seconds—save &#8377;&#8377; and skip surge chaos.&rdquo;
            </p>
            <p lang={effectiveSplashLang} className="mt-1 text-[13px] font-bold text-[var(--accent-accessible)]">
              {splashCopy.quote}
            </p>
          </blockquote>

          <div className="mt-4 flex items-center justify-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/metro-train.jpg"
              alt="Metro"
              className="h-11 w-14 object-contain mix-blend-multiply"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/city-bus.jpg"
              alt="City Bus"
              className="h-11 w-14 object-contain mix-blend-multiply"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/auto-rickshaw.jpg"
              alt="Auto"
              className="h-11 w-14 object-contain mix-blend-multiply"
            />
          </div>
        </div>

        {/* Bottom Primary Enter CTA with generous bottom breathing room */}
        <div className="relative z-20 pt-3 pb-3">
          <button
            type="button"
            onClick={onEnterFromSplash}
            className="w-full min-h-[52px] rounded-[16px] btn-tactile-green font-display text-[17px] font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Enter Picko</span>
            {splashCopy.enterSuffix ? (
              <span lang={effectiveSplashLang} className="text-[14px] font-semibold opacity-95">
                {splashCopy.enterSuffix}
              </span>
            ) : null}
            <ArrowRight className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </main>
    );
  }

  const card = GUIDE_CARDS[cardIndex];
  const Icon = card.icon;
  const isLast = cardIndex === GUIDE_CARDS.length - 1;
  const localLine = card.localByLang[effectiveSplashLang];

  return (
    <main className="flex-1 flex flex-col justify-between bg-[var(--bg-card)] text-[var(--ink-primary)] px-5 py-4 relative overflow-hidden min-h-dvh lg:min-h-full">
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--accent-accessible)]">
          <Sparkles className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          <span>Quick Guide ({cardIndex + 1}/3)</span>
        </div>
        <button
          type="button"
          onClick={onSkipToApp}
          className="min-h-12 px-3 text-[13px] font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] rounded-[12px] cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Main Guide Card with unboxed floating illustration */}
      <section className="relative z-10 my-auto py-2">
        <div className="rounded-[24px] bg-[var(--bg-surface)] border-2 border-[var(--border-emerald)] p-5 text-center shadow-[0_10px_28px_-14px_rgba(7,181,59,0.24)]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-emerald)] text-[12px] font-bold text-[var(--accent-accessible)]">
            <Icon className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
            <span>{card.badge}</span>
          </span>

          <div className="mt-3 mx-auto h-36 w-52 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={card.image}
              alt={card.imageAlt}
              className="h-full w-full object-contain mix-blend-multiply"
            />
          </div>

          <h2 className="mt-3 font-display text-[21px] leading-[26px] font-bold text-[var(--ink-primary)]">
            {card.title}
          </h2>
          <p lang={effectiveSplashLang} className="mt-1 text-[13.5px] font-bold text-[var(--accent-accessible)]">
            {localLine}
          </p>
          <p className="mt-2 text-[13.5px] leading-[20px] text-[var(--ink-secondary)] font-medium">
            {card.body}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Guide steps">
          {GUIDE_CARDS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === cardIndex}
              aria-label={`Guide step ${idx + 1}`}
              onClick={() => setCardIndex(idx)}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === cardIndex
                  ? "w-8 bg-[var(--accent-accessible)]"
                  : "w-2.5 bg-[var(--border-emerald)]"
              }`}
            />
          ))}
        </div>
      </section>

      <div className="relative z-10 flex items-center gap-2.5 pt-2">
        {cardIndex > 0 ? (
          <button
            type="button"
            onClick={() => setCardIndex((prev) => Math.max(0, prev - 1))}
            className="min-h-12 px-4 rounded-[14px] btn-tactile-white text-[14px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
            <span>Back</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => {
            if (isLast) {
              onCompleteGuide();
            } else {
              setCardIndex((prev) => Math.min(GUIDE_CARDS.length - 1, prev + 1));
            }
          }}
          className="flex-1 min-h-12 rounded-[14px] btn-tactile-green font-display text-[15.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{isLast ? "Start Speaking" : "Next"}</span>
          {isLast && splashCopy.startSuffix ? (
            <span lang={effectiveSplashLang} className="text-[13px] font-semibold opacity-95">
              {splashCopy.startSuffix}
            </span>
          ) : null}
          {!isLast ? <span>&rarr;</span> : <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
        </button>
      </div>
    </main>
  );
}
