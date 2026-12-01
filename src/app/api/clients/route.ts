import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const db = getDb();
  seedDatabase(db);
  const search = req.nextUrl.searchParams.get("q");
  if (search) {
    const clients = db
      .prepare("SELECT * FROM clients WHERE name LIKE ? OR phone LIKE ? ORDER BY name LIMIT 20")
      .all(`%${search}%`, `%${search}%`);
    return NextResponse.json(clients);
  }
  const clients = db.prepare("SELECT * FROM clients ORDER BY name").all();
  return NextResponse.json(clients);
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
