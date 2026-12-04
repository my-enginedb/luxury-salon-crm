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
  const lowStock = req.nextUrl.searchParams.get("low_stock");

  let query = sb
    .from("salon_inventory")
    .select("*")
    .eq("tenant_id", tid)
    .order("category")
    .order("name");

  if (branch) query = query.eq("branch_id", branch);
  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let items = data ?? [];

  if (lowStock === "1") {
    items = items.filter((i) => i.quantity <= i.reorder_level);
  }

  const totalValue = items.reduce((sum, i) => sum + i.cost_price * i.quantity, 0);
  const lowStockCount = items.filter((i) => i.quantity <= i.reorder_level).length;
  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))];

  return NextResponse.json({ items, totalValue, lowStockCount, categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  const productId = uid("prod");
  const inventoryId = uid("inv");

  const { error: prodErr } = await sb.from("salon_products").insert({
    id: productId,
    tenant_id: tid,
    name: body.name,
    brand: body.brand || null,
    category: body.category || null,
    unit: body.unit || "pcs",
    hsn_code: body.hsn_code || null,
    cost_price: body.cost_price ?? 0,
    sell_price: body.sell_price ?? 0,
  });

  if (prodErr) return NextResponse.json({ error: prodErr.message }, { status: 500 });

  const { error: invErr } = await sb.from("salon_inventory").insert({
    id: inventoryId,
    tenant_id: tid,
    product_id: productId,
    name: body.name,
    sku: body.sku || null,
    category: body.category || null,
    quantity: body.quantity ?? 0,
    unit: body.unit || "pcs",
    cost_price: body.cost_price ?? 0,
    sell_price: body.sell_price ?? 0,
    reorder_level: body.reorder_level ?? 5,
    branch_id: body.branch_id,
  });

  if (invErr) return NextResponse.json({ error: invErr.message }, { status: 500 });

  if (body.quantity > 0) {
    await sb.from("salon_stock_movements").insert({
      id: uid("sm"),
      tenant_id: tid,
      inventory_id: inventoryId,
      movement_type: "purchase",
      quantity: body.quantity,
      reason: "Initial stock",
    });
  }

  return NextResponse.json({ id: inventoryId, product_id: productId }, { status: 201 });
}
