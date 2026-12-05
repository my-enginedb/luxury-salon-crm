import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId, uid } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const clientId = sp.get("client_id");

  if (!clientId) {
    return NextResponse.json(
      { error: "client_id required" },
      { status: 400 },
    );
  }

  const { data, error } = await sb
    .from("salon_colour_history")
    .select("*, salon_staff(name)")
    .eq("tenant_id", tid)
    .eq("client_id", clientId)
    .order("date", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const body = await req.json();

  const {
    client_id,
    appointment_id,
    staff_id,
    branch_id,
    date,
    brand,
    product_name,
    shade,
    developer,
    formula_notes,
    processing_time,
    result_notes,
  } = body as Record<string, string | number | undefined>;

  if (!client_id) {
    return NextResponse.json(
      { error: "client_id required" },
      { status: 400 },
    );
  }

  const record = {
    id: uid("clr"),
    tenant_id: tid,
    client_id,
    appointment_id: appointment_id || null,
    staff_id: staff_id || null,
    branch_id: branch_id || null,
    date: date || new Date().toISOString().split("T")[0],
    brand: brand || "",
    product_name: product_name || "",
    shade: shade || "",
    developer: developer || "",
    formula_notes: formula_notes || "",
    processing_time: processing_time ? Number(processing_time) : null,
    result_notes: result_notes || "",
  };

  const { data, error } = await sb
    .from("salon_colour_history")
    .insert(record)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
