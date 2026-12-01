import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const db = getDb();
  seedDatabase(db);
  const date = req.nextUrl.searchParams.get("date") || new Date().toISOString().split("T")[0];
  const branch = req.nextUrl.searchParams.get("branch");

  let apptQuery = `
    SELECT a.*, c.name as client_name, c.phone as client_phone,
           (s.first_name || ' ' || s.last_name) as staff_name, s.color as staff_color
    FROM appointments a
    JOIN clients c ON a.client_id = c.id
    JOIN staff s ON a.staff_id = s.id
    WHERE a.date = ?`;
  const params: string[] = [date];

  if (branch) {
    apptQuery += " AND a.branch_id = ?";
    params.push(branch);
  }
  apptQuery += " ORDER BY a.start_time";

  const appointments = db.prepare(apptQuery).all(...params) as Array<Record<string, unknown>>;

  const apptIds = appointments.map((a) => a.id as string);

  if (apptIds.length > 0) {
    const placeholders = apptIds.map(() => "?").join(",");
    const services = db
      .prepare(
        `SELECT aps.appointment_id, sv.name, aps.price
         FROM appointment_services aps
         JOIN services sv ON aps.service_id = sv.id
         WHERE aps.appointment_id IN (${placeholders})`
      )
      .all(...apptIds) as Array<{ appointment_id: string; name: string; price: number }>;

    const svcMap = new Map<string, { name: string; price: number }[]>();
    for (const s of services) {
      if (!svcMap.has(s.appointment_id)) svcMap.set(s.appointment_id, []);
      svcMap.get(s.appointment_id)!.push({ name: s.name, price: s.price });
    }

    for (const a of appointments) {
      a.services = svcMap.get(a.id as string) || [];
    }
  } else {
    // no appointments, still attach empty services
  }

  let statsQuery = `
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
      SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_service,
      SUM(CASE WHEN status = 'upcoming' THEN 1 ELSE 0 END) as upcoming,
      SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show
    FROM appointments WHERE date = ?`;
  const statsParams: string[] = [date];
  if (branch) {
    statsQuery += " AND branch_id = ?";
    statsParams.push(branch);
  }

  const stats = db.prepare(statsQuery).get(...statsParams);

  return NextResponse.json({ appointments, stats });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();

  if (!body.client_id || !body.staff_id || !body.date || !body.start_time || !body.end_time || !body.duration) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Idempotent: if same client + staff + date + start_time exists (non-cancelled), return it
  const existing = db
    .prepare(
      `SELECT id FROM appointments
       WHERE client_id = ? AND staff_id = ? AND date = ? AND start_time = ? AND status != 'cancelled'`,
    )
    .get(body.client_id, body.staff_id, body.date, body.start_time) as { id: string } | undefined;

  if (existing) {
    return NextResponse.json({ id: existing.id, deduplicated: true }, { status: 200 });
  }

  const id = Math.random().toString(36).slice(2, 11) + Date.now().toString(36);

  db.prepare(
    `INSERT INTO appointments (id, client_id, staff_id, branch_id, firm_id, date, start_time, end_time, duration, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'upcoming', ?)`,
  ).run(
    id, body.client_id, body.staff_id,
    body.branch_id || null, body.firm_id || null,
    body.date, body.start_time, body.end_time, body.duration,
    body.notes || null,
  );

  if (Array.isArray(body.services) && body.services.length > 0) {
    const insertSvc = db.prepare(
      "INSERT INTO appointment_services (id, appointment_id, service_id, price) VALUES (?, ?, ?, ?)",
    );
    for (const svc of body.services as Array<{ id: string; price: number }>) {
      const svcId = Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
      insertSvc.run(svcId, id, svc.id, svc.price);
    }
  }

  return NextResponse.json({ id }, { status: 201 });
}
