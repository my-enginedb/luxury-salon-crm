import { NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET() {
  const sb = getSupabase();
  const tid = tenantId();

  const { data } = await sb
    .from("salon_staff_categories")
    .select("staff_id, category_id")
    .eq("tenant_id", tid);

  const map: Record<string, string[]> = {};
  for (const row of data ?? []) {
    const cat = row.category_id as string;
    if (!map[cat]) map[cat] = [];
    map[cat].push(row.staff_id as string);
  }

  return NextResponse.json(map);
}
