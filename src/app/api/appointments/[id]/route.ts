import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";
import { processAppointmentEvent } from "@/lib/appointment-events";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  upcoming: ["checked_in", "in_progress", "completed", "no_show", "cancelled"],
  checked_in: ["in_progress", "completed", "no_show", "cancelled"],
  in_progress: ["completed", "no_show", "cancelled"],
  completed: ["invoiced"],
  no_show: [],
  invoiced: [],
  cancelled: [],
};

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();

  const { data: current } = await sb
    .from("salon_appointments_full")
    .select("status, client_id, client_name, client_phone, staff_name, date, start_time")
    .eq("id", id)
    .eq("tenant_id", tid)
    .single();

  if (!current) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.status) {
    const allowed = ALLOWED_TRANSITIONS[current.status as string] ?? [];
    if (!allowed.includes(body.status)) {
      return NextResponse.json(
        {
          error: `Cannot transition from '${current.status}' to '${body.status}'`,
          allowed,
        },
        { status: 422 },
      );
    }
    updates.status = body.status;
    if (body.status === "checked_in") {
      updates.checked_in_at = new Date().toISOString();
    }
  }

  if (body.staff_id) updates.staff_id = body.staff_id;
  if (body.date) updates.date = body.date;
  if (body.start_time) updates.start_time = body.start_time;
  if (body.end_time) updates.end_time = body.end_time;

  const { error: updateErr } = await sb
    .from("salon_appointments")
    .update(updates)
    .eq("id", id)
    .eq("tenant_id", tid);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  if (body.status) {
    await sb
      .from("salon_appointment_services")
      .update({ line_status: body.status })
      .eq("appointment_id", id)
      .eq("tenant_id", tid)
      .then(() => {});
  }

  if (body.status && body.status !== current.status) {
    processAppointmentEvent("status_changed", {
      appointment: {
        id,
        client_id: current.client_id as string,
        client_name: current.client_name as string,
        client_phone: current.client_phone as string,
        staff_name: current.staff_name as string,
        date: current.date as string,
        start_time: current.start_time as string,
      },
      old_status: current.status as string,
      new_status: body.status,
    });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();

  const { data: current } = await sb
    .from("salon_appointments")
    .select("status")
    .eq("id", id)
    .eq("tenant_id", tid)
    .single();

  if (!current) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const status = current.status as string;
  if (status === "invoiced" || status === "completed") {
    return NextResponse.json(
      { error: `Cannot cancel a ${status} appointment` },
      { status: 422 },
    );
  }

  await sb
    .from("salon_appointments")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("tenant_id", tid);

  return NextResponse.json({ ok: true });
}
