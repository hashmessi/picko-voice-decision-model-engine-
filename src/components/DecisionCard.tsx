"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Bus,
  Car,
  Check,
  Copy,
  ExternalLink,
  Footprints,
  TrainFront,
  Volume2,
} from "lucide-react";
import { buildExecutionPackage } from "@/lib/execution/deeplinks";
import type { RouteLeg, RouteOption, RouteResponse } from "@/lib/routing/schema";
import { speakRouteInstruction, stopRouteSpeech } from "@/lib/speech/tts";
import type { ReplyLang, TransitMode } from "@/lib/transit/schema";

interface DecisionCardProps {
  route: RouteResponse;
  tags: string[];
  onBack: () => void;
  onOpenStreetReport?: () => void;
}

type ActiveSlot = "best" | "cheapest" | "fastest";

const SLOT_LABELS: Record<ReplyLang, Record<ActiveSlot, string>> = {
  ta: { best: "சிறந்த வழி · Best Move", cheapest: "குறைந்த கட்டணம் · Cheapest", fastest: "விரைவான வழி · Fastest" },
  kn: { best: "ಉತ್ತಮ ಮಾರ್ಗ · Best Move", cheapest: "ಕಡಿಮೆ ದರ · Cheapest", fastest: "ವೇಗದ ಮಾರ್ಗ · Fastest" },
  hi: { best: "सबसे सही रास्ता · Best Move", cheapest: "सबसे सस्ता · Cheapest", fastest: "सबसे तेज़ · Fastest" },
  en: { best: "Best Move", cheapest: "Cheapest", fastest: "Fastest" },
};

const CARD_UI_COPY: Record<
  ReplyLang,
  {
    saves: (rs: number) => string;
    otherOptions: string;
    cheapest: string;
    fastest: string;
    bestMove: string;
    copyDriver: string;
    copied: string;
    reportDelay: string;
  }
> = {
  ta: {
    saves: (rs) => `ரூ.${rs} மிச்சம்`,
    otherOptions: "மற்ற வழிகள் · Other Options",
    cheapest: "குறைந்த கட்டணம்",
    fastest: "விரைவு",
    bestMove: "சிறந்த வழி",
    copyDriver: "ஓட்டுநர் முகவரி",
    copied: "நகலெடுத்தது",
    reportDelay: "சாலை தாமதம் அறிவி (3s)",
  },
  kn: {
    saves: (rs) => `Rs ${rs} ಉಳಿತಾಯ`,
    otherOptions: "ಇತರ ಆಯ್ಕೆಗಳು · Other Options",
    cheapest: "ಕಡಿಮೆ ದರ",
    fastest: "ವೇಗ",
    bestMove: "ಉತ್ತಮ ಮಾರ್ಗ",
    copyDriver: "ಡ್ರೈವರ್ ಕಾರ್ಡ್",
    copied: "ಕಾಪಿ ಆಗಿದೆ",
    reportDelay: "ರಸ್ತೆ ತಡೆ ವರದಿ (3s)",
  },
  hi: {
    saves: (rs) => `Rs ${rs} बचत`,
    otherOptions: "अन्य विकल्प · Other Options",
    cheapest: "सबसे सस्ता",
    fastest: "सबसे तेज़",
    bestMove: "बेहतर रास्ता",
    copyDriver: "ड्राइवर कार्ड",
    copied: "कॉपी हो गया",
    reportDelay: "रास्ता देरी बताएं (3s)",
  },
  en: {
    saves: (rs) => `Saves Rs ${rs}`,
    otherOptions: "Other Options",
    cheapest: "Cheapest",
    fastest: "Fastest",
    bestMove: "Best Move",
    copyDriver: "Copy Driver Card",
    copied: "Copied",
    reportDelay: "Report Street Delay (3s)",
  },
};

const BACK_LABEL: Record<ReplyLang, string> = {
  ta: "புதிய குரல் · Ask",
  kn: "ಹೊಸ ಧ್ವನಿ · Ask",
  hi: "नया सवाल · Ask",
  en: "New Voice Query",
};

const REPLAY_LABEL: Record<ReplyLang, string> = {
  ta: "மீண்டும் கேள்",
  kn: "ಮತ್ತೆ ಕೇಳಿ",
  hi: "फिर सुनें",
  en: "Replay Audio",
};

function ModeBadge({ mode }: { mode: TransitMode }) {
  if (mode === "metro" || mode === "suburban_rail") {
    return (
      <div className="h-8 w-8 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-emerald)] flex items-center justify-center shrink-0">
        <TrainFront className="h-4 w-4 text-[var(--accent-accessible)]" strokeWidth={2.2} aria-hidden="true" />
      </div>
    );
  }
  if (mode === "bus") {
    return (
      <div className="h-8 w-8 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-emerald)] flex items-center justify-center shrink-0">
        <Bus className="h-4 w-4 text-[var(--accent-accessible)]" strokeWidth={2.2} aria-hidden="true" />
      </div>
    );
  }
  if (mode === "rapido") {
    return (
      <div className="h-8 w-8 rounded-[10px] bg-[#FEF3C7] border border-[#FCD34D] flex items-center justify-center shrink-0">
        <Bike className="h-4 w-4 text-[#92400E]" strokeWidth={2.2} aria-hidden="true" />
      </div>
    );
  }
  if (mode === "auto") {
    return (
      <div className="h-8 w-8 rounded-[10px] bg-[#FEF3C7] border border-[#FCD34D] flex items-center justify-center shrink-0">
        <Car className="h-4 w-4 text-[#92400E]" strokeWidth={2.2} aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="h-8 w-8 rounded-[10px] bg-[var(--bg-ground)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
      <Footprints className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={2.2} aria-hidden="true" />
    </div>
  );
}

function LegRow({
  leg,
  isEstimate,
  replyLang,
}: {
  leg: RouteLeg;
  isEstimate: boolean;
  replyLang: ReplyLang;
}) {
  const fareDisplay =
    leg.fareInr === 0
      ? "Free"
      : isEstimate && (leg.mode === "rapido" || leg.mode === "auto")
        ? `Est. Rs ${leg.fareInr}`
        : `Rs ${leg.fareInr}`;
  const displayLabel = replyLang !== "en" && leg.localLabel ? leg.localLabel : leg.label;
  const displayFrom = replyLang !== "en" && leg.localFromName ? leg.localFromName : leg.fromName;
  const displayTo = replyLang !== "en" && leg.localToName ? leg.localToName : leg.toName;

  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-start gap-2 min-w-0">
        <ModeBadge mode={leg.mode} />
        <div className="min-w-0">
          <p lang={replyLang} className="text-[13px] leading-[17px] font-bold text-[var(--ink-primary)]">
            {displayLabel}
          </p>
          <p lang={replyLang} className="text-[11.5px] leading-[15px] text-[var(--ink-secondary)]">
            {displayFrom} &rarr; {displayTo}
          </p>
          {leg.landmarkHint ? (
            <p className="text-[10.5px] leading-[13.5px] font-medium text-[var(--ink-muted)]">
              {leg.landmarkHint}
            </p>
          ) : null}
        </div>
      </div>

      <div className="text-right shrink-0 tabular-metrics">
        <p className="text-[12.5px] leading-[16px] font-bold text-[var(--ink-primary)]">{leg.minutes}m</p>
        <p className="text-[11px] leading-[14px] font-semibold text-[var(--ink-secondary)]">{fareDisplay}</p>
      </div>
    </div>
  );
}

export function DecisionCard({
  route,
  tags,
  onBack,
  onOpenStreetReport,
}: DecisionCardProps) {
  const [activeSlot, setActiveSlot] = useState<ActiveSlot>("best");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);

  const activeOption: RouteOption = useMemo(() => {
    if (activeSlot === "cheapest") return route.cheapest;
    if (activeSlot === "fastest") return route.fastest;
    return route.bestMove;
  }, [activeSlot, route.bestMove, route.cheapest, route.fastest]);

  const execution = useMemo(
    () =>
      buildExecutionPackage(
        route.cityCode,
        route.originHub,
        route.destinationHub,
        activeOption,
        route.replyLang
      ),
    [activeOption, route.cityCode, route.destinationHub, route.originHub, route.replyLang]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      speakRouteInstruction(activeOption.voiceScript, route.replyLang, setIsSpeaking);
    }, 150);

    return () => {
      window.clearTimeout(timer);
      stopRouteSpeech();
    };
  }, [activeOption.voiceScript, route.replyLang]);

  function handleSlotSwap(nextSlot: ActiveSlot) {
    if (nextSlot === activeSlot) return;
    setIsSwapping(true);
    setActiveSlot(nextSlot);
    window.setTimeout(() => setIsSwapping(false), 150);
  }

  function handleReplayAudio() {
    speakRouteInstruction(activeOption.voiceScript, route.replyLang, setIsSpeaking);
  }

  function handleExecutePrimary() {
    if (typeof window !== "undefined") {
      window.open(execution.primaryUrl, "_blank", "noopener,noreferrer");
    }
  }

  async function handleCopyLandmark() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(execution.driverLandmarkCard);
        setCopiedCard(true);
        window.setTimeout(() => setCopiedCard(false), 2200);
      }
    } catch {
      // Ignore clipboard failures in restricted browser environments.
    }
  }

  const cardCopy = CARD_UI_COPY[route.replyLang];
  const secondaryCards: Array<{ slot: ActiveSlot; label: string; option: RouteOption }> = [
    activeSlot === "cheapest"
      ? { slot: "best", label: cardCopy.bestMove, option: route.bestMove }
      : { slot: "cheapest", label: cardCopy.cheapest, option: route.cheapest },
    activeSlot === "fastest"
      ? { slot: "best", label: cardCopy.bestMove, option: route.bestMove }
      : { slot: "fastest", label: cardCopy.fastest, option: route.fastest },
  ];

  return (
    <main className="flex-1 bg-[var(--bg-card)] text-[var(--ink-primary)] px-3 pt-1 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex flex-col justify-between w-full max-w-[440px] mx-auto">
      <div>
        <header className="min-h-12 pb-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopRouteSpeech();
              onBack();
            }}
            className="min-h-12 px-2.5 btn-tactile-white text-[12.5px] font-bold rounded-[12px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
            <span lang={route.replyLang} className="max-w-[140px]">
              {BACK_LABEL[route.replyLang]}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReplayAudio}
            aria-label="Replay spoken route instructions"
            className="min-h-12 px-2.5 bg-[var(--bg-surface)] text-[var(--accent-accessible)] text-[12.5px] font-bold rounded-[12px] border border-[var(--border-emerald)] hover:bg-[var(--accent-mint-soft)] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {isSpeaking ? (
              <span
                className="h-2 w-2 rounded-full bg-[var(--accent-signal)] animate-pulse"
                aria-hidden="true"
              />
            ) : null}
            <Volume2 className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
            <span lang={route.replyLang} className="max-w-[130px]">
              {REPLAY_LABEL[route.replyLang]}
            </span>
          </button>
        </header>

        <section
          aria-label="Recommended commute decision"
          className={`mt-1 bg-[var(--bg-card)] rounded-[18px] p-2.5 border-2 border-[var(--border-emerald)] shadow-[0_8px_20px_-14px_rgba(7,181,59,0.28)] transition-opacity duration-150 ${
            isSwapping ? "opacity-75" : "opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span
                lang={route.replyLang}
                className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--accent-accessible)] text-white text-[10.5px] font-bold"
              >
                {SLOT_LABELS[route.replyLang][activeSlot]}
              </span>
              <span className="text-[10.5px] font-bold text-[var(--ink-muted)] shrink-0">
                {route.isEstimate ? "Est." : "Live"}
              </span>
              {tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-0.5 bg-[var(--bg-surface)] text-[var(--accent-accessible)] text-[10.5px] font-bold rounded-full border border-[var(--border-emerald)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {activeOption.savingsVsDirectAutoInr > 0 ? (
              <span
                lang={route.replyLang}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-accessible)] tabular-metrics shrink-0"
              >
                {cardCopy.saves(activeOption.savingsVsDirectAutoInr)}
              </span>
            ) : null}
          </div>

          <div className="mt-1 flex items-baseline justify-between gap-2 tabular-metrics">
            <p className="font-display text-[23px] leading-[27px] font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              {activeOption.totalMinutes} mins
            </p>
            <p className="font-display text-[23px] leading-[27px] font-bold tracking-[-0.02em] text-[var(--accent-accessible)]">
              {route.isEstimate ? "Est. " : ""}&#8377;{activeOption.totalFareInr}
            </p>
          </div>

          <div className="mt-1.5 space-y-1">
            {activeOption.legs.map((leg, index) => (
              <div key={`${leg.mode}-${index}`}>
                <LegRow leg={leg} isEstimate={route.isEstimate} replyLang={route.replyLang} />
                {index < activeOption.legs.length - 1 ? (
                  <div
                    className="ml-4 my-0.5 h-1.5 w-[2px] bg-[var(--border-emerald)] rounded-full"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-1.5 pt-1 border-t border-[var(--border-hairline)] space-y-0.5 rounded-[10px] bg-[var(--bg-surface)] px-2.5 py-1.5">
            <p
              lang={route.replyLang}
              className="text-[11px] leading-[14.5px] font-bold text-[var(--ink-primary)]"
            >
              {activeOption.voiceScript}
            </p>
            {activeOption.tanglishSummary ? (
              <p className="text-[10.5px] leading-[13.5px] font-medium text-[var(--ink-secondary)]">
                {activeOption.tanglishSummary}
              </p>
            ) : null}
          </div>

          {route.crowdWarnings.length > 0 ? (
            <div
              role="status"
              className="mt-1.5 rounded-[10px] bg-[var(--alert-bg)] px-2.5 py-1 text-[11px] leading-[15px] font-bold text-[var(--alert-ink)] flex items-center gap-1.5"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{route.crowdWarnings[0]}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleExecutePrimary}
            className="mt-1.5 w-full min-h-12 px-3 text-center leading-tight rounded-[14px] btn-tactile-green font-display text-[13.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span lang={route.replyLang}>
              {route.replyLang !== "en" && activeOption.localCtaLabel
                ? activeOption.localCtaLabel
                : activeOption.ctaLabel}
            </span>
            <ExternalLink className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
          </button>

          <div className="mt-1.5 pt-1.5 border-t border-[var(--border-hairline)] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p
                lang={route.replyLang}
                className="text-[11px] leading-[14.5px] font-medium text-[var(--ink-secondary)] min-w-0"
                title={execution.driverLandmarkCard}
              >
                {route.replyLang !== "en"
                  ? `${route.destinationHub.localName} · ${route.destinationHub.exitGateLandmark}`
                  : execution.driverLandmarkCard}
              </p>
              <button
                type="button"
                onClick={() => void handleCopyLandmark()}
                className="min-h-12 px-2.5 btn-tactile-white text-[12px] font-bold rounded-[10px] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedCard ? (
                  <Check className="h-3.5 w-3.5 text-[var(--accent-signal)]" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                )}
                <span lang={route.replyLang}>{copiedCard ? cardCopy.copied : cardCopy.copyDriver}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <a
                href={execution.rapidoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-12 px-2 btn-tactile-white text-[12px] font-bold rounded-[10px] inline-flex items-center justify-center gap-1"
              >
                <span>Rapido</span>
                <ExternalLink className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
              </a>
              <a
                href={execution.uberUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-12 px-2 btn-tactile-white text-[12px] font-bold rounded-[10px] inline-flex items-center justify-center gap-1"
              >
                <span>Uber</span>
                <ExternalLink className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
              </a>
              <a
                href={execution.metroQrUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-12 px-2 btn-tactile-white text-[12px] font-bold rounded-[10px] inline-flex items-center justify-center gap-1"
              >
                <span>Metro QR</span>
                <ExternalLink className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </div>

      <section aria-label="Alternative route options" className="mt-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          {secondaryCards.map((card) => (
            <button
              key={card.slot}
              type="button"
              onClick={() => handleSlotSwap(card.slot)}
              className="min-h-12 px-2.5 py-1.5 bg-[var(--bg-card)] text-left rounded-[12px] border border-[var(--border-emerald)] hover:bg-[var(--bg-surface)] transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <p
                  lang={route.replyLang}
                  className="text-[10.5px] font-bold text-[var(--accent-accessible)]"
                >
                  {card.label}
                </p>
                <p className="text-[11.5px] font-bold text-[var(--ink-primary)] tabular-metrics shrink-0">
                  {card.option.totalMinutes}m · {route.isEstimate ? "~" : ""}&#8377;{card.option.totalFareInr}
                </p>
              </div>
              <p lang={route.replyLang} className="mt-0.5 text-[11.5px] leading-[15px] font-semibold text-[var(--ink-secondary)] truncate">
                {route.replyLang !== "en" && card.option.localTitle
                  ? card.option.localTitle
                  : card.option.title}
              </p>
            </button>
          ))}
        </div>

        {onOpenStreetReport ? (
          <button
            type="button"
            onClick={onOpenStreetReport}
            className="mt-1.5 w-full min-h-12 btn-tactile-white text-[12.5px] font-bold rounded-[12px] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4 text-[var(--alert-ink)]" strokeWidth={2.2} aria-hidden="true" />
            <span lang={route.replyLang}>{cardCopy.reportDelay}</span>
          </button>
        ) : null}
      </section>
    </main>
  );
}
