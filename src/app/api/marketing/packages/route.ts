import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");

  let query = sb.from("salon_service_packages").select("*").eq("tenant_id", tid);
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

  if (!body.name || !body.services) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const id = uid("pkg");
  const { error } = await sb.from("salon_service_packages").insert({
    id,
    tenant_id: tid,
    branch_id: body.branch_id || null,
    name: body.name,
    services: body.services,
    price: body.price || 0,
    validity: body.validity || "30 days",
    active: true,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id }, { status: 201 });
}
