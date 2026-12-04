import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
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

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  return raw.trim();
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  if (!body.name || !body.phone) {
    return NextResponse.json(
      { error: "name and phone are required" },
      { status: 400 },
    );
  }

  const phone = normalizePhone(body.phone);

  const { data: existing } = await sb
    .from("salon_clients")
    .select("*")
    .eq("tenant_id", tid)
    .eq("phone", phone)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "Client with this phone already exists", client: existing },
      { status: 409 },
    );
  }

  const id = uid("cl");

  const { error: insertErr } = await sb.from("salon_clients").insert({
    id,
    tenant_id: tid,
    name: body.name,
    phone,
    email: body.email || null,
    gender: body.gender || null,
    notes: body.notes || null,
  });

  if (insertErr) {
    if (insertErr.code === "23505") {
      const { data: dup } = await sb
        .from("salon_clients")
        .select("*")
        .eq("tenant_id", tid)
        .eq("phone", phone)
        .single();
      return NextResponse.json(
        { error: "Client with this phone already exists", client: dup },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  const { data: client } = await sb
    .from("salon_clients")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json(client, { status: 201 });
}
