import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");

  let query = sb.from("salon_client_feedback").select("*").eq("tenant_id", tid);
  if (branch) query = query.eq("branch_id", branch);

  const { data, error } = await query.order("date", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  if (!body.client_name) {
    return NextResponse.json({ error: "Missing client_name" }, { status: 400 });
  }

  const id = uid("fb");
  const { error } = await sb.from("salon_client_feedback").insert({
    id,
    tenant_id: tid,
    branch_id: body.branch_id || null,
    client_name: body.client_name,
    rating: body.rating ?? 5,
    comment: body.comment || "",
    date: body.date || new Date().toISOString().slice(0, 10),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id }, { status: 201 });
}
