import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const branch = searchParams.get("branch");
  const firm = searchParams.get("firm");
  const status = searchParams.get("payment_status");
  const dateFrom = searchParams.get("from");
  const dateTo = searchParams.get("to");

  let where = "WHERE 1=1";
  const params: string[] = [];

  if (branch) {
    where += " AND i.branch_id = ?";
    params.push(branch);
  }
  if (firm) {
    where += " AND i.firm_id = ?";
    params.push(firm);
  }
  if (status) {
    where += " AND i.payment_status = ?";
    params.push(status);
  }
  if (dateFrom) {
    where += " AND i.created_at >= ?";
    params.push(dateFrom);
  }
  if (dateTo) {
    where += " AND i.created_at <= ?";
    params.push(dateTo + "T23:59:59");
  }

  const invoices = db
    .prepare(
      `SELECT i.*, c.name AS client_name, c.phone AS client_phone,
              f.name AS firm_name, f.is_gst_registered, f.gstin, f.invoice_prefix,
              b.name AS branch_name
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       JOIN firms f ON f.id = i.firm_id
       JOIN branches b ON b.id = i.branch_id
       ${where}
       ORDER BY i.created_at DESC`
    )
    .all(...params);

  for (const inv of invoices as Record<string, unknown>[]) {
    inv.items = db
      .prepare("SELECT * FROM invoice_items WHERE invoice_id = ?")
      .all(inv.id);
  }

  return NextResponse.json(invoices);
}

export async function POST(req: NextRequest) {
  const db = getDb();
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
    items: { service_id: string; description: string; hsn_sac?: string; quantity: number; unit_price: number; discount: number }[];
    discount?: number;
    payment_method?: string;
  };

  const firm = db.prepare("SELECT * FROM firms WHERE id = ?").get(firm_id) as {
    id: string;
    is_gst_registered: number;
    invoice_prefix: string;
    gstin: string | null;
  } | undefined;

  if (!firm) {
    return NextResponse.json({ error: "Firm not found" }, { status: 400 });
  }

  const subtotal = items.reduce(
    (sum, it) => sum + it.unit_price * it.quantity - it.discount,
    0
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

  const lastInvoice = db
    .prepare(
      "SELECT invoice_number FROM invoices WHERE firm_id = ? ORDER BY created_at DESC LIMIT 1"
    )
    .get(firm_id) as { invoice_number: string } | undefined;

  let seq = 1;
  if (lastInvoice) {
    const parts = lastInvoice.invoice_number.split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }

  const fy = getFiscalYear();
  const invoiceNumber = `${firm.invoice_prefix}-${fy}-${String(seq).padStart(4, "0")}`;
  const invoiceId = uid();

  const insert = db.prepare(
    `INSERT INTO invoices (id, invoice_number, appointment_id, client_id, firm_id, branch_id,
     subtotal, discount, tax_rate, cgst, sgst, tax_amount, total,
     payment_method, payment_status, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const paymentStatus = payment_method ? "paid" : "pending";
  const paidAt = payment_method ? new Date().toISOString() : null;

  insert.run(
    invoiceId,
    invoiceNumber,
    appointment_id || null,
    client_id,
    firm_id,
    branch_id,
    subtotal,
    discount,
    taxRate,
    cgst,
    sgst,
    taxAmount,
    total,
    payment_method || null,
    paymentStatus,
    paidAt
  );

  const insertItem = db.prepare(
    `INSERT INTO invoice_items (id, invoice_id, description, hsn_sac, quantity, unit_price, discount, total)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const item of items) {
    const itemTotal = item.unit_price * item.quantity - item.discount;
    insertItem.run(
      uid(),
      invoiceId,
      item.description,
      item.hsn_sac || "996311",
      item.quantity,
      item.unit_price,
      item.discount,
      itemTotal
    );
  }

  if (appointment_id) {
    db.prepare("UPDATE appointments SET status = 'completed' WHERE id = ?").run(
      appointment_id
    );
  }

  return NextResponse.json({
    id: invoiceId,
    invoice_number: invoiceNumber,
    total,
    is_gst_registered: firm.is_gst_registered,
  });
}

function uid() {
  return Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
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
