import { NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const [branchRes, firmRes] = await Promise.all([
    sb.from("salon_branches").select("*").eq("tenant_id", tid).order("name"),
    sb.from("salon_firms").select("*").eq("tenant_id", tid).order("name"),
  ]);

  return NextResponse.json({
    branches: branchRes.data ?? [],
    firms: firmRes.data ?? [],
  });
}
