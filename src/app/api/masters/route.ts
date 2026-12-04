import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

const TABLE_MAP: Record<string, string> = {
  products: "salon_products",
  product_service_map: "salon_product_service_map",
  suppliers: "salon_suppliers",
  debtors: "salon_debtors",
  weekly_off: "salon_staff_weekly_off",
  cancel_codes: "salon_cancel_codes",
};

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const entity = req.nextUrl.searchParams.get("entity");

  if (entity === "products") {
    const { data } = await sb
      .from("salon_products")
      .select("*")
      .eq("tenant_id", tid)
      .order("name");
    return NextResponse.json(data ?? []);
  }

  if (entity === "product_service_map") {
    const { data } = await sb
      .from("salon_product_service_map")
      .select(
        "*, salon_products!product_id(name, brand), salon_services!service_id(name)",
      )
      .eq("tenant_id", tid);

    const rows = (data ?? []).map((r) => ({
      ...r,
      product_name:
        (r.salon_products as { name: string; brand: string } | null)?.name ??
        "",
      brand:
        (r.salon_products as { name: string; brand: string } | null)?.brand ??
        "",
      service_name:
        ((r.salon_services as unknown) as { name: string } | null)?.name ?? "",
      salon_products: undefined,
      salon_services: undefined,
    }));
    return NextResponse.json(rows);
  }

  if (entity === "suppliers") {
    const { data } = await sb
      .from("salon_suppliers")
      .select("*")
      .eq("tenant_id", tid)
      .order("name");
    return NextResponse.json(data ?? []);
  }

  if (entity === "debtors") {
    const { data } = await sb
      .from("salon_debtors")
      .select("*")
      .eq("tenant_id", tid)
      .order("name");
    return NextResponse.json(data ?? []);
  }

  if (entity === "weekly_off") {
    const { data } = await sb
      .from("salon_staff_weekly_off")
      .select("*, salon_staff!staff_id(name, role)")
      .eq("tenant_id", tid);

    const rows = (data ?? []).map((r) => ({
      ...r,
      staff_name:
        (r.salon_staff as { name: string; role: string } | null)?.name ?? "",
      role:
        (r.salon_staff as { name: string; role: string } | null)?.role ?? "",
      salon_staff: undefined,
    }));
    return NextResponse.json(rows);
  }

  if (entity === "cancel_codes") {
    const { data } = await sb
      .from("salon_cancel_codes")
      .select("*")
      .eq("tenant_id", tid)
      .order("code");
    return NextResponse.json(data ?? []);
  }

  if (entity === "rate_list") {
    const { data } = await sb
      .from("salon_services")
      .select(
        "id, name, duration, price, is_active, salon_service_categories!category_id(name)",
      )
      .eq("tenant_id", tid)
      .order("name");

    const rows = (data ?? []).map((r) => ({
      ...r,
      category_name:
        ((r.salon_service_categories as unknown) as { name: string } | null)?.name ?? "",
      salon_service_categories: undefined,
    }));
    return NextResponse.json(rows);
  }

  return NextResponse.json(
    { error: "entity param required" },
    { status: 400 },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();
  const entity = body.entity as string;

  if (entity === "products") {
    const id = uid("prod");
    await sb.from("salon_products").insert({
      id,
      tenant_id: tid,
      name: body.name,
      brand: body.brand ?? null,
      category: body.category ?? null,
      unit: body.unit ?? "pcs",
      hsn_code: body.hsn_code ?? null,
      cost_price: body.cost_price ?? 0,
      sell_price: body.sell_price ?? 0,
    });
    return NextResponse.json({ id }, { status: 201 });
  }

  if (entity === "product_service_map") {
    const id = uid("psm");
    await sb.from("salon_product_service_map").upsert(
      {
        id,
        tenant_id: tid,
        product_id: body.product_id,
        service_id: body.service_id,
        qty_per_use: body.qty_per_use ?? 1,
        notes: body.notes ?? null,
      },
      { onConflict: "product_id,service_id" },
    );
    return NextResponse.json({ id }, { status: 201 });
  }

  if (entity === "suppliers") {
    const id = uid("sup");
    await sb.from("salon_suppliers").insert({
      id,
      tenant_id: tid,
      name: body.name,
      contact_person: body.contact_person ?? null,
      phone: body.phone ?? null,
      email: body.email ?? null,
      address: body.address ?? null,
      gstin: body.gstin ?? null,
    });
    return NextResponse.json({ id }, { status: 201 });
  }

  if (entity === "debtors") {
    const id = uid("dbt");
    await sb.from("salon_debtors").insert({
      id,
      tenant_id: tid,
      name: body.name,
      type: body.type ?? "client",
      phone: body.phone ?? null,
      email: body.email ?? null,
      outstanding: body.outstanding ?? 0,
      notes: body.notes ?? null,
    });
    return NextResponse.json({ id }, { status: 201 });
  }

  if (entity === "weekly_off") {
    const id = uid("woff");
    await sb.from("salon_staff_weekly_off").upsert(
      {
        id,
        tenant_id: tid,
        staff_id: body.staff_id,
        day_of_week: body.day_of_week,
      },
      { onConflict: "staff_id,day_of_week" },
    );
    return NextResponse.json({ id }, { status: 201 });
  }

  if (entity === "cancel_codes") {
    const id = uid("cc");
    await sb.from("salon_cancel_codes").insert({
      id,
      tenant_id: tid,
      code: body.code,
      description: body.description ?? null,
    });
    return NextResponse.json({ id }, { status: 201 });
  }

  return NextResponse.json({ error: "unknown entity" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const entity = req.nextUrl.searchParams.get("entity");
  const id = req.nextUrl.searchParams.get("id");

  if (!entity || !id) {
    return NextResponse.json(
      { error: "entity and id required" },
      { status: 400 },
    );
  }

  const table = TABLE_MAP[entity];
  if (!table) {
    return NextResponse.json({ error: "unknown entity" }, { status: 400 });
  }

  await sb.from(table).delete().eq("id", id);
  return NextResponse.json({ deleted: true });
}
