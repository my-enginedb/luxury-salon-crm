-- Salon CRM schema (prefixed salon_ to coexist with myengine tables)

CREATE TABLE salon_tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_branches (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  address TEXT,
  phone TEXT
);

CREATE TABLE salon_firms (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  branch_id TEXT NOT NULL REFERENCES salon_branches(id),
  type TEXT NOT NULL DEFAULT 'service',
  gstin TEXT,
  is_gst_registered SMALLINT DEFAULT 0,
  invoice_prefix TEXT,
  address TEXT,
  state TEXT DEFAULT 'Maharashtra',
  state_code TEXT DEFAULT '27',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_staff (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  title TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
  role TEXT NOT NULL,
  designation TEXT,
  firm_id TEXT REFERENCES salon_firms(id),
  branch_id TEXT REFERENCES salon_branches(id),
  phone TEXT,
  email TEXT,
  color TEXT DEFAULT '#D4A574',
  is_active SMALLINT DEFAULT 1,
  commission_pct REAL DEFAULT 0,
  basic_salary INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_clients (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  gender TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, phone)
);

CREATE TABLE salon_service_categories (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  UNIQUE(tenant_id, name)
);

CREATE TABLE salon_services (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  duration INTEGER NOT NULL,
  price INTEGER NOT NULL,
  category_id TEXT NOT NULL REFERENCES salon_service_categories(id),
  is_active SMALLINT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_appointments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  client_id TEXT NOT NULL REFERENCES salon_clients(id),
  staff_id TEXT NOT NULL REFERENCES salon_staff(id),
  branch_id TEXT REFERENCES salon_branches(id),
  firm_id TEXT REFERENCES salon_firms(id),
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  duration INTEGER NOT NULL,
  status TEXT DEFAULT 'upcoming',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_appointment_services (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  appointment_id TEXT NOT NULL REFERENCES salon_appointments(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES salon_services(id),
  price INTEGER NOT NULL,
  discount INTEGER DEFAULT 0
);

CREATE TABLE salon_invoices (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  invoice_number TEXT NOT NULL,
  appointment_id TEXT REFERENCES salon_appointments(id),
  client_id TEXT NOT NULL REFERENCES salon_clients(id),
  firm_id TEXT NOT NULL REFERENCES salon_firms(id),
  branch_id TEXT NOT NULL REFERENCES salon_branches(id),
  subtotal INTEGER NOT NULL,
  discount INTEGER DEFAULT 0,
  tax_rate REAL DEFAULT 18,
  cgst INTEGER DEFAULT 0,
  sgst INTEGER DEFAULT 0,
  tax_amount INTEGER NOT NULL,
  total INTEGER NOT NULL,
  payment_method TEXT,
  payment_status TEXT DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, invoice_number),
  UNIQUE(tenant_id, appointment_id)
);

CREATE TABLE salon_invoice_items (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  invoice_id TEXT NOT NULL REFERENCES salon_invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  hsn_sac TEXT,
  quantity INTEGER DEFAULT 1,
  unit_price INTEGER NOT NULL,
  discount INTEGER DEFAULT 0,
  total INTEGER NOT NULL
);

CREATE TABLE salon_inventory (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  sku TEXT,
  category TEXT,
  quantity INTEGER DEFAULT 0,
  unit TEXT DEFAULT 'pcs',
  cost_price INTEGER DEFAULT 0,
  sell_price INTEGER DEFAULT 0,
  reorder_level INTEGER DEFAULT 5,
  branch_id TEXT REFERENCES salon_branches(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, sku)
);

CREATE TABLE salon_attendance (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  staff_id TEXT NOT NULL REFERENCES salon_staff(id),
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'present',
  check_in TEXT,
  check_out TEXT,
  notes TEXT,
  marked_by TEXT REFERENCES salon_staff(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(staff_id, date)
);

CREATE TABLE salon_leave_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  staff_id TEXT NOT NULL REFERENCES salon_staff(id),
  leave_type TEXT NOT NULL DEFAULT 'casual',
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  days INTEGER NOT NULL DEFAULT 1,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_by TEXT REFERENCES salon_staff(id),
  approved_by TEXT REFERENCES salon_staff(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_client_product_history (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  client_id TEXT NOT NULL REFERENCES salon_clients(id),
  appointment_id TEXT REFERENCES salon_appointments(id),
  product_name TEXT NOT NULL,
  brand TEXT,
  shade TEXT,
  quantity TEXT,
  notes TEXT,
  applied_by TEXT REFERENCES salon_staff(id),
  date TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_products (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  unit TEXT DEFAULT 'pcs',
  hsn_code TEXT,
  cost_price INTEGER DEFAULT 0,
  sell_price INTEGER DEFAULT 0,
  is_active SMALLINT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_product_service_map (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  product_id TEXT NOT NULL REFERENCES salon_products(id),
  service_id TEXT NOT NULL REFERENCES salon_services(id),
  qty_per_use REAL DEFAULT 1,
  notes TEXT,
  UNIQUE(product_id, service_id)
);

CREATE TABLE salon_suppliers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  gstin TEXT,
  is_active SMALLINT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_debtors (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'client',
  phone TEXT,
  email TEXT,
  outstanding INTEGER DEFAULT 0,
  notes TEXT,
  is_active SMALLINT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE salon_staff_weekly_off (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  staff_id TEXT NOT NULL REFERENCES salon_staff(id),
  day_of_week INTEGER NOT NULL CHECK(day_of_week BETWEEN 0 AND 6),
  UNIQUE(staff_id, day_of_week)
);

CREATE TABLE salon_cancel_codes (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  code TEXT NOT NULL,
  description TEXT,
  is_active SMALLINT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, code)
);

-- Indexes
CREATE INDEX idx_salon_appt_tenant_date ON salon_appointments(tenant_id, date);
CREATE INDEX idx_salon_appt_staff ON salon_appointments(staff_id);
CREATE INDEX idx_salon_appt_branch ON salon_appointments(tenant_id, branch_id);
CREATE INDEX idx_salon_appt_status ON salon_appointments(status);
CREATE INDEX idx_salon_staff_branch ON salon_staff(tenant_id, branch_id);
CREATE INDEX idx_salon_invoices_firm ON salon_invoices(tenant_id, firm_id);
CREATE INDEX idx_salon_attendance_sd ON salon_attendance(staff_id, date);
CREATE INDEX idx_salon_lr_staff ON salon_leave_requests(staff_id);
CREATE INDEX idx_salon_cph_client ON salon_client_product_history(client_id);
CREATE INDEX idx_salon_clients_phone ON salon_clients(tenant_id, phone);

-- Views for joined reads
CREATE OR REPLACE VIEW salon_appointments_full AS
SELECT a.*,
       c.name AS client_name, c.phone AS client_phone,
       s.name AS staff_name, s.color AS staff_color,
       CASE WHEN EXISTS (
         SELECT 1 FROM salon_invoices i
         WHERE i.appointment_id = a.id AND i.payment_status = 'paid'
       ) THEN 1 ELSE 0 END AS is_paid
FROM salon_appointments a
JOIN salon_clients c ON a.client_id = c.id
JOIN salon_staff s ON a.staff_id = s.id;

CREATE OR REPLACE VIEW salon_invoices_full AS
SELECT i.*,
       c.name AS client_name, c.phone AS client_phone,
       f.name AS firm_name, f.is_gst_registered, f.gstin, f.invoice_prefix,
       f.address AS firm_address, f.state AS firm_state, f.state_code AS firm_state_code,
       b.name AS branch_name
FROM salon_invoices i
JOIN salon_clients c ON c.id = i.client_id
JOIN salon_firms f ON f.id = i.firm_id
JOIN salon_branches b ON b.id = i.branch_id;

CREATE OR REPLACE VIEW salon_leave_requests_full AS
SELECT lr.*,
       s.name AS staff_name, s.role, s.branch_id AS staff_branch_id,
       a.name AS approved_by_name
FROM salon_leave_requests lr
JOIN salon_staff s ON lr.staff_id = s.id
LEFT JOIN salon_staff a ON lr.approved_by = a.id;
