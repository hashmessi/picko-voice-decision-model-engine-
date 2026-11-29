import { NextResponse } from "next/server";
import { getConfiguredCapabilities } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const capabilities = getConfiguredCapabilities();
    return NextResponse.json(
      {
        ok: true,
        service: "picko-bhasharoute",
        environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
        region: process.env.VERCEL_REGION ?? "local",
        capabilities,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        service: "picko-bhasharoute",
        error: "Environment configuration check failed",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }
}
