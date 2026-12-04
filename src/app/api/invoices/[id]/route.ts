import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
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
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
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
    const { error: payErr } = await sb.from("salon_payments").insert(paymentInserts);
    if (payErr) {
      return NextResponse.json({ error: payErr.message }, { status: 500 });
    }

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

    const { error: updateErr } = await sb
      .from("salon_invoices")
      .update({
        payment_method: primaryMethod,
        payment_status: isPaid ? "paid" : "partial",
        amount_paid: paidTotal,
        amount_due: Math.max(0, invoiceTotal - paidTotal),
        paid_at: isPaid ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }
  } else if (payment_method) {
    const { error: updateErr } = await sb
      .from("salon_invoices")
      .update({
        payment_method,
        payment_status: "paid",
        paid_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }
  } else if (payment_status) {
    const { error: updateErr } = await sb
      .from("salon_invoices")
      .update({ payment_status })
      .eq("id", id);
    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true });
}
