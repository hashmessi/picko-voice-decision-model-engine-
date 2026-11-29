import { NextRequest, NextResponse } from "next/server";
import { stripPiiForLogging } from "@/lib/security/pii";
import { transcribeWithSpeechProvider } from "@/lib/speech/provider";
import { CityCodeSchema } from "@/lib/transit/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 25;

// Keep within Vercel Serverless Functions' 4.5MB request payload cap.
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data with audio blob" },
      { status: 400 }
    );
  }

  const audioEntry = formData.get("audio");
  if (!audioEntry || !(audioEntry instanceof Blob)) {
    return NextResponse.json(
      { error: "Missing audio file field" },
      { status: 400 }
    );
  }

  if (audioEntry.size === 0 || audioEntry.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "Audio payload must be between 1 byte and 8MB" },
      { status: 400 }
    );
  }

  const rawCity = formData.get("cityCode");
  const cityParsed = CityCodeSchema.safeParse(
    typeof rawCity === "string" ? rawCity : "MAA"
  );
  const cityCode = cityParsed.success ? cityParsed.data : "MAA";

  const rawLang = formData.get("langHint");
  const langHint = typeof rawLang === "string" ? rawLang : undefined;

  const arrayBuffer = await audioEntry.arrayBuffer();
  const result = await transcribeWithSpeechProvider({
    audioBuffer: Buffer.from(arrayBuffer),
    mimeType: audioEntry.type || "audio/webm",
    cityCode,
    langHint,
  });

  if (process.env.NODE_ENV === "development" && result.transcript) {
    console.info(
      `[picko:speech] provider=${result.provider} transcript="${stripPiiForLogging(
        result.transcript
      )}"`
    );
  }

  return NextResponse.json(result, { status: 200 });
}
