import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase access for the salon CRM.
 *
 * All salon_* tables are RLS-locked with no anon/authenticated grants
 * (migration 20261204000010_salon_rls_lockdown). Every DB call therefore has to
 * go through the service-role client from route handlers / server code.
 * There is deliberately NO silent fallback to the anon key: a missing key must
 * fail loudly instead of returning empty result sets.
 */

if (typeof window !== "undefined") {
  throw new Error("src/lib/supabase.ts is server-only and must not be imported from client components");
}

let adminClient: SupabaseClient | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export function getSupabase(): SupabaseClient {
  if (adminClient) return adminClient;

  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

  adminClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { "x-application-name": "luxury-salon-crm" },
    },
  });
  return adminClient;
}

export function tenantId(): string {
  return process.env.SALON_TENANT_ID ?? "tenant_feruzan";
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
