/**
 * Pure (runtime-agnostic) authorization rules shared by src/proxy.ts and the
 * route-handler guard. No next/headers or Node-only imports here.
 *
 * Access model
 *   A Supabase Auth user may use this salon app only when the user's
 *   `app_metadata` (writable by service_role only, never by the user) contains:
 *     salon_tenant_id : must equal SALON_TENANT_ID of this deployment
 *     salon_role      : one of SALON_ROLES
 *     salon_active    : not explicitly false
 *   Grant / revoke with scripts/grant-salon-access.mjs.
 */

export const SALON_ROLES = ["owner", "manager", "reception", "staff"] as const;
export type SalonRole = (typeof SALON_ROLES)[number];

export interface SalonPrincipal {
  userId: string;
  email: string | null;
  tenantId: string;
  role: SalonRole;
}

export type AuthDecision =
  | { ok: true; principal: SalonPrincipal }
  | { ok: false; status: 401 | 403; reason: string };

export function expectedTenantId(): string {
  return process.env.SALON_TENANT_ID ?? "tenant_feruzan";
}

function isSalonRole(value: unknown): value is SalonRole {
  return typeof value === "string" && (SALON_ROLES as readonly string[]).includes(value);
}

/**
 * Decide access from verified JWT claims (output of supabase.auth.getClaims()).
 * `claims` must come from a verified token; never pass unverified session data.
 */
export function authorizeClaims(claims: Record<string, unknown> | null | undefined): AuthDecision {
  if (!claims || typeof claims.sub !== "string" || claims.sub.length === 0) {
    return { ok: false, status: 401, reason: "not_authenticated" };
  }

  if (claims.role !== "authenticated") {
    return { ok: false, status: 401, reason: "not_authenticated" };
  }

  const appMeta =
    claims.app_metadata && typeof claims.app_metadata === "object"
      ? (claims.app_metadata as Record<string, unknown>)
      : {};

  const tenant = appMeta.salon_tenant_id;
  const role = appMeta.salon_role;
  const active = appMeta.salon_active;

  if (typeof tenant !== "string" || tenant !== expectedTenantId()) {
    return { ok: false, status: 403, reason: "no_salon_access" };
  }
  if (!isSalonRole(role)) {
    return { ok: false, status: 403, reason: "no_salon_role" };
  }
  if (active === false) {
    return { ok: false, status: 403, reason: "salon_access_disabled" };
  }

  return {
    ok: true,
    principal: {
      userId: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
      tenantId: tenant,
      role,
    },
  };
}

/** Allow only same-origin relative paths as post-login redirect targets. */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (raw.startsWith("/login") || raw.startsWith("/auth/")) return "/";
  return raw;
}
