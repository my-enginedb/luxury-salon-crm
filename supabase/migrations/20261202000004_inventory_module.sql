-- Inventory module: link inventory rows to products, add stock movements

-- salon_inventory already has name/sku/cost_price/sell_price that duplicate salon_products.
-- Add product_id FK so each stock row points to a product. Keep existing columns
-- because salon_inventory also serves as the branch-level stock ledger.
ALTER TABLE salon_inventory
  ADD COLUMN IF NOT EXISTS product_id TEXT REFERENCES salon_products(id);

-- Stock movement ledger for audit trail
CREATE TABLE IF NOT EXISTS salon_stock_movements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  inventory_id TEXT NOT NULL REFERENCES salon_inventory(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase','usage','adjustment','return','damaged','transfer')),
  quantity INTEGER NOT NULL,  -- positive = add, negative = subtract
  reason TEXT,
  reference_id TEXT,          -- optional: invoice_id, appointment_id, PO id
  staff_id TEXT REFERENCES salon_staff(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Product categories table for structured categorization
CREATE TABLE IF NOT EXISTS salon_product_categories (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES salon_tenants(id),
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  UNIQUE(tenant_id, name)
);

-- Seed product categories for Feruzan
INSERT INTO salon_product_categories (id, tenant_id, name, sort_order) VALUES
  ('pcat_hair', 'tenant_feruzan', 'Hair Care', 1),
  ('pcat_skin', 'tenant_feruzan', 'Skin Care', 2),
  ('pcat_color', 'tenant_feruzan', 'Hair Color', 3),
  ('pcat_styling', 'tenant_feruzan', 'Styling', 4),
  ('pcat_tools', 'tenant_feruzan', 'Tools & Accessories', 5),
  ('pcat_consumables', 'tenant_feruzan', 'Consumables', 6)
ON CONFLICT DO NOTHING;

-- Seed sample products
INSERT INTO salon_products (id, tenant_id, name, brand, category, unit, hsn_code, cost_price, sell_price) VALUES
  ('prod_shampoo_lor', 'tenant_feruzan', 'Professional Shampoo 1L', 'L''Oreal', 'Hair Care', 'bottle', '3305', 45000, 85000),
  ('prod_conditioner_lor', 'tenant_feruzan', 'Professional Conditioner 1L', 'L''Oreal', 'Hair Care', 'bottle', '3305', 50000, 90000),
  ('prod_hair_color', 'tenant_feruzan', 'Hair Color Tube 60g', 'L''Oreal', 'Hair Color', 'tube', '3305', 25000, 55000),
  ('prod_developer', 'tenant_feruzan', 'Oxidant Developer 1L', 'L''Oreal', 'Hair Color', 'bottle', '3305', 20000, 40000),
  ('prod_serum', 'tenant_feruzan', 'Hair Serum 100ml', 'Schwarzkopf', 'Hair Care', 'bottle', '3305', 35000, 65000),
  ('prod_wax', 'tenant_feruzan', 'Hair Wax 75g', 'Gatsby', 'Styling', 'jar', '3305', 15000, 30000),
  ('prod_gel', 'tenant_feruzan', 'Hair Gel 250ml', 'Set Wet', 'Styling', 'bottle', '3305', 10000, 22000),
  ('prod_face_wash', 'tenant_feruzan', 'Face Wash 150ml', 'Cetaphil', 'Skin Care', 'tube', '3304', 30000, 55000),
  ('prod_moisturizer', 'tenant_feruzan', 'Moisturizer 200ml', 'Nivea', 'Skin Care', 'bottle', '3304', 20000, 40000),
  ('prod_sunscreen', 'tenant_feruzan', 'Sunscreen SPF50 100ml', 'La Shield', 'Skin Care', 'tube', '3304', 25000, 50000),
  ('prod_wax_strips', 'tenant_feruzan', 'Wax Strips (pack of 100)', 'Rica', 'Consumables', 'pack', '3307', 80000, 0),
  ('prod_cotton', 'tenant_feruzan', 'Cotton Rolls (500g)', 'Generic', 'Consumables', 'roll', '5601', 8000, 0),
  ('prod_gloves', 'tenant_feruzan', 'Disposable Gloves (box 100)', 'Generic', 'Consumables', 'box', '4015', 15000, 0),
  ('prod_cape', 'tenant_feruzan', 'Salon Cape (reusable)', 'Generic', 'Tools & Accessories', 'pcs', '6307', 25000, 0),
  ('prod_towel', 'tenant_feruzan', 'Salon Towel', 'Generic', 'Tools & Accessories', 'pcs', '6302', 10000, 0)
ON CONFLICT DO NOTHING;

-- Seed inventory (stock at Boat Club Road branch)
INSERT INTO salon_inventory (id, tenant_id, name, sku, category, quantity, unit, cost_price, sell_price, reorder_level, branch_id, product_id) VALUES
  ('inv_001', 'tenant_feruzan', 'Professional Shampoo 1L', 'SHAM-LOR-1L', 'Hair Care', 12, 'bottle', 45000, 85000, 5, 'branch_bcr', 'prod_shampoo_lor'),
  ('inv_002', 'tenant_feruzan', 'Professional Conditioner 1L', 'COND-LOR-1L', 'Hair Care', 8, 'bottle', 50000, 90000, 5, 'branch_bcr', 'prod_conditioner_lor'),
  ('inv_003', 'tenant_feruzan', 'Hair Color Tube 60g', 'COLOR-LOR-60', 'Hair Color', 25, 'tube', 25000, 55000, 10, 'branch_bcr', 'prod_hair_color'),
  ('inv_004', 'tenant_feruzan', 'Oxidant Developer 1L', 'DEV-LOR-1L', 'Hair Color', 6, 'bottle', 20000, 40000, 3, 'branch_bcr', 'prod_developer'),
  ('inv_005', 'tenant_feruzan', 'Hair Serum 100ml', 'SER-SK-100', 'Hair Care', 15, 'bottle', 35000, 65000, 5, 'branch_bcr', 'prod_serum'),
  ('inv_006', 'tenant_feruzan', 'Hair Wax 75g', 'WAX-GAT-75', 'Styling', 10, 'jar', 15000, 30000, 5, 'branch_bcr', 'prod_wax'),
  ('inv_007', 'tenant_feruzan', 'Hair Gel 250ml', 'GEL-SW-250', 'Styling', 8, 'bottle', 10000, 22000, 5, 'branch_bcr', 'prod_gel'),
  ('inv_008', 'tenant_feruzan', 'Face Wash 150ml', 'FW-CET-150', 'Skin Care', 6, 'tube', 30000, 55000, 3, 'branch_bcr', 'prod_face_wash'),
  ('inv_009', 'tenant_feruzan', 'Moisturizer 200ml', 'MOIST-NIV-200', 'Skin Care', 10, 'bottle', 20000, 40000, 5, 'branch_bcr', 'prod_moisturizer'),
  ('inv_010', 'tenant_feruzan', 'Sunscreen SPF50 100ml', 'SUN-LS-100', 'Skin Care', 7, 'tube', 25000, 50000, 3, 'branch_bcr', 'prod_sunscreen'),
  ('inv_011', 'tenant_feruzan', 'Wax Strips (pack of 100)', 'WAX-RICA-100', 'Consumables', 3, 'pack', 80000, 0, 5, 'branch_bcr', 'prod_wax_strips'),
  ('inv_012', 'tenant_feruzan', 'Cotton Rolls (500g)', 'COT-GEN-500', 'Consumables', 4, 'roll', 8000, 0, 5, 'branch_bcr', 'prod_cotton'),
  ('inv_013', 'tenant_feruzan', 'Disposable Gloves (box 100)', 'GLV-GEN-100', 'Consumables', 2, 'box', 15000, 0, 5, 'branch_bcr', 'prod_gloves'),
  ('inv_014', 'tenant_feruzan', 'Salon Cape (reusable)', 'CAPE-GEN', 'Tools & Accessories', 10, 'pcs', 25000, 0, 3, 'branch_bcr', 'prod_cape'),
  ('inv_015', 'tenant_feruzan', 'Salon Towel', 'TWL-GEN', 'Tools & Accessories', 20, 'pcs', 10000, 0, 5, 'branch_bcr', 'prod_towel')
ON CONFLICT DO NOTHING;

-- Seed some inventory for Kalyani Nagar branch too
INSERT INTO salon_inventory (id, tenant_id, name, sku, category, quantity, unit, cost_price, sell_price, reorder_level, branch_id, product_id) VALUES
  ('inv_101', 'tenant_feruzan', 'Professional Shampoo 1L', 'SHAM-LOR-1L', 'Hair Care', 8, 'bottle', 45000, 85000, 5, 'branch_kn', 'prod_shampoo_lor'),
  ('inv_102', 'tenant_feruzan', 'Professional Conditioner 1L', 'COND-LOR-1L', 'Hair Care', 5, 'bottle', 50000, 90000, 5, 'branch_kn', 'prod_conditioner_lor'),
  ('inv_103', 'tenant_feruzan', 'Hair Color Tube 60g', 'COLOR-LOR-60', 'Hair Color', 15, 'tube', 25000, 55000, 10, 'branch_kn', 'prod_hair_color'),
  ('inv_104', 'tenant_feruzan', 'Wax Strips (pack of 100)', 'WAX-RICA-100', 'Consumables', 2, 'pack', 80000, 0, 5, 'branch_kn', 'prod_wax_strips'),
  ('inv_105', 'tenant_feruzan', 'Cotton Rolls (500g)', 'COT-GEN-500', 'Consumables', 3, 'roll', 8000, 0, 5, 'branch_kn', 'prod_cotton'),
  ('inv_106', 'tenant_feruzan', 'Disposable Gloves (box 100)', 'GLV-GEN-100', 'Consumables', 1, 'box', 15000, 0, 5, 'branch_kn', 'prod_gloves')
ON CONFLICT DO NOTHING;
