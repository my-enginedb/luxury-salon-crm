-- Fix: salon_clients_list GROUP BY missing columns added by migration 7
-- The appointment_automation migration added advance_balance, date_of_birth,
-- preferred_stylist, last_visit_date, total_visits, lifetime_spend to salon_clients.
-- The GROUP BY in this function only listed the original columns, so f.* caused
-- a PostgreSQL error when any of the new columns were present.

CREATE OR REPLACE FUNCTION salon_clients_list(
  p_tenant TEXT,
  p_search TEXT DEFAULT NULL,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
) RETURNS JSONB LANGUAGE sql STABLE AS $$
  WITH filtered AS (
    SELECT c.*
    FROM salon_clients c
    WHERE c.tenant_id = p_tenant
      AND (p_search IS NULL OR c.name ILIKE '%' || p_search || '%' OR c.phone ILIKE '%' || p_search || '%')
  ),
  cnt AS (SELECT COUNT(*) AS total FROM filtered)
  SELECT jsonb_build_object(
    'total', (SELECT total FROM cnt),
    'clients', COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  )
  FROM (
    SELECT f.*,
           COUNT(a.id) AS visit_count,
           MAX(a.date) AS last_visit
    FROM filtered f
    LEFT JOIN salon_appointments a ON a.client_id = f.id AND a.status IN ('completed','in_progress')
    GROUP BY f.id, f.tenant_id, f.name, f.phone, f.email, f.gender, f.notes,
             f.created_at, f.updated_at,
             f.advance_balance, f.date_of_birth, f.preferred_stylist,
             f.last_visit_date, f.total_visits, f.lifetime_spend
    ORDER BY f.name
    LIMIT p_limit OFFSET p_offset
  ) r;
$$;
