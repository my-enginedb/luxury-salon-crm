import { connection, NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  // Live data: never prerender this route at build time.
  await connection();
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

  const sb = getSupabase();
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
