import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function GET() {
  const db = getDb();
  seedDatabase(db);
  const services = db
    .prepare(
      `SELECT s.*, sc.name as category_name
       FROM services s
       JOIN service_categories sc ON s.category_id = sc.id
       WHERE s.is_active = 1
       ORDER BY sc.name, s.name`
    )
    .all();
  return NextResponse.json(services);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const id = Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
  db.prepare(
    "INSERT INTO services (id, name, duration, price, category_id) VALUES (?, ?, ?, ?, ?)"
  ).run(id, body.name, body.duration, body.price, body.category_id);
  return NextResponse.json({ id }, { status: 201 });
}
