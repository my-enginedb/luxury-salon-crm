import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { data, error } = await sb
    .from("salon_message_templates")
    .select("*")
    .eq("tenant_id", tid)
    .order("trigger_type")
    .order("channel");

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

  const { name, trigger_type, channel, subject, body_template, variables, send_delay_minutes } =
    body as {
      name: string;
      trigger_type: string;
      channel: string;
      subject?: string;
      body_template: string;
      variables?: string[];
      send_delay_minutes?: number;
    };

  if (!name || !trigger_type || !body_template) {
    return NextResponse.json(
      { error: "name, trigger_type, and body_template are required" },
      { status: 400 },
    );
  }

  const id = uid("tpl");

  const { error } = await sb.from("salon_message_templates").insert({
    id,
    tenant_id: tid,
    name,
    trigger_type,
    channel: channel || "whatsapp",
    subject: subject || null,
    body_template,
    variables: variables || [],
    send_delay_minutes: send_delay_minutes || 0,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id }, { status: 201 });
}
