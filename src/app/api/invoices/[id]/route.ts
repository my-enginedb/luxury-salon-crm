import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();

  const { data: invoice } = await sb
    .from("salon_invoices_full")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", tid)
    .single();

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const [{ data: items }, { data: payments }] = await Promise.all([
    sb.from("salon_invoice_items").select("*").eq("invoice_id", id),
    sb.from("salon_payments").select("*").eq("invoice_id", id),
  ]);

  (invoice as Record<string, unknown>).items = items ?? [];
  (invoice as Record<string, unknown>).payments = payments ?? [];

  return NextResponse.json(invoice);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();
  const { payment_method, payment_status, payments } = body as {
    payment_method?: string;
    payment_status?: string;
    payments?: { method: string; amount: number }[];
  };

  if (payments && payments.length > 0) {
    const paymentInserts = payments.map((p) => ({
      id: uid("pay"),
      tenant_id: tid,
      invoice_id: id,
      method: p.method,
      amount: p.amount,
    }));
    await sb.from("salon_payments").insert(paymentInserts);

    const { data: allPayments } = await sb
      .from("salon_payments")
      .select("amount")
      .eq("invoice_id", id);

    const paidTotal = (allPayments ?? []).reduce(
      (s, p) => s + (p.amount as number),
      0,
    );

    const { data: inv } = await sb
      .from("salon_invoices")
      .select("total")
      .eq("id", id)
      .single();

    const invoiceTotal = (inv?.total as number) ?? 0;
    const isPaid = paidTotal >= invoiceTotal;
    const primaryMethod = payments.length === 1
      ? payments[0].method
      : "split";

    await sb
      .from("salon_invoices")
      .update({
        payment_method: primaryMethod,
        payment_status: isPaid ? "paid" : "partial",
        paid_at: isPaid ? new Date().toISOString() : null,
      })
      .eq("id", id);
  } else if (payment_method) {
    await sb
      .from("salon_invoices")
      .update({
        payment_method,
        payment_status: "paid",
        paid_at: new Date().toISOString(),
      })
      .eq("id", id);
  } else if (payment_status) {
    await sb
      .from("salon_invoices")
      .update({ payment_status })
      .eq("id", id);
  }

  return NextResponse.json({ success: true });
}
