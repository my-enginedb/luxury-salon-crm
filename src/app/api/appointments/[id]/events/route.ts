import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();

  const { data, error } = await sb
    .from("salon_appointment_events")
    .select("*")
    .eq("tenant_id", tid)
    .eq("appointment_id", id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}
