import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";
import { processAppointmentEvent } from "@/lib/appointment-events";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const date =
    req.nextUrl.searchParams.get("date") ||
    new Date().toISOString().split("T")[0];
  const branch = req.nextUrl.searchParams.get("branch");

  let query = sb
    .from("salon_appointments_full")
    .select("*")
    .eq("tenant_id", tid)
    .eq("date", date);

  if (branch) query = query.eq("branch_id", branch);

  const { data: appointments } = await query.order("start_time");

  const apptIds = (appointments ?? []).map((a) => a.id as string);

  if (apptIds.length > 0) {
    let { data: svcRows } = await sb
      .from("salon_appointment_services")
      .select("appointment_id, service_id, price, staff_id, start_time, end_time, duration, line_status, sort_order, salon_services!service_id(name), salon_staff!staff_id(name)")
      .in("appointment_id", apptIds)
      .order("sort_order", { ascending: true });

    if (!svcRows) {
      const fallback = await sb
        .from("salon_appointment_services")
        .select("appointment_id, service_id, price, staff_id, salon_services!service_id(name), salon_staff!staff_id(name)")
        .in("appointment_id", apptIds);
      svcRows = fallback.data as typeof svcRows;
    }

    const svcMap = new Map<string, { service_id: string; name: string; price: number; staff_id: string | null; staff_name: string | null; start_time: string | null; end_time: string | null; duration: number | null; line_status: string | null }[]>();
    for (const row of svcRows ?? []) {
      const aId = row.appointment_id as string;
      if (!svcMap.has(aId)) svcMap.set(aId, []);
      svcMap.get(aId)!.push({
        service_id: row.service_id as string,
        name: ((row.salon_services as unknown) as { name: string } | null)?.name ?? "",
        price: row.price as number,
        staff_id: (row.staff_id as string) ?? null,
        staff_name: ((row.salon_staff as unknown) as { name: string } | null)?.name ?? null,
        start_time: (row.start_time as string) ?? null,
        end_time: (row.end_time as string) ?? null,
        duration: (row.duration as number) ?? null,
        line_status: (row.line_status as string) ?? null,
      });
    }
    for (const a of appointments ?? []) {
      (a as Record<string, unknown>).services =
        svcMap.get(a.id as string) ?? [];
    }
  }

  const { data: statsData } = await sb.rpc("salon_appointment_stats", {
    p_tenant: tid,
    p_date: date,
    p_branch: branch || null,
  });

  return NextResponse.json({
    appointments: appointments ?? [],
    stats: statsData ?? {
      total: 0,
      completed: 0,
      checked_in: 0,
      in_service: 0,
      upcoming: 0,
      no_show: 0,
    },
  });
}

export async function POST(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();

  if (
    !body.client_id ||
    !body.staff_id ||
    !body.date ||
    !body.start_time ||
    !body.end_time ||
    !body.duration
  ) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );
  }

  const { data: existing } = await sb
    .from("salon_appointments")
    .select("id")
    .eq("tenant_id", tid)
    .eq("client_id", body.client_id)
    .eq("staff_id", body.staff_id)
    .eq("date", body.date)
    .eq("start_time", body.start_time)
    .neq("status", "cancelled")
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { id: existing.id, deduplicated: true },
      { status: 200 },
    );
  }

  const { data: staff } = await sb
    .from("salon_staff")
    .select("firm_id, branch_id")
    .eq("id", body.staff_id)
    .eq("tenant_id", tid)
    .single();

  const { data: overlapping } = await sb
    .from("salon_appointments")
    .select("id, start_time, end_time")
    .eq("tenant_id", tid)
    .eq("staff_id", body.staff_id)
    .eq("date", body.date)
    .neq("status", "cancelled")
    .lt("start_time", body.end_time)
    .gt("end_time", body.start_time)
    .limit(1)
    .maybeSingle();

  if (overlapping) {
    return NextResponse.json(
      {
        error: "Staff member has an overlapping appointment",
        conflict: overlapping,
      },
      { status: 409 },
    );
  }

  const firmId = staff?.firm_id ?? null;
  const branchId = body.branch_id || staff?.branch_id || null;

  const id = uid("appt");

  const walkIn = body.type === "walk_in" || body.is_walk_in === 1;

  const { error: apptErr } = await sb.from("salon_appointments").insert({
    id,
    tenant_id: tid,
    client_id: body.client_id,
    staff_id: body.staff_id,
    branch_id: branchId,
    firm_id: firmId,
    date: body.date,
    start_time: body.start_time,
    end_time: body.end_time,
    duration: body.duration,
    status: walkIn ? "checked_in" : "upcoming",
    notes: body.notes || null,
  });

  if (apptErr) {
    return NextResponse.json(
      { error: apptErr.message },
      { status: 500 },
    );
  }

  if (Array.isArray(body.services) && body.services.length > 0) {
    const visitStatus = walkIn ? "checked_in" : "upcoming";
    const svcs = body.services as Array<{
      id: string;
      price: number;
      staff_id?: string;
      start_time?: string;
      end_time?: string;
      duration?: number;
    }>;
    const rows = svcs.map((svc, idx) => ({
      id: uid("as"),
      tenant_id: tid,
      appointment_id: id,
      service_id: svc.id,
      price: svc.price,
      staff_id: svc.staff_id || body.staff_id,
      start_time: svc.start_time || body.start_time,
      end_time: svc.end_time || body.end_time,
      duration: svc.duration || body.duration,
      line_status: visitStatus,
      sort_order: idx,
    }));
    const { error: svcErr } = await sb.from("salon_appointment_services").insert(rows);
    if (svcErr) {
      const fallbackRows = svcs.map((svc) => ({
        id: uid("as"),
        tenant_id: tid,
        appointment_id: id,
        service_id: svc.id,
        price: svc.price,
        ...(svc.staff_id ? { staff_id: svc.staff_id } : {}),
      }));
      const { error: fbErr } = await sb.from("salon_appointment_services").insert(fallbackRows);
      if (fbErr) {
        return NextResponse.json({ error: fbErr.message }, { status: 500 });
      }
    }
  }

  const serviceList = Array.isArray(body.services)
    ? (body.services as Array<{ id: string; name?: string; price: number }>).map(
        (s) => ({ name: s.name || "", price: s.price }),
      )
    : [];

  processAppointmentEvent("appointment_created", {
    appointment: {
      id,
      client_id: body.client_id,
      client_name: body.client_name,
      client_phone: body.client_phone,
      staff_id: body.staff_id,
      staff_name: body.staff_name,
      date: body.date,
      start_time: body.start_time,
      services: serviceList,
      branch_id: branchId,
    },
  });

  return NextResponse.json({ id }, { status: 201 });
}
