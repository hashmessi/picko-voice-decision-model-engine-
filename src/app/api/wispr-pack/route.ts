import { NextRequest, NextResponse } from "next/server";
import { CityCodeSchema } from "@/lib/transit/schema";
import {
  getWisprPack,
  serializeDictionaryCsv,
  serializeSnippetsJson,
} from "@/lib/wispr/transit-pack";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "json";
  const rawCity = searchParams.get("city");

  const cityFilter =
    rawCity && rawCity !== "ALL"
      ? CityCodeSchema.safeParse(rawCity).success
        ? (rawCity as "MAA" | "BLR")
        : "ALL"
      : "ALL";

  const pack = getWisprPack(cityFilter);

  if (format === "csv") {
    const csv = serializeDictionaryCsv(pack.dictionary);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="picko-india-transit-dictionary.csv"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (format === "bundle") {
    return new NextResponse(JSON.stringify(pack, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="picko-wispr-flow-bundle.json"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const json = serializeSnippetsJson(pack);
  return new NextResponse(json, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="picko-india-transit-snippets.json"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
