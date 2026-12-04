-- Migration: Staff-to-category junction table for skill-based staff filtering
-- Allows the booking dialog to show only staff qualified for a service's category.
-- Reversible: DROP TABLE salon_staff_categories;

CREATE TABLE IF NOT EXISTS salon_staff_categories (
  staff_id    TEXT NOT NULL REFERENCES salon_staff(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES salon_service_categories(id) ON DELETE CASCADE,
  tenant_id   TEXT NOT NULL REFERENCES salon_tenants(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (staff_id, category_id)
);

CREATE INDEX idx_staff_categories_tenant ON salon_staff_categories(tenant_id);
CREATE INDEX idx_staff_categories_category ON salon_staff_categories(category_id, tenant_id);

-- Seed: all current active service staff can perform all categories.
-- The salon can narrow this later via a staff-skills management screen.
INSERT INTO salon_staff_categories (staff_id, category_id, tenant_id)
SELECT s.id, c.id, s.tenant_id
FROM salon_staff s
CROSS JOIN salon_service_categories c
WHERE s.is_active = 1
  AND s.role NOT IN ('Receptionist', 'Accountant', 'Office Assistant', 'Driver')
ON CONFLICT DO NOTHING;
