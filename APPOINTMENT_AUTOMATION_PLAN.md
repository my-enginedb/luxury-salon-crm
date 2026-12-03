# Appointment Automation — Phase 1 Implementation Plan

**Date:** 2026-12-03  
**Branch:** `feat/popup-workspace`  
**Prerequisite:** Phase 0.5 complete (migration 5 applied, POS working)

---

## 1. What Already Exists (Reusable)

| Feature | Location | Quality |
|---------|----------|---------|
| Appointment CRUD + clash detection | `src/app/api/appointments/route.ts` | Good |
| Day-view calendar with stylist columns | `src/components/appointments/appointments-page.tsx` | Good |
| Status lifecycle (upcoming → checked_in → in_progress → completed) | appointment-detail-dialog.tsx | Good |
| Walk-in support (auto checked_in) | route.ts POST + new-appointment-dialog | Good |
| Invoice generation with GST | `src/app/api/invoices/route.ts` | Good |
| Split payments | `src/app/api/invoices/[id]/route.ts` | Good |
| Client master (26 records) | `salon_clients` table | Basic |
| Status config (color coding) | `salon_status_config` table (from migration 5) | Seeded |

**What does NOT exist (needed for Phase 1):**

| Gap | Impact |
|-----|--------|
| No messaging tables (templates, logs, scheduled) | Can't store or track any communication |
| No appointment events/audit trail | Can't trigger automations on status changes |
| No communication preferences on clients | Can't respect opt-in/opt-out |
| No appointment confirmation/cancellation tracking | Can't track customer responses |
| salon_appointments missing: `source`, `confirmed_at`, `confirmation_status`, `cancellation_reason`, `cancelled_by` | Can't track appointment lifecycle |
| salon_clients missing: `date_of_birth`, `preferred_stylist`, `communication_preference`, `whatsapp_opt_in`, `sms_opt_in`, `last_visit_date`, `total_visits`, `lifetime_spend` | Can't personalize or respect preferences |
| No settings UI for templates or automation rules | Receptionist can't configure anything |
| Manufacturing CRM's messaging tables use `org_id` (uuid) not `tenant_id` (text) | Cannot reuse — need salon-specific tables |

---

## 2. Database Changes (Migration 6)

### 2.1 New Tables

```
salon_message_templates
  id, tenant_id, name, trigger_type, channel (whatsapp|sms|email),
  subject, body_template, variables (jsonb), is_active, 
  send_delay_minutes, created_at, updated_at

salon_automation_rules
  id, tenant_id, trigger_event, conditions (jsonb),
  template_id (FK → salon_message_templates), is_active,
  priority, created_at, updated_at

salon_scheduled_messages
  id, tenant_id, appointment_id, client_id, template_id,
  channel, recipient, scheduled_at, sent_at, status (pending|sent|failed|cancelled),
  payload (jsonb), error_message, idempotency_key,
  created_at

salon_message_logs
  id, tenant_id, appointment_id, client_id,
  channel, direction (outbound|inbound), template_id,
  content_preview, status, external_id,
  sent_at, delivered_at, read_at, created_at

salon_appointment_events
  id, tenant_id, appointment_id, event_type,
  old_value (jsonb), new_value (jsonb), triggered_by,
  created_at

salon_communication_preferences
  id, tenant_id, client_id (FK UNIQUE → salon_clients),
  whatsapp_opt_in (default true), sms_opt_in (default true),
  email_opt_in (default true), preferred_channel,
  do_not_disturb_start, do_not_disturb_end,
  created_at, updated_at

salon_feedback
  id, tenant_id, appointment_id, client_id,
  rating (1-5), comment, source (sms|whatsapp|web|in_person),
  staff_id, created_at

salon_review_requests
  id, tenant_id, appointment_id, client_id,
  sent_at, clicked_at, review_url, platform (google|facebook),
  created_at
```

### 2.2 Column Additions (ALTER TABLE, no drops)

```sql
-- salon_appointments
ALTER TABLE salon_appointments ADD COLUMN source text DEFAULT 'manual';
  -- values: manual, online, whatsapp, phone, walk_in
ALTER TABLE salon_appointments ADD COLUMN confirmed_at timestamptz;
ALTER TABLE salon_appointments ADD COLUMN confirmation_status text DEFAULT 'pending';
  -- values: pending, confirmed, declined, no_response
ALTER TABLE salon_appointments ADD COLUMN cancellation_reason text;
ALTER TABLE salon_appointments ADD COLUMN cancelled_by text;
  -- values: client, staff, system

-- salon_clients
ALTER TABLE salon_clients ADD COLUMN date_of_birth date;
ALTER TABLE salon_clients ADD COLUMN preferred_stylist text;
  -- FK → salon_staff.id
ALTER TABLE salon_clients ADD COLUMN last_visit_date date;
ALTER TABLE salon_clients ADD COLUMN total_visits integer DEFAULT 0;
ALTER TABLE salon_clients ADD COLUMN lifetime_spend integer DEFAULT 0;
  -- paise, updated on invoice creation
```

### 2.3 What We Are NOT Doing (deferred)

- No `salon_waitlist` table (Phase 2)
- No `salon_deposits` table (Phase 2)
- No loyalty points system (Phase 3)
- No WhatsApp Business API integration (Phase 1 is log-only / simulated)
- No SMS DLT registration (Phase 1 is log-only)
- No drag-and-drop calendar (Phase 2)
- No week/staff/room views (Phase 2)

---

## 3. Architecture Decisions

### 3.1 "Log-Only" Messaging Pipeline

Phase 1 builds the **complete pipeline** but in **simulated mode**:

```
Event occurs (appointment created, status changed, payment collected)
  → salon_appointment_events row written
  → Automation rules evaluated (match trigger + conditions)
  → salon_scheduled_messages row created (status: pending)
  → "Dispatch" marks it sent + writes salon_message_logs
  → NO actual WhatsApp/SMS sent — just logged as "simulated"
```

**Why this approach:**
- Full pipeline is testable and debuggable before connecting real providers
- Templates and rules are configurable immediately
- When a WhatsApp Business API provider is connected later, only the dispatch step changes
- The receptionist sees what WOULD have been sent (message log in appointment detail)
- Zero risk of accidentally sending messages to real customers

### 3.2 Event-Driven Hooks (Not Background Jobs)

Phase 1 uses **synchronous event hooks** in the existing API routes, not a background job queue:

```
POST /api/appointments (create)
  → after insert succeeds, call processAppointmentEvent('created', appointment)

PATCH /api/appointments/[id] (status change)
  → after update succeeds, call processAppointmentEvent('status_changed', appointment)

POST /api/invoices (payment)
  → after invoice created, call processAppointmentEvent('payment_collected', appointment)
```

**Why not a job queue:**
- No additional infrastructure needed (no Redis, no cron, no external scheduler)
- For simulated messages, synchronous is fine — there's no slow HTTP call to a provider
- When real sending is added (Phase 2+), the event hook can push to a queue instead
- Keeps the codebase simple — one developer can follow the full flow

### 3.3 Server-Side Template Rendering

Templates use `{{variable}}` placeholders resolved server-side:

```
"Hi {{client_name}}, your appointment for {{services}} with {{stylist_name}} 
on {{date}} at {{time}} is confirmed. Reply YES to confirm or call us to reschedule."
```

Available variables per trigger type are stored in `salon_message_templates.variables` as a JSON array, so the Settings UI can show which placeholders are available when editing a template.

### 3.4 Appointment Side Panel (Replaces Modal)

The current `appointment-detail-dialog.tsx` modal will be replaced with a **slide-over side panel** with tabs:

```
┌─────────────────────────────────┐
│ [Details] [Payment] [Messages]  │
├─────────────────────────────────┤
│ Tab content here                │
│                                 │
│                                 │
│                                 │
│ [Action buttons at bottom]      │
└─────────────────────────────────┘
```

- **Details tab**: Current appointment info + status transitions + client info
- **Payment tab**: Current payment collection UI (from appointment-detail-dialog)
- **Messages tab**: Message log for this appointment (what was sent/would be sent, delivery status)

The panel slides in from the right, stays open while interacting with the calendar behind it. This matches the blueprint's requirement: "clicking any appointment card should open a side panel."

---

## 4. API Routes (New + Modified)

### 4.1 New Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/message-templates` | GET, POST | List/create templates |
| `/api/message-templates/[id]` | GET, PATCH, DELETE | Template CRUD |
| `/api/automation-rules` | GET, POST | List/create rules |
| `/api/automation-rules/[id]` | PATCH, DELETE | Rule CRUD |
| `/api/appointments/[id]/messages` | GET | Message log for an appointment |
| `/api/appointments/[id]/events` | GET | Event history for an appointment |
| `/api/communication-preferences/[clientId]` | GET, PATCH | Client opt-in/opt-out |

### 4.2 Modified Routes

| Route | Change |
|-------|--------|
| `POST /api/appointments` | Add event hook: `processAppointmentEvent('created', ...)` |
| `PATCH /api/appointments/[id]` | Add event hook: `processAppointmentEvent('status_changed', ...)` |
| `POST /api/invoices` | Add event hook: `processAppointmentEvent('payment_collected', ...)` |
| `GET /api/clients/[id]` | Include communication preferences + visit stats |

---

## 5. UI Components (New + Modified)

### 5.1 New Components

| Component | Purpose |
|-----------|---------|
| `AppointmentSidePanel` | Tabbed slide-over replacing the detail modal |
| `MessageLogTab` | Messages tab content (timeline of sent/pending messages) |
| `MessageTemplateEditor` | Settings → template CRUD with variable picker |
| `AutomationRulesConfig` | Settings → rule management (trigger → template mapping) |
| `CommunicationPreferences` | Client profile → opt-in/opt-out toggles |

### 5.2 Modified Components

| Component | Change |
|-----------|--------|
| `appointments-page.tsx` | Click appointment → open side panel instead of modal |
| `client-detail.tsx` / `client-detail-dialog.tsx` | Add DOB, preferred stylist, communication prefs, visit stats |
| `settings/page.tsx` | Add "Communication & Automation" section |

---

## 6. Default Seed Data

Migration 6 will seed default templates for `tenant_feruzan`:

| Trigger | Channel | Template |
|---------|---------|----------|
| `appointment_created` | whatsapp | Booking confirmation |
| `appointment_created` | sms | Booking confirmation (short) |
| `appointment_reminder_24h` | whatsapp | 24-hour reminder |
| `appointment_reminder_2h` | whatsapp | 2-hour reminder |
| `appointment_checked_in` | — | (no message, internal event only) |
| `payment_collected` | whatsapp | Payment receipt |
| `payment_collected` | sms | Payment receipt (short) |
| `service_completed` | whatsapp | Thank you + feedback request |
| `review_request` | whatsapp | Google Review request (sent 2h after completion) |

Default automation rules linking each trigger to its template, all `is_active: true`.

---

## 7. Implementation Sequence

All changes will be in reversible migrations. No existing data modified.

### Step 5 — Migration 6 + Event Engine
1. Write migration SQL (new tables + ALTER TABLEs)
2. **Ask for approval before applying to remote DB**
3. Build `src/lib/appointment-events.ts` — the event processing engine
4. Wire hooks into existing appointment + invoice routes
5. Seed default templates + automation rules

### Step 6 — Settings UI
1. Template editor page under Settings
2. Automation rules configuration
3. Communication preferences component (reusable in client profile)

### Step 7 — Appointment Side Panel
1. Build the tabbed side panel component
2. Details tab (port from existing modal)
3. Payment tab (port from existing modal)
4. Messages tab (new — shows message log)
5. Wire into appointments-page.tsx (click → panel instead of modal)

### Step 8 — Client Profile Enhancements
1. Add new fields to client detail (DOB, preferred stylist, visit stats)
2. Add communication preferences toggles
3. Auto-update `last_visit_date`, `total_visits`, `lifetime_spend` on invoice creation

### Step 9 — Verification
1. Create appointment → event logged → scheduled message created → message log entry
2. Change status → event logged → appropriate template matched
3. Collect payment → receipt "sent" → review request scheduled
4. Settings → edit template → change reflected in next message
5. Client opts out of WhatsApp → messages skip that channel

---

## 8. What Phase 1 Delivers

After Phase 1, the receptionist gets:

- **Automatic message log**: Every appointment shows what messages were/would be sent
- **Configurable templates**: Edit message text, timing, and channels in Settings
- **Automation rules**: Enable/disable specific triggers without code changes
- **Customer preferences**: Respect opt-in/opt-out per channel per client
- **Appointment side panel**: Quick access to details, payment, and messages without navigating away
- **Event audit trail**: Full history of what happened to each appointment
- **Richer client profiles**: DOB, preferred stylist, visit count, lifetime spend

**What it does NOT yet do:**
- Actually send WhatsApp or SMS messages (needs provider setup)
- Drag-and-drop rescheduling (Phase 2)
- Week/staff/room calendar views (Phase 2)
- Waitlist management (Phase 2)
- Deposit/advance collection (Phase 2)
- No-show analytics (Phase 2)
- Loyalty points (Phase 3)
- Smart scheduling / revenue predictions (Phase 3)

---

## 9. Data Safety Checklist

- [ ] No existing tables dropped
- [ ] No existing columns renamed or removed
- [ ] No existing records deleted or modified
- [ ] All new columns have safe defaults (nullable or DEFAULT value)
- [ ] Migration is reversible (every CREATE TABLE has implicit DROP IF EXISTS rollback)
- [ ] Historical invoices and GST calculations untouched
- [ ] Existing appointment workflow unchanged (new hooks are additive)
- [ ] Branch context (`?branch=branch_bcr`) preserved
- [ ] No secrets in client bundles
- [ ] Migration applied only after explicit approval

---

## 10. Estimated Scope

| Step | Files Changed/Created | Effort |
|------|----------------------|--------|
| Migration 6 | 1 SQL file | Small |
| Event engine | 1 new lib file + 3 route edits | Medium |
| Message API routes | 6 new route files | Medium |
| Settings UI | 3 new components | Medium |
| Side panel | 5 new/modified components | Large |
| Client enhancements | 2–3 modified components + 1 route edit | Medium |

**Total: ~20 files touched, ~2000–3000 lines of new code.**

No existing working functionality will break. Every new feature is additive.
