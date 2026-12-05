-- Visit + Lines: add per-service time, status, ordering to appointment service lines
-- Fully additive — no columns dropped, no tables removed, no data deleted.
-- Reversible: ALTER TABLE salon_appointment_services DROP COLUMN start_time, end_time, duration, line_status, sort_order, notes;

-- Step 1: Add columns
ALTER TABLE salon_appointment_services
  ADD COLUMN IF NOT EXISTS start_time  text,
  ADD COLUMN IF NOT EXISTS end_time    text,
  ADD COLUMN IF NOT EXISTS duration    integer,
  ADD COLUMN IF NOT EXISTS line_status text,
  ADD COLUMN IF NOT EXISTS sort_order  smallint DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notes       text;

-- Step 2: Backfill existing rows from parent appointment
UPDATE salon_appointment_services AS s
SET
  start_time  = a.start_time,
  end_time    = a.end_time,
  duration    = a.duration,
  line_status = a.status,
  staff_id    = COALESCE(s.staff_id, a.staff_id)
FROM salon_appointments AS a
WHERE s.appointment_id = a.id;
