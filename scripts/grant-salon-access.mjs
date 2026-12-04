#!/usr/bin/env node
/**
 * Grant / change / revoke salon CRM access for an existing Supabase Auth user.
 *
 * Writes only `app_metadata` (service-role-only field, users cannot edit it):
 *   { salon_tenant_id, salon_role, salon_active }
 *
 * Usage (run locally; never commit the key):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SALON_TENANT_ID=tenant_feruzan \
 *     node scripts/grant-salon-access.mjs grant  owner@example.com owner
 *     node scripts/grant-salon-access.mjs grant  desk@example.com  reception
 *     node scripts/grant-salon-access.mjs revoke desk@example.com
 *     node scripts/grant-salon-access.mjs list
 *
 * Create the user first: Supabase Dashboard -> Authentication -> Users -> Add user
 * (the person sets/receives their own password; this script never handles passwords).
 * The user must sign out and back in (or wait for token refresh, <= 1h) for changes to apply.
 */
import { createClient } from "@supabase/supabase-js";

const ROLES = new Set(["owner", "manager", "reception", "staff"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function env(name, fallback) {
  const v = process.env[name]?.trim() || fallback;
  if (!v) {
    console.error(`Missing env var ${name}`);
    process.exit(2);
  }
  return v;
}

const url = env("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const tenantId = env("SALON_TENANT_ID", "tenant_feruzan");

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function* allUsers() {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    for (const u of data.users) yield u;
    if (data.users.length < 200) return;
  }
}

async function findByEmail(email) {
  for await (const u of allUsers()) {
    if (u.email?.toLowerCase() === email) return u;
  }
  return null;
}

async function main() {
  const [cmd, rawEmail, role] = process.argv.slice(2);

  if (cmd === "list") {
    for await (const u of allUsers()) {
      const m = u.app_metadata ?? {};
      if (m.salon_tenant_id === tenantId) {
        console.log(`${u.email}\t${m.salon_role}\t${m.salon_active === false ? "disabled" : "active"}`);
      }
    }
    return;
  }

  const email = rawEmail?.trim().toLowerCase();
  if (!["grant", "revoke"].includes(cmd) || !email || !EMAIL_RE.test(email)) {
    console.error("Usage: grant <email> <owner|manager|reception|staff> | revoke <email> | list");
    process.exit(2);
  }
  if (cmd === "grant" && !ROLES.has(role)) {
    console.error(`Role must be one of: ${[...ROLES].join(", ")}`);
    process.exit(2);
  }

  const user = await findByEmail(email);
  if (!user) {
    console.error(`No Supabase Auth user with email ${email}. Create it in the dashboard first.`);
    process.exit(1);
  }

  const current = user.app_metadata ?? {};
  const next =
    cmd === "grant"
      ? { ...current, salon_tenant_id: tenantId, salon_role: role, salon_active: true }
      : { ...current, salon_active: false };

  const { error } = await admin.auth.admin.updateUserById(user.id, { app_metadata: next });
  if (error) throw error;

  if (cmd === "revoke") {
    console.log("Note: an already-issued access token stays valid until it expires (JWT expiry, default 1h).");
    console.log("For immediate lock-out also ban the user: Dashboard -> Authentication -> Users -> Ban user.");
  }

  console.log(`${cmd === "grant" ? "Granted" : "Revoked"}: ${email} (${tenantId}${role ? `, ${role}` : ""})`);
}

main().catch((err) => {
  console.error(err?.message ?? err);
  process.exit(1);
});
