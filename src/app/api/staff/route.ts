import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const db = getDb();
  seedDatabase(db);
  const branch = req.nextUrl.searchParams.get("branch");
  const serviceOnly = req.nextUrl.searchParams.get("service_only");

  let query = "SELECT * FROM staff WHERE is_active = 1";
  const params: string[] = [];

  if (branch) {
    query += " AND branch_id = ?";
    params.push(branch);
  }
  if (serviceOnly === "true") {
    query += " AND role NOT IN ('Receptionist', 'Accountant', 'Office Assistant', 'Driver')";
  }

  query += " ORDER BY first_name";
  const staff = db.prepare(query).all(...params);
  return NextResponse.json(staff);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const id = `staff_${body.first_name?.toLowerCase() || "new"}_${Date.now().toString(36)}`;
  db.prepare(
    `INSERT INTO staff (id, title, first_name, last_name, role, designation, firm_id, branch_id, color, commission_pct, basic_salary)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id, body.title || null, body.first_name, body.last_name, body.role,
    body.designation || body.role, body.firm_id || null, body.branch_id || null,
    body.color || "#D4A574", body.commission_pct || 0, body.basic_salary || 0
  );
  const staff = db.prepare("SELECT * FROM staff WHERE id = ?").get(id);
  return NextResponse.json(staff, { status: 201 });
}
