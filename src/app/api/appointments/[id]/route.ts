import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const body = await req.json();

  if (body.status) {
    db.prepare("UPDATE appointments SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      body.status,
      id
    );
  }

  if (body.staff_id) {
    db.prepare("UPDATE appointments SET staff_id = ?, updated_at = datetime('now') WHERE id = ?").run(
      body.staff_id,
      id
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  db.prepare("DELETE FROM appointment_services WHERE appointment_id = ?").run(id);
  db.prepare("DELETE FROM appointments WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
