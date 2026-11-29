import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function loadEnvLocal() {
  const envPath = path.join(root, ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    out[key] = val;
  }
  return out;
}

const fileEnv = loadEnvLocal();
const getEnv = (name) => process.env[name] || fileEnv[name] || "";

const requiredFiles = [
  "package.json",
  "next.config.ts",
  "vercel.json",
  ".vercelignore",
  "src/app/api/health/route.ts",
  "supabase/migrations/001_street_reports.sql",
  "public/sw.js",
  "public/icons/icon-192.svg",
  "public/icons/icon-512.svg",
];

const missingFiles = requiredFiles.filter(
  (rel) => !fs.existsSync(path.join(root, rel))
);

if (missingFiles.length > 0) {
  console.error("Missing required deployment files:");
  for (const f of missingFiles) console.error(`  - ${f}`);
  process.exit(1);
}

const vercelConfig = JSON.parse(
  fs.readFileSync(path.join(root, "vercel.json"), "utf8")
);
const pkg = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8")
);

const hasSpeechLlm = Boolean(getEnv("GROQ_API_KEY") || getEnv("GEMINI_API_KEY"));
const hasSupabasePublic = Boolean(
  getEnv("NEXT_PUBLIC_SUPABASE_URL") && getEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
);
const hasSupabaseService = Boolean(
  getEnv("NEXT_PUBLIC_SUPABASE_URL") && getEnv("SUPABASE_SERVICE_ROLE_KEY")
);
const hasGoogleRoutes = Boolean(getEnv("GOOGLE_ROUTES_API_KEY"));
const hasWisprApi = Boolean(getEnv("WISPR_FLOW_API_KEY"));

console.log("=== Picko (BhashaRoute) Vercel Deployment Readiness ===");
console.log(`Node runtime: ${process.version} (engines: ${pkg.engines?.node ?? "unset"})`);
console.log(`Vercel CLI devDep: ${pkg.devDependencies?.vercel ?? "missing"}`);
console.log(`Vercel framework: ${vercelConfig.framework} | regions: ${(vercelConfig.regions || []).join(", ")}`);
console.log("");
console.log("Environment capabilities (local .env.local / process.env):");
console.log(`  [${hasSpeechLlm ? "OK" : "WARN"}] Speech/Parse LLM (GROQ_API_KEY or GEMINI_API_KEY)`);
console.log(`  [${hasSupabasePublic ? "OK" : "INFO"}] Supabase Public (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY)`);
console.log(`  [${hasSupabaseService ? "OK" : "INFO"}] Supabase Service Role (SUPABASE_SERVICE_ROLE_KEY)`);
console.log(`  [${hasGoogleRoutes ? "OK" : "INFO"}] Google Routes API (optional; deterministic Est. fallback active)`);
console.log(`  [${hasWisprApi ? "OK" : "INFO"}] Wispr Flow API (optional; desktop dictation + Whisper/Gemini active)`);

if (!hasSpeechLlm) {
  console.warn(
    "\nWarning: Neither GROQ_API_KEY nor GEMINI_API_KEY is set locally. Set at least one in Vercel Project Settings -> Environment Variables before live voice testing."
  );
}
