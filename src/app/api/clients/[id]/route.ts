import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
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

  const now = new Date();
  const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const fyStart = `${fyStartYear}-04-01`;

  const { data: fySpentRow } = await sb
    .from("salon_invoices")
    .select("total")
    .eq("client_id", id)
    .eq("tenant_id", tid)
    .eq("payment_status", "paid")
    .gte("created_at", fyStart);

  const fySpent = (fySpentRow ?? []).reduce(
    (sum, r) => sum + (r.total as number),
    0,
  );

  return NextResponse.json({
    client,
    appointments,
    productHistory: history,
    invoices: invoices ?? [],
    totalSpent,
    fySpent,
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const body = await req.json();
  const allowed = ["name", "phone", "email", "gender", "notes"] as const;
  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields" }, { status: 400 });
  }

  if (updates.phone) {
    let ph = String(updates.phone).replace(/\D/g, "");
    if (ph.length === 10) ph = "91" + ph;
    if (!ph.startsWith("91") || ph.length !== 12) {
      return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });
    }
    updates.phone = "+" + ph;

    const { data: dup } = await sb
      .from("salon_clients")
      .select("id")
      .eq("tenant_id", tid)
      .eq("phone", updates.phone)
      .neq("id", id)
      .maybeSingle();

    if (dup) {
      return NextResponse.json({ error: "Phone number already in use" }, { status: 409 });
    }
  }

  const { data, error } = await sb
    .from("salon_clients")
    .update(updates)
    .eq("id", id)
    .eq("tenant_id", tid)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id: clientId } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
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
