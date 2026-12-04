import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");
  const serviceOnly = req.nextUrl.searchParams.get("service_only");

  let query = sb
    .from("salon_staff")
    .select("*")
    .eq("tenant_id", tid)
    .eq("is_active", 1);

  if (branch) query = query.eq("branch_id", branch);
  if (serviceOnly === "true") {
    query = query.not("role", "in", "(Receptionist,Accountant,Office Assistant,Driver)");
  }

  const { data } = await query.order("first_name");
  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();
  const id = uid("staff");

  await sb.from("salon_staff").insert({
    id,
    tenant_id: tid,
    title: body.title || null,
    first_name: body.first_name,
    last_name: body.last_name,
    role: body.role,
    designation: body.designation || body.role,
    firm_id: body.firm_id || null,
    branch_id: body.branch_id || null,
    color: body.color || "#D4A574",
    commission_pct: body.commission_pct || 0,
    basic_salary: body.basic_salary || 0,
  });

  const { data: staff } = await sb
    .from("salon_staff")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json(staff, { status: 201 });
}
