import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  calculateLastMileFare,
  calculateTransitFare,
  findNearestHub,
  getCityConfig,
  getCityDataset,
  getConnectedCorridors,
} from "@/lib/transit/corridors";
import {
  buildDeterministicRoutePreview,
  matchHubInTranscript,
  parseSimpleConstraints,
} from "@/lib/transit/preview";
import { CityFaresDatasetSchema } from "@/lib/transit/schema";
import {
  getWisprPack,
  serializeAllTermsText,
  serializeDictionaryCsv,
  serializeSnippetsJson,
} from "@/lib/wispr/transit-pack";
import { stripPiiForLogging } from "@/lib/security/pii";
import { getServerEnv } from "@/lib/env";
import { GET as getWisprPackRoute } from "@/app/api/wispr-pack/route";

describe("Phase 1 Foundation & Data Integrity", () => {
  it("validates city_fares.json against Zod schema with >= 30 hubs per city", () => {
    const dataset = getCityDataset();
    expect(() => CityFaresDatasetSchema.parse(dataset)).not.toThrow();

    expect(dataset.cities.MAA.hubs.length).toBeGreaterThanOrEqual(30);
    expect(dataset.cities.BLR.hubs.length).toBeGreaterThanOrEqual(30);

    for (const cityCode of ["MAA", "BLR"] as const) {
      const city = getCityConfig(cityCode);
      for (const hub of city.hubs) {
        expect(hub.exitGates.length).toBeGreaterThanOrEqual(1);
        expect(hub.aliases.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("computes deterministic transit slabs and last-mile curves for MAA and BLR", () => {
    expect(calculateTransitFare("MAA", "metro", 1.8)).toBe(10);
    expect(calculateTransitFare("MAA", "metro", 4.5)).toBe(20);
    expect(calculateTransitFare("BLR", "metro", 8.0)).toBe(30);
    expect(calculateTransitFare("MAA", "bus", 6.0)).toBe(11);

    const dryRapido = calculateLastMileFare("MAA", "rapido", 2.4);
    const rainRapido = calculateLastMileFare("MAA", "rapido", 2.4, { isRaining: true });
    expect(dryRapido).toBeGreaterThanOrEqual(28);
    expect(rainRapido).toBeGreaterThan(dryRapido);
  });

  it("resolves nearest hubs and corridor edges accurately", () => {
    const nearestMaa = findNearestHub("MAA", 13.0089, 80.2127);
    expect(nearestMaa.hub.id).toBe("maa-guindy");
    expect(nearestMaa.distanceKm).toBeLessThan(0.1);

    const nearestBlr = findNearestHub("BLR", 12.9177, 77.6238);
    expect(nearestBlr.hub.id).toBe("blr-silk-board");
    expect(nearestBlr.distanceKm).toBeLessThan(0.1);

    expect(getConnectedCorridors("MAA", "maa-guindy").length).toBeGreaterThanOrEqual(3);
    expect(getConnectedCorridors("BLR", "blr-silk-board").length).toBeGreaterThanOrEqual(3);
  });

  it("builds Wispr Flow India Transit Dictionary & Snippets Pack cleanly", async () => {
    const pack = getWisprPack("ALL");
    expect(pack.dictionary.length).toBeGreaterThanOrEqual(60);
    expect(pack.snippets.length).toBeGreaterThanOrEqual(6);

    const csv = serializeDictionaryCsv(pack.dictionary);
    const csvLines = csv.split("\n").filter(Boolean);
    expect(csvLines.length).toBeGreaterThanOrEqual(60);
    expect(csvLines.length).toBeLessThanOrEqual(1000);
    expect(csv.startsWith("term,phonetic_hints")).toBe(false);
    expect(csv).toContain("Guindy Metro");
    expect(csv).toContain("Guindi,Guindy Metro");
    expect(csv).toContain("Silk Board Junction");

    const jsonStr = serializeSnippetsJson(pack);
    const parsed = JSON.parse(jsonStr) as Array<{ name: string; text: string }>;
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed.length).toBe(pack.snippets.length);
    expect(typeof parsed[0].name).toBe("string");
    expect(typeof parsed[0].text).toBe("string");

    const plainTerms = serializeAllTermsText(pack.dictionary);
    expect(plainTerms.split("\n").length).toBe(pack.dictionary.length);

    const csvReq = new NextRequest("http://localhost:3000/api/wispr-pack?format=csv&city=MAA");
    const csvRes = await getWisprPackRoute(csvReq);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toContain("text/csv");
    expect(csvRes.headers.get("content-disposition")).toContain(
      "picko-india-transit-dictionary.csv"
    );

    const jsonReq = new NextRequest("http://localhost:3000/api/wispr-pack?format=json&city=BLR");
    const jsonRes = await getWisprPackRoute(jsonReq);
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.headers.get("content-type")).toContain("application/json");
  });

  it("strips phone numbers and UPI IDs while preserving rupee constraints", () => {
    const raw =
      "Call +91 9876543210 or pay testuser@okicici Rs 80 from Guindy to T. Nagar 9123456789";
    const cleaned = stripPiiForLogging(raw);
    expect(cleaned).not.toContain("9876543210");
    expect(cleaned).not.toContain("testuser@okicici");
    expect(cleaned).not.toContain("9123456789");
    expect(cleaned).toContain("Rs 80");
    expect(cleaned).toContain("Guindy");
  });

  it("keeps Supabase migration SQL and server env boundary intact", () => {
    const sqlPath = path.resolve(process.cwd(), "supabase/migrations/001_street_reports.sql");
    const sql = readFileSync(sqlPath, "utf8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.street_reports");
    expect(sql).toContain("interval '30 minutes'");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");

    const staticCsv = readFileSync(
      path.resolve(process.cwd(), "public/wispr-flow/picko-india-transit-dictionary.csv"),
      "utf8"
    );
    const staticJson = JSON.parse(
      readFileSync(
        path.resolve(process.cwd(), "public/wispr-flow/picko-india-transit-snippets.json"),
        "utf8"
      )
    ) as Array<{ name: string; text: string }>;
    expect(staticCsv).toContain("Guindy Metro");
    expect(staticCsv.startsWith("term,phonetic_hints")).toBe(false);
    expect(Array.isArray(staticJson)).toBe(true);
    expect(staticJson.length).toBeGreaterThanOrEqual(6);

    const serverEnv = getServerEnv();
    expect(serverEnv).toBeDefined();
  });

  it("computes deterministic hybrid route previews for MAA and BLR", () => {
    const maa = buildDeterministicRoutePreview("MAA", "maa-guindy", "maa-tnagar", {
      maxBudgetInr: 80,
      isRaining: true,
    });
    expect(maa.originName).toBe("Guindy Metro");
    expect(maa.destinationName).toBe("T. Nagar Bus Terminus");
    expect(maa.estFareInr).toBeGreaterThan(0);
    expect(maa.directAutoInr).toBeGreaterThan(maa.estFareInr);
    expect(maa.tags).toEqual(["T. Nagar", "Max Rs 80", "Rain"]);

    const blr = buildDeterministicRoutePreview("BLR", "blr-indiranagar", "blr-koramangala", {
      maxBudgetInr: 70,
    });
    expect(blr.estFareInr).toBeGreaterThan(0);
    expect(blr.summary).toContain("Metro + Rapido");

    const matched = matchHubInTranscript(
      "MAA",
      "Guindy-la irundhu T. Nagar poganum, mazhai, Rs 60 illa Rs 80 ok",
      "maa-guindy"
    );
    expect(matched?.id).toBe("maa-tnagar");

    const directionalMatch = matchHubInTranscript(
      "MAA",
      "From T. Nagar to Saidapet please"
    );
    expect(directionalMatch?.id).toBe("maa-saidapet");

    const distinctFallback = buildDeterministicRoutePreview("MAA", "maa-tnagar", "maa-tnagar");
    expect(distinctFallback.destinationName).not.toBe(distinctFallback.originName);

    const parsed = parseSimpleConstraints("Indiranagar to Koramangala 70 rupees, mazhai");
    expect(parsed.maxBudgetInr).toBe(70);
    expect(parsed.isRaining).toBe(true);

    const parsedSelfCorrection = parseSimpleConstraints("Rs 60 illa Rs 80 ok");
    expect(parsedSelfCorrection.maxBudgetInr).toBe(80);
  });
});
