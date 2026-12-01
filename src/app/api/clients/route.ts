import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const search = req.nextUrl.searchParams.get("q");
  const limit = Number(req.nextUrl.searchParams.get("limit")) || 50;
  const offset = Number(req.nextUrl.searchParams.get("offset")) || 0;

  const { data } = await sb.rpc("salon_clients_list", {
    p_tenant: tid,
    p_search: search || null,
    p_limit: limit,
    p_offset: offset,
  });

  const result = data as { total: number; clients: Record<string, unknown>[] } | null;
  return NextResponse.json({
    clients: result?.clients ?? [],
    total: result?.total ?? 0,
  });
}

export async function POST(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();
  const id = uid("cl");

  await sb.from("salon_clients").insert({
    id,
    tenant_id: tid,
    name: body.name,
    phone: body.phone,
    email: body.email || null,
    gender: body.gender || null,
    notes: body.notes || null,
  });

  const { data: client } = await sb
    .from("salon_clients")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json(client, { status: 201 });
}
