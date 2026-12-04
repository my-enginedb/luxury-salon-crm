import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { data } = await sb
    .from("salon_services")
    .select("*, salon_service_categories!category_id(name)")
    .eq("tenant_id", tid)
    .eq("is_active", 1)
    .order("name");

  const services = (data ?? []).map((s) => ({
    ...s,
    category_name: (s.salon_service_categories as { name: string } | null)?.name ?? "",
    salon_service_categories: undefined,
  }));

  return NextResponse.json(services);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();
  const id = uid("svc");

  await sb.from("salon_services").insert({
    id,
    tenant_id: tid,
    name: body.name,
    duration: body.duration,
    price: body.price,
    category_id: body.category_id,
  });

  return NextResponse.json({ id }, { status: 201 });
}
