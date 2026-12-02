import { getSupabase, tenantId, uid } from "@/lib/supabase";
import { formatPaise } from "@/lib/types";

type EventType =
  | "appointment_created"
  | "status_changed"
  | "payment_collected"
  | "service_completed"
  | "appointment_cancelled";

interface AppointmentContext {
  id: string;
  client_id: string;
  client_name?: string;
  client_phone?: string;
  staff_id?: string;
  staff_name?: string;
  date?: string;
  start_time?: string;
  services?: { name: string; price: number }[];
  branch_id?: string | null;
}

interface InvoiceContext {
  invoice_number?: string;
  total?: number;
}

interface EventPayload {
  appointment: AppointmentContext;
  invoice?: InvoiceContext;
  old_status?: string;
  new_status?: string;
}

export async function processAppointmentEvent(
  eventType: EventType,
  payload: EventPayload,
): Promise<void> {
  const sb = getSupabase();
  const tid = tenantId();

  try {
    await sb.from("salon_appointment_events").insert({
      id: uid("evt"),
      tenant_id: tid,
      appointment_id: payload.appointment.id,
      event_type: eventType,
      old_value: payload.old_status ? { status: payload.old_status } : null,
      new_value: payload.new_status
        ? { status: payload.new_status }
        : payload.invoice
          ? { invoice_number: payload.invoice.invoice_number }
          : null,
      triggered_by: "system",
    });

    const { data: rules } = await sb
      .from("salon_automation_rules")
      .select("*, salon_message_templates!template_id(*)")
      .eq("tenant_id", tid)
      .eq("trigger_event", eventType)
      .eq("is_active", true)
      .order("priority");

    if (!rules || rules.length === 0) return;

    const { data: prefs } = await sb
      .from("salon_communication_preferences")
      .select("*")
      .eq("tenant_id", tid)
      .eq("client_id", payload.appointment.client_id)
      .maybeSingle();

    for (const rule of rules) {
      const template = rule.salon_message_templates as Record<string, unknown>;
      if (!template || !(template.is_active as boolean)) continue;

      const channel = template.channel as string;

      if (prefs) {
        if (channel === "whatsapp" && !prefs.whatsapp_opt_in) continue;
        if (channel === "sms" && !prefs.sms_opt_in) continue;
        if (channel === "email" && !prefs.email_opt_in) continue;
      }

      const variables = buildVariables(payload);
      const renderedBody = renderTemplate(
        template.body_template as string,
        variables,
      );

      const delayMinutes = (template.send_delay_minutes as number) || 0;
      const scheduledAt = new Date(
        Date.now() + delayMinutes * 60 * 1000,
      ).toISOString();

      const idempotencyKey = `${payload.appointment.id}_${eventType}_${template.id}`;

      const { data: existing } = await sb
        .from("salon_scheduled_messages")
        .select("id")
        .eq("tenant_id", tid)
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();

      if (existing) continue;

      const msgId = uid("msg");
      await sb.from("salon_scheduled_messages").insert({
        id: msgId,
        tenant_id: tid,
        appointment_id: payload.appointment.id,
        client_id: payload.appointment.client_id,
        template_id: template.id as string,
        channel,
        recipient: payload.appointment.client_phone || null,
        scheduled_at: scheduledAt,
        sent_at: scheduledAt,
        status: "simulated",
        payload: variables,
        idempotency_key: idempotencyKey,
      });

      await sb.from("salon_message_logs").insert({
        id: uid("log"),
        tenant_id: tid,
        appointment_id: payload.appointment.id,
        client_id: payload.appointment.client_id,
        channel,
        direction: "outbound",
        template_id: template.id as string,
        content_preview:
          renderedBody.length > 200
            ? renderedBody.slice(0, 200) + "..."
            : renderedBody,
        status: "simulated",
        sent_at: scheduledAt,
      });
    }
  } catch {
    // Event processing is non-blocking — log failures don't break the main flow
  }
}

function buildVariables(
  payload: EventPayload,
): Record<string, string> {
  const appt = payload.appointment;
  const serviceNames = (appt.services || []).map((s) => s.name).join(", ");

  const vars: Record<string, string> = {
    client_name: appt.client_name || "Customer",
    services: serviceNames || "your service",
    stylist_name: appt.staff_name || "your stylist",
    date: appt.date || "",
    time: appt.start_time || "",
  };

  if (payload.invoice) {
    vars.amount = payload.invoice.total
      ? formatPaise(payload.invoice.total)
      : "";
    vars.invoice_number = payload.invoice.invoice_number || "";
  }

  vars.review_url = "https://g.page/feruzan/review";

  return vars;
}

function renderTemplate(
  template: string,
  variables: Record<string, string>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    return variables[key] ?? `{{${key}}}`;
  });
}
