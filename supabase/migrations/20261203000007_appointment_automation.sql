-- Phase 1: Appointment Automation — messaging pipeline, event tracking, communication preferences
-- All changes are additive: no drops, no renames, no data modifications.

-- ============================================================
-- 1. New columns on existing tables
-- ============================================================

-- salon_appointments: lifecycle tracking
ALTER TABLE salon_appointments ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';
ALTER TABLE salon_appointments ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
ALTER TABLE salon_appointments ADD COLUMN IF NOT EXISTS confirmation_status text DEFAULT 'pending';
ALTER TABLE salon_appointments ADD COLUMN IF NOT EXISTS cancellation_reason text;
ALTER TABLE salon_appointments ADD COLUMN IF NOT EXISTS cancelled_by text;

-- salon_clients: profile enrichment + visit stats
ALTER TABLE salon_clients ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE salon_clients ADD COLUMN IF NOT EXISTS preferred_stylist text REFERENCES salon_staff(id);
ALTER TABLE salon_clients ADD COLUMN IF NOT EXISTS last_visit_date date;
ALTER TABLE salon_clients ADD COLUMN IF NOT EXISTS total_visits integer DEFAULT 0;
ALTER TABLE salon_clients ADD COLUMN IF NOT EXISTS lifetime_spend integer DEFAULT 0;

-- ============================================================
-- 2. Message templates
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_message_templates (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  name text NOT NULL,
  trigger_type text NOT NULL,
  channel text NOT NULL DEFAULT 'whatsapp',
  subject text,
  body_template text NOT NULL,
  variables jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  send_delay_minutes integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_msg_tpl_tenant ON salon_message_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_msg_tpl_trigger ON salon_message_templates(tenant_id, trigger_type);

-- ============================================================
-- 3. Automation rules
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_automation_rules (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  trigger_event text NOT NULL,
  conditions jsonb DEFAULT '{}'::jsonb,
  template_id text NOT NULL REFERENCES salon_message_templates(id),
  is_active boolean DEFAULT true,
  priority integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auto_rules_tenant ON salon_automation_rules(tenant_id);
CREATE INDEX IF NOT EXISTS idx_auto_rules_trigger ON salon_automation_rules(tenant_id, trigger_event);

-- ============================================================
-- 4. Scheduled messages
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_scheduled_messages (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  appointment_id text REFERENCES salon_appointments(id),
  client_id text REFERENCES salon_clients(id),
  template_id text REFERENCES salon_message_templates(id),
  channel text NOT NULL,
  recipient text,
  scheduled_at timestamptz NOT NULL,
  sent_at timestamptz,
  status text NOT NULL DEFAULT 'pending',
  payload jsonb DEFAULT '{}'::jsonb,
  error_message text,
  idempotency_key text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sched_msg_tenant ON salon_scheduled_messages(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sched_msg_status ON salon_scheduled_messages(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_sched_msg_appt ON salon_scheduled_messages(appointment_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sched_msg_idempotency
  ON salon_scheduled_messages(tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- ============================================================
-- 5. Message logs
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_message_logs (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  appointment_id text REFERENCES salon_appointments(id),
  client_id text REFERENCES salon_clients(id),
  channel text NOT NULL,
  direction text NOT NULL DEFAULT 'outbound',
  template_id text REFERENCES salon_message_templates(id),
  content_preview text,
  status text NOT NULL DEFAULT 'simulated',
  external_id text,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_msg_log_tenant ON salon_message_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_msg_log_appt ON salon_message_logs(appointment_id);
CREATE INDEX IF NOT EXISTS idx_msg_log_client ON salon_message_logs(client_id);

-- ============================================================
-- 6. Appointment events (audit trail)
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_appointment_events (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  appointment_id text NOT NULL REFERENCES salon_appointments(id),
  event_type text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  triggered_by text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_appt_events_appt ON salon_appointment_events(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appt_events_tenant ON salon_appointment_events(tenant_id, event_type);

-- ============================================================
-- 7. Communication preferences
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_communication_preferences (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  client_id text NOT NULL REFERENCES salon_clients(id),
  whatsapp_opt_in boolean DEFAULT true,
  sms_opt_in boolean DEFAULT true,
  email_opt_in boolean DEFAULT true,
  preferred_channel text DEFAULT 'whatsapp',
  do_not_disturb_start time,
  do_not_disturb_end time,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(tenant_id, client_id)
);

CREATE INDEX IF NOT EXISTS idx_comm_pref_client ON salon_communication_preferences(client_id);

-- ============================================================
-- 8. Feedback
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_feedback (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  appointment_id text REFERENCES salon_appointments(id),
  client_id text REFERENCES salon_clients(id),
  rating integer CHECK (rating >= 1 AND rating <= 5),
  comment text,
  source text DEFAULT 'in_person',
  staff_id text REFERENCES salon_staff(id),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedback_tenant ON salon_feedback(tenant_id);
CREATE INDEX IF NOT EXISTS idx_feedback_appt ON salon_feedback(appointment_id);

-- ============================================================
-- 9. Review requests
-- ============================================================

CREATE TABLE IF NOT EXISTS salon_review_requests (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES salon_tenants(id),
  appointment_id text REFERENCES salon_appointments(id),
  client_id text REFERENCES salon_clients(id),
  sent_at timestamptz,
  clicked_at timestamptz,
  review_url text,
  platform text DEFAULT 'google',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_review_req_tenant ON salon_review_requests(tenant_id);

-- ============================================================
-- 10. Seed default message templates for tenant_feruzan
-- ============================================================

INSERT INTO salon_message_templates (id, tenant_id, name, trigger_type, channel, body_template, variables, send_delay_minutes)
VALUES
  ('tpl_confirm_wa', 'tenant_feruzan', 'Booking Confirmation (WhatsApp)', 'appointment_created', 'whatsapp',
   'Hi {{client_name}}, your appointment for {{services}} with {{stylist_name}} on {{date}} at {{time}} is confirmed. Reply YES to confirm or call us to reschedule.',
   '["client_name","services","stylist_name","date","time"]'::jsonb, 0),

  ('tpl_confirm_sms', 'tenant_feruzan', 'Booking Confirmation (SMS)', 'appointment_created', 'sms',
   'Feruzan: Appt confirmed — {{services}} on {{date}} at {{time}}. Call to reschedule.',
   '["services","date","time"]'::jsonb, 0),

  ('tpl_remind_24h', 'tenant_feruzan', '24-Hour Reminder', 'appointment_reminder_24h', 'whatsapp',
   'Hi {{client_name}}, reminder: your appointment at Feruzan is tomorrow ({{date}}) at {{time}} for {{services}}. See you soon!',
   '["client_name","date","time","services"]'::jsonb, 0),

  ('tpl_remind_2h', 'tenant_feruzan', '2-Hour Reminder', 'appointment_reminder_2h', 'whatsapp',
   'Hi {{client_name}}, your appointment at Feruzan is in 2 hours ({{time}}). We''re looking forward to seeing you!',
   '["client_name","time"]'::jsonb, 0),

  ('tpl_receipt_wa', 'tenant_feruzan', 'Payment Receipt (WhatsApp)', 'payment_collected', 'whatsapp',
   'Hi {{client_name}}, thank you! Your payment of {{amount}} for {{services}} has been received. Invoice #{{invoice_number}}.',
   '["client_name","amount","services","invoice_number"]'::jsonb, 0),

  ('tpl_receipt_sms', 'tenant_feruzan', 'Payment Receipt (SMS)', 'payment_collected', 'sms',
   'Feruzan: Payment of {{amount}} received. Invoice #{{invoice_number}}. Thank you!',
   '["amount","invoice_number"]'::jsonb, 0),

  ('tpl_thankyou', 'tenant_feruzan', 'Thank You + Feedback', 'service_completed', 'whatsapp',
   'Hi {{client_name}}, thank you for visiting Feruzan! We hope you loved your {{services}}. How would you rate your experience? (1-5)',
   '["client_name","services"]'::jsonb, 30),

  ('tpl_review', 'tenant_feruzan', 'Google Review Request', 'review_request', 'whatsapp',
   'Hi {{client_name}}, we''d love your feedback! Could you leave us a quick review? {{review_url}} Thank you!',
   '["client_name","review_url"]'::jsonb, 120)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 11. Seed default automation rules for tenant_feruzan
-- ============================================================

INSERT INTO salon_automation_rules (id, tenant_id, trigger_event, template_id, is_active, priority)
VALUES
  ('rule_confirm_wa', 'tenant_feruzan', 'appointment_created', 'tpl_confirm_wa', true, 10),
  ('rule_confirm_sms', 'tenant_feruzan', 'appointment_created', 'tpl_confirm_sms', true, 20),
  ('rule_remind_24h', 'tenant_feruzan', 'appointment_reminder_24h', 'tpl_remind_24h', true, 10),
  ('rule_remind_2h', 'tenant_feruzan', 'appointment_reminder_2h', 'tpl_remind_2h', true, 10),
  ('rule_receipt_wa', 'tenant_feruzan', 'payment_collected', 'tpl_receipt_wa', true, 10),
  ('rule_receipt_sms', 'tenant_feruzan', 'payment_collected', 'tpl_receipt_sms', true, 20),
  ('rule_thankyou', 'tenant_feruzan', 'service_completed', 'tpl_thankyou', true, 10),
  ('rule_review', 'tenant_feruzan', 'review_request', 'tpl_review', true, 10)
ON CONFLICT (id) DO NOTHING;
