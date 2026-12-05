import { NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const branchId = sp.get("branch_id") || "";
  const period = sp.get("period") || "30d";

  const now = new Date();
  let fromDate: string | null = null;
  if (period === "7d") {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    fromDate = d.toISOString().split("T")[0];
  } else if (period === "30d") {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    fromDate = d.toISOString().split("T")[0];
  } else if (period === "90d") {
    const d = new Date(now);
    d.setDate(d.getDate() - 90);
    fromDate = d.toISOString().split("T")[0];
  }

  let staffQuery = sb
    .from("salon_staff")
    .select("id, name, role, commission_pct, branch_id")
    .eq("tenant_id", tid)
    .eq("is_active", 1);
  if (branchId) staffQuery = staffQuery.eq("branch_id", branchId);

  const { data: staffRows } = await staffQuery;
  const staff = (staffRows ?? []) as {
    id: string;
    name: string;
    role: string;
    commission_pct: number;
    branch_id: string;
  }[];

  let apptQuery = sb
    .from("salon_appointments")
    .select("id, staff_id, status, date")
    .eq("tenant_id", tid);
  if (branchId) apptQuery = apptQuery.eq("branch_id", branchId);
  if (fromDate) apptQuery = apptQuery.gte("date", fromDate);

  const { data: apptRows } = await apptQuery;
  const appointments = (apptRows ?? []) as {
    id: string;
    staff_id: string;
    status: string;
    date: string;
  }[];

  const apptIds = appointments.map((a) => a.id);

  // Revenue is now attributed per-line: each service line's staff_id earns that line's revenue
  const staffRevenue: Record<string, number> = {};
  if (apptIds.length > 0) {
    const completedIds = new Set(
      appointments.filter((a) => a.status === "completed").map((a) => a.id),
    );
    const { data: svcRows } = await sb
      .from("salon_appointment_services")
      .select("appointment_id, staff_id, price")
      .in("appointment_id", apptIds);
    for (const r of (svcRows ?? []) as { appointment_id: string; staff_id: string | null; price: number }[]) {
      if (!completedIds.has(r.appointment_id) || !r.staff_id) continue;
      staffRevenue[r.staff_id] = (staffRevenue[r.staff_id] || 0) + (r.price || 0);
    }
  }

  const result = staff.map((s) => {
    const myAppts = appointments.filter((a) => a.staff_id === s.id);
    const completed = myAppts.filter((a) => a.status === "completed");
    const noShows = myAppts.filter((a) => a.status === "no_show").length;
    const cancelled = myAppts.filter((a) => a.status === "cancelled").length;
    const revenue = staffRevenue[s.id] || 0;
    const commissionEarned = Math.round(revenue * (s.commission_pct || 0) / 100);

    return {
      id: s.id,
      name: s.name,
      role: s.role,
      branch_id: s.branch_id,
      total: myAppts.length,
      completed: completed.length,
      noShows,
      cancelled,
      revenue,
      commissionEarned,
      commissionPct: s.commission_pct || 0,
    };
  });

  result.sort((a, b) => b.revenue - a.revenue);

  const totalRevenue = result.reduce((s, r) => s + r.revenue, 0);
  const totalAppointments = result.reduce((s, r) => s + r.total, 0);
  const totalCompleted = result.reduce((s, r) => s + r.completed, 0);

  return NextResponse.json({
    staff: result,
    summary: {
      totalRevenue,
      totalAppointments,
      totalCompleted,
      teamSize: result.filter((r) => r.total > 0 || r.role !== "Driver").length,
    },
  });
}
