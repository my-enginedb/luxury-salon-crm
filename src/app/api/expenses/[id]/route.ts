import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sb = getSupabase();
  const tid = tenantId();
  const { id } = await params;

  const { error } = await sb
    .from("salon_expenses")
    .delete()
    .eq("id", id)
    .eq("tenant_id", tid);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
