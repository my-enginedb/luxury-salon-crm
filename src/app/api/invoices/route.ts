import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const branch = sp.get("branch");
  const firm = sp.get("firm");
  const status = sp.get("payment_status");
  const dateFrom = sp.get("from");
  const dateTo = sp.get("to");

  let query = sb
    .from("salon_invoices_full")
    .select("*")
    .eq("tenant_id", tid);

  if (branch) query = query.eq("branch_id", branch);
  if (firm) query = query.eq("firm_id", firm);
  if (status) query = query.eq("payment_status", status);
  if (dateFrom) query = query.gte("created_at", dateFrom);
  if (dateTo) query = query.lte("created_at", dateTo + "T23:59:59");

  const { data: invoices } = await query.order("created_at", {
    ascending: false,
  });

  const invIds = (invoices ?? []).map((i) => i.id as string);
  if (invIds.length > 0) {
    const { data: items } = await sb
      .from("salon_invoice_items")
      .select("*")
      .in("invoice_id", invIds);

    const itemMap = new Map<string, Record<string, unknown>[]>();
    for (const item of items ?? []) {
      const iId = item.invoice_id as string;
      if (!itemMap.has(iId)) itemMap.set(iId, []);
      itemMap.get(iId)!.push(item);
    }
    for (const inv of invoices ?? []) {
      (inv as Record<string, unknown>).items =
        itemMap.get(inv.id as string) ?? [];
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
    items,
    discount = 0,
    payment_method,
  } = body as {
    appointment_id?: string;
    client_id: string;
    firm_id: string;
    branch_id: string;
    items: {
      service_id: string;
      description: string;
      hsn_sac?: string;
      quantity: number;
      unit_price: number;
      discount: number;
    }[];
    discount?: number;
    payment_method?: string;
  };

  const { data: firm } = await sb
    .from("salon_firms")
    .select("id, is_gst_registered, invoice_prefix, gstin")
    .eq("id", firm_id)
    .single();

  if (!firm) {
    return NextResponse.json({ error: "Firm not found" }, { status: 400 });
  }

  const subtotal = items.reduce(
    (sum, it) => sum + it.unit_price * it.quantity - it.discount,
    0,
  );
  const discountedSubtotal = subtotal - discount;

  let cgst = 0;
  let sgst = 0;
  let taxAmount = 0;
  const taxRate = firm.is_gst_registered ? 18 : 0;

  if (firm.is_gst_registered) {
    cgst = Math.round(discountedSubtotal * 0.09);
    sgst = Math.round(discountedSubtotal * 0.09);
    taxAmount = cgst + sgst;
  }

  const total = discountedSubtotal + taxAmount;

  const { data: lastInvoice } = await sb
    .from("salon_invoices")
    .select("invoice_number")
    .eq("firm_id", firm_id)
    .eq("tenant_id", tid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let seq = 1;
  if (lastInvoice) {
    const parts = lastInvoice.invoice_number.split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }

  const fy = getFiscalYear();
  const invoiceNumber = `${firm.invoice_prefix}-${fy}-${String(seq).padStart(4, "0")}`;
  const invoiceId = uid("inv");

  const paymentStatus = payment_method ? "paid" : "pending";
  const paidAt = payment_method ? new Date().toISOString() : null;

  await sb.from("salon_invoices").insert({
    id: invoiceId,
    tenant_id: tid,
    invoice_number: invoiceNumber,
    appointment_id: appointment_id || null,
    client_id,
    firm_id,
    branch_id,
    subtotal,
    discount,
    tax_rate: taxRate,
    cgst,
    sgst,
    tax_amount: taxAmount,
    total,
    payment_method: payment_method || null,
    payment_status: paymentStatus,
    paid_at: paidAt,
  });

  for (const item of items) {
    const itemTotal = item.unit_price * item.quantity - item.discount;
    await sb.from("salon_invoice_items").insert({
      id: uid("ii"),
      tenant_id: tid,
      invoice_id: invoiceId,
      description: item.description,
      hsn_sac: item.hsn_sac || "996311",
      quantity: item.quantity,
      unit_price: item.unit_price,
      discount: item.discount,
      total: itemTotal,
    });
  }

  if (appointment_id) {
    await sb
      .from("salon_appointments")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", appointment_id);
  }

  return NextResponse.json({
    id: invoiceId,
    invoice_number: invoiceNumber,
    total,
    is_gst_registered: firm.is_gst_registered,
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
