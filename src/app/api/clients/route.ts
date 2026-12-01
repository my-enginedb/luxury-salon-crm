import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const db = getDb();
  seedDatabase(db);

  const search = req.nextUrl.searchParams.get("q");
  const limit = Number(req.nextUrl.searchParams.get("limit")) || 50;
  const offset = Number(req.nextUrl.searchParams.get("offset")) || 0;

  let where = "";
  const params: (string | number)[] = [];

  if (search) {
    where = "WHERE c.name LIKE ? OR c.phone LIKE ?";
    params.push(`%${search}%`, `%${search}%`);
  }

  const countRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM clients c ${where}`)
    .get(...params) as { cnt: number };

  const clients = db
    .prepare(
      `SELECT c.*,
              COUNT(a.id) AS visit_count,
              MAX(a.date) AS last_visit
       FROM clients c
       LEFT JOIN appointments a ON a.client_id = c.id AND a.status IN ('completed','in_progress')
       ${where}
       GROUP BY c.id
       ORDER BY c.name
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return NextResponse.json({ clients, total: countRow.cnt });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const id = Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
  db.prepare(
    "INSERT INTO clients (id, name, phone, email, gender, notes) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, body.name, body.phone, body.email || null, body.gender || null, body.notes || null);
  const client = db.prepare("SELECT * FROM clients WHERE id = ?").get(id);
  return NextResponse.json(client, { status: 201 });
}
