import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");
  const category = req.nextUrl.searchParams.get("category");
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  let query = sb
    .from("salon_expenses")
    .select("*")
    .eq("tenant_id", tid);

  if (branch) query = query.eq("branch_id", branch);
  if (category) query = query.eq("category", category);
  if (from) query = query.gte("date", from);
  if (to) query = query.lte("date", to);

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

  if (!body.date || !body.category || !body.description || !body.amount) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const id = uid("exp");
  const { error } = await sb.from("salon_expenses").insert({
    id,
    tenant_id: tid,
    branch_id: body.branch_id || null,
    date: body.date,
    category: body.category,
    description: body.description,
    amount: body.amount,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id }, { status: 201 });
}
