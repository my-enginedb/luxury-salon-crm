import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();

  const { data: client } = await sb
    .from("salon_clients")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", tid)
    .single();

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const { data: rawAppts } = await sb
    .from("salon_appointments_full")
    .select("*")
    .eq("client_id", id)
    .eq("tenant_id", tid)
    .order("date", { ascending: false })
    .order("start_time", { ascending: false });

  const appointments = rawAppts ?? [];

  const apptIds = appointments.map((a) => a.id as string);
  if (apptIds.length > 0) {
    const { data: svcRows } = await sb
      .from("salon_appointment_services")
      .select("appointment_id, price, salon_services!service_id(name)")
      .in("appointment_id", apptIds);

    const svcMap = new Map<string, { name: string; price: number }[]>();
    for (const row of svcRows ?? []) {
      const aId = row.appointment_id as string;
      if (!svcMap.has(aId)) svcMap.set(aId, []);
      svcMap.get(aId)!.push({
        name: ((row.salon_services as unknown) as { name: string } | null)?.name ?? "",
        price: row.price as number,
      });
    }
    for (const a of appointments) {
      (a as Record<string, unknown>).services = svcMap.get(a.id as string) ?? [];
    }
  }

  const { data: productHistory } = await sb
    .from("salon_client_product_history")
    .select("*, salon_staff!applied_by(name)")
    .eq("client_id", id)
    .eq("tenant_id", tid)
    .order("date", { ascending: false });

  const history = (productHistory ?? []).map((ph) => ({
    ...ph,
    applied_by_name: (ph.salon_staff as { name: string } | null)?.name ?? null,
    salon_staff: undefined,
  }));

  const { data: invoices } = await sb
    .from("salon_invoices")
    .select("id, invoice_number, total, payment_method, payment_status, created_at")
    .eq("client_id", id)
    .eq("tenant_id", tid)
    .order("created_at", { ascending: false });

  const { data: spentRow } = await sb
    .from("salon_invoices")
    .select("total")
    .eq("client_id", id)
    .eq("tenant_id", tid)
    .eq("payment_status", "paid");

  const totalSpent = (spentRow ?? []).reduce(
    (sum, r) => sum + (r.total as number),
    0,
  );

  return NextResponse.json({
    client,
    appointments,
    productHistory: history,
    invoices: invoices ?? [],
    totalSpent,
  });
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id: clientId } = await params;
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();

  if (!body.product_name || !body.date) {
    return NextResponse.json(
      { error: "product_name and date required" },
      { status: 400 },
    );
  }

  const entryId = uid("cph");
  await sb.from("salon_client_product_history").insert({
    id: entryId,
    tenant_id: tid,
    client_id: clientId,
    appointment_id: body.appointment_id ?? null,
    product_name: body.product_name,
    brand: body.brand ?? null,
    shade: body.shade ?? null,
    quantity: body.quantity ?? null,
    notes: body.notes ?? null,
    applied_by: body.applied_by ?? null,
    date: body.date,
  });

  return NextResponse.json({ id: entryId }, { status: 201 });
}
