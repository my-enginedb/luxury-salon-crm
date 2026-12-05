import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const date = sp.get("date") || new Date().toISOString().split("T")[0];
  const branchId = sp.get("branch_id") || "";

  let apptQuery = sb
    .from("salon_appointments")
    .select("id, status, type")
    .eq("tenant_id", tid)
    .eq("date", date);
  if (branchId) apptQuery = apptQuery.eq("branch_id", branchId);

  let revQuery = sb
    .from("salon_invoices")
    .select("total, payment_status")
    .eq("tenant_id", tid)
    .gte("created_at", `${date}T00:00:00`)
    .lte("created_at", `${date}T23:59:59`);
  if (branchId) revQuery = revQuery.eq("branch_id", branchId);

  const [appts, revenue, clients] = await Promise.all([
    apptQuery,
    revQuery,
    sb
      .from("salon_clients")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tid),
  ]);

  const appointments = (appts.data ?? []) as { id: string; status: string; type: string }[];
  const totalAppts = appointments.length;
  const completed = appointments.filter((a) => a.status === "completed").length;
  const noShow = appointments.filter((a) => a.status === "no_show").length;
  const walkIns = appointments.filter((a) => a.type === "walk_in").length;
  const upcoming = appointments.filter(
    (a) => a.status === "booked" || a.status === "confirmed",
  ).length;
  const inService = appointments.filter((a) => a.status === "in_service").length;
  const checkedIn = appointments.filter((a) => a.status === "checked_in").length;

  const invoices = (revenue.data ?? []) as { total: number; payment_status: string }[];
  const todayRevenue = invoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
  const paidRevenue = invoices
    .filter((i) => i.payment_status === "paid")
    .reduce((sum, inv) => sum + (inv.total || 0), 0);
  const pendingRevenue = todayRevenue - paidRevenue;

  return NextResponse.json({
    date,
    appointments: {
      total: totalAppts,
      completed,
      noShow,
      walkIns,
      upcoming,
      inService,
      checkedIn,
    },
    revenue: {
      total: todayRevenue,
      paid: paidRevenue,
      pending: pendingRevenue,
      invoiceCount: invoices.length,
    },
    clients: {
      total: clients.count ?? 0,
    },
  });
}
