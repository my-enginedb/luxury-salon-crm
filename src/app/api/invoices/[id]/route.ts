import { connection, NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  // Live data: never prerender this route at build time.
  await connection();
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

  const { data: items } = await sb
    .from("salon_invoice_items")
    .select("*")
    .eq("invoice_id", id);

  (invoice as Record<string, unknown>).items = items ?? [];

  return NextResponse.json(invoice);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sb = getSupabase();
  const body = await req.json();
  const { payment_method, payment_status } = body as {
    payment_method?: string;
    payment_status?: string;
  };

  if (payment_method) {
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
