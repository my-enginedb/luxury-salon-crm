import { connection, NextRequest, NextResponse } from "next/server";
import { getSupabase, tenantId } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  // Live data: never prerender this route at build time.
  await connection();
  const sb = getSupabase();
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
