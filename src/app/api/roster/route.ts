import { NextRequest, NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  if (!from || !to) {
    return NextResponse.json({ error: "from and to date params required" }, { status: 400 });
  }

  let query = sb
    .from("salon_roster")
    .select("staff_id, date, shift")
    .eq("tenant_id", tid)
    .gte("date", from)
    .lte("date", to);

  if (branch) query = query.eq("branch_id", branch);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const roster: Record<string, Record<string, string>> = {};
  for (const row of data ?? []) {
    if (!roster[row.staff_id]) roster[row.staff_id] = {};
    roster[row.staff_id][row.date] = row.shift;
  }

  return NextResponse.json(roster);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  if (!body.staff_id || !body.date || body.shift === undefined) {
    return NextResponse.json({ error: "staff_id, date, shift required" }, { status: 400 });
  }

  if (!body.shift) {
    const { error } = await sb
      .from("salon_roster")
      .delete()
      .eq("tenant_id", tid)
      .eq("staff_id", body.staff_id)
      .eq("date", body.date);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ cleared: true });
  }

  const { error } = await sb.from("salon_roster").upsert(
    {
      tenant_id: tid,
      branch_id: body.branch_id || null,
      staff_id: body.staff_id,
      date: body.date,
      shift: body.shift,
    },
    { onConflict: "tenant_id,staff_id,date" },
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ saved: true });
}
