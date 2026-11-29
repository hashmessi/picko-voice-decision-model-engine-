"use client";

import { useEffect } from "react";
import { AlertTriangle, ChevronDown, Mic } from "lucide-react";
import type { HubSummary } from "@/lib/parser/schema";
import { speakRouteInstruction, stopRouteSpeech } from "@/lib/speech/tts";
import type { ReplyLang, TransitHub } from "@/lib/transit/schema";
import { BottomSheet } from "./BottomSheet";

interface ClarificationSheetProps {
  isOpen: boolean;
  mode: "ambiguous" | "noise";
  replyLang: ReplyLang;
  cityName: string;
  warningMessage: string | null;
  candidates: HubSummary[];
  quickHubs: TransitHub[];
  allHubs: TransitHub[];
  originHubId: string;
  onConfirmCandidate: (hub: HubSummary) => void;
  onPickHub: (hubId: string) => void;
  onSpeakAgain: () => void;
  onClose: () => void;
}

const SHEET_COPY: Record<
  ReplyLang,
  {
    eyebrow: string;
    ambiguousTitle: string;
    noiseTitle: string;
    speakAgain: string;
    allHubsPrefix: string;
  }
> = {
  ta: {
    eyebrow: "குரல் உறுதிப்படுத்தல்",
    ambiguousTitle: "சேருமிடத்தை உறுதிப்படுத்தவும்",
    noiseTitle: "சேருமிடத்தைத் தேர்ந்தெடுக்கவும்",
    speakAgain: "மீண்டும் பேசவும் · Speak Again",
    allHubsPrefix: "அனைத்து நிறுத்தங்கள்",
  },
  kn: {
    eyebrow: "ಧ್ವನಿ ದೃಢೀಕರಣ",
    ambiguousTitle: "ಗಮ್ಯಸ್ಥಾನವನ್ನು ದೃಢಪಡಿಸಿ",
    noiseTitle: "ನಿಲ್ದಾಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    speakAgain: "ಮತ್ತೆ ಮಾತನಾಡಿ · Speak Again",
    allHubsPrefix: "ಎಲ್ಲಾ ನಿಲ್ದಾಣಗಳು",
  },
  hi: {
    eyebrow: "आवाज़ पुष्टि",
    ambiguousTitle: "अपनी मंज़िल पक्की करें",
    noiseTitle: "फिर बोलें या स्टॉप चुनें",
    speakAgain: "फिर से बोलें · Speak Again",
    allHubsPrefix: "सभी स्टॉप",
  },
  en: {
    eyebrow: "Voice Recovery",
    ambiguousTitle: "Confirm your destination",
    noiseTitle: "Say destination or pick hub",
    speakAgain: "Speak Destination Again",
    allHubsPrefix: "All hubs",
  },
};

function buildClarificationPrompt(
  candidates: HubSummary[],
  lang: ReplyLang
): string {
  const first = candidates[0]?.name ?? "";
  const second = candidates[1]?.name ?? "";
  if (lang === "ta") {
    return `நீங்கள் ${first} அல்லது ${second} செல்ல வேண்டுமா?`;
  }
  if (lang === "kn") {
    return `ನೀವು ${first} ಅಥವಾ ${second} ಗೆ ಹೋಗಬೇಕಾ?`;
  }
  if (lang === "hi") {
    return `क्या आपको ${first} या ${second} जाना है?`;
  }
  return `Did you mean ${first} or ${second}?`;
}

export function ClarificationSheet({
  isOpen,
  mode,
  replyLang,
  cityName,
  warningMessage,
  candidates,
  quickHubs,
  allHubs,
  originHubId,
  onConfirmCandidate,
  onPickHub,
  onSpeakAgain,
  onClose,
}: ClarificationSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    if (mode === "ambiguous" && candidates.length >= 2) {
      const prompt = buildClarificationPrompt(candidates, replyLang);
      const timer = window.setTimeout(() => {
        speakRouteInstruction(prompt, replyLang);
      }, 120);
      return () => {
        window.clearTimeout(timer);
        stopRouteSpeech();
      };
    }
    if (mode === "noise" && warningMessage) {
      const timer = window.setTimeout(() => {
        speakRouteInstruction(warningMessage, replyLang);
      }, 120);
      return () => {
        window.clearTimeout(timer);
        stopRouteSpeech();
      };
    }
  }, [candidates, isOpen, mode, replyLang, warningMessage]);

  const copy = SHEET_COPY[replyLang];
  const title = mode === "ambiguous" ? copy.ambiguousTitle : copy.noiseTitle;

  return (
    <BottomSheet
      isOpen={isOpen}
      titleId="clarification-sheet-title"
      eyebrow={copy.eyebrow}
      title={title}
      closeAriaLabel="Close destination clarification"
      onClose={onClose}
    >
      {warningMessage ? (
        <div
          role="status"
          lang={replyLang}
          className="mt-3 rounded-[4px] bg-[var(--alert-bg)] px-3 py-2 text-[13px] leading-[19px] font-medium text-[var(--alert-ink)] flex items-start gap-2"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
          <span>{warningMessage}</span>
        </div>
      ) : null}

      {mode === "ambiguous" && candidates.length >= 2 ? (
        <div className="mt-4 space-y-2.5">
          {candidates.slice(0, 2).map((hub) => (
            <button
              key={hub.id}
              type="button"
              onClick={() => onConfirmCandidate(hub)}
              className="w-full min-h-12 px-4 py-3 bg-[var(--bg-card)] text-[var(--ink-primary)] text-[15px] font-semibold rounded-[10px] border border-[var(--ink-primary)] hover:bg-[var(--bg-ground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] cursor-pointer flex items-center justify-between gap-2 text-left"
            >
              <span>{hub.name}</span>
              <span lang={replyLang} className="text-[13px] font-medium text-[var(--ink-secondary)]">
                {hub.localName}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <button
            type="button"
            onClick={onSpeakAgain}
            lang={replyLang}
            className="w-full min-h-12 btn-tactile-green text-[15px] font-bold rounded-[14px] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mic className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            <span>{copy.speakAgain}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            {quickHubs.map((hub) => (
              <button
                key={hub.id}
                type="button"
                onClick={() => onPickHub(hub.id)}
                className="min-h-12 px-3 py-2 bg-[var(--bg-ground)] text-[var(--ink-primary)] text-[13px] font-semibold rounded-[10px] border border-[var(--border-hairline)] hover:bg-[var(--bg-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] cursor-pointer text-center"
              >
                {hub.name.replace(/\s+(Metro|Junction|Bus Terminus)$/i, "")}
              </button>
            ))}
          </div>

          <div className="relative">
            <label htmlFor="picko-clarify-all-hubs" className="sr-only">
              Choose any hub
            </label>
            <select
              id="picko-clarify-all-hubs"
              value=""
              onChange={(e) => onPickHub(e.target.value)}
              className="w-full min-h-12 appearance-none bg-[var(--bg-ground)] text-[var(--ink-primary)] text-[13px] font-medium pl-3 pr-8 rounded-[10px] border border-[var(--border-hairline)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] cursor-pointer"
            >
              <option value="">{copy.allHubsPrefix} ({cityName})...</option>
              {allHubs
                .filter((hub) => hub.id !== originHubId)
                .map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name}
                  </option>
                ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-secondary)]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
