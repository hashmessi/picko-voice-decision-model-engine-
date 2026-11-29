import { NextRequest, NextResponse } from "next/server";
import {
  CreateStreetReportRequestSchema,
  HAZARD_LABEL_BY_EVENT,
  inferEventTypeFromText,
  inferSeverityFromText,
  resolveReportLocation,
} from "@/lib/reports/schema";
import {
  createStreetReport,
  deleteStreetReport,
  listActiveStreetReports,
} from "@/lib/reports/store";
import { stripPiiForLogging } from "@/lib/security/pii";
import { CityCodeSchema, type ReplyLang } from "@/lib/transit/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

function buildReportConfirmationScript(
  hubName: string,
  hazardLabel: string,
  lang: ReplyLang
): string {
  if (lang === "ta") {
    return `${hubName} அருகில் ${hazardLabel} எச்சரிக்கை 30 நிமிடங்களுக்கு சேர்க்கப்பட்டது.`;
  }
  if (lang === "kn") {
    return `${hubName} ಹತ್ತಿರ ${hazardLabel} ಎಚ್ಚರಿಕೆ 30 ನಿಮಿಷಗಳವರೆಗೆ ಸೇರಿಸಲಾಗಿದೆ.`;
  }
  if (lang === "hi") {
    return `${hubName} के पास ${hazardLabel} अलर्ट 30 मिनट के लिए जोड़ा गया।`;
  }
  return `${hazardLabel} alert added near ${hubName} for 30 minutes.`;
}

export async function GET(request: NextRequest) {
  const rawCity = request.nextUrl.searchParams.get("cityCode") ?? "MAA";
  const parsedCity = CityCodeSchema.safeParse(rawCity);
  const cityCode = parsedCity.success ? parsedCity.data : "MAA";
  const reports = await listActiveStreetReports(cityCode);
  return NextResponse.json({ cityCode, reports }, { status: 200 });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const parsed = CreateStreetReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const cleanTranscript = data.transcript
    ? stripPiiForLogging(data.transcript)
    : "";

  const eventType =
    data.eventType ??
    (cleanTranscript ? inferEventTypeFromText(cleanTranscript) : "traffic_jam");
  const severity =
    data.severity ?? inferSeverityFromText(cleanTranscript, eventType);

  const hub = resolveReportLocation({
    cityCode: data.cityCode,
    transcript: cleanTranscript,
    hubId: data.hubId,
    gps: data.gps,
  });

  const locationText =
    cleanTranscript && cleanTranscript.length >= 2
      ? `${hub.name} — ${cleanTranscript}`.slice(0, 160)
      : hub.name;

  const record = await createStreetReport({
    cityCode: data.cityCode,
    eventType,
    locationText,
    hubId: hub.id,
    hubName: hub.name,
    lat: hub.lat,
    lng: hub.lng,
    severity,
  });

  if (process.env.NODE_ENV === "development") {
    console.info(
      `[picko:report] city=${record.cityCode} hub=${record.hubId} event=${record.eventType} source=${record.storageSource} transcript="${cleanTranscript}"`
    );
  }

  const replyLang = data.replyLang ?? "en";
  const hazardLabel = HAZARD_LABEL_BY_EVENT[eventType];
  const confirmationScript = buildReportConfirmationScript(
    hub.name,
    hazardLabel,
    replyLang
  );

  return NextResponse.json(
    {
      report: record,
      confirmationScript,
    },
    { status: 201 }
  );
}

const REPORT_ID_REGEX =
  /^(?:mem-\d+-[a-z0-9]+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export async function DELETE(request: NextRequest) {
  const id = (request.nextUrl.searchParams.get("id") ?? "").trim();
  if (!id || !REPORT_ID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid or missing report id" }, { status: 400 });
  }
  const deleted = await deleteStreetReport(id);
  return NextResponse.json({ deleted }, { status: 200 });
}
