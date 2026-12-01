import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const body = await req.json();

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status) updates.status = body.status;
  if (body.staff_id) updates.staff_id = body.staff_id;

  await sb.from("salon_appointments").update(updates).eq("id", id);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();

  await sb
    .from("salon_appointment_services")
    .delete()
    .eq("appointment_id", id);
  await sb.from("salon_appointments").delete().eq("id", id);

  return NextResponse.json({ ok: true });
}
