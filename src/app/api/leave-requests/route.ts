import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const staffId = req.nextUrl.searchParams.get("staff_id");
  const status = req.nextUrl.searchParams.get("status");
  const branch = req.nextUrl.searchParams.get("branch");

  let query = sb
    .from("salon_leave_requests_full")
    .select("*")
    .eq("tenant_id", tid);

  if (staffId) query = query.eq("staff_id", staffId);
  if (status) query = query.eq("status", status);
  if (branch) query = query.eq("branch_id", branch);

  const { data } = await query.order("created_at", { ascending: false });
  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  if (!body.staff_id || !body.from_date || !body.to_date) {
    return NextResponse.json(
      { error: "staff_id, from_date, to_date required" },
      { status: 400 },
    );
  }

  const from = new Date(body.from_date);
  const to = new Date(body.to_date);
  const days = Math.max(
    1,
    Math.round((to.getTime() - from.getTime()) / 86400000) + 1,
  );

  const id = uid("lr");
  await sb.from("salon_leave_requests").insert({
    id,
    tenant_id: tid,
    staff_id: body.staff_id,
    leave_type: body.leave_type ?? "casual",
    from_date: body.from_date,
    to_date: body.to_date,
    days,
    reason: body.reason ?? null,
    status: "pending",
    requested_by: body.requested_by ?? null,
    notes: body.notes ?? null,
  });

  return NextResponse.json({ id }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const body = await req.json();

  if (!body.id || !body.status) {
    return NextResponse.json(
      { error: "id and status required" },
      { status: 400 },
    );
  }

  if (!["approved", "rejected"].includes(body.status)) {
    return NextResponse.json(
      { error: "status must be approved or rejected" },
      { status: 400 },
    );
  }

  const updates: Record<string, unknown> = {
    status: body.status,
    approved_by: body.approved_by ?? null,
    updated_at: new Date().toISOString(),
  };
  if (body.notes !== undefined) updates.notes = body.notes;

  await sb
    .from("salon_leave_requests")
    .update(updates)
    .eq("id", body.id);

  return NextResponse.json({ updated: true });
}
