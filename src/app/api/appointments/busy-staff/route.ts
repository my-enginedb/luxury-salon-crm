import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const date = sp.get("date");
  const startTime = sp.get("start_time");
  const endTime = sp.get("end_time");
  const branch = sp.get("branch");

  if (!date || !startTime || !endTime) {
    return NextResponse.json(
      { error: "date, start_time, and end_time are required" },
      { status: 400 },
    );
  }

  const sb = getSupabase();
  const tid = tenantId();

  let query = sb
    .from("salon_appointments")
    .select("staff_id, start_time, end_time")
    .eq("tenant_id", tid)
    .eq("date", date)
    .neq("status", "cancelled")
    .lt("start_time", endTime)
    .gt("end_time", startTime);

  if (branch) query = query.eq("branch_id", branch);

  const { data } = await query;

  return NextResponse.json({ busy: data ?? [] });
}
