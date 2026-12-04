import { NextRequest, NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const branch = req.nextUrl.searchParams.get("branch");

  let query = sb
    .from("salon_appointments_full")
    .select("*")
    .eq("tenant_id", tid)
    .eq("status", "completed")
    .eq("is_paid", 0);

  if (branch) query = query.eq("branch_id", branch);

  const { data: appointments } = await query
    .order("date", { ascending: false })
    .order("start_time", { ascending: false });

  const apptIds = (appointments ?? []).map((a) => a.id as string);

  if (apptIds.length > 0) {
    const { data: svcRows } = await sb
      .from("salon_appointment_services")
      .select(
        "appointment_id, service_id, price, salon_services!service_id(name, price, salon_service_categories!category_id(sac_code))",
      )
      .in("appointment_id", apptIds);

    const svcMap = new Map<
      string,
      { service_id: string; name: string; price: number; charged_price: number; sac_code: string }[]
    >();
    for (const row of svcRows ?? []) {
      const aId = row.appointment_id as string;
      if (!svcMap.has(aId)) svcMap.set(aId, []);
      const svc = (row.salon_services as unknown) as {
        name: string;
        price: number;
        salon_service_categories: { sac_code: string | null } | null;
      } | null;
      svcMap.get(aId)!.push({
        service_id: row.service_id as string,
        name: svc?.name ?? "",
        price: svc?.price ?? 0,
        charged_price: row.price as number,
        // Same fallback as POST /api/invoices so the preview matches the saved invoice.
        sac_code: svc?.salon_service_categories?.sac_code ?? "999729",
      });
    }
    for (const a of appointments ?? []) {
      (a as Record<string, unknown>).services =
        svcMap.get(a.id as string) ?? [];
    }
  }

  return NextResponse.json(appointments ?? []);
}
