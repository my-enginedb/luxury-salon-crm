-- Migration: Expenses, Marketing (campaigns/packages/feedback), and Roster tables
-- Replaces localStorage usage in these three modules

-- ============================================================
-- EXPENSES
-- ============================================================
CREATE TABLE IF NOT EXISTS salon_expenses (
  id          TEXT PRIMARY KEY,
  tenant_id   TEXT NOT NULL REFERENCES salon_tenants(id),
  branch_id   TEXT REFERENCES salon_branches(id),
  date        DATE NOT NULL,
  category    TEXT NOT NULL,
  description TEXT NOT NULL,
  amount      INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_tenant_date ON salon_expenses(tenant_id, date);
CREATE INDEX idx_expenses_branch ON salon_expenses(tenant_id, branch_id);

-- ============================================================
-- MARKETING CAMPAIGNS
-- ============================================================
CREATE TABLE IF NOT EXISTS salon_campaigns (
  id          TEXT PRIMARY KEY,
  tenant_id   TEXT NOT NULL REFERENCES salon_tenants(id),
  branch_id   TEXT REFERENCES salon_branches(id),
  name        TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'SMS',
  target      TEXT NOT NULL DEFAULT 'All Clients',
  status      TEXT NOT NULL DEFAULT 'Draft',
  date        DATE NOT NULL,
  message     TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_campaigns_tenant ON salon_campaigns(tenant_id);

-- ============================================================
-- SERVICE PACKAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS salon_service_packages (
  id          TEXT PRIMARY KEY,
  tenant_id   TEXT NOT NULL REFERENCES salon_tenants(id),
  branch_id   TEXT REFERENCES salon_branches(id),
  name        TEXT NOT NULL,
  services    TEXT NOT NULL DEFAULT '',
  price       INTEGER NOT NULL DEFAULT 0,
  validity    TEXT NOT NULL DEFAULT '30 days',
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_packages_tenant ON salon_service_packages(tenant_id);

-- ============================================================
-- CLIENT FEEDBACK (use existing salon_feedback if present, else create)
-- ============================================================
CREATE TABLE IF NOT EXISTS salon_client_feedback (
  id          TEXT PRIMARY KEY,
  tenant_id   TEXT NOT NULL REFERENCES salon_tenants(id),
  branch_id   TEXT REFERENCES salon_branches(id),
  client_name TEXT NOT NULL,
  rating      SMALLINT NOT NULL DEFAULT 5,
  comment     TEXT DEFAULT '',
  date        DATE NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_client_feedback_tenant ON salon_client_feedback(tenant_id);

-- ============================================================
-- STAFF ROSTER
-- ============================================================
CREATE TABLE IF NOT EXISTS salon_roster (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id   TEXT NOT NULL REFERENCES salon_tenants(id),
  branch_id   TEXT REFERENCES salon_branches(id),
  staff_id    TEXT NOT NULL REFERENCES salon_staff(id),
  date        DATE NOT NULL,
  shift       TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, staff_id, date)
);

CREATE INDEX idx_roster_tenant_date ON salon_roster(tenant_id, date);
CREATE INDEX idx_roster_branch_week ON salon_roster(tenant_id, branch_id, date);
