-- Migration: Split payments, walk-ins, booking groups, customer ledger,
-- per-line discounts, multi-stylist invoices, invoice corrections
-- Priority: Demo billing rework (2-3 day window)

------------------------------------------------------------------------
-- 1. SPLIT PAYMENTS — child table for multiple payment methods per invoice
------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salon_payments (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES salon_tenants(id),
  invoice_id    TEXT NOT NULL REFERENCES salon_invoices(id) ON DELETE CASCADE,
  method        TEXT NOT NULL CHECK (method IN ('cash','card','upi','cheque','gift_voucher','advance')),
  amount        INTEGER NOT NULL CHECK (amount > 0),  -- paise
  reference     TEXT,          -- txn ref, cheque no, voucher code
  received_by   TEXT REFERENCES salon_staff(id),
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_payments_invoice ON salon_payments(invoice_id);
CREATE INDEX idx_payments_tenant  ON salon_payments(tenant_id);

------------------------------------------------------------------------
-- 2. WALK-IN FLAG on appointments
------------------------------------------------------------------------
ALTER TABLE salon_appointments
  ADD COLUMN IF NOT EXISTS is_walkin SMALLINT DEFAULT 0;

------------------------------------------------------------------------
-- 3. BOOKING GROUPS — link multiple appointments in one client visit
------------------------------------------------------------------------
ALTER TABLE salon_appointments
  ADD COLUMN IF NOT EXISTS group_id TEXT;

CREATE INDEX idx_appointments_group ON salon_appointments(group_id)
  WHERE group_id IS NOT NULL;

------------------------------------------------------------------------
-- 4. PER-LINE DISCOUNT TYPE on appointment_services and invoice_items
------------------------------------------------------------------------
ALTER TABLE salon_appointment_services
  ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'fixed'
    CHECK (discount_type IN ('fixed','pct'));

ALTER TABLE salon_invoice_items
  ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'fixed'
    CHECK (discount_type IN ('fixed','pct'));

------------------------------------------------------------------------
-- 5. MULTI-STYLIST CONSOLIDATED INVOICES
--    Remove the 1:1 unique constraint on salon_invoices(tenant_id, appointment_id).
--    Replace with a junction table salon_invoice_appointments.
------------------------------------------------------------------------

-- Drop the unique constraint (it was created as a named unique in migration 0)
DO $$
BEGIN
  -- Try to drop the constraint by common naming patterns
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'salon_invoices'
      AND constraint_type = 'UNIQUE'
      AND constraint_name LIKE '%appointment_id%'
  ) THEN
    EXECUTE (
      SELECT 'ALTER TABLE salon_invoices DROP CONSTRAINT ' || constraint_name
      FROM information_schema.table_constraints
      WHERE table_name = 'salon_invoices'
        AND constraint_type = 'UNIQUE'
        AND constraint_name LIKE '%appointment_id%'
      LIMIT 1
    );
  END IF;
END$$;

-- Also drop any unique index that might enforce the same thing
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'salon_invoices'
      AND indexdef LIKE '%appointment_id%'
      AND indexdef LIKE '%UNIQUE%'
  ) THEN
    EXECUTE (
      SELECT 'DROP INDEX IF EXISTS ' || indexname
      FROM pg_indexes
      WHERE tablename = 'salon_invoices'
        AND indexdef LIKE '%appointment_id%'
        AND indexdef LIKE '%UNIQUE%'
      LIMIT 1
    );
  END IF;
END$$;

-- Junction table for many-to-many invoice <-> appointments
CREATE TABLE IF NOT EXISTS salon_invoice_appointments (
  id              TEXT PRIMARY KEY,
  tenant_id       TEXT NOT NULL REFERENCES salon_tenants(id),
  invoice_id      TEXT NOT NULL REFERENCES salon_invoices(id) ON DELETE CASCADE,
  appointment_id  TEXT NOT NULL REFERENCES salon_appointments(id),
  UNIQUE(invoice_id, appointment_id)
);

------------------------------------------------------------------------
-- 6. CUSTOMER LEDGER — advances, deposits, payments, allocations
------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salon_customer_ledger (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES salon_tenants(id),
  client_id     TEXT NOT NULL REFERENCES salon_clients(id),
  firm_id       TEXT REFERENCES salon_firms(id),
  branch_id     TEXT REFERENCES salon_branches(id),
  entry_type    TEXT NOT NULL CHECK (entry_type IN (
    'advance_in',      -- client pays advance
    'advance_used',    -- advance applied to invoice
    'invoice_raised',  -- amount billed
    'payment',         -- payment received against invoice
    'refund',          -- money returned
    'adjustment'       -- manual correction
  )),
  amount        INTEGER NOT NULL,  -- paise, positive = client owes more / paid in
  balance_after INTEGER NOT NULL,  -- running balance in paise (positive = credit with salon)
  invoice_id    TEXT REFERENCES salon_invoices(id),
  payment_id    TEXT REFERENCES salon_payments(id),
  reference     TEXT,
  notes         TEXT,
  created_by    TEXT REFERENCES salon_staff(id),
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_ledger_client ON salon_customer_ledger(client_id);
CREATE INDEX idx_ledger_tenant ON salon_customer_ledger(tenant_id);

-- Add advance_balance to clients for quick lookup
ALTER TABLE salon_clients
  ADD COLUMN IF NOT EXISTS advance_balance INTEGER DEFAULT 0;  -- paise

------------------------------------------------------------------------
-- 7. INVOICE CORRECTIONS — audit trail for bill edits
------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salon_invoice_corrections (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES salon_tenants(id),
  invoice_id    TEXT NOT NULL REFERENCES salon_invoices(id),
  field_name    TEXT NOT NULL,
  old_value     TEXT,
  new_value     TEXT,
  reason        TEXT NOT NULL,
  corrected_by  TEXT REFERENCES salon_staff(id),
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_corrections_invoice ON salon_invoice_corrections(invoice_id);

------------------------------------------------------------------------
-- 8. GIFT VOUCHERS (table skeleton for demo, full logic later)
------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salon_gift_vouchers (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES salon_tenants(id),
  code          TEXT NOT NULL,
  amount        INTEGER NOT NULL,     -- paise, face value
  balance       INTEGER NOT NULL,     -- paise, remaining
  firm_id       TEXT REFERENCES salon_firms(id),
  branch_id     TEXT REFERENCES salon_branches(id),
  issued_to     TEXT REFERENCES salon_clients(id),
  issued_by     TEXT REFERENCES salon_staff(id),
  valid_from    DATE DEFAULT CURRENT_DATE,
  valid_until   DATE,
  is_active     SMALLINT DEFAULT 1,
  created_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, code)
);

------------------------------------------------------------------------
-- 9. STATUS COLORS CONFIG — per-tenant customizable status colors
------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salon_status_config (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES salon_tenants(id),
  status_key    TEXT NOT NULL,  -- e.g. 'upcoming', 'checked_in', etc.
  label         TEXT NOT NULL,
  bg_color      TEXT NOT NULL,
  border_color  TEXT NOT NULL,
  sort_order    INTEGER DEFAULT 0,
  UNIQUE(tenant_id, status_key)
);

-- Seed default status config for the existing tenant
INSERT INTO salon_status_config (id, tenant_id, status_key, label, bg_color, border_color, sort_order)
VALUES
  ('sc_01', 'tenant_feruzan', 'upcoming',    'Upcoming',    'bg-amber-50',  'border-l-amber-400',  1),
  ('sc_02', 'tenant_feruzan', 'checked_in',  'Checked In',  'bg-blue-50',   'border-l-blue-500',   2),
  ('sc_03', 'tenant_feruzan', 'in_progress', 'In Service',  'bg-violet-50', 'border-l-violet-500', 3),
  ('sc_04', 'tenant_feruzan', 'completed',   'Completed',   'bg-green-50',  'border-l-green-500',  4),
  ('sc_05', 'tenant_feruzan', 'no_show',     'No Show',     'bg-red-50',    'border-l-red-400',    5),
  ('sc_06', 'tenant_feruzan', 'cancelled',   'Cancelled',   'bg-gray-50',   'border-l-gray-400',   6)
ON CONFLICT (tenant_id, status_key) DO NOTHING;

------------------------------------------------------------------------
-- 10. INVOICE NUMBER FORMAT UPDATE
--     Change FY format to short slash notation: seq/FYFY (e.g. 1/2627)
--     This is handled in the API layer, not SQL. But update the counter
--     to also track the branch for branch-specific sequences.
------------------------------------------------------------------------
ALTER TABLE salon_invoice_counters
  ADD COLUMN IF NOT EXISTS branch_id TEXT REFERENCES salon_branches(id);

------------------------------------------------------------------------
-- 11. OUTSTANDING / PAID AMOUNT tracking on invoices
------------------------------------------------------------------------
ALTER TABLE salon_invoices
  ADD COLUMN IF NOT EXISTS amount_paid    INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS amount_due     INTEGER;

-- Set amount_due = total for existing invoices that are pending
UPDATE salon_invoices
  SET amount_due = total, amount_paid = 0
  WHERE payment_status = 'pending' AND amount_due IS NULL;

-- Set amount_paid = total, amount_due = 0 for already-paid invoices
UPDATE salon_invoices
  SET amount_paid = total, amount_due = 0
  WHERE payment_status = 'paid' AND amount_paid = 0;
