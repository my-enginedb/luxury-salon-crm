import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { authorizeClaims, type SalonPrincipal } from "@/lib/auth/claims";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

/**
 * Cookie-bound Supabase client for reading/refreshing the user's Auth session
 * in Server Components and Route Handlers. Uses the anon/publishable key:
 * it is only used for Auth, never for salon_* data (those are RLS-locked).
 */
export async function createAuthClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  return createServerClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component render: cookies are read-only there.
            // Session refresh is handled by src/proxy.ts, so this is safe to ignore.
          }
        },
      },
    },
  );
}

export async function getPrincipal(): Promise<SalonPrincipal | null> {
  try {
    const auth = await createAuthClient();
    const { data, error } = await auth.auth.getClaims();
    if (error || !data?.claims) return null;
    const decision = authorizeClaims(data.claims as Record<string, unknown>);
    return decision.ok ? decision.principal : null;
  } catch (err) {
    console.error("[auth] getPrincipal failed", err);
    return null;
  }
}

export interface AuthedContext {
  sb: SupabaseClient;
  tid: string;
  user: SalonPrincipal;
}

/**
 * Route-handler guard (defense in depth behind src/proxy.ts).
 *
 *   const auth = await requireAuth();
 *   if (auth instanceof NextResponse) return auth;
 *   const sb = auth.sb;
 */
export async function requireAuth(): Promise<AuthedContext | NextResponse> {
  let claims: Record<string, unknown> | null = null;
  try {
    const auth = await createAuthClient();
    const { data, error } = await auth.auth.getClaims();
    if (!error && data?.claims) claims = data.claims as Record<string, unknown>;
  } catch (err) {
    console.error("[auth] requireAuth: claim verification failed", err);
    return NextResponse.json({ error: "auth_unavailable" }, { status: 503 });
  }

  const decision = authorizeClaims(claims);
  if (!decision.ok) {
    return NextResponse.json({ error: decision.reason }, { status: decision.status });
  }

  return {
    sb: getSupabase(),
    tid: decision.principal.tenantId,
    user: decision.principal,
  };
}
