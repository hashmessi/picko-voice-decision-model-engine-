"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertTriangle,
  ChevronDown,
  LocateFixed,
  Mic,
  Navigation,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { resolveHubCandidates } from "@/lib/parser/phonetic";
import type { CommuteConstraint, HubSummary, ParseResponse } from "@/lib/parser/schema";
import { HAZARD_LABEL_BY_EVENT, inferEventTypeFromText } from "@/lib/reports/schema";
import type { ActiveStreetPenalty, RouteResponse } from "@/lib/routing/schema";
import {
  canUseMediaRecorder,
  startClientAudioCapture,
  uploadSpeechAudio,
  type ActiveAudioCapture,
  type CaptureMetrics,
} from "@/lib/speech/client";
import { speakRouteInstruction } from "@/lib/speech/tts";
import {
  buildDeterministicRoutePreview,
  parseSimpleConstraints,
  type RoutePreviewResult,
} from "@/lib/transit/preview";
import type { CityCode, CityConfig, ReplyLang } from "@/lib/transit/schema";
import type { WisprFlowPack } from "@/lib/wispr/transit-pack";
import { BottomSheet } from "./BottomSheet";
import { CityTopBar, type UiLangChoice } from "./CityTopBar";
import { ClarificationSheet } from "./ClarificationSheet";
import { DecisionCard } from "./DecisionCard";
import { DesktopShowcasePanel } from "./DesktopShowcasePanel";
import { Iphone18ProFrame } from "./Iphone18ProFrame";
import { KolamHalo } from "./KolamArt";
import { SplashAndGuideFlow } from "./SplashAndGuideFlow";
import { WisprSetupSheet } from "./WisprSetupSheet";

interface VoiceCanvasShellProps {
  cities: Record<CityCode, CityConfig>;
  wisprPack: WisprFlowPack;
  speechConfigured?: boolean;
}

interface LocalizedUiCopy {
  headline: string;
  headlineSub?: string;
  subhead: string;
  subheadLocal?: string;
  fromPrefix: string;
  wisprLabel: string;
  dictatePlaceholder: string;
  dictateHint: string;
  parsingText: string;
  confirmDestTitle: string;
  listeningText: string;
  transcribingText: string;
  speakLabel: string;
  speakSub?: string;
  stopListeningLabel: string;
  reportLabel: string;
  reportSub?: string;
  reportTitle: string;
  reportDesc: string;
  reportVoiceCta: string;
  clearLabel: string;
  undoLabel: string;
  savesTemplate: (rs: number) => string;
  micUnavailableNotice: string;
  micBlockedNotice: string;
  micNoiseNotice: string;
  micEmptyNotice: string;
  alertPrefix: string;
  hazards: Array<{ id: string; label: string; local?: string }>;
}

const UI_COPY: Record<ReplyLang, LocalizedUiCopy> = {
  ta: {
    headline: "இப்போது எங்கே போக வேண்டும்?",
    headlineSub: "Where are you heading now? (Tanglish / தமிழ்)",
    subhead: "சேருமிடம், பட்ஜெட் அல்லது மழை நிலையை சொல்லுங்கள்.",
    subheadLocal: "Speak destination & budget in Tamil, Tanglish, or English.",
    fromPrefix: "From",
    wisprLabel: "Voice Pack",
    dictatePlaceholder: "Wispr Flow மூலம் சேருமிடம், பட்ஜெட் அல்லது மழை நிலையை சொல்லுங்கள்...",
    dictateHint: "Wispr Flow Ready · பேசி முடித்ததும் தானாக தேடும்",
    parsingText: "பயண வழியை தேடுகிறது · Parsing...",
    confirmDestTitle: "சேருமிடத்தை உறுதிசெய்க · Confirm destination",
    listeningText: "கேட்கிறது... சேருமிடம் மற்றும் பட்ஜெட்டை சொல்லுங்கள்",
    transcribingText: "பேச்சை மாற்றுகிறது · Transcribing...",
    speakLabel: "பேச தட்டவும்",
    speakSub: "Tap to Speak",
    stopListeningLabel: "கேட்கிறது — நிறுத்த தட்டவும்",
    reportLabel: "சாலை தாமதம் அறிவி (3s)",
    reportSub: "Street Delay",
    reportTitle: "Report Street Delay",
    reportDesc: "Flag live traffic or rain delay for 30 minutes:",
    reportVoiceCta: "Speak 3s Alert",
    clearLabel: "Clear",
    undoLabel: "Undo",
    savesTemplate: (rs) => `ஆட்டோவை விட ரூ.${rs} மிச்சம் · Saves Rs ${rs}`,
    micUnavailableNotice: "மைக் வசதி இல்லை — கீழே நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்:",
    micBlockedNotice: "மைக் அனுமதி இல்லை — கீழே நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்:",
    micNoiseNotice: "குரல் தெளிவாக இல்லை — மீண்டும் பேசவும் அல்லது கீழே தேர்ந்தெடுக்கவும்:",
    micEmptyNotice: "குரல் கேட்கவில்லை — மைக்கை சரிபார்த்து பேசவும் அல்லது கீழே தேர்ந்தெடுக்கவும்:",
    alertPrefix: "30m alert",
    hazards: [
      { id: "waterlogging", label: "Waterlogging", local: "தண்ணீர் தேக்கம்" },
      { id: "bus_passed", label: "Bus Passed", local: "பஸ் சென்றது" },
      { id: "auto_surge", label: "Auto Surge", local: "ஆட்டோ அதிக கட்டணம்" },
      { id: "traffic_jam", label: "Traffic Jam", local: "போக்குவரத்து நெரிசல்" },
    ],
  },
  kn: {
    headline: "Where are you heading now?",
    headlineSub: "ಈಗ ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು?",
    subhead: "Speak your destination, budget, or rain constraint.",
    subheadLocal: "ಗಮ್ಯಸ್ಥಾನ, ಬಜೆಟ್ ಅಥವಾ ಮಳೆ ಮಾಹಿತಿಯನ್ನು ಹೇಳಿ.",
    fromPrefix: "From",
    wisprLabel: "Voice Pack",
    dictatePlaceholder: "Wispr Flow ಮೂಲಕ ಮಾತನಾಡಿ ಅಥವಾ ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...",
    dictateHint: "Wispr Flow dictation surface · auto-submits on pause",
    parsingText: "Parsing constraints...",
    confirmDestTitle: "Confirm your destination",
    listeningText: "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ಗಮ್ಯಸ್ಥಾನ ಮತ್ತು ಬಜೆಟ್ ಹೇಳಿ",
    transcribingText: "ಧ್ವನಿ ಪರಿಶೀಲಿಸುತ್ತಿದೆ...",
    speakLabel: "Tap to Speak",
    speakSub: "ಮಾತನಾಡಲು ಒತ್ತಿ",
    stopListeningLabel: "Listening — Tap to Stop",
    reportLabel: "Report Street Delay (3s)",
    reportSub: "ರಸ್ತೆ ತಡೆ ವರದಿ",
    reportTitle: "Report Street Delay",
    reportDesc: "Flag live traffic or rain delay for 30 minutes:",
    reportVoiceCta: "Speak 3s Alert",
    clearLabel: "Clear",
    undoLabel: "Undo",
    savesTemplate: (rs) => `Saves Rs ${rs} · ಆಟೋಗಿಂತ ಉಳಿತಾಯ`,
    micUnavailableNotice: "ಮೈಕ್ ಲಭ್ಯವಿಲ್ಲ — ಕೆಳಗೆ ನಿಲ್ದಾಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ:",
    micBlockedNotice: "ಮೈಕ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ — ಕೆಳಗೆ ನಿಲ್ದಾಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ:",
    micNoiseNotice: "ಗದ್ದಲ ಹೆಚ್ಚಾಗಿದೆ — ಮತ್ತೆ ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಆಯ್ಕೆಮಾಡಿ:",
    micEmptyNotice: "ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ — ಕೆಳಗೆ ನಿಲ್ದಾಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ:",
    alertPrefix: "30m alert",
    hazards: [
      { id: "waterlogging", label: "Waterlogging", local: "ನೀರು ನಿಂತಿದೆ" },
      { id: "bus_passed", label: "Bus Passed", local: "ಬಸ್ ಹೋಯಿತು" },
      { id: "auto_surge", label: "Auto Surge", local: "ಆಟೋ ಹೆಚ್ಚು ದರ" },
      { id: "traffic_jam", label: "Traffic Jam", local: "ಟ್ರಾಫಿಕ್ ಜಾಮ್" },
    ],
  },
  hi: {
    headline: "Where are you heading now?",
    headlineSub: "अभी आपको कहाँ जाना है?",
    subhead: "Speak your destination, budget, or rain constraint.",
    subheadLocal: "मंज़िल, बजट या बारिश की स्थिति बोलें।",
    fromPrefix: "From",
    wisprLabel: "Voice Pack",
    dictatePlaceholder: "Wispr Flow से बोलें या यहाँ लिखें...",
    dictateHint: "Wispr Flow dictation surface · auto-submits on pause",
    parsingText: "Parsing constraints...",
    confirmDestTitle: "Confirm your destination",
    listeningText: "सुन रहा है... मंज़िल और बजट बोलें",
    transcribingText: "आवाज़ पढ़ रहा है...",
    speakLabel: "Tap to Speak",
    speakSub: "बोलने के लिए दबाएं",
    stopListeningLabel: "Listening — Tap to Stop",
    reportLabel: "Report Street Delay (3s)",
    reportSub: "रास्ता देरी बताएं",
    reportTitle: "Report Street Delay",
    reportDesc: "Flag live traffic or rain delay for 30 minutes:",
    reportVoiceCta: "Speak 3s Alert",
    clearLabel: "Clear",
    undoLabel: "Undo",
    savesTemplate: (rs) => `Saves Rs ${rs} · ऑटो से बचत`,
    micUnavailableNotice: "माइक उपलब्ध नहीं है — नीचे स्टॉप चुनें:",
    micBlockedNotice: "माइक अनुमति बंद है — नीचे स्टॉप चुनें:",
    micNoiseNotice: "शोर ज़्यादा है — फिर बोलें या नीचे स्टॉप चुनें:",
    micEmptyNotice: "आवाज़ नहीं मिली — नीचे स्टॉप चुनें:",
    alertPrefix: "30m alert",
    hazards: [
      { id: "waterlogging", label: "Waterlogging", local: "जलभराव" },
      { id: "bus_passed", label: "Bus Passed", local: "बस निकल गई" },
      { id: "auto_surge", label: "Auto Surge", local: "ऑटो ज़्यादा किराया" },
      { id: "traffic_jam", label: "Traffic Jam", local: "ट्रैफ़िक जाम" },
    ],
  },
  en: {
    headline: "Where are you heading now?",
    subhead: "Speak your destination, budget, or rain constraint in your language.",
    fromPrefix: "From",
    wisprLabel: "Voice Pack",
    dictatePlaceholder: "Dictate with Wispr Flow or type your destination & budget...",
    dictateHint: "Wispr Flow dictation surface · auto-submits on pause",
    parsingText: "Parsing constraints...",
    confirmDestTitle: "Confirm your destination",
    listeningText: "Listening for destination and budget...",
    transcribingText: "Transcribing speech...",
    speakLabel: "Tap to Speak",
    stopListeningLabel: "Listening — Tap to Stop",
    reportLabel: "Report Street Delay (3s)",
    reportTitle: "Report Street Delay",
    reportDesc: "Flag live traffic or rain delay for 30 minutes:",
    reportVoiceCta: "Speak 3s Alert",
    clearLabel: "Clear",
    undoLabel: "Undo",
    savesTemplate: (rs) => `Saves Rs ${rs} vs Direct Auto`,
    micUnavailableNotice: "Browser mic unavailable. Pick your destination hub in 1 tap:",
    micBlockedNotice: "Microphone permission blocked. Pick your destination hub below:",
    micNoiseNotice: "Traffic noise or no speech detected. Say destination or pick a hub:",
    micEmptyNotice: "No speech captured. Tap Speak again or pick your hub below:",
    alertPrefix: "30m alert",
    hazards: [
      { id: "waterlogging", label: "Waterlogging" },
      { id: "bus_passed", label: "Bus Passed" },
      { id: "auto_surge", label: "Auto Surge" },
      { id: "traffic_jam", label: "Traffic Jam" },
    ],
  },
};

const QUICK_DEST_IDS: Record<CityCode, string[]> = {
  MAA: ["maa-tnagar", "maa-saidapet", "maa-velachery", "maa-adyar", "maa-guindy"],
  BLR: ["blr-koramangala", "blr-silk-board", "blr-indiranagar", "blr-whitefield", "blr-majestic"],
};

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

interface ActiveStreetAlert {
  id?: string;
  hubId?: string;
  hubName: string;
  eventType?: ActiveStreetPenalty["eventType"];
  hazardLabel: string;
  expiresAt: number;
}

const STORAGE_KEY = "picko.voiceCanvas.v2";
const ONBOARDED_KEY = "picko.onboarded.v1";
const WISPR_AUTO_SUBMIT_MS = 750;

export function VoiceCanvasShell({
  cities,
  wisprPack,
  speechConfigured = false,
}: VoiceCanvasShellProps) {
  const [screenStage, setScreenStage] = useState<"splash" | "guide" | "app">("splash");
  const [cityCode, setCityCode] = useState<CityCode>("MAA");
  const [langChoice, setLangChoice] = useState<UiLangChoice>("auto");
  const [originByCity, setOriginByCity] = useState<Record<CityCode, string>>({
    MAA: cities.MAA.defaultHubId,
    BLR: cities.BLR.defaultHubId,
  });
  const [transcript, setTranscript] = useState<string>("");
  const [transcriptLang, setTranscriptLang] = useState<string>("en-IN");
  const [preview, setPreview] = useState<RoutePreviewResult | null>(null);
  const [routeResult, setRouteResult] = useState<RouteResponse | null>(null);
  const [routeTags, setRouteTags] = useState<string[]>([]);
  const [isRouting, setIsRouting] = useState(false);
  const [parseState, setParseState] = useState<ParseResponse | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isDictationFocused, setIsDictationFocused] = useState(false);
  const [pendingAutoSubmit, setPendingAutoSubmit] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [showHubFallback, setShowHubFallback] = useState(false);
  const [clarificationCandidates, setClarificationCandidates] = useState<HubSummary[]>([]);
  const [fallbackRain, setFallbackRain] = useState(false);
  const [fallbackMaxBudget, setFallbackMaxBudget] = useState<number | undefined>(undefined);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [isWisprOpen, setIsWisprOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [clarifyMode, setClarifyMode] = useState<"ambiguous" | "noise" | null>(null);
  const [isReportListening, setIsReportListening] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [reportHubId, setReportHubId] = useState<string>(cities.MAA.defaultHubId);
  const [activeAlert, setActiveAlert] = useState<ActiveStreetAlert | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const reportRecognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const reportCaptureRef = useRef<ActiveAudioCapture | null>(null);
  const reportCaptureCancelledRef = useRef(false);
  const activeCaptureRef = useRef<ActiveAudioCapture | null>(null);
  const submitReportRef = useRef<
    (hazardLabel: string, spokenTranscript?: string, hubIdOverride?: string) => Promise<void>
  >(async () => {});
  const captureCancelledRef = useRef(false);
  const dictationRef = useRef<HTMLTextAreaElement | null>(null);
  const autoSubmitTimerRef = useRef<number | null>(null);
  const parseAbortRef = useRef<AbortController | null>(null);
  const parseSeqRef = useRef(0);
  const routeAbortRef = useRef<AbortController | null>(null);
  const routeSeqRef = useRef(0);
  const latestTranscriptRef = useRef<string>("");
  const lastConfidenceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(ONBOARDED_KEY) === "1") {
        setScreenStage("app");
      }
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        cityCode?: CityCode;
        langChoice?: UiLangChoice;
        originByCity?: Record<CityCode, string>;
        activeAlert?: ActiveStreetAlert | null;
      };
      if (saved.cityCode === "MAA" || saved.cityCode === "BLR") {
        setCityCode(saved.cityCode);
      }
      if (saved.langChoice) {
        setLangChoice(saved.langChoice);
      }
      if (saved.originByCity?.MAA && saved.originByCity?.BLR) {
        setOriginByCity(saved.originByCity);
      }
      if (saved.activeAlert && saved.activeAlert.expiresAt > Date.now()) {
        setActiveAlert(saved.activeAlert);
      }
    } catch {
      // Ignore storage failures in private browsing modes.
    }
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cityCode, langChoice, originByCity, activeAlert })
      );
    } catch {
      // Ignore storage quota/access errors.
    }
  }, [cityCode, langChoice, originByCity, activeAlert]);

  useEffect(() => {
    // Auto-focus Wispr Flow Pro dictation surface on desktop without popping virtual keyboard on touch devices.
    const isCoarsePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;
    if (!isCoarsePointer) {
      dictationRef.current?.focus({ preventScroll: true });
    }

    return () => {
      recognitionRef.current?.stop();
      reportRecognitionRef.current?.stop();
      activeCaptureRef.current?.cancel();
      parseAbortRef.current?.abort();
      routeAbortRef.current?.abort();
      if (autoSubmitTimerRef.current) {
        window.clearTimeout(autoSubmitTimerRef.current);
      }
    };
  }, []);

  const handleDictationChangeRef = useRef<(val: string) => void>(() => {});

  useEffect(() => {
    const el = dictationRef.current;
    if (!el) return;

    const syncFromDom = () => {
      const domVal = el.value;
      if (domVal !== latestTranscriptRef.current) {
        handleDictationChangeRef.current(domVal);
      }
    };

    const handleGlobalPaste = (event: globalThis.ClipboardEvent) => {
      if (isWisprOpen || isReportOpen || clarifyMode !== null || routeResult) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "TEXTAREA" || activeTag === "INPUT") return;
      const pasted = event.clipboardData?.getData("text")?.trim();
      if (!pasted) return;
      event.preventDefault();
      dictationRef.current?.focus({ preventScroll: true });
      handleDictationChangeRef.current(pasted);
    };

    el.addEventListener("input", syncFromDom);
    el.addEventListener("compositionend", syncFromDom);
    window.addEventListener("paste", handleGlobalPaste);
    const poll = window.setInterval(syncFromDom, 150);

    return () => {
      el.removeEventListener("input", syncFromDom);
      el.removeEventListener("compositionend", syncFromDom);
      window.removeEventListener("paste", handleGlobalPaste);
      window.clearInterval(poll);
    };
  }, [clarifyMode, isListening, isReportOpen, isTranscribing, isWisprOpen, routeResult]);

  useEffect(() => {
    if (!activeAlert) return;
    const msLeft = activeAlert.expiresAt - Date.now();
    if (msLeft <= 0) {
      setActiveAlert(null);
      return;
    }
    const timer = window.setTimeout(() => setActiveAlert(null), msLeft);
    return () => window.clearTimeout(timer);
  }, [activeAlert]);

  const activeCity = cities[cityCode];
  const effectiveLang: ReplyLang =
    langChoice === "auto" ? activeCity.primaryLang : langChoice;
  const copy = UI_COPY[effectiveLang];
  const originHubId = originByCity[cityCode] ?? activeCity.defaultHubId;
  const originHub = useMemo(
    () => activeCity.hubs.find((hub) => hub.id === originHubId) ?? activeCity.hubs[0],
    [activeCity, originHubId]
  );

  const quickDestHubs = useMemo(() => {
    const ids = QUICK_DEST_IDS[cityCode].filter((id) => id !== originHubId).slice(0, 4);
    return ids
      .map((id) => activeCity.hubs.find((hub) => hub.id === id))
      .filter((hub): hub is NonNullable<typeof hub> => Boolean(hub));
  }, [activeCity.hubs, cityCode, originHubId]);

  const liveTags = useMemo(() => {
    if (parseState?.tags?.length) return parseState.tags;
    if (preview?.tags?.length) return preview.tags;
    if (!transcript.trim()) return [];
    const quick = parseSimpleConstraints(transcript);
    const out: string[] = [];
    if (quick.maxBudgetInr) out.push(`Max Rs ${quick.maxBudgetInr}`);
    if (quick.isRaining) out.push("Rain");
    return out;
  }, [parseState, preview, transcript]);

  const clearAutoSubmitTimer = useCallback(() => {
    if (autoSubmitTimerRef.current) {
      window.clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
    setPendingAutoSubmit(false);
  }, []);

  const stopReportRecognition = useCallback(() => {
    reportCaptureCancelledRef.current = true;
    if (reportRecognitionRef.current) {
      reportRecognitionRef.current.stop();
      reportRecognitionRef.current = null;
    }
    if (reportCaptureRef.current) {
      reportCaptureRef.current.cancel();
      reportCaptureRef.current = null;
    }
    setIsReportListening(false);
  }, []);

  const closeWisprModal = useCallback(() => setIsWisprOpen(false), []);
  const closeReportModal = useCallback(() => {
    stopReportRecognition();
    setReportNotice(null);
    setIsReportOpen(false);
  }, [stopReportRecognition]);

  const isModalOpen = isWisprOpen || isReportOpen || clarifyMode !== null;

  function stopActiveListening() {
    captureCancelledRef.current = true;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (activeCaptureRef.current) {
      activeCaptureRef.current.cancel();
      activeCaptureRef.current = null;
    }
    setIsListening(false);
  }

  const fetchHybridRoute = useCallback(
    async (params: {
      cityCode: CityCode;
      originHubId: string;
      destinationHubId: string;
      maxBudgetInr?: number | null;
      maxTimeMins?: number | null;
      constraints?: CommuteConstraint[];
      replyLang: ReplyLang;
      transcriptText?: string;
      tags: string[];
      overrideReports?: ActiveStreetPenalty[];
    }) => {
      routeAbortRef.current?.abort();
      const controller = new AbortController();
      routeAbortRef.current = controller;
      const seq = ++routeSeqRef.current;

      setIsRouting(true);

      const activeReports: ActiveStreetPenalty[] =
        params.overrideReports ??
        (activeAlert && activeAlert.expiresAt > Date.now()
          ? [
              {
                hubId: activeAlert.hubId,
                hubName: activeAlert.hubName,
                eventType:
                  activeAlert.eventType ??
                  (/water/i.test(activeAlert.hazardLabel)
                    ? "waterlogging"
                    : /bus/i.test(activeAlert.hazardLabel)
                      ? "bus_passed"
                      : /auto|surge/i.test(activeAlert.hazardLabel)
                        ? "auto_surge"
                        : "traffic_jam"),
                hazardLabel: activeAlert.hazardLabel,
                severity: "high",
              },
            ]
          : []);

      try {
        const res = await fetch("/api/route", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            cityCode: params.cityCode,
            originHubId: params.originHubId,
            destinationHubId: params.destinationHubId,
            maxBudgetInr: params.maxBudgetInr ?? null,
            maxTimeMins: params.maxTimeMins ?? null,
            constraints: params.constraints ?? [],
            replyLang: params.replyLang,
            transcript: params.transcriptText,
            activeReports,
          }),
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as RouteResponse;
        if (seq !== routeSeqRef.current) return;
        setRouteTags(params.tags);
        setRouteResult(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        if (seq !== routeSeqRef.current) return;
        setFallbackNotice("Could not load route options. Pick a destination hub below or retry.");
        setShowHubFallback(true);
      } finally {
        if (seq === routeSeqRef.current) {
          setIsRouting(false);
        }
      }
    },
    [activeAlert]
  );

  const submitTranscriptForParse = useCallback(
    async (
      rawText: string,
      opts?: {
        cityOverride?: CityCode;
        originOverride?: string;
        asrConfidence?: number;
      }
    ) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      clearAutoSubmitTimer();
      parseAbortRef.current?.abort();
      const controller = new AbortController();
      parseAbortRef.current = controller;
      const reqId = ++parseSeqRef.current;

      const targetCity = opts?.cityOverride ?? cityCode;
      const targetOrigin = opts?.originOverride ?? originByCity[targetCity];

      setIsParsing(true);
      setFallbackNotice(null);
      setClarificationCandidates([]);

      try {
        const res = await fetch("/api/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            transcript: cleaned,
            cityCode: targetCity,
            originHubId: targetOrigin,
            gps: gpsCoords ?? undefined,
            preferredLang: effectiveLang,
            strictLang: langChoice !== "auto",
            asrConfidence: opts?.asrConfidence,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as ParseResponse;
        if (reqId !== parseSeqRef.current) return;

        setParseState(data);
        setTranscriptLang(data.parsed.reply_lang);

        if (data.originSource === "transcript" || data.originSource === "gps") {
          setOriginByCity((prev) => ({ ...prev, [targetCity]: data.originHub.id }));
        }

        if (data.status === "resolved" && data.destinationHub) {
          const isRaining = data.parsed.constraints.includes("rain");
          const routePreview = buildDeterministicRoutePreview(
            targetCity,
            data.originHub.id,
            data.destinationHub.id,
            {
              maxBudgetInr: data.parsed.max_budget_inr ?? undefined,
              isRaining,
            }
          );
          const resolvedTags = data.tags.length > 0 ? data.tags : routePreview.tags;
          setPreview({
            ...routePreview,
            tags: resolvedTags,
          });
          setShowHubFallback(false);
          setFallbackNotice(null);
          setClarificationCandidates([]);
          setClarifyMode(null);
          void fetchHybridRoute({
            cityCode: targetCity,
            originHubId: data.originHub.id,
            destinationHubId: data.destinationHub.id,
            maxBudgetInr: data.parsed.max_budget_inr,
            maxTimeMins: data.parsed.max_time_mins,
            constraints: data.parsed.constraints,
            replyLang: data.parsed.reply_lang,
            transcriptText: cleaned,
            tags: resolvedTags,
          });
        } else if (
          data.status === "ambiguous" &&
          data.clarificationCandidates.length >= 2
        ) {
          setPreview(null);
          setClarificationCandidates(data.clarificationCandidates);
          setShowHubFallback(false);
          setFallbackNotice(data.warningMessage);
          setClarifyMode("ambiguous");
        } else if (data.status === "crowd_report") {
          setPreview(null);
          setClarifyMode(null);
          const mentionedHub =
            resolveHubCandidates(targetCity, cleaned).bestHub ??
            (data.parsed.destination
              ? resolveHubCandidates(targetCity, data.parsed.destination).bestHub
              : null);
          const resolvedReportHubId = mentionedHub?.id ?? data.originHub.id;
          setReportHubId(resolvedReportHubId);
          const inferredEvent = inferEventTypeFromText(cleaned);
          void submitReportRef.current(
            HAZARD_LABEL_BY_EVENT[inferredEvent],
            cleaned,
            resolvedReportHubId
          );
        } else {
          setPreview(null);
          setClarificationCandidates([]);
          setFallbackNotice(data.warningMessage ?? copy.micNoiseNotice);
          setShowHubFallback(true);
          setClarifyMode(null);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        if (reqId !== parseSeqRef.current) return;
        setFallbackNotice(copy.micNoiseNotice);
        setShowHubFallback(true);
      } finally {
        if (reqId === parseSeqRef.current) {
          setIsParsing(false);
        }
      }
    },
    [
      cityCode,
      clearAutoSubmitTimer,
      copy.micNoiseNotice,
      effectiveLang,
      fetchHybridRoute,
      gpsCoords,
      langChoice,
      originByCity,
    ]
  );

  function scheduleWisprAutoSubmit(nextText: string, delayMs = WISPR_AUTO_SUBMIT_MS) {
    clearAutoSubmitTimer();
    const trimmed = nextText.trim();
    if (trimmed.length < 2) return;
    setPendingAutoSubmit(true);
    autoSubmitTimerRef.current = window.setTimeout(() => {
      autoSubmitTimerRef.current = null;
      setPendingAutoSubmit(false);
      void submitTranscriptForParse(trimmed);
    }, delayMs);
  }

  function handleDictationChange(nextValue: string) {
    const prevValue = latestTranscriptRef.current;
    setTranscript(nextValue);
    latestTranscriptRef.current = nextValue;

    if (!nextValue.trim()) {
      clearAutoSubmitTimer();
      setPreview(null);
      setParseState(null);
      setClarificationCandidates([]);
      setFallbackNotice(null);
      return;
    }

    // Detect Wispr Flow Pro injected dictation burst (multiple chars added at once) or typing pause
    const delta = nextValue.length - prevValue.length;
    const isBurst = delta >= 4;
    scheduleWisprAutoSubmit(nextValue, isBurst ? WISPR_AUTO_SUBMIT_MS : WISPR_AUTO_SUBMIT_MS + 150);
  }

  useEffect(() => {
    handleDictationChangeRef.current = handleDictationChange;
  });

  function handleDictationPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const pasted = event.clipboardData?.getData("text") ?? "";
    if (!pasted.trim()) return;
    event.preventDefault();
    const target = event.currentTarget;
    const nextValue =
      transcript.slice(0, target.selectionStart ?? transcript.length) +
      pasted +
      transcript.slice(target.selectionEnd ?? transcript.length);
    if (nextValue.trim()) {
      setTranscript(nextValue);
      latestTranscriptRef.current = nextValue;
      scheduleWisprAutoSubmit(nextValue, WISPR_AUTO_SUBMIT_MS);
    }
  }

  function handleDictationKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (transcript.trim()) {
        void submitTranscriptForParse(transcript);
      }
    }
  }

  function handleCityChange(nextCity: CityCode) {
    stopActiveListening();
    stopReportRecognition();
    clearAutoSubmitTimer();
    parseAbortRef.current?.abort();
    routeAbortRef.current?.abort();
    setCityCode(nextCity);
    setReportHubId(cities[nextCity].defaultHubId);
    setTranscript("");
    latestTranscriptRef.current = "";
    setPreview(null);
    setParseState(null);
    setRouteResult(null);
    setRouteTags([]);
    setClarifyMode(null);
    setClarificationCandidates([]);
    setShowHubFallback(false);
    setFallbackNotice(null);
    setActiveAlert(null);
    setIsParsing(false);
    setIsRouting(false);
  }

  function handleConfirmClarification(hub: HubSummary) {
    clearAutoSubmitTimer();
    const budget = parseState?.parsed.max_budget_inr ?? fallbackMaxBudget;
    const isRaining =
      parseState?.parsed.constraints.includes("rain") ?? fallbackRain;
    const resolvedOriginId = parseState?.originHub.id ?? originHubId;

    const routePreview = buildDeterministicRoutePreview(
      cityCode,
      resolvedOriginId,
      hub.id,
      {
        maxBudgetInr: budget ?? undefined,
        isRaining,
      }
    );
    setPreview(routePreview);
    setClarificationCandidates([]);
    setClarifyMode(null);
    setFallbackNotice(null);
    setShowHubFallback(false);
    void fetchHybridRoute({
      cityCode,
      originHubId: resolvedOriginId,
      destinationHubId: hub.id,
      maxBudgetInr: budget ?? null,
      maxTimeMins: parseState?.parsed.max_time_mins ?? null,
      constraints: parseState?.parsed.constraints ?? (isRaining ? ["rain"] : []),
      replyLang: parseState?.parsed.reply_lang ?? effectiveLang,
      transcriptText: transcript,
      tags: routePreview.tags,
    });
  }

  function handleHubPick(destHubId: string) {
    if (!destHubId || destHubId === originHubId) return;
    stopActiveListening();
    clearAutoSubmitTimer();
    const dest = activeCity.hubs.find((h) => h.id === destHubId);
    if (!dest) return;
    const text = `${originHub.name} to ${dest.name}`;
    setTranscript(text);
    latestTranscriptRef.current = text;
    setTranscriptLang("en-IN");
    setShowHubFallback(false);
    setClarificationCandidates([]);
    setClarifyMode(null);
    setFallbackNotice(null);
    const routePreview = buildDeterministicRoutePreview(
      cityCode,
      originHubId,
      destHubId,
      {
        isRaining: fallbackRain,
        maxBudgetInr: fallbackMaxBudget,
      }
    );
    setPreview(routePreview);
    void fetchHybridRoute({
      cityCode,
      originHubId,
      destinationHubId: destHubId,
      maxBudgetInr: fallbackMaxBudget ?? null,
      constraints: fallbackRain ? ["rain"] : [],
      replyLang: effectiveLang,
      transcriptText: text,
      tags: routePreview.tags,
    });
  }

  function handleClearPreview() {
    clearAutoSubmitTimer();
    parseAbortRef.current?.abort();
    setTranscript("");
    latestTranscriptRef.current = "";
    setPreview(null);
    setParseState(null);
    setClarificationCandidates([]);
    setFallbackNotice(null);
    dictationRef.current?.focus({ preventScroll: true });
  }

  function handleRequestGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setFallbackNotice("Location unavailable on this browser — pick origin from dropdown.");
      return;
    }
    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setGpsCoords(coords);
        setIsLocatingGps(false);
        if (transcript.trim()) {
          void submitTranscriptForParse(transcript);
        }
      },
      () => {
        setIsLocatingGps(false);
        setFallbackNotice("GPS permission denied — using selected origin hub.");
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    );
  }

  function handleOpenReport() {
    stopActiveListening();
    setReportHubId(originHubId);
    setReportNotice(null);
    setIsReportOpen(true);
  }

  function getSpeechConstructor() {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    return win.SpeechRecognition || win.webkitSpeechRecognition;
  }

  function speechLangTag(lang: ReplyLang): string {
    if (lang === "ta") return "ta-IN";
    if (lang === "kn") return "kn-IN";
    if (lang === "hi") return "hi-IN";
    return "en-IN";
  }

  function startWebSpeechFallback() {
    const SpeechRec = getSpeechConstructor();
    if (!SpeechRec) {
      setFallbackNotice(copy.micUnavailableNotice);
      setShowHubFallback(true);
      return;
    }

    try {
      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.lang = speechLangTag(effectiveLang);
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      latestTranscriptRef.current = "";
      lastConfidenceRef.current = undefined;
      setTranscript("");
      setTranscriptLang(effectiveLang);
      setIsListening(true);
      setShowHubFallback(false);
      setClarificationCandidates([]);
      setFallbackNotice(null);

      let hadError = false;

      rec.onresult = (event) => {
        const chunks: string[] = [];
        let conf: number | undefined;
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i]?.[0];
          if (item?.transcript) {
            chunks.push(item.transcript.trim());
            if (typeof item.confidence === "number" && item.confidence > 0) {
              conf = item.confidence;
            }
          }
        }
        const combined = chunks.join(" ").trim();
        if (combined) {
          latestTranscriptRef.current = combined;
          lastConfidenceRef.current = conf;
          setTranscript(combined);
        }
      };

      rec.onerror = (event) => {
        hadError = true;
        setIsListening(false);
        const errCode = event?.error ?? "unknown";
        if (errCode === "not-allowed" || errCode === "service-not-allowed") {
          setFallbackNotice(copy.micBlockedNotice);
        } else {
          setFallbackNotice(copy.micNoiseNotice);
        }
        setShowHubFallback(true);
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        if (hadError) return;

        const spoken = latestTranscriptRef.current.trim();
        if (!spoken) {
          setFallbackNotice(copy.micEmptyNotice);
          setShowHubFallback(true);
          return;
        }

        void submitTranscriptForParse(spoken, {
          asrConfidence: lastConfidenceRef.current,
        });
      };

      rec.start();
    } catch {
      setIsListening(false);
      setFallbackNotice(copy.micUnavailableNotice);
      setShowHubFallback(true);
    }
  }

  async function processRecordedAudioBlob(blob: Blob, metrics?: CaptureMetrics) {
    setIsListening(false);
    setAudioLevel(0);

    if (metrics && !metrics.hadSpeech && blob.size < 900) {
      setFallbackNotice(copy.micEmptyNotice);
      setShowHubFallback(true);
      return;
    }

    setIsTranscribing(true);
    try {
      const result = await uploadSpeechAudio(
        blob,
        cityCode,
        speechLangTag(effectiveLang)
      );
      setIsTranscribing(false);

      if (result.ok && result.transcript) {
        setTranscript(result.transcript);
        latestTranscriptRef.current = result.transcript;
        void submitTranscriptForParse(result.transcript);
        return;
      }

      if (result.reason === "low_asr_confidence") {
        setFallbackNotice(copy.micNoiseNotice);
        setShowHubFallback(true);
        speakRouteInstruction(copy.micNoiseNotice, effectiveLang);
        return;
      }

      // Never launch a blind WebSpeech session after MediaRecorder already finished.
      setFallbackNotice(copy.micEmptyNotice);
      setShowHubFallback(true);
    } catch {
      setIsTranscribing(false);
      setFallbackNotice(copy.micNoiseNotice);
      setShowHubFallback(true);
    }
  }

  async function handleTapToSpeak() {
    clearAutoSubmitTimer();

    if (isListening) {
      captureCancelledRef.current = true;
      if (activeCaptureRef.current) {
        const capture = activeCaptureRef.current;
        activeCaptureRef.current = null;
        const metrics = capture.getMetrics();
        const blob = await capture.stop();
        await processRecordedAudioBlob(blob, metrics);
        return;
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        return;
      }
      setIsListening(false);
      setAudioLevel(0);
      return;
    }

    if (speechConfigured && canUseMediaRecorder()) {
      try {
        captureCancelledRef.current = false;
        setTranscript("");
        latestTranscriptRef.current = "";
        setShowHubFallback(false);
        setClarificationCandidates([]);
        setFallbackNotice(null);
        setAudioLevel(0);
        setIsListening(true);

        const capture = await startClientAudioCapture({
          maxDurationMs: 9000,
          silenceStopMs: 1350,
          onAudioLevel: (lvl) => setAudioLevel(lvl),
          onAutoStop: (autoBlob, metrics) => {
            activeCaptureRef.current = null;
            void processRecordedAudioBlob(autoBlob, metrics);
          },
        });
        if (captureCancelledRef.current) {
          capture.cancel();
          return;
        }
        activeCaptureRef.current = capture;
        return;
      } catch (err) {
        setIsListening(false);
        setAudioLevel(0);
        const code = err instanceof Error ? err.message : "";
        if (code === "mic_blocked") {
          setFallbackNotice(copy.micBlockedNotice);
          setShowHubFallback(true);
          return;
        }
        startWebSpeechFallback();
        return;
      }
    }

    startWebSpeechFallback();
  }

  async function processReportAudioBlob(blob: Blob, metrics?: CaptureMetrics) {
    setIsReportListening(false);
    if (metrics && !metrics.hadSpeech && blob.size < 900) {
      setReportNotice(copy.micEmptyNotice);
      return;
    }
    setReportNotice(copy.transcribingText);
    try {
      const result = await uploadSpeechAudio(
        blob,
        cityCode,
        speechLangTag(effectiveLang)
      );
      if (result.ok && result.transcript) {
        const spoken = result.transcript.trim();
        const inferredEvent = inferEventTypeFromText(spoken);
        const inferred = HAZARD_LABEL_BY_EVENT[inferredEvent];
        void handleSubmitReport(inferred, spoken);
        return;
      }
      setReportNotice(copy.micNoiseNotice);
    } catch {
      setReportNotice(copy.micNoiseNotice);
    }
  }

  function startWebSpeechReportFallback() {
    const SpeechRec = getSpeechConstructor();
    if (!SpeechRec) {
      setReportNotice(copy.micUnavailableNotice);
      return;
    }

    try {
      const rec = new SpeechRec();
      reportRecognitionRef.current = rec;
      rec.lang = speechLangTag(effectiveLang);
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setIsReportListening(true);
      setReportNotice(copy.listeningText);

      rec.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript?.trim() ?? "";
        reportRecognitionRef.current = null;
        setIsReportListening(false);
        if (!spoken) {
          setReportNotice(copy.micNoiseNotice);
          return;
        }
        const inferredEvent = inferEventTypeFromText(spoken);
        const inferred = HAZARD_LABEL_BY_EVENT[inferredEvent];
        void handleSubmitReport(inferred, spoken);
      };

      rec.onerror = () => {
        reportRecognitionRef.current = null;
        setIsReportListening(false);
        setReportNotice(copy.micNoiseNotice);
      };
      rec.onend = () => {
        reportRecognitionRef.current = null;
        setIsReportListening(false);
      };
      rec.start();
    } catch {
      reportRecognitionRef.current = null;
      setIsReportListening(false);
      setReportNotice(copy.micUnavailableNotice);
    }
  }

  async function handleSpeakReport() {
    if (isReportListening) {
      if (reportCaptureRef.current) {
        const capture = reportCaptureRef.current;
        reportCaptureRef.current = null;
        const metrics = capture.getMetrics();
        const blob = await capture.stop();
        await processReportAudioBlob(blob, metrics);
        return;
      }
      stopReportRecognition();
      return;
    }

    if (speechConfigured && canUseMediaRecorder()) {
      try {
        reportCaptureCancelledRef.current = false;
        setIsReportListening(true);
        setReportNotice(copy.listeningText);
        const capture = await startClientAudioCapture({
          maxDurationMs: 5000,
          silenceStopMs: 1100,
          onAutoStop: (autoBlob, metrics) => {
            reportCaptureRef.current = null;
            void processReportAudioBlob(autoBlob, metrics);
          },
        });
        if (reportCaptureCancelledRef.current) {
          capture.cancel();
          return;
        }
        reportCaptureRef.current = capture;
        return;
      } catch (err) {
        setIsReportListening(false);
        const code = err instanceof Error ? err.message : "";
        if (code === "mic_blocked") {
          setReportNotice(copy.micBlockedNotice);
          return;
        }
      }
    }

    startWebSpeechReportFallback();
  }

  async function handleSubmitReport(
    hazardLabel: string,
    spokenTranscript?: string,
    hubIdOverride?: string
  ) {
    const spokenMatch = spokenTranscript
      ? resolveHubCandidates(cityCode, spokenTranscript)
      : null;
    const spokenHub =
      spokenMatch?.bestHub ??
      (spokenMatch?.scored[0] && spokenMatch.scored[0].score >= 0.7
        ? spokenMatch.scored[0].hub
        : null);
    const targetHubId = hubIdOverride ?? spokenHub?.id ?? reportHubId;
    const hub = activeCity.hubs.find((h) => h.id === targetHubId) ?? originHub;
    const eventType: ActiveStreetPenalty["eventType"] = /water/i.test(hazardLabel)
      ? "waterlogging"
      : /bus/i.test(hazardLabel)
        ? "bus_passed"
        : /auto|surge/i.test(hazardLabel)
          ? "auto_surge"
          : "traffic_jam";

    const fallbackAlert: ActiveStreetAlert = {
      hubId: hub.id,
      hubName: hub.name,
      eventType,
      hazardLabel,
      expiresAt: Date.now() + 30 * 60 * 1000,
    };

    setActiveAlert(fallbackAlert);
    setReportNotice(null);
    setIsReportOpen(false);

    let resolvedPenalty: ActiveStreetPenalty = {
      hubId: hub.id,
      hubName: hub.name,
      eventType,
      hazardLabel,
      severity: "high",
    };

    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityCode,
          transcript: spokenTranscript,
          eventType: spokenTranscript ? undefined : eventType,
          hubId: hub.id,
          gps: gpsCoords ?? undefined,
          severity: "high",
          replyLang: effectiveLang,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          report: {
            id: string;
            hubId: string;
            hubName: string;
            eventType: ActiveStreetPenalty["eventType"];
            hazardLabel: string;
            expiresAt: string;
          };
          confirmationScript: string;
        };
        const expiresMs = Date.parse(data.report.expiresAt) || fallbackAlert.expiresAt;
        setActiveAlert({
          id: data.report.id,
          hubId: data.report.hubId,
          hubName: data.report.hubName,
          eventType: data.report.eventType,
          hazardLabel: data.report.hazardLabel,
          expiresAt: expiresMs,
        });
        resolvedPenalty = {
          hubId: data.report.hubId,
          hubName: data.report.hubName,
          eventType: data.report.eventType,
          hazardLabel: data.report.hazardLabel,
          severity: "high",
        };
        speakRouteInstruction(data.confirmationScript, effectiveLang);
      }
    } catch {
      // Retain optimistic 30m local alert if network is offline.
    }

    if (routeResult) {
      void fetchHybridRoute({
        cityCode: routeResult.cityCode,
        originHubId: routeResult.originHub.id,
        destinationHubId: routeResult.destinationHub.id,
        maxBudgetInr: routeResult.appliedClamps.maxBudgetInr,
        maxTimeMins: routeResult.appliedClamps.maxTimeMins,
        constraints: parseState?.parsed.constraints ?? [],
        replyLang: routeResult.replyLang,
        transcriptText: transcript,
        tags: routeTags,
        overrideReports: [resolvedPenalty],
      });
    }
  }

  useEffect(() => {
    submitReportRef.current = handleSubmitReport;
  });

  function handleUndoAlert() {
    const currentId = activeAlert?.id;
    setActiveAlert(null);
    if (currentId) {
      void fetch(`/api/report?id=${encodeURIComponent(currentId)}`, {
        method: "DELETE",
      });
    }
  }

  const remainingAlertMins = activeAlert
    ? Math.max(1, Math.ceil((activeAlert.expiresAt - Date.now()) / 60000))
    : 0;

  function finishOnboardingToApp() {
    try {
      window.sessionStorage.setItem(ONBOARDED_KEY, "1");
    } catch {
      // Ignore storage access errors in private mode.
    }
    setScreenStage("app");
  }

  return (
    <div className="min-h-dvh bg-[var(--bg-ground)] text-[var(--ink-primary)]">
      {/* Desktop Horizontal Brand + City Switcher (Comp 3 Bold Modular Grid) */}
      <header className="hidden lg:flex w-full max-w-[1220px] mx-auto items-center justify-between gap-6 px-8 pt-6 pb-4">
        <div className="flex items-baseline gap-4">
          <h1 className="font-display text-[42px] leading-none font-extrabold tracking-[-0.03em] text-[var(--ink-primary)]">
            pi<span className="text-[var(--accent-signal)]">ck</span>o
          </h1>
          <p className="text-[17px] font-semibold text-[var(--ink-secondary)]">
            Voice-First Indian Transit Decider
          </p>
        </div>

        <div
          role="group"
          aria-label="Active Showcase City"
          className="inline-flex items-center p-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-emerald)] shadow-[0_6px_18px_-8px_rgba(7,181,59,0.25)]"
        >
          {(
            [
              { code: "MAA", label: "Chennai · MAA" },
              { code: "BLR", label: "Bengaluru · BLR" },
            ] as const
          ).map((item) => {
            const active = cityCode === item.code;
            return (
              <button
                key={item.code}
                type="button"
                aria-pressed={active}
                onClick={() => handleCityChange(item.code)}
                className={`min-h-10 px-4 py-1.5 rounded-full text-[13.5px] font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[var(--accent-accessible)] text-white shadow-sm"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 60% Live Functioning App (iPhone 18 Pro + Kolam Halo) / 40% Traditional Indian White & Green Showcase */}
      <div className="w-full lg:max-w-[1220px] lg:mx-auto lg:px-8 lg:pb-10 lg:pt-2 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10 lg:items-center">
        <div className="relative flex justify-center items-center w-full">
          {/* Pronounced Mint Kolam Halo radiating behind the iPhone 18 Pro chassis (Comp 3) */}
          <KolamHalo className="hidden lg:block absolute w-[620px] h-[620px] text-[var(--accent-signal)]/30 pointer-events-none" />

          <div className="relative z-10 w-full flex justify-center">
            <Iphone18ProFrame>
              {screenStage !== "app" ? (
                <SplashAndGuideFlow
                  stage={screenStage}
                  cityCode={cityCode}
                  lang={effectiveLang}
                  onEnterFromSplash={() => setScreenStage("guide")}
                  onSkipToApp={finishOnboardingToApp}
                  onCompleteGuide={finishOnboardingToApp}
                />
              ) : routeResult ? (
                <DecisionCard
                  key={`${routeResult.cityCode}-${routeResult.originHub.id}-${routeResult.destinationHub.id}-${routeResult.crowdWarnings.length}-${routeResult.bestMove.id}`}
                  route={routeResult}
                  tags={routeTags}
                  onBack={() => {
                    routeAbortRef.current?.abort();
                    setRouteResult(null);
                  }}
                  onOpenStreetReport={handleOpenReport}
                />
              ) : (
                <main className="flex-1 bg-[var(--bg-card)] text-[var(--ink-primary)] px-4 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col justify-between w-full max-w-[440px] mx-auto">
                  <div
                    aria-hidden={isModalOpen ? true : undefined}
                    className="flex-1 flex flex-col justify-between"
                  >
                    <div>
                      <CityTopBar
                        cityCode={cityCode}
                        langChoice={langChoice}
                        resolvedLang={effectiveLang}
                        onCityChange={handleCityChange}
                        onLangChange={setLangChoice}
                        onOpenGuide={() => setScreenStage("splash")}
                      />

                      <section className="mt-1 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2
                            lang={effectiveLang}
                            className="font-display text-[19px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--ink-primary)] text-balance"
                          >
                            {copy.headline}
                          </h2>
                          {copy.headlineSub ? (
                            <p className="mt-0.5 text-[11.5px] leading-[15px] font-semibold text-[var(--ink-secondary)]">
                              {copy.headlineSub}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            stopActiveListening();
                            setIsWisprOpen(true);
                          }}
                          aria-haspopup="dialog"
                          aria-expanded={isWisprOpen}
                          aria-label="Open Wispr Flow Setup"
                          className="min-h-12 px-2.5 bg-[var(--bg-surface)] text-[var(--accent-accessible)] text-[11.5px] font-bold rounded-[12px] border border-[var(--border-emerald)] inline-flex items-center gap-1 hover:bg-[var(--accent-mint-soft)] cursor-pointer shrink-0"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                          <span>{copy.wisprLabel}</span>
                        </button>
                      </section>

                      {/* Wispr Flow Dictation & Origin Card */}
                      <section
                        aria-label="Voice transcript and origin readiness"
                        className={`mt-3 bg-[var(--bg-card)] rounded-[20px] p-4 border-2 transition-all ${
                          isListening || isTranscribing
                            ? "border-[var(--accent-signal)] ring-2 ring-[var(--accent-signal)]/25"
                            : "border-[var(--border-emerald)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                          <div className="relative flex-1 min-w-0">
                            <label htmlFor="picko-origin-select" className="sr-only">
                              Starting Hub
                            </label>
                            <Navigation
                              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--accent-accessible)]"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                            <select
                              id="picko-origin-select"
                              value={originHubId}
                              onChange={(e) => {
                                stopActiveListening();
                                const nextId = e.target.value;
                                setOriginByCity((prev) => ({ ...prev, [cityCode]: nextId }));
                                setPreview(null);
                                setParseState(null);
                                setClarificationCandidates([]);
                                if (transcript.trim()) {
                                  void submitTranscriptForParse(transcript, {
                                    originOverride: nextId,
                                  });
                                }
                              }}
                              className="w-full min-h-12 appearance-none bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[13px] font-bold pl-8 pr-7 rounded-[12px] border border-[var(--border-emerald)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-accessible)] cursor-pointer"
                            >
                              {activeCity.hubs.map((hub) => (
                                <option key={hub.id} value={hub.id}>
                                  {copy.fromPrefix}: {hub.name}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-secondary)]"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={handleRequestGps}
                            aria-label="Snap origin to GPS"
                            title="Snap origin to GPS"
                            className="min-h-12 min-w-12 px-2.5 bg-[var(--bg-surface)] text-[var(--ink-primary)] rounded-[12px] border border-[var(--border-emerald)] inline-flex items-center justify-center hover:bg-[var(--accent-mint-soft)] cursor-pointer shrink-0"
                          >
                            <LocateFixed
                              className={`h-4 w-4 ${
                                gpsCoords
                                  ? "text-[var(--accent-signal)]"
                                  : isLocatingGps
                                    ? "animate-pulse text-[var(--ink-primary)]"
                                    : "text-[var(--accent-accessible)]"
                              }`}
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {/* Interactive Concentric Green Voice Waveform Hero CTA (single dominant trigger) */}
                        <div className="my-4 flex flex-col items-center text-center py-2">
                          <button
                            type="button"
                            onClick={() => void handleTapToSpeak()}
                            disabled={isTranscribing}
                            className="group flex flex-col items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-accessible)] disabled:opacity-70"
                          >
                            <span className="relative h-[108px] w-[108px] rounded-full flex items-center justify-center">
                              <span
                                aria-hidden="true"
                                style={{
                                  transform: isListening
                                    ? `scale(${(1.06 + audioLevel * 0.35).toFixed(2)})`
                                    : undefined,
                                }}
                                className={`absolute inset-0 rounded-full bg-[var(--accent-signal)]/16 transition-transform duration-75 ${
                                  isListening ? "" : "kolam-orb-pulse"
                                }`}
                              />
                              <span
                                aria-hidden="true"
                                style={{
                                  transform: isListening
                                    ? `scale(${(0.88 + audioLevel * 0.25).toFixed(2)})`
                                    : undefined,
                                }}
                                className="absolute inset-2.5 rounded-full bg-[var(--accent-signal)]/26 transition-transform duration-75"
                              />
                              <span className="relative h-[74px] w-[74px] rounded-full bg-[var(--accent-accessible)] group-hover:brightness-105 text-white flex flex-col items-center justify-center gap-1 shadow-[0_5px_0_var(--accent-depth),0_12px_22px_-6px_rgba(4,120,38,0.55)]">
                                <Mic className="h-6 w-6" strokeWidth={2.4} aria-hidden="true" />
                                <span className="flex items-end gap-0.5 h-2.5" aria-hidden="true">
                                  {[0.55, 1.0, 0.72, 0.9, 0.6].map((mult, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        height: isListening
                                          ? `${Math.max(3, Math.min(10, Math.round(3 + audioLevel * 8 * mult)))}px`
                                          : `${Math.round(3 + mult * 5)}px`,
                                      }}
                                      className="w-0.5 bg-white/90 rounded-full transition-[height] duration-75"
                                    />
                                  ))}
                                </span>
                              </span>
                            </span>

                            <span className="min-h-10 px-5 py-1.5 rounded-full btn-tactile-green font-display text-[13.5px] font-bold inline-flex items-center gap-1.5">
                              <span>
                                {isTranscribing
                                  ? copy.transcribingText
                                  : isListening
                                    ? copy.stopListeningLabel
                                    : copy.speakLabel}
                              </span>
                              {copy.speakSub && !isListening && !isTranscribing ? (
                                <span lang={effectiveLang} className="text-[12px] font-semibold opacity-95">
                                  · {copy.speakSub}
                                </span>
                              ) : null}
                            </span>
                          </button>

                          <p
                            aria-live="polite"
                            lang={transcript ? transcriptLang : effectiveLang}
                            className="mt-2.5 text-[12px] font-semibold text-[var(--ink-secondary)]"
                          >
                            {isTranscribing
                              ? copy.transcribingText
                              : isListening
                                ? copy.listeningText
                                : isParsing
                                  ? copy.parsingText
                                  : isRouting
                                    ? "Computing Best Move..."
                                    : "Speak above or dictate with Wispr Flow below"}
                          </p>
                        </div>

                        {/* Persistent Wispr Flow Dictation Card */}
                        <div
                          onClick={(e) => {
                            const target = e.target as HTMLElement | null;
                            if (target && !target.closest("button, select, a, textarea")) {
                              dictationRef.current?.focus({ preventScroll: true });
                            }
                          }}
                          className="rounded-[14px] bg-[var(--bg-ground)] border border-[var(--border-emerald)] px-3 py-2.5 space-y-2 transition-all focus-within:border-[var(--accent-accessible)] focus-within:ring-2 focus-within:ring-[var(--accent-signal)]/20"
                        >
                          <label htmlFor="picko-wispr-dictation" className="sr-only">
                            Wispr Flow Dictation Surface
                          </label>
                          <textarea
                            ref={dictationRef}
                            id="picko-wispr-dictation"
                            rows={3}
                            value={transcript}
                            lang={transcript ? transcriptLang : effectiveLang}
                            placeholder={copy.dictatePlaceholder}
                            onFocus={() => setIsDictationFocused(true)}
                            onBlur={() => setIsDictationFocused(false)}
                            onChange={(e) => handleDictationChange(e.target.value)}
                            onPaste={handleDictationPaste}
                            onKeyDown={handleDictationKeyDown}
                            className="w-full bg-transparent text-[14px] leading-[20px] font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-none border-0 p-0 focus:outline-none"
                          />
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-hairline)] text-[11.5px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${
                                  pendingAutoSubmit || isParsing || isDictationFocused
                                    ? "bg-[var(--accent-signal)] animate-pulse"
                                    : "bg-[var(--border-emerald)]"
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate font-semibold">
                                {pendingAutoSubmit
                                  ? "Auto-submitting..."
                                  : isDictationFocused
                                    ? copy.dictateHint
                                    : "Tap here to focus Wispr Flow"}
                              </span>
                            </span>
                            {transcript.trim() ? (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void submitTranscriptForParse(transcript)}
                                  disabled={isParsing || isRouting}
                                  className="min-h-12 px-3 btn-tactile-green text-[12px] font-bold rounded-[10px] disabled:opacity-50 inline-flex items-center cursor-pointer"
                                >
                                  Go
                                </button>
                                <button
                                  type="button"
                                  onClick={handleClearPreview}
                                  aria-label="Clear transcript"
                                  className="min-h-12 px-2 text-[12px] font-bold text-[var(--ink-primary)] rounded-[10px] hover:bg-[var(--bg-card)] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                                  <span>{copy.clearLabel}</span>
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>

                        {liveTags.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5" aria-live="polite">
                            {liveTags.map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center px-2.5 py-0.5 bg-[var(--bg-surface)] text-[var(--accent-accessible)] text-[12px] font-bold rounded-full border border-[var(--border-emerald)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {preview ? (
                          <div
                            aria-live="polite"
                            className="mt-3 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-[13.5px] font-bold text-[var(--ink-primary)] tabular-metrics">
                                {preview.summary}
                              </p>
                              {preview.savingsInr > 0 ? (
                                <p
                                  lang={effectiveLang}
                                  className="text-[12.5px] font-bold text-[var(--accent-accessible)] tabular-metrics"
                                >
                                  {copy.savesTemplate(preview.savingsInr)}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        ) : clarificationCandidates.length >= 2 ? (
                          <div
                            aria-live="polite"
                            className="mt-3 pt-3 border-t border-[var(--border-hairline)] space-y-2"
                          >
                            <p className="text-[13px] font-bold text-[var(--ink-primary)]">
                              {copy.confirmDestTitle}
                            </p>
                            <div className="space-y-1.5">
                              {clarificationCandidates.slice(0, 2).map((hub) => (
                                <button
                                  key={hub.id}
                                  type="button"
                                  onClick={() => handleConfirmClarification(hub)}
                                  className="w-full min-h-12 px-3.5 py-2 btn-tactile-white text-[13.5px] font-bold rounded-[12px] cursor-pointer flex items-center justify-between gap-2 text-left"
                                >
                                  <span>{hub.name}</span>
                                  <span className="text-[12px] font-semibold text-[var(--accent-accessible)]">
                                    {hub.localName}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null}

                        {showHubFallback ? (
                          <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] space-y-2">
                            {fallbackNotice ? (
                              <p
                                role="status"
                                lang={effectiveLang}
                                className="text-[12.5px] leading-[18px] font-bold text-[var(--alert-ink)] bg-[var(--alert-bg)] px-3 py-2 rounded-[10px]"
                              >
                                {fallbackNotice}
                              </p>
                            ) : null}
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                aria-pressed={fallbackRain}
                                onClick={() => setFallbackRain((prev) => !prev)}
                                className={`min-h-12 px-3 rounded-[10px] text-[12.5px] font-bold border cursor-pointer ${
                                  fallbackRain
                                    ? "bg-[var(--accent-accessible)] text-white border-[var(--accent-depth)]"
                                    : "bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-emerald)]"
                                }`}
                              >
                                Rain
                              </button>
                              <button
                                type="button"
                                aria-pressed={fallbackMaxBudget === 80}
                                onClick={() =>
                                  setFallbackMaxBudget((prev) => (prev === 80 ? undefined : 80))
                                }
                                className={`min-h-12 px-3 rounded-[10px] text-[12.5px] font-bold border cursor-pointer ${
                                  fallbackMaxBudget === 80
                                    ? "bg-[var(--accent-accessible)] text-white border-[var(--accent-depth)]"
                                    : "bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-emerald)]"
                                }`}
                              >
                                Max Rs 80
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {quickDestHubs.map((hub) => (
                                <button
                                  key={hub.id}
                                  type="button"
                                  onClick={() => handleHubPick(hub.id)}
                                  className="min-h-12 px-2.5 py-2 btn-tactile-white text-[12.5px] font-bold rounded-[12px] cursor-pointer text-center leading-[17px]"
                                >
                                  {hub.name.replace(/\s+(Metro|Junction|Bus Terminus)$/i, "")}
                                </button>
                              ))}
                            </div>
                            <div className="relative">
                              <label htmlFor="picko-all-dest-select" className="sr-only">
                                Choose any destination hub
                              </label>
                              <select
                                id="picko-all-dest-select"
                                value=""
                                onChange={(e) => handleHubPick(e.target.value)}
                                className="w-full min-h-12 appearance-none bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[13px] font-semibold pl-3 pr-8 rounded-[12px] border border-[var(--border-emerald)] cursor-pointer"
                              >
                                <option value="">All {activeCity.cityName} hubs...</option>
                                {activeCity.hubs
                                  .filter((hub) => hub.id !== originHubId)
                                  .map((hub) => (
                                    <option key={hub.id} value={hub.id}>
                                      {hub.name}
                                    </option>
                                  ))}
                              </select>
                              <ChevronDown
                                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-secondary)]"
                                strokeWidth={2.2}
                                aria-hidden="true"
                              />
                            </div>
                          </div>
                        ) : !showHubFallback && fallbackNotice && clarificationCandidates.length === 0 ? (
                          <p
                            role="status"
                            lang={effectiveLang}
                            className="mt-3 text-[12.5px] leading-[18px] font-bold text-[var(--alert-ink)] bg-[var(--alert-bg)] px-3 py-2 rounded-[10px]"
                          >
                            {fallbackNotice}
                          </p>
                        ) : null}

                        {activeAlert ? (
                          <div
                            role="status"
                            className="mt-3 rounded-[10px] bg-[var(--alert-bg)] px-3 py-2 text-[12.5px] leading-[18px] font-bold text-[var(--alert-ink)] flex items-center justify-between gap-2"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                              <span className="tabular-metrics">
                                {copy.alertPrefix} ({remainingAlertMins}m) · {activeAlert.hubName}:{" "}
                                {activeAlert.hazardLabel}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={handleUndoAlert}
                              className="min-h-12 px-2 text-[12px] font-bold underline cursor-pointer shrink-0"
                            >
                              {copy.undoLabel}
                            </button>
                          </div>
                        ) : null}
                      </section>
                    </div>

                    <section aria-label="Street delay action" className="mt-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleOpenReport}
                        aria-haspopup="dialog"
                        aria-expanded={isReportOpen}
                        className="w-full min-h-12 btn-tactile-white text-[13.5px] font-bold rounded-[14px] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <AlertTriangle
                          className="h-4 w-4 text-[var(--alert-ink)]"
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                        <span>{copy.reportLabel}</span>
                        {copy.reportSub ? (
                          <span lang={effectiveLang} className="text-[12px] text-[var(--ink-secondary)]">
                            · {copy.reportSub}
                          </span>
                        ) : null}
                      </button>
                    </section>
                  </div>
                </main>
              )}

              <WisprSetupSheet
                isOpen={isWisprOpen}
                cityCode={cityCode}
                pack={wisprPack}
                onClose={closeWisprModal}
              />

              <ClarificationSheet
                isOpen={clarifyMode !== null}
                mode={clarifyMode ?? "noise"}
                replyLang={effectiveLang}
                cityName={activeCity.cityName}
                warningMessage={fallbackNotice}
                candidates={clarificationCandidates}
                quickHubs={quickDestHubs}
                allHubs={activeCity.hubs}
                originHubId={originHubId}
                onConfirmCandidate={handleConfirmClarification}
                onPickHub={handleHubPick}
                onSpeakAgain={() => {
                  setClarifyMode(null);
                  void handleTapToSpeak();
                }}
                onClose={() => setClarifyMode(null)}
              />

              <BottomSheet
                isOpen={isReportOpen}
                titleId="street-report-title"
                title={copy.reportTitle}
                closeAriaLabel="Close Street Report"
                onClose={closeReportModal}
              >
                <p className="mt-1.5 text-[14px] text-[var(--ink-secondary)]">
                  {copy.reportDesc}
                </p>

                <div className="relative mt-3">
                  <label htmlFor="picko-report-hub" className="sr-only">
                    Report Hub Location
                  </label>
                  <select
                    id="picko-report-hub"
                    value={reportHubId}
                    onChange={(e) => setReportHubId(e.target.value)}
                    className="w-full min-h-12 appearance-none bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[14px] font-semibold pl-3 pr-8 rounded-[12px] border border-[var(--border-emerald)] cursor-pointer"
                  >
                    {activeCity.hubs.map((hub) => (
                      <option key={hub.id} value={hub.id}>
                        Location: {hub.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-secondary)]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void handleSpeakReport()}
                  className="mt-3 w-full min-h-12 btn-tactile-green text-[15px] font-bold rounded-[14px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mic className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  <span>{isReportListening ? copy.listeningText : copy.reportVoiceCta}</span>
                </button>

                {reportNotice ? (
                  <p
                    role="status"
                    lang={effectiveLang}
                    className="mt-3 text-[13px] leading-[19px] font-bold text-[var(--alert-ink)] bg-[var(--alert-bg)] px-3 py-2 rounded-[10px]"
                  >
                    {reportNotice}
                  </p>
                ) : null}

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {copy.hazards.map((hazard) => (
                    <button
                      key={hazard.id}
                      type="button"
                      onClick={() => void handleSubmitReport(hazard.label)}
                      className="min-h-12 px-3 py-2 btn-tactile-white text-[13.5px] font-bold rounded-[12px] cursor-pointer flex flex-col items-center justify-center"
                    >
                      <span>{hazard.label}</span>
                      {hazard.local ? (
                        <span lang={effectiveLang} className="text-[12px] font-medium text-[var(--ink-secondary)]">
                          {hazard.local}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </BottomSheet>
            </Iphone18ProFrame>
          </div>
        </div>

        {/* Right 40%: Traditional Indian White/Green Design Showcase */}
        <DesktopShowcasePanel onOpenGuide={() => setScreenStage("guide")} />
      </div>
    </div>
  );
}
