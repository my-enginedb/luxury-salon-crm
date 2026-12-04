import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const date = req.nextUrl.searchParams.get("date");
  const branch = req.nextUrl.searchParams.get("branch");
  const month = req.nextUrl.searchParams.get("month");

  if (month) {
    const startDate = `${month}-01`;
    const endDate = `${month}-31`;

    let query = sb
      .from("salon_attendance")
      .select("*, salon_staff!staff_id(name, role, branch_id)")
      .eq("tenant_id", tid)
      .gte("date", startDate)
      .lte("date", endDate);

    if (branch) {
      query = query.eq("salon_staff.branch_id", branch);
    }

    const { data } = await query.order("date");

    const rows = (data ?? []).map((r) => {
      const staff = r.salon_staff as {
        name: string;
        role: string;
        branch_id: string;
      } | null;
      return {
        ...r,
        staff_name: staff?.name ?? "",
        role: staff?.role ?? "",
        branch_id: staff?.branch_id ?? "",
        salon_staff: undefined,
      };
    });
    return NextResponse.json(rows);
  }

  if (!date) {
    return NextResponse.json(
      { error: "date or month param required" },
      { status: 400 },
    );
  }

  let staffQuery = sb
    .from("salon_staff")
    .select("id, first_name, last_name, role, branch_id")
    .eq("tenant_id", tid)
    .eq("is_active", 1);

  if (branch) staffQuery = staffQuery.eq("branch_id", branch);

  const { data: staffRows } = await staffQuery.order("first_name");

  const { data: attRows } = await sb
    .from("salon_attendance")
    .select("*")
    .eq("tenant_id", tid)
    .eq("date", date);

  const attMap = new Map<string, Record<string, unknown>>();
  for (const a of attRows ?? []) {
    attMap.set(a.staff_id as string, a);
  }

  const result = (staffRows ?? []).map((s) => {
    const att = attMap.get(s.id as string);
    return {
      staff_id: s.id,
      first_name: s.first_name,
      last_name: s.last_name,
      role: s.role,
      branch_id: s.branch_id,
      attendance_id: att?.id ?? null,
      status: att?.status ?? null,
      check_in: att?.check_in ?? null,
      check_out: att?.check_out ?? null,
      notes: att?.notes ?? null,
    };
  });

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  if (Array.isArray(body)) {
    for (const entry of body) {
      const id = uid("att");
      await sb.from("salon_attendance").upsert(
        {
          id,
          tenant_id: tid,
          staff_id: entry.staff_id,
          date: entry.date,
          status: entry.status ?? "present",
          check_in: entry.check_in ?? null,
          check_out: entry.check_out ?? null,
          notes: entry.notes ?? null,
          marked_by: entry.marked_by ?? null,
        },
        { onConflict: "staff_id,date" },
      );
    }
    return NextResponse.json({ saved: body.length });
  }

  if (!body.staff_id || !body.date) {
    return NextResponse.json(
      { error: "staff_id and date required" },
      { status: 400 },
    );
  }

  const id = uid("att");
  await sb.from("salon_attendance").upsert(
    {
      id,
      tenant_id: tid,
      staff_id: body.staff_id,
      date: body.date,
      status: body.status ?? "present",
      check_in: body.check_in ?? null,
      check_out: body.check_out ?? null,
      notes: body.notes ?? null,
      marked_by: body.marked_by ?? null,
    },
    { onConflict: "staff_id,date" },
  );

  return NextResponse.json({ id }, { status: 201 });
}
