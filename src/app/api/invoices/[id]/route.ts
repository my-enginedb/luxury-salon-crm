import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const invoice = db
    .prepare(
      `SELECT i.*, c.name AS client_name, c.phone AS client_phone,
              f.name AS firm_name, f.is_gst_registered, f.gstin, f.invoice_prefix,
              b.name AS branch_name
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       JOIN firms f ON f.id = i.firm_id
       JOIN branches b ON b.id = i.branch_id
       WHERE i.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  invoice.items = db
    .prepare("SELECT * FROM invoice_items WHERE invoice_id = ?")
    .all(id);

  return NextResponse.json(invoice);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const body = await req.json();
  const { payment_method, payment_status } = body as {
    payment_method?: string;
    payment_status?: string;
  };

  if (payment_method) {
    db.prepare(
      "UPDATE invoices SET payment_method = ?, payment_status = 'paid', paid_at = datetime('now') WHERE id = ?"
    ).run(payment_method, id);
  } else if (payment_status) {
    db.prepare("UPDATE invoices SET payment_status = ? WHERE id = ?").run(
      payment_status,
      id
    );
  }

  return NextResponse.json({ success: true });
}
