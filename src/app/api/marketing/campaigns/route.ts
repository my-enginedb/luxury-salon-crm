import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");

  let query = sb.from("salon_campaigns").select("*").eq("tenant_id", tid);
  if (branch) query = query.eq("branch_id", branch);

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  if (!body.name || !body.message) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const id = uid("camp");
  const { error } = await sb.from("salon_campaigns").insert({
    id,
    tenant_id: tid,
    branch_id: body.branch_id || null,
    name: body.name,
    type: body.type || "SMS",
    target: body.target || "All Clients",
    status: body.status || "Draft",
    date: body.date || new Date().toISOString().slice(0, 10),
    message: body.message,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id }, { status: 201 });
}
