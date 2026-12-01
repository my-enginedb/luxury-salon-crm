import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const branch = searchParams.get("branch");

  let where = "WHERE a.status = 'completed' AND a.id NOT IN (SELECT appointment_id FROM invoices WHERE appointment_id IS NOT NULL)";
  const params: string[] = [];

  if (branch) {
    where += " AND a.branch_id = ?";
    params.push(branch);
  }

  const appointments = db
    .prepare(
      `SELECT a.*, c.name AS client_name, c.phone AS client_phone,
              s.name AS staff_name, s.color AS staff_color,
              f.name AS firm_name
       FROM appointments a
       JOIN clients c ON c.id = a.client_id
       JOIN staff s ON s.id = a.staff_id
       LEFT JOIN firms f ON f.id = a.firm_id
       ${where}
       ORDER BY a.date DESC, a.start_time DESC`
    )
    .all(...params);

  for (const appt of appointments as Record<string, unknown>[]) {
    appt.services = db
      .prepare(
        `SELECT sv.name, sv.price, asv.price AS charged_price
         FROM appointment_services asv
         JOIN services sv ON sv.id = asv.service_id
         WHERE asv.appointment_id = ?`
      )
      .all(appt.id);
  }

  return NextResponse.json(appointments);
}
