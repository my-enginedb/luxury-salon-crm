import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client.
 *
 * Every salon table has row-level security enabled with no policies for
 * `anon` / `authenticated`, so the public anon key can read nothing. All data
 * access goes through the Next.js route handlers in `src/app/api`, which run on
 * the server and use the service-role (secret) key below. That key must never
 * be exposed to the browser: it is read from a non-`NEXT_PUBLIC_` variable and
 * this module refuses to run in a browser context.
 */

class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

function assertServer(): void {
  if (typeof window !== "undefined") {
    throw new SupabaseConfigError(
      "src/lib/supabase.ts was imported in the browser. Database access is server-only; call an /api route instead.",
    );
  }
}

function readConfig(): { url: string; serviceKey: string } {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

  if (!url) {
    throw new SupabaseConfigError(
      "Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL).",
    );
  }
  if (!serviceKey) {
    throw new SupabaseConfigError(
      "Missing SUPABASE_SERVICE_ROLE_KEY. Add the project's service-role / secret key as a server-only environment variable. The anon key cannot read salon tables.",
    );
  }
  if (serviceKey === process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new SupabaseConfigError(
      "SUPABASE_SERVICE_ROLE_KEY is set to the anon key. Use the service-role / secret key.",
    );
  }
  return { url, serviceKey };
}

let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  assertServer();
  if (!client) {
    const { url, serviceKey } = readConfig();
    client = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: { "x-application-name": "luxury-salon-crm" },
      },
    });
  }
  return client;
}

export function tenantId(): string {
  return process.env.SALON_TENANT_ID ?? "tenant_feruzan";
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
