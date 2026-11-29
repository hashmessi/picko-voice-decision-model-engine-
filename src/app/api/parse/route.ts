import { NextRequest, NextResponse } from "next/server";
import { parseTranscript } from "@/lib/parser/parse-transcript";
import { ParseRequestSchema } from "@/lib/parser/schema";
import { stripPiiForLogging } from "@/lib/security/pii";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 25;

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

  const parsedInput = ParseRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsedInput.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const result = await parseTranscript(parsedInput.data);
  if (process.env.NODE_ENV === "development") {
    console.info(
      `[picko:parse] city=${parsedInput.data.cityCode} status=${result.status} source=${result.parserSource} transcript="${stripPiiForLogging(
        parsedInput.data.transcript
      )}"`
    );
  }

  return NextResponse.json(result, { status: 200 });
}
