import { NextRequest, NextResponse } from "next/server";
import { tenantId, uid } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ clientId: string }> },
) {
  const { clientId } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();

  const { data, error } = await sb
    .from("salon_communication_preferences")
    .select("*")
    .eq("tenant_id", tid)
    .eq("client_id", clientId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({
      client_id: clientId,
      whatsapp_opt_in: true,
      sms_opt_in: true,
      email_opt_in: true,
      preferred_channel: "whatsapp",
      do_not_disturb_start: null,
      do_not_disturb_end: null,
    });
  }

  return NextResponse.json(data);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ clientId: string }> },
) {
  const { clientId } = await params;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const sb = auth.sb;
  const tid = tenantId();
  const body = await req.json();

  const allowed = [
    "whatsapp_opt_in",
    "sms_opt_in",
    "email_opt_in",
    "preferred_channel",
    "do_not_disturb_start",
    "do_not_disturb_end",
  ];
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  const { data: existing } = await sb
    .from("salon_communication_preferences")
    .select("id")
    .eq("tenant_id", tid)
    .eq("client_id", clientId)
    .maybeSingle();

  if (existing) {
    const { error } = await sb
      .from("salon_communication_preferences")
      .update(updates)
      .eq("id", existing.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await sb.from("salon_communication_preferences").insert({
      id: uid("cpref"),
      tenant_id: tid,
      client_id: clientId,
      ...updates,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}
