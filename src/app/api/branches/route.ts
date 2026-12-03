import { connection, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET() {
  // Live data: never prerender this route at build time.
  await connection();
  const sb = getSupabase();
  const tid = tenantId();

  const [branchRes, firmRes] = await Promise.all([
    sb.from("salon_branches").select("*").eq("tenant_id", tid).order("name"),
    sb.from("salon_firms").select("*").eq("tenant_id", tid).order("name"),
  ]);

  return NextResponse.json({
    branches: branchRes.data ?? [],
    firms: firmRes.data ?? [],
  });
}
