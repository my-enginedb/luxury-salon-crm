-- RPC functions for aggregation queries the PostgREST client cannot express

CREATE OR REPLACE FUNCTION salon_appointment_stats(
  p_tenant TEXT, p_date TEXT, p_branch TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'total',     COUNT(*),
    'completed', COUNT(*) FILTER (WHERE status = 'completed'),
    'checked_in',COUNT(*) FILTER (WHERE status = 'checked_in'),
    'in_service',COUNT(*) FILTER (WHERE status = 'in_progress'),
    'upcoming',  COUNT(*) FILTER (WHERE status = 'upcoming'),
    'no_show',   COUNT(*) FILTER (WHERE status = 'no_show')
  )
  FROM salon_appointments
  WHERE tenant_id = p_tenant
    AND date = p_date
    AND (p_branch IS NULL OR branch_id = p_branch);
$$;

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
    GROUP BY f.id, f.tenant_id, f.name, f.phone, f.email, f.gender, f.notes, f.created_at, f.updated_at
    ORDER BY f.name
    LIMIT p_limit OFFSET p_offset
  ) r;
$$;

CREATE OR REPLACE FUNCTION salon_report_dashboard(
  p_tenant TEXT,
  p_branch TEXT DEFAULT NULL,
  p_from TEXT DEFAULT NULL,
  p_to TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql STABLE AS $$
DECLARE
  result JSONB;
  v_revenue JSONB;
  v_by_firm JSONB;
  v_top_svc JSONB;
  v_staff_perf JSONB;
  v_daily JSONB;
  v_payment JSONB;
  v_appt_stats JSONB;
BEGIN
  -- Revenue summary
  SELECT jsonb_build_object(
    'invoice_count', COUNT(*),
    'total_subtotal', COALESCE(SUM(subtotal), 0),
    'total_discount', COALESCE(SUM(discount), 0),
    'total_tax', COALESCE(SUM(tax_amount), 0),
    'total_revenue', COALESCE(SUM(total), 0),
    'total_cgst', COALESCE(SUM(cgst), 0),
    'total_sgst', COALESCE(SUM(sgst), 0)
  ) INTO v_revenue
  FROM salon_invoices
  WHERE tenant_id = p_tenant AND payment_status = 'paid'
    AND (p_branch IS NULL OR branch_id = p_branch)
    AND (p_from IS NULL OR created_at::date >= p_from::date)
    AND (p_to IS NULL OR created_at::date <= p_to::date);

  -- Revenue by firm
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO v_by_firm
  FROM (
    SELECT f.name AS firm_name, f.is_gst_registered,
           COUNT(*) AS invoice_count, COALESCE(SUM(i.total), 0) AS total
    FROM salon_invoices i JOIN salon_firms f ON f.id = i.firm_id
    WHERE i.tenant_id = p_tenant AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    GROUP BY f.id ORDER BY total DESC
  ) r;

  -- Top services
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO v_top_svc
  FROM (
    SELECT ii.description AS service_name, COUNT(*) AS times_sold,
           COALESCE(SUM(ii.total), 0) AS total_revenue
    FROM salon_invoice_items ii JOIN salon_invoices i ON i.id = ii.invoice_id
    WHERE i.tenant_id = p_tenant AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    GROUP BY ii.description ORDER BY total_revenue DESC LIMIT 10
  ) r;

  -- Staff performance
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO v_staff_perf
  FROM (
    SELECT s.name AS staff_name, s.color,
           COUNT(DISTINCT a.id) AS appointments_completed,
           COALESCE(SUM(i.total), 0) AS revenue_generated
    FROM salon_appointments a
    JOIN salon_invoices i ON i.appointment_id = a.id
    JOIN salon_staff s ON s.id = a.staff_id
    WHERE a.tenant_id = p_tenant AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    GROUP BY s.id ORDER BY revenue_generated DESC
  ) r;

  -- Daily revenue (last 30)
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO v_daily
  FROM (
    SELECT i.created_at::date AS day, COALESCE(SUM(i.total), 0) AS total
    FROM salon_invoices i
    WHERE i.tenant_id = p_tenant AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    GROUP BY i.created_at::date ORDER BY day DESC LIMIT 30
  ) r;

  -- Payment breakdown
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO v_payment
  FROM (
    SELECT i.payment_method, COUNT(*) AS count, COALESCE(SUM(i.total), 0) AS total
    FROM salon_invoices i
    WHERE i.tenant_id = p_tenant AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    GROUP BY i.payment_method
  ) r;

  -- Appointment stats
  SELECT jsonb_build_object(
    'total', COUNT(*),
    'completed', COUNT(*) FILTER (WHERE status = 'completed'),
    'cancelled', COUNT(*) FILTER (WHERE status = 'cancelled'),
    'upcoming', COUNT(*) FILTER (WHERE status = 'upcoming'),
    'in_progress', COUNT(*) FILTER (WHERE status = 'in_progress')
  ) INTO v_appt_stats
  FROM salon_appointments
  WHERE tenant_id = p_tenant
    AND (p_branch IS NULL OR branch_id = p_branch);

  RETURN jsonb_build_object(
    'revenue', v_revenue,
    'revenueByFirm', v_by_firm,
    'topServices', v_top_svc,
    'staffPerformance', v_staff_perf,
    'dailyRevenue', v_daily,
    'paymentBreakdown', v_payment,
    'appointmentStats', v_appt_stats
  );
END;
$$;

CREATE OR REPLACE FUNCTION salon_report_commission(
  p_tenant TEXT,
  p_branch TEXT DEFAULT NULL,
  p_from TEXT DEFAULT NULL,
  p_to TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  FROM (
    SELECT s.id, s.name AS staff_name, s.role, s.color,
           s.commission_pct, s.basic_salary,
           COUNT(DISTINCT a.id) AS appointments_done,
           COALESCE(SUM(i.subtotal - i.discount), 0) AS net_revenue,
           ROUND(COALESCE(SUM(i.subtotal - i.discount), 0) * s.commission_pct / 100) AS commission_earned,
           s.basic_salary + ROUND(COALESCE(SUM(i.subtotal - i.discount), 0) * s.commission_pct / 100) AS total_payout
    FROM salon_staff s
    LEFT JOIN salon_appointments a ON a.staff_id = s.id
    LEFT JOIN salon_invoices i ON i.appointment_id = a.id
      AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    WHERE s.tenant_id = p_tenant
    GROUP BY s.id ORDER BY net_revenue DESC
  ) r;
$$;

CREATE OR REPLACE FUNCTION salon_report_daily_collection(
  p_tenant TEXT,
  p_branch TEXT DEFAULT NULL,
  p_from TEXT DEFAULT NULL,
  p_to TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  FROM (
    SELECT i.created_at::date AS day, i.payment_method,
           COUNT(*) AS count, COALESCE(SUM(i.total), 0) AS total
    FROM salon_invoices i
    WHERE i.tenant_id = p_tenant AND i.payment_status = 'paid'
      AND (p_branch IS NULL OR i.branch_id = p_branch)
      AND (p_from IS NULL OR i.created_at::date >= p_from::date)
      AND (p_to IS NULL OR i.created_at::date <= p_to::date)
    GROUP BY i.created_at::date, i.payment_method ORDER BY day DESC
  ) r;
$$;

CREATE OR REPLACE FUNCTION salon_report_clients(
  p_tenant TEXT,
  p_branch TEXT DEFAULT NULL,
  p_from TEXT DEFAULT NULL,
  p_to TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  FROM (
    SELECT c.id, c.name, c.phone,
           COUNT(DISTINCT a.id) AS visit_count,
           COALESCE(SUM(i.total), 0) AS total_spent,
           MAX(a.date) AS last_visit
    FROM salon_clients c
    JOIN salon_appointments a ON a.client_id = c.id
      AND (p_branch IS NULL OR a.branch_id = p_branch)
      AND (p_from IS NULL OR a.date >= p_from)
      AND (p_to IS NULL OR a.date <= p_to)
    LEFT JOIN salon_invoices i ON i.appointment_id = a.id AND i.payment_status = 'paid'
    WHERE c.tenant_id = p_tenant
    GROUP BY c.id ORDER BY total_spent DESC
  ) r;
$$;
