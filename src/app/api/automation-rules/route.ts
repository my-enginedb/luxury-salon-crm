import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { data, error } = await sb
    .from("salon_automation_rules")
    .select("*, salon_message_templates!template_id(id, name, trigger_type, channel)")
    .eq("tenant_id", tid)
    .order("trigger_event")
    .order("priority");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  const { trigger_event, conditions, template_id, priority } = body as {
    trigger_event: string;
    conditions?: Record<string, unknown>;
    template_id: string;
    priority?: number;
  };

  if (!trigger_event || !template_id) {
    return NextResponse.json(
      { error: "trigger_event and template_id are required" },
      { status: 400 },
    );
  }

  const id = uid("rule");

  const { error } = await sb.from("salon_automation_rules").insert({
    id,
    tenant_id: tid,
    trigger_event,
    conditions: conditions || {},
    template_id,
    priority: priority || 0,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id }, { status: 201 });
}
