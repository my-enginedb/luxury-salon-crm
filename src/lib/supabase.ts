import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: SupabaseClient;
let adminClient: SupabaseClient;

export function getSupabase(): SupabaseClient {
  if (serviceKey) {
    if (!adminClient) {
      adminClient = createClient(url, serviceKey);
    }
    return adminClient;
  }
  if (!client) {
    client = createClient(url, anonKey);
  }
  return client;
}

export function tenantId(): string {
  return process.env.SALON_TENANT_ID ?? "tenant_feruzan";
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
