import { NextRequest, NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { data, error } = await sb
    .from("salon_staff")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", tid)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  const allowed = [
    "title", "first_name", "last_name", "role", "designation",
    "firm_id", "branch_id", "phone", "email", "color",
    "commission_pct", "basic_salary", "is_active",
  ] as const;

  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) updates[key] = body[key];
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  updates.updated_at = new Date().toISOString();

  const { error } = await sb
    .from("salon_staff")
    .update(updates)
    .eq("id", id)
    .eq("tenant_id", tid);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data } = await sb
    .from("salon_staff")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json(data);
}
