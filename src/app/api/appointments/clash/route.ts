import { NextRequest, NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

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

  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { data: clashes } = await sb
    .from("salon_appointments")
    .select("id, client_id, start_time, end_time, status")
    .eq("tenant_id", tid)
    .eq("staff_id", staffId)
    .eq("date", date)
    .neq("status", "cancelled")
    .lt("start_time", endTime)
    .gt("end_time", startTime);

  return NextResponse.json({ clashes: clashes ?? [] });
}
