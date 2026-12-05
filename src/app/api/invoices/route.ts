import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";
import { processAppointmentEvent } from "@/lib/appointment-events";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const branch = sp.get("branch");
  const firm = sp.get("firm");
  const clientId = sp.get("client_id");
  const status = sp.get("payment_status");
  const dateFrom = sp.get("from");
  const dateTo = sp.get("to");

  let query = sb
    .from("salon_invoices_full")
    .select("*")
    .eq("tenant_id", tid);

  if (branch) query = query.eq("branch_id", branch);
  if (firm) query = query.eq("firm_id", firm);
  if (clientId) query = query.eq("client_id", clientId);
  if (status) query = query.eq("payment_status", status);
  if (dateFrom) query = query.gte("created_at", dateFrom);
  if (dateTo) query = query.lte("created_at", dateTo + "T23:59:59");

  const { data: invoices } = await query.order("created_at", {
    ascending: false,
  });

  const invIds = (invoices ?? []).map((i) => i.id as string);
  if (invIds.length > 0) {
    const [{ data: items }, { data: paymentRows }] = await Promise.all([
      sb.from("salon_invoice_items").select("*").in("invoice_id", invIds),
      sb.from("salon_payments").select("*").in("invoice_id", invIds),
    ]);

    const itemMap = new Map<string, Record<string, unknown>[]>();
    for (const item of items ?? []) {
      const iId = item.invoice_id as string;
      if (!itemMap.has(iId)) itemMap.set(iId, []);
      itemMap.get(iId)!.push(item);
    }
    const payMap = new Map<string, Record<string, unknown>[]>();
    for (const p of paymentRows ?? []) {
      const iId = p.invoice_id as string;
      if (!payMap.has(iId)) payMap.set(iId, []);
      payMap.get(iId)!.push(p);
    }
    for (const inv of invoices ?? []) {
      const id = inv.id as string;
      (inv as Record<string, unknown>).items = itemMap.get(id) ?? [];
      (inv as Record<string, unknown>).payments = payMap.get(id) ?? [];
    }
  }

  return NextResponse.json(invoices ?? []);
}

export async function POST(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();
  const {
    appointment_id,
    client_id,
    firm_id,
    branch_id,
    service_ids,
    discount = 0,
    payment_method,
    payments: rawPayments,
    idempotency_key,
  } = body as {
    appointment_id?: string;
    client_id: string;
    firm_id: string;
    branch_id: string;
    service_ids: string[];
    discount?: number;
    payment_method?: string;
    payments?: { method: string; amount: number }[];
    idempotency_key?: string;
  };

  const payments: { method: string; amount: number }[] = rawPayments ??
    (payment_method ? [{ method: payment_method, amount: 0 }] : []);

  if (idempotency_key) {
    const { data: dup } = await sb
      .from("salon_invoices")
      .select("id, invoice_number, total, firm_id")
      .eq("tenant_id", tid)
      .eq("idempotency_key", idempotency_key)
      .maybeSingle();
    if (dup) {
      return NextResponse.json({
        id: dup.id,
        invoice_number: dup.invoice_number,
        total: dup.total,
        deduplicated: true,
      });
    }
  }

  const { data: firm } = await sb
    .from("salon_firms")
    .select("id, is_gst_registered, invoice_prefix, gstin")
    .eq("id", firm_id)
    .single();

  if (!firm) {
    return NextResponse.json({ error: "Firm not found" }, { status: 400 });
  }

  if (!service_ids || service_ids.length === 0) {
    return NextResponse.json(
      { error: "service_ids required" },
      { status: 400 },
    );
  }

  const { data: svcRows } = await sb
    .from("salon_services")
    .select(
      "id, name, price, gst_rate_bps, salon_service_categories!category_id(sac_code)",
    )
    .in("id", service_ids)
    .eq("tenant_id", tid);

  if (!svcRows || svcRows.length === 0) {
    return NextResponse.json(
      { error: "No valid services found" },
      { status: 400 },
    );
  }

  const svcMap = new Map(
    svcRows.map((s) => [
      s.id as string,
      {
        name: s.name as string,
        price: s.price as number,
        gst_rate_bps: s.gst_rate_bps as number,
        sac_code:
          (
            (s.salon_service_categories as unknown) as {
              sac_code: string;
            } | null
          )?.sac_code ?? "999729",
      },
    ]),
  );

  let subtotal = 0;
  const lineItems: {
    service_id: string;
    description: string;
    hsn_sac: string;
    quantity: number;
    unit_price: number;
    line_discount: number;
    total: number;
    gst_rate_bps: number;
    cgst: number;
    sgst: number;
  }[] = [];

  for (const sid of service_ids) {
    const svc = svcMap.get(sid);
    if (!svc) continue;
    const lineTotal = svc.price;
    subtotal += lineTotal;
    lineItems.push({
      service_id: sid,
      description: svc.name,
      hsn_sac: svc.sac_code,
      quantity: 1,
      unit_price: svc.price,
      line_discount: 0,
      total: lineTotal,
      gst_rate_bps: svc.gst_rate_bps,
      cgst: 0,
      sgst: 0,
    });
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);

  let totalCgst = 0;
  let totalSgst = 0;

  if (firm.is_gst_registered && discountedSubtotal > 0) {
    const discountRatio = subtotal > 0 ? discountedSubtotal / subtotal : 0;
    for (const line of lineItems) {
      const taxableValue = Math.round(line.total * discountRatio);
      const halfRate = line.gst_rate_bps / 2 / 10000;
      line.cgst = Math.round(taxableValue * halfRate);
      line.sgst = Math.round(taxableValue * halfRate);
      totalCgst += line.cgst;
      totalSgst += line.sgst;
    }
  }

  const taxAmount = totalCgst + totalSgst;
  const total = discountedSubtotal + taxAmount;

  const fy = getFiscalYear();
  const fyShort = fy.replace("-", "");

  const { data: existing } = await sb
    .from("salon_invoices")
    .select("invoice_number")
    .eq("tenant_id", tid)
    .eq("firm_id", firm_id)
    .like("invoice_number", `%/${fyShort}`);

  let maxSeq = 0;
  for (const row of existing ?? []) {
    const num = parseInt((row.invoice_number as string).split("/")[0], 10);
    if (!isNaN(num) && num > maxSeq) maxSeq = num;
  }
  let seq = maxSeq + 1;
  let invoiceNumber = `${seq}/${fyShort}`;

  let invoiceId = uid("inv");

  const hasPayments = payments.length > 0;
  const paymentTotal = payments.reduce((s, p) => s + (p.amount || 0), 0);
  const isSingleLegacy = hasPayments && payments.length === 1 && payments[0].amount === 0;
  if (isSingleLegacy) payments[0].amount = total;
  if (!isSingleLegacy && hasPayments && paymentTotal === discountedSubtotal && taxAmount > 0) {
    const scale = total / discountedSubtotal;
    for (const p of payments) p.amount = Math.round(p.amount * scale);
  }
  const paidAmount = payments.reduce((s, p) => s + p.amount, 0);
  const paymentStatus = hasPayments && paidAmount >= total ? "paid" : "pending";
  const paidAt = paymentStatus === "paid" ? new Date().toISOString() : null;
  const primaryMethod = payments.length === 1
    ? payments[0].method
    : payments.length > 1
      ? "split"
      : null;

  let insertErr: { message: string; code?: string } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) invoiceId = uid("inv");
    const result = await sb.from("salon_invoices").insert({
      id: invoiceId,
      tenant_id: tid,
      invoice_number: invoiceNumber,
      appointment_id: appointment_id || null,
      client_id,
      firm_id,
      branch_id,
      subtotal,
      discount,
      tax_rate: 0,
      cgst: totalCgst,
      sgst: totalSgst,
      tax_amount: taxAmount,
      total,
      amount_paid: paidAmount,
      amount_due: Math.max(0, total - paidAmount),
      payment_method: primaryMethod,
      payment_status: paymentStatus,
      paid_at: paidAt,
      idempotency_key: idempotency_key || null,
    });
    insertErr = result.error;
    if (!insertErr) break;
    if (insertErr.code === "23505" && insertErr.message.includes("invoice_number")) {
      seq++;
      invoiceNumber = `${seq}/${fyShort}`;
      continue;
    }
    break;
  }

  if (insertErr) {
    return NextResponse.json(
      { error: insertErr.message },
      { status: 500 },
    );
  }

  const itemInserts = lineItems.map((line) => ({
    id: uid("ii"),
    tenant_id: tid,
    invoice_id: invoiceId,
    service_id: line.service_id,
    description: line.description,
    hsn_sac: line.hsn_sac,
    quantity: line.quantity,
    unit_price: line.unit_price,
    discount: line.line_discount,
    total: line.total,
    gst_rate_bps: line.gst_rate_bps,
    cgst: line.cgst,
    sgst: line.sgst,
  }));
  const { error: itemsErr } = await sb.from("salon_invoice_items").insert(itemInserts);
  if (itemsErr) {
    return NextResponse.json(
      { error: itemsErr.message },
      { status: 500 },
    );
  }

  if (payments.length > 0) {
    const paymentInserts = payments.map((p) => ({
      id: uid("pay"),
      tenant_id: tid,
      invoice_id: invoiceId,
      method: p.method,
      amount: p.amount,
    }));
    const { error: payErr } = await sb.from("salon_payments").insert(paymentInserts);
    if (payErr) {
      return NextResponse.json(
        { error: payErr.message },
        { status: 500 },
      );
    }
  }

  if (appointment_id) {
    await sb
      .from("salon_appointments")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", appointment_id);

    const serviceNames = lineItems.map((l) => l.description);
    processAppointmentEvent("payment_collected", {
      appointment: {
        id: appointment_id,
        client_id,
        services: serviceNames.map((n) => ({ name: n, price: 0 })),
      },
      invoice: { invoice_number: invoiceNumber, total },
    });
  }

  try {
    const today = new Date().toISOString().split("T")[0];
    const { data: client } = await sb
      .from("salon_clients")
      .select("total_visits, lifetime_spend")
      .eq("id", client_id)
      .maybeSingle();
    if (client) {
      await sb
        .from("salon_clients")
        .update({
          last_visit_date: today,
          total_visits: ((client.total_visits as number) ?? 0) + 1,
          lifetime_spend: ((client.lifetime_spend as number) ?? 0) + total,
        })
        .eq("id", client_id);
    }
  } catch {
    // stats update is non-critical — don't fail the invoice
  }

  return NextResponse.json({
    id: invoiceId,
    invoice_number: invoiceNumber,
    total,
    is_gst_registered: firm.is_gst_registered,
    cgst: totalCgst,
    sgst: totalSgst,
    items: lineItems,
  });
}

function getFiscalYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  if (month >= 3) {
    return `${year % 100}-${(year + 1) % 100}`;
  }
  return `${(year - 1) % 100}-${year % 100}`;
}
