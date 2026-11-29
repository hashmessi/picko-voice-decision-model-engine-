import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";

describe("Vercel live deployment dependencies", () => {
  const root = process.cwd();

  it("exposes GET /api/health without leaking secrets", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");

    const body = (await res.json()) as {
      ok: boolean;
      service: string;
      capabilities: Record<string, boolean>;
    };

    expect(body.ok).toBe(true);
    expect(body.service).toBe("picko-bhasharoute");
    expect(typeof body.capabilities.speechBackend).toBe("boolean");
    expect(typeof body.capabilities.supabasePublic).toBe("boolean");
    expect(JSON.stringify(body)).not.toMatch(/gsk_|AIza|eyJ/);
  });

  it("includes valid vercel.json with microphone/geolocation Permissions-Policy and bom1 region", () => {
    const raw = fs.readFileSync(path.join(root, "vercel.json"), "utf8");
    const cfg = JSON.parse(raw) as {
      framework: string;
      regions: string[];
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };

    expect(cfg.framework).toBe("nextjs");
    expect(cfg.regions).toContain("bom1");

    const allHeaders = cfg.headers.flatMap((h) => h.headers);
    const permissions = allHeaders.find((h) => h.key === "Permissions-Policy");
    expect(permissions?.value).toContain("microphone=(self)");
    expect(permissions?.value).toContain("geolocation=(self)");
  });

  it("includes .vercelignore excluding secrets, tests, and planning artifacts", () => {
    const ignore = fs.readFileSync(path.join(root, ".vercelignore"), "utf8");
    expect(ignore).toContain(".env*.local");
    expect(ignore).toContain(".planning");
    expect(ignore).toContain("tests");
  });
});
