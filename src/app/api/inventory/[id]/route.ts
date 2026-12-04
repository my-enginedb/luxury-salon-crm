import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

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

  if (body.adjustment !== undefined) {
    const qty = Number(body.adjustment);
    if (!Number.isInteger(qty) || qty === 0) {
      return NextResponse.json({ error: "adjustment must be a non-zero integer" }, { status: 400 });
    }

    const { data: inv } = await sb
      .from("salon_inventory")
      .select("quantity")
      .eq("id", id)
      .eq("tenant_id", tid)
      .single();

    if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const newQty = inv.quantity + qty;
    if (newQty < 0) {
      return NextResponse.json({ error: "Stock cannot go below zero" }, { status: 400 });
    }

    const { error: upErr } = await sb
      .from("salon_inventory")
      .update({ quantity: newQty, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("tenant_id", tid);

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    await sb.from("salon_stock_movements").insert({
      id: uid("sm"),
      tenant_id: tid,
      inventory_id: id,
      movement_type: body.movement_type ?? "adjustment",
      quantity: qty,
      reason: body.reason || null,
      staff_id: body.staff_id || null,
    });

    return NextResponse.json({ id, quantity: newQty });
  }

  const updates: Record<string, unknown> = {};
  for (const key of ["name", "sku", "category", "unit", "cost_price", "sell_price", "reorder_level"] as const) {
    if (body[key] !== undefined) updates[key] = body[key];
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  updates.updated_at = new Date().toISOString();

  const { error } = await sb
    .from("salon_inventory")
    .update(updates)
    .eq("id", id)
    .eq("tenant_id", tid);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ id, ...updates });
}
