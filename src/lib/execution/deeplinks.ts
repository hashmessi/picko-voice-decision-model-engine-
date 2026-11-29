import type { RouteOption, RouteResponse } from "@/lib/routing/schema";
import type { CityCode, ReplyLang } from "@/lib/transit/schema";

export interface ExecutionPackage {
  primaryUrl: string;
  googleMapsUrl: string;
  uberUrl: string;
  rapidoUrl: string;
  metroQrUrl: string;
  metroLabel: string;
  driverLandmarkCard: string;
}

export function buildDriverLandmarkCard(
  dest: RouteResponse["destinationHub"],
  replyLang: ReplyLang
): string {
  const landmarkLine = `${dest.name} (${dest.exitGateLandmark})`;
  if (replyLang === "ta") {
    return `அண்ணா, ${dest.localName} (${dest.exitGateLocalLabel}) போகணும் · ${landmarkLine}`;
  }
  if (replyLang === "kn") {
    return `ಸರ್, ${dest.localName} (${dest.exitGateLocalLabel}) ಗೆ ಹೋಗಬೇಕು · ${landmarkLine}`;
  }
  if (replyLang === "hi") {
    return `भैया, ${dest.localName} (${dest.exitGateLocalLabel}) चलना है · ${landmarkLine}`;
  }
  return `Drop at ${landmarkLine}`;
}

export function buildExecutionPackage(
  cityCode: CityCode,
  origin: RouteResponse["originHub"],
  dest: RouteResponse["destinationHub"],
  option: RouteOption,
  replyLang: ReplyLang
): ExecutionPackage {
  const originCoord = `${origin.lat},${origin.lng}`;
  const destCoord = `${dest.lat},${dest.lng}`;
  const travelMode =
    option.kind === "direct_ride"
      ? "driving"
      : option.kind === "direct_transit"
        ? "transit"
        : "transit";

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    originCoord
  )}&destination=${encodeURIComponent(destCoord)}&travelmode=${travelMode}`;

  const uberUrl = `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${origin.lat}&pickup[longitude]=${origin.lng}&pickup[nickname]=${encodeURIComponent(
    origin.name
  )}&dropoff[latitude]=${dest.lat}&dropoff[longitude]=${dest.lng}&dropoff[nickname]=${encodeURIComponent(
    dest.name
  )}`;

  const rapidoUrl = `https://www.rapido.bike/Home?pickup=${encodeURIComponent(
    origin.name
  )}&drop=${encodeURIComponent(dest.name)}`;

  // CMRL Chennai & BMRCL Namma Metro official WhatsApp QR ticketing entry points
  const metroQrUrl =
    cityCode === "MAA"
      ? "https://wa.me/918300086000?text=Hi"
      : "https://wa.me/918105556677?text=Hi";
  const metroLabel =
    cityCode === "MAA" ? "CMRL Metro WhatsApp QR" : "Namma Metro WhatsApp QR";

  const firstLegMode = option.legs[0]?.mode;
  const primaryUrl =
    option.kind === "direct_ride"
      ? firstLegMode === "rapido"
        ? rapidoUrl
        : uberUrl
      : googleMapsUrl;

  return {
    primaryUrl,
    googleMapsUrl,
    uberUrl,
    rapidoUrl,
    metroQrUrl,
    metroLabel,
    driverLandmarkCard: buildDriverLandmarkCard(dest, replyLang),
  };
}
