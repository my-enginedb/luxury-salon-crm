-- P0 billing fixes: correct GST rate, per-line tax, SAC codes,
-- server-side pricing, atomic invoice numbering

-- 1. SAC code per service category
ALTER TABLE salon_service_categories ADD COLUMN sac_code TEXT;

-- 2. GST rate per service (basis points: 500 = 5%, 1800 = 18%)
ALTER TABLE salon_services ADD COLUMN gst_rate_bps INTEGER NOT NULL DEFAULT 500;

-- 3. Per-line tax and service link on invoice items
ALTER TABLE salon_invoice_items
  ADD COLUMN service_id TEXT REFERENCES salon_services(id),
  ADD COLUMN gst_rate_bps INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN cgst INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN sgst INTEGER NOT NULL DEFAULT 0;

-- 4. Idempotency key on invoices (prevents double-click duplicates)
ALTER TABLE salon_invoices ADD COLUMN idempotency_key TEXT;
CREATE UNIQUE INDEX idx_salon_invoices_idempotency
  ON salon_invoices (tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 5. Atomic invoice counter table
CREATE TABLE salon_invoice_counters (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  firm_id TEXT NOT NULL REFERENCES salon_firms(id),
  fy TEXT NOT NULL,
  last_seq INTEGER NOT NULL DEFAULT 0,
  UNIQUE(tenant_id, firm_id, fy)
);

-- 6. RPC for atomic next-sequence
CREATE OR REPLACE FUNCTION salon_next_invoice_seq(
  p_tenant TEXT, p_firm TEXT, p_fy TEXT
)
RETURNS INTEGER
LANGUAGE sql
AS $$
  INSERT INTO salon_invoice_counters (id, tenant_id, firm_id, fy, last_seq)
  VALUES (p_firm || '_' || p_fy, p_tenant, p_firm, p_fy, 1)
  ON CONFLICT (tenant_id, firm_id, fy)
  DO UPDATE SET last_seq = salon_invoice_counters.last_seq + 1
  RETURNING last_seq;
$$;

-- 7. Seed SAC codes into existing categories
UPDATE salon_service_categories SET sac_code = '999721' WHERE id IN ('cat_hair', 'cat_grooming');
UPDATE salon_service_categories SET sac_code = '999722' WHERE id IN ('cat_skin', 'cat_nails');
UPDATE salon_service_categories SET sac_code = '999729' WHERE id IN ('cat_bridal', 'cat_spa');
