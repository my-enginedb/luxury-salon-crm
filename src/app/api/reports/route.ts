import { NextRequest, NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const sp = req.nextUrl.searchParams;
  const branch = sp.get("branch");
  const from = sp.get("from");
  const to = sp.get("to");
  const type = sp.get("type") ?? "dashboard";

  if (type === "dashboard") {
    const { data } = await sb.rpc("salon_report_dashboard", {
      p_tenant: tid,
      p_branch: branch || null,
      p_from: from || null,
      p_to: to || null,
    });
    return NextResponse.json(data ?? {});
  }

  if (type === "commission") {
    const { data } = await sb.rpc("salon_report_commission", {
      p_tenant: tid,
      p_branch: branch || null,
      p_from: from || null,
      p_to: to || null,
    });
    return NextResponse.json(data ?? []);
  }

  if (type === "daily") {
    const { data } = await sb.rpc("salon_report_daily_collection", {
      p_tenant: tid,
      p_branch: branch || null,
      p_from: from || null,
      p_to: to || null,
    });
    return NextResponse.json(data ?? []);
  }

  if (type === "clients") {
    const { data } = await sb.rpc("salon_report_clients", {
      p_tenant: tid,
      p_branch: branch || null,
      p_from: from || null,
      p_to: to || null,
    });
    return NextResponse.json(data ?? []);
  }

  return NextResponse.json({ error: "unknown report type" }, { status: 400 });
}
