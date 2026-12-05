import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const period = sp.get("period") || "30d";

  const now = new Date();
  let fromDate: string | null = null;
  if (period === "7d") {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    fromDate = d.toISOString().split("T")[0];
  } else if (period === "30d") {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    fromDate = d.toISOString().split("T")[0];
  } else if (period === "90d") {
    const d = new Date(now);
    d.setDate(d.getDate() - 90);
    fromDate = d.toISOString().split("T")[0];
  }

  let query = sb
    .from("salon_appointment_services")
    .select(
      "id, appointment_id, price, start_time, end_time, duration, line_status, sort_order, salon_services!service_id(name), salon_appointments!appointment_id(date, client_id, status, salon_clients!client_id(name))",
    )
    .eq("tenant_id", tid)
    .eq("staff_id", id)
    .order("sort_order", { ascending: false });

  if (fromDate) {
    query = query.gte("salon_appointments.date", fromDate);
  }

  const { data, error } = await query.limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const logs = (data ?? []).map((row) => {
    const appt = row.salon_appointments as unknown as {
      date: string;
      client_id: string;
      status: string;
      salon_clients: { name: string } | null;
    } | null;
    return {
      id: row.id,
      appointment_id: row.appointment_id,
      service_name: ((row.salon_services as unknown) as { name: string } | null)?.name ?? "",
      price: row.price,
      start_time: row.start_time,
      end_time: row.end_time,
      duration: row.duration,
      line_status: row.line_status,
      date: appt?.date ?? "",
      client_name: appt?.salon_clients?.name ?? "",
      appointment_status: appt?.status ?? "",
    };
  });

  logs.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.start_time || "").localeCompare(a.start_time || ""));

  return NextResponse.json(logs);
}
