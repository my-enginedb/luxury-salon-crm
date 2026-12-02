-- Add per-service staff allocation to appointment services
-- This allows different staff members to be assigned to different services
-- within the same appointment (e.g. one stylist for haircut, another for facial).

ALTER TABLE salon_appointment_services
  ADD COLUMN IF NOT EXISTS staff_id text
    REFERENCES salon_staff(id);

CREATE INDEX IF NOT EXISTS idx_appt_svc_staff
  ON salon_appointment_services(staff_id)
  WHERE staff_id IS NOT NULL;
