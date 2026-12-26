import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function isNonPlaceholder(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes("your-project") ||
    lower.includes("your-anon-key") ||
    lower.includes("your-service-role") ||
    lower.includes("replace-with")
  ) {
    return false;
  }
  return true;
}

export function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
} | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    isNonPlaceholder(url) &&
    isNonPlaceholder(anonKey) &&
    isNonPlaceholder(serviceRoleKey)
  ) {
    return {
      url: url.trim().replace(/\/+$/, ""),
      anonKey: anonKey.trim(),
      serviceRoleKey: serviceRoleKey.trim(),
    };
  }
  return null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getActiveDataBackend(): "supabase" | "local-db" {
  return isSupabaseConfigured() ? "supabase" : "local-db";
}

/**
 * Server-only Supabase Admin client (bypasses RLS).
 * ONLY use inside verified server-side routes (after session/admin checks).
 */
export function createSupabaseAdminClient(): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error(
      "Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY)."
    );
  }
  return createClient(cfg.url, cfg.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Server-side Supabase Anon client (used for signInWithPassword verification).
 */
export function createSupabaseAnonClient(): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase anon client unavailable: missing env vars.");
  }
  return createClient(cfg.url, cfg.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * User-scoped Supabase client that executes Postgres queries under the user's JWT,
 * enforcing Row Level Security (RLS) policies on profiles, user_learning_progress, and learning_events.
 */
export function createSupabaseUserClient(accessToken: string): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase user client unavailable: missing env vars.");
  }
  return createClient(cfg.url, cfg.anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
