import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const branch = searchParams.get("branch");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  let where = "WHERE i.payment_status = 'paid'";
  const params: string[] = [];

  if (branch) {
    where += " AND i.branch_id = ?";
    params.push(branch);
  }
  if (from) {
    where += " AND date(i.created_at) >= ?";
    params.push(from);
  }
  if (to) {
    where += " AND date(i.created_at) <= ?";
    params.push(to);
  }

  const revenue = db
    .prepare(
      `SELECT
        COUNT(*) AS invoice_count,
        COALESCE(SUM(i.subtotal), 0) AS total_subtotal,
        COALESCE(SUM(i.discount), 0) AS total_discount,
        COALESCE(SUM(i.tax_amount), 0) AS total_tax,
        COALESCE(SUM(i.total), 0) AS total_revenue,
        COALESCE(SUM(i.cgst), 0) AS total_cgst,
        COALESCE(SUM(i.sgst), 0) AS total_sgst
       FROM invoices i
       ${where}`
    )
    .get(...params) as Record<string, number>;

  const revenueByFirm = db
    .prepare(
      `SELECT f.name AS firm_name, f.is_gst_registered,
              COUNT(*) AS invoice_count,
              COALESCE(SUM(i.total), 0) AS total
       FROM invoices i
       JOIN firms f ON f.id = i.firm_id
       ${where}
       GROUP BY f.id
       ORDER BY total DESC`
    )
    .all(...params);

  const topServices = db
    .prepare(
      `SELECT ii.description AS service_name,
              COUNT(*) AS times_sold,
              COALESCE(SUM(ii.total), 0) AS total_revenue
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       ${where}
       GROUP BY ii.description
       ORDER BY total_revenue DESC
       LIMIT 10`
    )
    .all(...params);

  const staffPerformance = db
    .prepare(
      `SELECT s.name AS staff_name, s.color,
              COUNT(DISTINCT a.id) AS appointments_completed,
              COALESCE(SUM(i.total), 0) AS revenue_generated
       FROM appointments a
       JOIN invoices i ON i.appointment_id = a.id
       JOIN staff s ON s.id = a.staff_id
       ${where}
       GROUP BY s.id
       ORDER BY revenue_generated DESC`
    )
    .all(...params);

  const dailyRevenue = db
    .prepare(
      `SELECT date(i.created_at) AS day,
              COALESCE(SUM(i.total), 0) AS total
       FROM invoices i
       ${where}
       GROUP BY date(i.created_at)
       ORDER BY day DESC
       LIMIT 30`
    )
    .all(...params);

  const paymentBreakdown = db
    .prepare(
      `SELECT i.payment_method,
              COUNT(*) AS count,
              COALESCE(SUM(i.total), 0) AS total
       FROM invoices i
       ${where}
       GROUP BY i.payment_method`
    )
    .all(...params);

  const appointmentStats = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
        SUM(CASE WHEN status = 'upcoming' THEN 1 ELSE 0 END) AS upcoming,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress
       FROM appointments${branch ? " WHERE branch_id = ?" : ""}`
    )
    .get(...(branch ? [branch] : [])) as Record<string, number>;

  return NextResponse.json({
    revenue,
    revenueByFirm,
    topServices,
    staffPerformance,
    dailyRevenue,
    paymentBreakdown,
    appointmentStats,
  });
}
