import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function GET() {
  const db = getDb();
  seedDatabase(db);
  const branches = db.prepare("SELECT * FROM branches ORDER BY name").all();
  const firms = db.prepare("SELECT * FROM firms ORDER BY name").all();
  return NextResponse.json({ branches, firms });
}
