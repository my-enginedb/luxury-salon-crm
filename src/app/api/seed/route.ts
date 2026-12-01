import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function POST() {
  const db = getDb();
  seedDatabase(db);
  return NextResponse.json({ ok: true });
}
