import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const staffId = sp.get("staff_id");
  const date = sp.get("date");
  const startTime = sp.get("start_time");
  const endTime = sp.get("end_time");

  if (!staffId || !date || !startTime || !endTime) {
    return NextResponse.json(
      { error: "staff_id, date, start_time, and end_time are required" },
      { status: 400 },
    );
  }

  const db = getDb();

  const clash = db
    .prepare(
      `SELECT id, client_id, start_time, end_time, status
       FROM appointments
       WHERE staff_id = ? AND date = ? AND status NOT IN ('cancelled')
         AND start_time < ? AND end_time > ?`,
    )
    .all(staffId, date, endTime, startTime) as Array<{
    id: string;
    client_id: string;
    start_time: string;
    end_time: string;
    status: string;
  }>;

  return NextResponse.json({ clashes: clash });
}
