import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();

  const { data: appt } = await sb
    .from("salon_appointments")
    .select("id, status")
    .eq("id", id)
    .eq("tenant_id", tid)
    .single();

  if (!appt) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const status = appt.status as string;
  if (status === "completed" || status === "invoiced" || status === "cancelled") {
    return NextResponse.json(
      { error: `Cannot edit services on a ${status} appointment` },
      { status: 422 },
    );
  }

  const services = body.services as Array<{
    service_id: string;
    price: number;
    staff_id?: string;
    start_time?: string;
    end_time?: string;
    duration?: number;
  }>;

  if (!Array.isArray(services) || services.length === 0) {
    return NextResponse.json({ error: "At least one service is required" }, { status: 400 });
  }

  const { error: delErr } = await sb
    .from("salon_appointment_services")
    .delete()
    .eq("appointment_id", id)
    .eq("tenant_id", tid);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  const rows = services.map((svc, idx) => ({
    id: uid("as"),
    tenant_id: tid,
    appointment_id: id,
    service_id: svc.service_id,
    price: svc.price,
    staff_id: svc.staff_id || body.default_staff_id || null,
    start_time: svc.start_time || null,
    end_time: svc.end_time || null,
    duration: svc.duration || null,
    line_status: status,
    sort_order: idx,
  }));

  const { error: insErr } = await sb
    .from("salon_appointment_services")
    .insert(rows);

  if (insErr) {
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  const totalDuration = services.reduce((s, svc) => s + (svc.duration || 0), 0);
  if (totalDuration > 0) {
    await sb
      .from("salon_appointments")
      .update({ duration: totalDuration, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("tenant_id", tid);
  }

  return NextResponse.json({ ok: true, count: rows.length });
}
