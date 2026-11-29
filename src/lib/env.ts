import { z } from "zod";

const PublicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal("")),
});

const ServerEnvSchema = PublicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional().or(z.literal("")),
  GROQ_API_KEY: z.string().min(1).optional().or(z.literal("")),
  GEMINI_API_KEY: z.string().min(1).optional().or(z.literal("")),
  GOOGLE_ROUTES_API_KEY: z.string().min(1).optional().or(z.literal("")),
  WISPR_FLOW_API_KEY: z.string().min(1).optional().or(z.literal("")),
});

export type PublicEnv = z.infer<typeof PublicEnvSchema>;
export type ServerEnv = z.infer<typeof ServerEnvSchema>;

function normalizeEnvValue(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().replace(/^["']|["']$/g, "");
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeSupabaseUrl(value: string | undefined): string | undefined {
  const cleaned = normalizeEnvValue(value);
  if (!cleaned) return undefined;
  if (/^[a-z0-9]{16,32}$/i.test(cleaned)) {
    return `https://${cleaned}.supabase.co`;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return cleaned;
    }
  } catch {
    // Malformed URL falls back safely to undefined instead of crashing SSR/build.
  }
  return undefined;
}

export function getPublicEnv(): PublicEnv {
  return PublicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  });
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }

  return ServerEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY),
    GROQ_API_KEY: normalizeEnvValue(process.env.GROQ_API_KEY),
    GEMINI_API_KEY: normalizeEnvValue(process.env.GEMINI_API_KEY),
    GOOGLE_ROUTES_API_KEY: normalizeEnvValue(process.env.GOOGLE_ROUTES_API_KEY),
    WISPR_FLOW_API_KEY: normalizeEnvValue(process.env.WISPR_FLOW_API_KEY),
  });
}

export function getConfiguredCapabilities(): {
  supabasePublic: boolean;
  supabaseService: boolean;
  googleRoutes: boolean;
  speechBackend: boolean;
  wisprApi: boolean;
} {
  const env = getServerEnv();
  return {
    supabasePublic: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    supabaseService: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
    googleRoutes: Boolean(env.GOOGLE_ROUTES_API_KEY),
    speechBackend: Boolean(env.GROQ_API_KEY || env.GEMINI_API_KEY),
    wisprApi: Boolean(env.WISPR_FLOW_API_KEY),
  };
}
