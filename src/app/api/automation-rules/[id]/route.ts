import { NextRequest, NextResponse } from "next/server";
import { tenantId } from "@/lib/supabase";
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

  const allowed = ["trigger_event", "conditions", "template_id", "is_active", "priority"];
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  const { error } = await sb
    .from("salon_automation_rules")
    .update(updates)
    .eq("id", id)
    .eq("tenant_id", tid);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { error } = await sb
    .from("salon_automation_rules")
    .delete()
    .eq("id", id)
    .eq("tenant_id", tid);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
