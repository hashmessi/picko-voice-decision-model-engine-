import {
  calculateLastMileFare,
  calculateTransitFare,
  getCityConfig,
  haversineDistanceKm,
} from "@/lib/transit/corridors";
import type {
  CityCode,
  CorridorEdge,
  ReplyLang,
  TransitHub,
  TransitMode,
} from "@/lib/transit/schema";
import type { GoogleRoutesSnapshot } from "./google-routes";
import {
  RouteResponseSchema,
  type ActiveStreetPenalty,
  type RouteLeg,
  type RouteOption,
  type RouteRequest,
  type RouteResponse,
} from "./schema";

const SEVERITY_WEIGHT: Record<"low" | "medium" | "high", number> = {
  low: 0.7,
  medium: 1.0,
  high: 1.4,
};

function findDirectEdge(
  corridors: CorridorEdge[],
  fromId: string,
  toId: string,
  modes: Array<CorridorEdge["mode"]>
): CorridorEdge | undefined {
  return corridors.find(
    (edge) =>
      ((edge.fromHubId === fromId && edge.toHubId === toId) ||
        (edge.fromHubId === toId && edge.toHubId === fromId)) &&
      modes.includes(edge.mode)
  );
}

function findTwoHopHybridEdges(
  corridors: CorridorEdge[],
  originId: string,
  destId: string
): {
  firstEdge: CorridorEdge;
  secondEdge: CorridorEdge;
  midHubId: string;
} | null {
  for (const first of corridors) {
    const firstForward = first.fromHubId === originId;
    const firstBackward = first.toHubId === originId;
    if (!firstForward && !firstBackward) continue;
    if (first.mode !== "metro" && first.mode !== "suburban_rail") continue;

    const midHubId = firstForward ? first.toHubId : first.fromHubId;
    if (midHubId === destId) continue;

    const second = corridors.find(
      (edge) =>
        ((edge.fromHubId === midHubId && edge.toHubId === destId) ||
          (edge.fromHubId === destId && edge.toHubId === midHubId)) &&
        (edge.mode === "rapido" || edge.mode === "auto")
    );
    if (second) {
      return { firstEdge: first, secondEdge: second, midHubId };
    }
  }
  return null;
}

function pickNearestRailHub(
  hubs: TransitHub[],
  targetHub: TransitHub,
  excludeIds: Set<string>
): TransitHub | null {
  let best: TransitHub | null = null;
  let bestDist = Infinity;

  for (const hub of hubs) {
    if (excludeIds.has(hub.id)) continue;
    if (!hub.modes.includes("metro") && !hub.modes.includes("suburban_rail")) {
      continue;
    }
    const dist = haversineDistanceKm(hub.lat, hub.lng, targetHub.lat, targetHub.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = hub;
    }
  }

  return best;
}

function localizedModeLabel(
  lang: ReplyLang,
  cityCode: CityCode,
  mode: TransitMode,
  isLastMile: boolean
): string | undefined {
  if (lang === "ta") {
    if (mode === "metro") return cityCode === "MAA" ? "CMRL மெட்ரோ · Metro" : "நம்ம மெட்ரோ · Metro";
    if (mode === "suburban_rail") return "புறநகர் ரயில் · Rail";
    if (mode === "bus") return cityCode === "MAA" ? "MTC நேரடி பஸ் · Bus" : "BMTC பஸ் · Bus";
    if (mode === "rapido") return isLastMile ? "கடைசி மைல் ராபிடோ · Rapido" : "நேரடி ராபிடோ · Direct Rapido";
    if (mode === "auto") return isLastMile ? "கடைசி மைல் ஆட்டோ · Auto" : "நேரடி ஆட்டோ · Direct Auto";
    return "நடைபயணம் · Walk to Stop";
  }
  if (lang === "kn") {
    if (mode === "metro") return "ನಮ್ಮ ಮೆಟ್ರೋ · Metro";
    if (mode === "suburban_rail") return "ರೈಲು · Rail";
    if (mode === "bus") return "BMTC ಬಸ್ · Bus";
    if (mode === "rapido") return isLastMile ? "ರಾಪಿಡೋ · Last-Mile Rapido" : "ನೇರ ರಾಪಿಡೋ · Rapido";
    if (mode === "auto") return isLastMile ? "ಆಟೋ · Last-Mile Auto" : "ನೇರ ಆಟೋ · Auto";
    return "ನಡಿಗೆ · Walk";
  }
  if (lang === "hi") {
    if (mode === "metro") return "मेट्रो · Metro";
    if (mode === "suburban_rail") return "लोकल ट्रेन · Rail";
    if (mode === "bus") return "सीधी बस · Bus";
    if (mode === "rapido") return isLastMile ? "लास्ट-माइल रैपिडो · Rapido" : "सीधी रैपिडो · Rapido";
    if (mode === "auto") return isLastMile ? "लास्ट-माइल ऑटो · Auto" : "सीधा ऑटो · Auto";
    return "पैदल · Walk";
  }
  return undefined;
}

function localizedWarning(
  lang: ReplyLang,
  eventType: ActiveStreetPenalty["eventType"],
  hubName: string
): string {
  if (lang === "ta") {
    if (eventType === "waterlogging") return `தண்ணீர் தேக்கம்: ${hubName} அருகில் · Waterlogging near ${hubName}`;
    if (eventType === "auto_surge") return `ஆட்டோ கட்டண உயர்வு: ${hubName} · Auto surge at ${hubName}`;
    if (eventType === "bus_passed") return `பஸ் சென்றது: ${hubName} · Bus just passed ${hubName}`;
    return `போக்குவரத்து நெரிசல்: ${hubName} அருகில் · Traffic delay near ${hubName}`;
  }
  if (lang === "kn") {
    if (eventType === "waterlogging") return `ನೀರು ನಿಂತಿದೆ: ${hubName} ಹತ್ತಿರ · Waterlogging near ${hubName}`;
    if (eventType === "auto_surge") return `ಆಟೋ ದರ ಹೆಚ್ಚು: ${hubName} · Auto surge at ${hubName}`;
    if (eventType === "bus_passed") return `ಬಸ್ ಹೋಯಿತು: ${hubName} · Bus passed ${hubName}`;
    return `ಟ್ರಾಫಿಕ್ ತಡ: ${hubName} ಹತ್ತಿರ · Traffic delay near ${hubName}`;
  }
  if (lang === "hi") {
    if (eventType === "waterlogging") return `जलभराव चेतावनी: ${hubName} · Waterlogging near ${hubName}`;
    if (eventType === "auto_surge") return `ऑटो ज़्यादा किराया: ${hubName} · Auto surge at ${hubName}`;
    if (eventType === "bus_passed") return `बस निकल गई: ${hubName} · Bus passed ${hubName}`;
    return `ट्रैफ़िक देरी: ${hubName} · Traffic delay near ${hubName}`;
  }
  if (eventType === "waterlogging") return `Waterlogging alert near ${hubName}`;
  if (eventType === "auto_surge") return `Auto surge reported at ${hubName}`;
  if (eventType === "bus_passed") return `Bus just passed ${hubName}`;
  return `Traffic delay near ${hubName}`;
}

function computePenaltyForRoute(
  reports: ActiveStreetPenalty[],
  involvedHubIds: Set<string>,
  involvedHubNames: Set<string>,
  legs: RouteLeg[],
  lang: ReplyLang,
  transferHubId?: string
): { penalty: number; warnings: string[] } {
  let penalty = 0;
  const warnings = new Set<string>();

  const hasBus = legs.some((l) => l.mode === "bus");
  const hasAutoOrRapido = legs.some((l) => l.mode === "auto" || l.mode === "rapido");
  const hasWalk = legs.some((l) => l.mode === "walk");
  const isMetroDominant = legs.some(
    (l) => l.mode === "metro" || l.mode === "suburban_rail"
  );

  for (const report of reports) {
    const matchesHub =
      (report.hubId && involvedHubIds.has(report.hubId)) ||
      involvedHubNames.has(report.hubName.toLowerCase());
    if (!matchesHub) continue;

    const weight = SEVERITY_WEIGHT[report.severity] ?? 1.0;
    const hitsTransferGate = Boolean(
      transferHubId && report.hubId === transferHubId
    );

    if (report.eventType === "waterlogging") {
      if (hasBus || hasWalk) {
        penalty += 26 * weight;
      } else if (hitsTransferGate && hasAutoOrRapido) {
        penalty += 24 * weight;
      } else if (hasAutoOrRapido && !isMetroDominant) {
        penalty += 22 * weight;
      } else {
        penalty += 6 * weight;
      }
      warnings.add(localizedWarning(lang, "waterlogging", report.hubName));
    } else if (report.eventType === "auto_surge") {
      if (hitsTransferGate && hasAutoOrRapido) {
        penalty += 24 * weight;
      } else if (hasAutoOrRapido && !isMetroDominant) {
        penalty += 24 * weight;
      } else if (hasAutoOrRapido) {
        penalty += 12 * weight;
      }
      warnings.add(localizedWarning(lang, "auto_surge", report.hubName));
    } else if (report.eventType === "bus_passed") {
      if (hasBus) {
        penalty += 22 * weight;
        warnings.add(localizedWarning(lang, "bus_passed", report.hubName));
      }
    } else if (report.eventType === "traffic_jam") {
      if (hasBus || (hasAutoOrRapido && !isMetroDominant)) {
        penalty += 20 * weight;
      } else if (hitsTransferGate && hasAutoOrRapido) {
        penalty += 20 * weight;
      } else {
        penalty += 5 * weight;
      }
      warnings.add(localizedWarning(lang, "traffic_jam", report.hubName));
    }
  }

  return { penalty: Number(penalty.toFixed(2)), warnings: [...warnings] };
}

function buildVoiceScript(
  lang: ReplyLang,
  option: {
    title: string;
    totalMinutes: number;
    totalFareInr: number;
    legs: RouteLeg[];
  }
): { voiceScript: string; tanglishSummary?: string } {
  const leg1 = option.legs[0];
  const leg2 = option.legs[1];
  const fromLocal = leg1.localFromName ?? leg1.fromName;
  const toLocal = leg1.localToName ?? leg1.toName;
  const leg2ToLocal = leg2 ? (leg2.localToName ?? leg2.toName) : "";
  const cleanDirectLabel = leg1.label.replace(/^Direct\s+/i, "");

  if (lang === "ta") {
    const tanglishSummary = leg2 && leg2.mode !== "walk"
      ? `${leg1.fromName}-la irundhu ${leg1.toName}-ku ${leg1.mode === "bus" ? "Bus" : "Metro"} edunga, apram ${leg2.toName}-ku ${leg2.mode === "auto" ? "Auto" : "Rapido"} ponga · ${option.totalMinutes} mins, Est. Rs ${option.totalFareInr}.`
      : `${leg1.fromName}-la irundhu ${leg1.toName}-ku direct ${cleanDirectLabel} edunga · ${option.totalMinutes} mins, Est. Rs ${option.totalFareInr}.`;

    const voiceScript = leg2 && leg2.mode !== "walk"
      ? `${fromLocal}லிருந்து ${toLocal} வரை ${leg1.mode === "bus" ? "பஸ்" : leg1.mode === "suburban_rail" ? "ரயில்" : "மெட்ரோ"} எடுத்து, பிறகு ${leg2ToLocal} வரை ${leg2.mode === "auto" ? "ஆட்டோ" : "ராபிடோ"} செல்லுங்கள். ${option.totalMinutes} நிமிடம், சுமார் ${option.totalFareInr} ரூபாய்.`
      : `${fromLocal}லிருந்து ${toLocal} வரை நேரடி ${leg1.mode === "bus" ? "பஸ்" : leg1.mode === "auto" ? "ஆட்டோ" : leg1.mode === "rapido" ? "ராபிடோ" : "மெட்ரோ"} செல்லுங்கள். ${option.totalMinutes} நிமிடம், சுமார் ${option.totalFareInr} ரூபாய்.`;

    return { voiceScript, tanglishSummary };
  }

  if (lang === "kn") {
    const tanglishSummary = leg2 && leg2.mode !== "walk"
      ? `${leg1.fromName} inda ${leg1.toName} ge ${leg1.mode === "bus" ? "Bus" : "Metro"} thagolli, nantara ${leg2.toName} ge ${leg2.mode === "auto" ? "Auto" : "Rapido"} hogi · ${option.totalMinutes} mins, Est. Rs ${option.totalFareInr}.`
      : `${leg1.fromName} inda ${leg1.toName} ge direct ${cleanDirectLabel} · ${option.totalMinutes} mins, Est. Rs ${option.totalFareInr}.`;

    const voiceScript = leg2 && leg2.mode !== "walk"
      ? `${fromLocal} ನಿಂದ ${toLocal} ಗೆ ${leg1.mode === "bus" ? "ಬಸ್" : "ಮೆಟ್ರೋ"} ತೆಗೆದುಕೊಳ್ಳಿ, ನಂತರ ${leg2ToLocal} ಗೆ ${leg2.mode === "auto" ? "ಆಟೋ" : "ರಾಪಿಡೋ"} ಮಾಡಿ. ${option.totalMinutes} ನಿமிಷ, ಅಂದಾಜು ${option.totalFareInr} ರೂಪಾಯಿ.`
      : `${fromLocal} ನಿಂದ ${toLocal} ಗೆ ನೇರ ${cleanDirectLabel}. ${option.totalMinutes} ನಿமிಷ, ಅಂದಾಜು ${option.totalFareInr} ರೂಪಾಯಿ.`;

    return { voiceScript, tanglishSummary };
  }

  if (lang === "hi") {
    const tanglishSummary = leg2 && leg2.mode !== "walk"
      ? `${leg1.fromName} se ${leg1.toName} tak ${leg1.mode === "bus" ? "Bus" : "Metro"} lein, phir ${leg2.toName} ke liye ${leg2.mode === "auto" ? "Auto" : "Rapido"} · ${option.totalMinutes} mins, Est. Rs ${option.totalFareInr}.`
      : `${leg1.fromName} se ${leg1.toName} tak seedha ${cleanDirectLabel} · ${option.totalMinutes} mins, Est. Rs ${option.totalFareInr}.`;

    const voiceScript = leg2 && leg2.mode !== "walk"
      ? `${fromLocal} से ${toLocal} तक ${leg1.mode === "bus" ? "बस" : "मेट्रो"} लें, फिर ${leg2ToLocal} के लिए ${leg2.mode === "auto" ? "ऑटो" : "रैपिडो"} लें। ${option.totalMinutes} मिनट, अनुमानित ${option.totalFareInr} रुपये।`
      : `${fromLocal} से ${toLocal} तक सीधा ${cleanDirectLabel}। ${option.totalMinutes} मिनट, अनुमानित ${option.totalFareInr} रुपये।`;

    return { voiceScript, tanglishSummary };
  }

  if (leg2) {
    return {
      voiceScript: `Take ${leg1.label} from ${leg1.fromName} to ${leg1.toName}, then ${leg2.label} to ${leg2.toName}. ${option.totalMinutes} minutes, estimated Rs ${option.totalFareInr}.`,
    };
  }
  return {
    voiceScript: `Take direct ${cleanDirectLabel} from ${leg1.fromName} to ${leg1.toName}. ${option.totalMinutes} minutes, estimated Rs ${option.totalFareInr}.`,
  };
}

function localizedCandidateCopy(
  lang: ReplyLang,
  kind: RouteOption["kind"],
  firstMode: TransitMode,
  secondMode?: TransitMode
): { localTitle?: string; localCtaLabel?: string } {
  if (lang === "ta") {
    if (kind === "hybrid_stitch") {
      const trunk = firstMode === "suburban_rail" ? "ரயில்" : "மெட்ரோ";
      const last = secondMode === "auto" ? "ஆட்டோ" : "ராபிடோ";
      return {
        localTitle: `${trunk} + ${last}`,
        localCtaLabel: `${trunk} + ${last} · Start Move`,
      };
    }
    if (kind === "direct_transit") {
      return {
        localTitle: "நேரடி பஸ் · Direct Bus",
        localCtaLabel: "Maps-ல் பஸ் வழி பார் · Open Bus Route",
      };
    }
    return {
      localTitle: firstMode === "auto" ? "நேரடி ஆட்டோ · Direct Auto" : "நேரடி ராபிடோ · Direct Rapido",
      localCtaLabel:
        firstMode === "auto"
          ? "ஆட்டோ பதிவு செய் · Book Direct Auto"
          : "ராபிடோ பதிவு செய் · Book Direct Rapido",
    };
  }
  if (lang === "kn") {
    if (kind === "hybrid_stitch") {
      const trunk = firstMode === "suburban_rail" ? "ರೈಲು" : "ಮೆಟ್ರೋ";
      const last = secondMode === "auto" ? "ಆಟೋ" : "ರಾಪಿಡೋ";
      return {
        localTitle: `${trunk} + ${last}`,
        localCtaLabel: `${trunk} + ${last} ಆರಂಭಿಸಿ · Start Move`,
      };
    }
    if (kind === "direct_transit") {
      return {
        localTitle: "ನೇರ ಬಸ್ · Direct Bus",
        localCtaLabel: "Maps ನಲ್ಲಿ ಬಸ್ ನೋಡಿ · Open Bus Route",
      };
    }
    return {
      localTitle: firstMode === "auto" ? "ನೇರ ಆಟೋ · Direct Auto" : "ನೇರ ರಾಪಿಡೋ · Direct Rapido",
      localCtaLabel: firstMode === "auto" ? "ಆಟೋ ಬುಕ್ ಮಾಡಿ · Book Auto" : "ರಾಪಿಡೋ ಬುಕ್ ಮಾಡಿ · Book Rapido",
    };
  }
  if (lang === "hi") {
    if (kind === "hybrid_stitch") {
      const trunk = firstMode === "suburban_rail" ? "ट्रेन" : "मेट्रो";
      const last = secondMode === "auto" ? "ऑटो" : "रैपिडो";
      return {
        localTitle: `${trunk} + ${last}`,
        localCtaLabel: `${trunk} + ${last} शुरू करें · Start Move`,
      };
    }
    if (kind === "direct_transit") {
      return {
        localTitle: "सीधी बस · Direct Bus",
        localCtaLabel: "Maps में बस देखें · Open Bus Route",
      };
    }
    return {
      localTitle: firstMode === "auto" ? "सीधा ऑटो · Direct Auto" : "सीधी रैपिडो · Direct Rapido",
      localCtaLabel: firstMode === "auto" ? "ऑटो बुक करें · Book Auto" : "रैपिडो बुक करें · Book Rapido",
    };
  }
  return {};
}

export function synthesizeAndScoreRoutes(
  rawInput: RouteRequest,
  googleSnapshot?: GoogleRoutesSnapshot | null
): RouteResponse {
  const startedAt = Date.now();
  const cityCode: CityCode = rawInput.cityCode;
  const city = getCityConfig(cityCode);

  const originHub =
    city.hubs.find((h) => h.id === rawInput.originHubId) ?? city.hubs[0];
  let destinationHub =
    city.hubs.find((h) => h.id === rawInput.destinationHubId) ??
    city.hubs.find((h) => h.id !== originHub.id) ??
    city.hubs[0];
  if (destinationHub.id === originHub.id) {
    destinationHub =
      city.hubs.find((h) => h.id !== originHub.id) ?? destinationHub;
  }

  const isRaining = rawInput.constraints.includes("rain");
  const isElderly = rawInput.constraints.includes("elderly");
  const isLowWalk = rawInput.constraints.includes("low_walk") || isElderly;
  const clampedBudget =
    rawInput.maxBudgetInr !== null && rawInput.maxBudgetInr !== undefined
      ? Math.max(10, Math.round(rawInput.maxBudgetInr))
      : null;
  const clampedTime =
    rawInput.maxTimeMins !== null && rawInput.maxTimeMins !== undefined
      ? Math.max(5, Math.round(rawInput.maxTimeMins))
      : null;

  const directDistanceKm = Math.max(
    1.2,
    haversineDistanceKm(
      originHub.lat,
      originHub.lng,
      destinationHub.lat,
      destinationHub.lng
    )
  );
  const directAutoBaselineInr = calculateLastMileFare(
    cityCode,
    "auto",
    directDistanceKm * 1.15,
    { isRaining }
  );

  // 1. Candidate A: Direct Public Transit (Direct Metro/Rail when connected, else Direct Bus)
  const directBusEdge = findDirectEdge(
    city.corridors,
    originHub.id,
    destinationHub.id,
    ["bus"]
  );
  const directMetroEdge = findDirectEdge(
    city.corridors,
    originHub.id,
    destinationHub.id,
    ["metro", "suburban_rail"]
  );

  let directTransitLegs: RouteLeg[];
  let directTransitTitle: string;
  let directTransitCta: string;
  let directTransitLocCopy: { localTitle?: string; localCtaLabel?: string };

  if (directMetroEdge) {
    const railMode = directMetroEdge.mode === "suburban_rail" ? "suburban_rail" : "metro";
    const railKm = directMetroEdge.distanceKm;
    const railFare =
      directMetroEdge.fareOverrideInr ??
      calculateTransitFare(cityCode, railMode, railKm);
    const railMinutes =
      googleSnapshot?.transitMinutes
        ? Math.min(directMetroEdge.minutes + 4, Math.max(4, googleSnapshot.transitMinutes))
        : directMetroEdge.minutes;
    const walkMins = isRaining ? 4 : 3;

    directTransitTitle =
      railMode === "suburban_rail"
        ? "Direct Suburban Rail"
        : cityCode === "MAA"
          ? "Direct CMRL Metro"
          : "Direct Namma Metro";
    directTransitCta =
      railMode === "suburban_rail"
        ? "Open Rail Route in Maps"
        : "Open Metro Route in Maps";
    directTransitLocCopy =
      rawInput.replyLang === "ta"
        ? {
            localTitle: railMode === "suburban_rail" ? "நேரடி ரயில் · Direct Rail" : "நேரடி மெட்ரோ · Direct Metro",
            localCtaLabel: "Maps-ல் வழி பார் · Open Metro Route",
          }
        : rawInput.replyLang === "kn"
          ? {
              localTitle: railMode === "suburban_rail" ? "ನೇರ ರೈಲು · Direct Rail" : "ನೇರ ಮೆಟ್ರೋ · Direct Metro",
              localCtaLabel: "Maps ನಲ್ಲಿ ನೋಡಿ · Open Metro Route",
            }
          : rawInput.replyLang === "hi"
            ? {
                localTitle: railMode === "suburban_rail" ? "सीधी ट्रेन · Direct Rail" : "सीधी मेट्रो · Direct Metro",
                localCtaLabel: "Maps में देखें · Open Metro Route",
              }
            : {};

    directTransitLegs = [
      {
        mode: railMode,
        label:
          railMode === "suburban_rail"
            ? "Direct Suburban Rail"
            : cityCode === "MAA"
              ? "CMRL Direct Metro"
              : "Namma Direct Metro",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, railMode, false),
        fromName: originHub.name,
        localFromName: originHub.localName,
        toName: destinationHub.name,
        localToName: destinationHub.localName,
        landmarkHint: destinationHub.exitGates[0]?.landmark,
        minutes: railMinutes,
        fareInr: railFare,
        distanceKm: railKm,
      },
      {
        mode: "walk",
        label: "Walk to Exit",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, "walk", false),
        fromName: `${destinationHub.name} Station`,
        localFromName: destinationHub.localName,
        toName: destinationHub.exitGates[0]?.landmark ?? destinationHub.name,
        localToName: destinationHub.exitGates[0]?.localLabel ?? destinationHub.localName,
        minutes: walkMins,
        fareInr: 0,
        distanceKm: 0.2,
      },
    ];
  } else {
    const busKm = directBusEdge?.distanceKm ?? Number((directDistanceKm * 1.2).toFixed(2));
    const busFare =
      directBusEdge?.fareOverrideInr ??
      calculateTransitFare(cityCode, "bus", busKm);
    const busDriveMins =
      directBusEdge?.minutes ??
      (googleSnapshot?.transitMinutes
        ? Math.max(12, Math.round(googleSnapshot.transitMinutes * 1.35))
        : Math.max(16, Math.round(busKm * 4.6 + 8)));
    const transitWalkMins = isRaining ? 6 : 5;

    directTransitTitle = cityCode === "MAA" ? "Direct Bus (MTC)" : "Direct Bus (BMTC)";
    directTransitCta = "Open Bus Route in Maps";
    directTransitLocCopy = localizedCandidateCopy(
      rawInput.replyLang,
      "direct_transit",
      "bus"
    );

    directTransitLegs = [
      {
        mode: "bus",
        label: cityCode === "MAA" ? "MTC Direct Bus" : "BMTC Direct Bus",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, "bus", false),
        fromName: originHub.name,
        localFromName: originHub.localName,
        toName: destinationHub.name,
        localToName: destinationHub.localName,
        landmarkHint: destinationHub.exitGates[0]?.landmark,
        minutes: busDriveMins,
        fareInr: busFare,
        distanceKm: busKm,
      },
      {
        mode: "walk",
        label: "Walk to Stop",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, "walk", false),
        fromName: `${destinationHub.name} Stop`,
        localFromName: destinationHub.localName,
        toName: destinationHub.exitGates[0]?.landmark ?? destinationHub.name,
        localToName: destinationHub.exitGates[0]?.localLabel ?? destinationHub.localName,
        minutes: transitWalkMins,
        fareInr: 0,
        distanceKm: 0.3,
      },
    ];
  }

  // 2. Candidate B: Direct Auto / Rapido
  const directRideEdge = findDirectEdge(
    city.corridors,
    originHub.id,
    destinationHub.id,
    ["rapido", "auto"]
  );
  const rideMode: "auto" | "rapido" =
    isRaining || isElderly ? "auto" : directRideEdge?.mode === "auto" ? "auto" : "rapido";
  const rideKm =
    directRideEdge?.distanceKm ?? Number((directDistanceKm * 1.15).toFixed(2));
  const rideMinutes =
    googleSnapshot?.driveMinutes ??
    directRideEdge?.minutes ??
    Math.max(8, Math.round(rideKm * 2.7 + 4));
  const rideFare =
    directRideEdge?.fareOverrideInr && rideMode === directRideEdge.mode
      ? directRideEdge.fareOverrideInr
      : calculateLastMileFare(cityCode, rideMode, rideKm, { isRaining });

  const directRideLegs: RouteLeg[] = [
    {
      mode: rideMode,
      label: rideMode === "auto" ? "Direct Auto" : "Direct Rapido Bike",
      localLabel: localizedModeLabel(rawInput.replyLang, cityCode, rideMode, false),
      fromName: originHub.name,
      localFromName: originHub.localName,
      toName: destinationHub.name,
      localToName: destinationHub.localName,
      landmarkHint: destinationHub.exitGates[0]?.landmark,
      minutes: rideMinutes,
      fareInr: rideFare,
      distanceKm: rideKm,
    },
  ];

  // 3. Candidate C: Hybrid Stitch (Metro/Rail + Last-Mile Rapido/Auto)
  const twoHop = findTwoHopHybridEdges(
    city.corridors,
    originHub.id,
    destinationHub.id
  );
  let hybridLegs: RouteLeg[];
  let hybridTransferHubId: string | undefined;
  const involvedHybridHubIds = new Set<string>([originHub.id, destinationHub.id]);
  const involvedHybridHubNames = new Set<string>([
    originHub.name.toLowerCase(),
    destinationHub.name.toLowerCase(),
  ]);

  if (twoHop) {
    const midHub =
      city.hubs.find((h) => h.id === twoHop.midHubId) ?? originHub;
    hybridTransferHubId = midHub.id;
    involvedHybridHubIds.add(midHub.id);
    involvedHybridHubNames.add(midHub.name.toLowerCase());

    const leg1Fare =
      twoHop.firstEdge.fareOverrideInr ??
      calculateTransitFare(
        cityCode,
        twoHop.firstEdge.mode === "suburban_rail" ? "suburban_rail" : "metro",
        twoHop.firstEdge.distanceKm
      );
    const leg2Mode = twoHop.secondEdge.mode === "auto" ? "auto" : "rapido";
    const leg2Fare =
      twoHop.secondEdge.fareOverrideInr ??
      calculateLastMileFare(cityCode, leg2Mode, twoHop.secondEdge.distanceKm, {
        isRaining,
      });

    hybridLegs = [
      {
        mode: twoHop.firstEdge.mode,
        label:
          twoHop.firstEdge.mode === "suburban_rail"
            ? "Suburban Rail"
            : cityCode === "MAA"
              ? "CMRL Metro"
              : "Namma Metro",
        localLabel: localizedModeLabel(
          rawInput.replyLang,
          cityCode,
          twoHop.firstEdge.mode,
          false
        ),
        fromName: originHub.name,
        localFromName: originHub.localName,
        toName: midHub.name,
        localToName: midHub.localName,
        landmarkHint: midHub.exitGates[0]?.code
          ? `${midHub.exitGates[0].code} · ${midHub.exitGates[0].landmark}`
          : midHub.exitGates[0]?.landmark,
        minutes: twoHop.firstEdge.minutes,
        fareInr: leg1Fare,
        distanceKm: twoHop.firstEdge.distanceKm,
      },
      {
        mode: leg2Mode,
        label: leg2Mode === "auto" ? "Last-Mile Auto" : "Last-Mile Rapido",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, leg2Mode, true),
        fromName: midHub.exitGates[0]?.code
          ? `${midHub.name} (${midHub.exitGates[0].code})`
          : midHub.name,
        localFromName: midHub.localName,
        toName: destinationHub.name,
        localToName: destinationHub.localName,
        landmarkHint: destinationHub.exitGates[0]?.landmark,
        minutes: twoHop.secondEdge.minutes,
        fareInr: leg2Fare,
        distanceKm: twoHop.secondEdge.distanceKm,
      },
    ];
  } else {
    const exclude = new Set([originHub.id, destinationHub.id]);
    const midHub =
      pickNearestRailHub(city.hubs, destinationHub, exclude) ?? originHub;
    if (midHub.id !== originHub.id) {
      hybridTransferHubId = midHub.id;
    }
    involvedHybridHubIds.add(midHub.id);
    involvedHybridHubNames.add(midHub.name.toLowerCase());

    const trunkKm = Math.max(
      1.2,
      haversineDistanceKm(originHub.lat, originHub.lng, midHub.lat, midHub.lng)
    );
    const lastMileKm = Math.max(
      1.0,
      haversineDistanceKm(
        midHub.lat,
        midHub.lng,
        destinationHub.lat,
        destinationHub.lng
      )
    );

    const originHasMetro = originHub.modes.includes("metro") && midHub.modes.includes("metro");
    const originHasRail =
      originHub.modes.includes("suburban_rail") && midHub.modes.includes("suburban_rail");
    const trunkMode: "metro" | "suburban_rail" | "bus" = originHasMetro
      ? "metro"
      : originHasRail
        ? "suburban_rail"
        : "bus";
    const trunkMinutes =
      googleSnapshot?.transitMinutes
        ? Math.max(4, Math.round(googleSnapshot.transitMinutes * 0.65))
        : trunkMode === "bus"
          ? Math.max(8, Math.round(trunkKm * 3.8 + 4))
          : Math.max(4, Math.round(trunkKm * 2.1 + 2));
    const trunkFare = calculateTransitFare(cityCode, trunkMode, trunkKm);

    const lastMileMode: "auto" | "rapido" = isElderly ? "auto" : "rapido";
    const lastMileMinutes = Math.max(4, Math.round(lastMileKm * 2.6 + 2));
    const lastMileFare = calculateLastMileFare(
      cityCode,
      lastMileMode,
      lastMileKm,
      { isRaining }
    );

    hybridLegs = [
      {
        mode: trunkMode,
        label:
          trunkMode === "bus"
            ? cityCode === "MAA"
              ? "MTC Feeder Bus"
              : "BMTC Feeder Bus"
            : trunkMode === "suburban_rail"
              ? "Suburban Rail"
              : cityCode === "MAA"
                ? "CMRL Metro"
                : "Namma Metro",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, trunkMode, false),
        fromName: originHub.name,
        localFromName: originHub.localName,
        toName: midHub.name,
        localToName: midHub.localName,
        landmarkHint: midHub.exitGates[0]?.code
          ? `${midHub.exitGates[0].code} · ${midHub.exitGates[0].landmark}`
          : midHub.exitGates[0]?.landmark,
        minutes: trunkMinutes,
        fareInr: trunkFare,
        distanceKm: Number(trunkKm.toFixed(2)),
      },
      {
        mode: lastMileMode,
        label: lastMileMode === "auto" ? "Last-Mile Auto" : "Last-Mile Rapido",
        localLabel: localizedModeLabel(rawInput.replyLang, cityCode, lastMileMode, true),
        fromName: midHub.exitGates[0]?.code
          ? `${midHub.name} (${midHub.exitGates[0].code})`
          : midHub.name,
        localFromName: midHub.localName,
        toName: destinationHub.name,
        localToName: destinationHub.localName,
        landmarkHint: destinationHub.exitGates[0]?.landmark,
        minutes: lastMileMinutes,
        fareInr: lastMileFare,
        distanceKm: Number(lastMileKm.toFixed(2)),
      },
    ];
  }

  const baseHubSet = new Set([originHub.id, destinationHub.id]);
  const baseNameSet = new Set([
    originHub.name.toLowerCase(),
    destinationHub.name.toLowerCase(),
  ]);

  const hybridFirstTitle =
    hybridLegs[0].mode === "bus"
      ? "Bus"
      : hybridLegs[0].mode === "suburban_rail"
        ? "Rail"
        : "Metro";
  const hybridSecondTitle = hybridLegs[1].mode === "auto" ? "Auto" : "Rapido";

  const rawCandidates: Array<{
    id: string;
    kind: RouteOption["kind"];
    title: string;
    ctaLabel: string;
    legs: RouteLeg[];
    hubIds: Set<string>;
    hubNames: Set<string>;
    transferHubId?: string;
    overrideLocCopy?: { localTitle?: string; localCtaLabel?: string };
  }> = [
    {
      id: "hybrid-stitch",
      kind: "hybrid_stitch",
      title: `${hybridFirstTitle} + ${hybridSecondTitle}`,
      ctaLabel: `Start ${hybridFirstTitle} + Book ${hybridSecondTitle}`,
      legs: hybridLegs,
      hubIds: involvedHybridHubIds,
      hubNames: involvedHybridHubNames,
      transferHubId: hybridTransferHubId,
    },
    {
      id: "direct-transit",
      kind: "direct_transit",
      title: directTransitTitle,
      ctaLabel: directTransitCta,
      legs: directTransitLegs,
      hubIds: baseHubSet,
      hubNames: baseNameSet,
      overrideLocCopy: directTransitLocCopy,
    },
    {
      id: "direct-ride",
      kind: "direct_ride",
      title: rideMode === "auto" ? "Direct Auto" : "Direct Rapido",
      ctaLabel:
        rideMode === "auto"
          ? "Book Direct Auto"
          : "Book Direct Rapido",
      legs: directRideLegs,
      hubIds: baseHubSet,
      hubNames: baseNameSet,
    },
  ];

  const allWarnings = new Set<string>();

  const scoredOptions: RouteOption[] = rawCandidates.map((cand) => {
    const totalMinutes = cand.legs.reduce((acc, leg) => acc + leg.minutes, 0);
    const totalFareInr = cand.legs.reduce((acc, leg) => acc + leg.fareInr, 0);
    const walkMinutes = cand.legs
      .filter((l) => l.mode === "walk")
      .reduce((acc, l) => acc + l.minutes, 0);

    const { penalty: crowdPenalty, warnings } = computePenaltyForRoute(
      rawInput.activeReports,
      cand.hubIds,
      cand.hubNames,
      cand.legs,
      rawInput.replyLang,
      cand.transferHubId
    );
    warnings.forEach((w) => allWarnings.add(w));

    const walkPenalty = isRaining || isLowWalk ? walkMinutes * 2.5 : 0;
    const budgetOverrunPenalty =
      clampedBudget !== null && totalFareInr > clampedBudget
        ? (totalFareInr - clampedBudget) * 1.5
        : 0;
    const timeOverrunPenalty =
      clampedTime !== null && totalMinutes > clampedTime
        ? (totalMinutes - clampedTime) * 1.5
        : 0;

    const score = Number(
      (
        totalMinutes * 1.0 +
        totalFareInr * 0.4 +
        walkPenalty +
        crowdPenalty +
        budgetOverrunPenalty +
        timeOverrunPenalty
      ).toFixed(2)
    );

    const savingsVsDirectAutoInr = Math.max(
      0,
      directAutoBaselineInr - totalFareInr
    );

    const locCopy =
      cand.overrideLocCopy ??
      localizedCandidateCopy(
        rawInput.replyLang,
        cand.kind,
        cand.legs[0].mode,
        cand.legs[1]?.mode
      );
    const speechBundle = buildVoiceScript(rawInput.replyLang, {
      title: cand.title,
      totalMinutes,
      totalFareInr,
      legs: cand.legs,
    });

    return {
      id: cand.id,
      kind: cand.kind,
      title: cand.title,
      localTitle: locCopy.localTitle,
      ctaLabel: cand.ctaLabel,
      localCtaLabel: locCopy.localCtaLabel,
      totalMinutes,
      totalFareInr,
      walkMinutes,
      crowdPenalty,
      score,
      savingsVsDirectAutoInr,
      withinBudget: clampedBudget === null || totalFareInr <= clampedBudget,
      withinTime: clampedTime === null || totalMinutes <= clampedTime,
      legs: cand.legs,
      voiceScript: speechBundle.voiceScript,
      tanglishSummary: speechBundle.tanglishSummary,
    };
  });

  const sortedByScore = [...scoredOptions].sort((a, b) => a.score - b.score);
  const bestMove = sortedByScore[0];

  const sortedByFare = [...scoredOptions].sort(
    (a, b) => a.totalFareInr - b.totalFareInr || a.totalMinutes - b.totalMinutes
  );
  const cheapest =
    sortedByFare.find((opt) => opt.id !== bestMove.id) ?? sortedByFare[0];

  const sortedByTime = [...scoredOptions].sort(
    (a, b) => a.totalMinutes - b.totalMinutes || a.totalFareInr - b.totalFareInr
  );
  const fastest =
    sortedByTime.find(
      (opt) => opt.id !== bestMove.id && opt.id !== cheapest.id
    ) ??
    sortedByTime.find((opt) => opt.id !== bestMove.id) ??
    sortedByTime[0];

  const gate0 = destinationHub.exitGates[0];
  const dataSource = googleSnapshot ? "google_routes" : "deterministic_graph";

  return RouteResponseSchema.parse({
    cityCode,
    replyLang: rawInput.replyLang,
    originHub: {
      id: originHub.id,
      name: originHub.name,
      localName: originHub.localName,
      lat: originHub.lat,
      lng: originHub.lng,
    },
    destinationHub: {
      id: destinationHub.id,
      name: destinationHub.name,
      localName: destinationHub.localName,
      lat: destinationHub.lat,
      lng: destinationHub.lng,
      exitGateLandmark: gate0?.landmark ?? destinationHub.name,
      exitGateLocalLabel: gate0?.localLabel ?? destinationHub.localName,
    },
    bestMove,
    cheapest,
    fastest,
    allOptions: sortedByScore,
    directAutoBaselineInr,
    dataSource,
    isEstimate: dataSource === "deterministic_graph",
    crowdWarnings: [...allWarnings],
    appliedClamps: {
      maxBudgetInr: clampedBudget,
      maxTimeMins: clampedTime,
    },
    latencyMs: Date.now() - startedAt,
  });
}
