import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "salon.db");

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      address TEXT,
      phone TEXT
    );

    CREATE TABLE IF NOT EXISTS firms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      branch_id TEXT NOT NULL REFERENCES branches(id),
      type TEXT NOT NULL DEFAULT 'service',
      gstin TEXT,
      is_gst_registered INTEGER DEFAULT 0,
      invoice_prefix TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      title TEXT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) VIRTUAL,
      role TEXT NOT NULL,
      designation TEXT,
      firm_id TEXT REFERENCES firms(id),
      branch_id TEXT REFERENCES branches(id),
      phone TEXT,
      email TEXT,
      color TEXT DEFAULT '#D4A574',
      is_active INTEGER DEFAULT 1,
      commission_pct REAL DEFAULT 0,
      basic_salary INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      email TEXT,
      gender TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS service_categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      duration INTEGER NOT NULL,
      price INTEGER NOT NULL,
      category_id TEXT NOT NULL REFERENCES service_categories(id),
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES clients(id),
      staff_id TEXT NOT NULL REFERENCES staff(id),
      branch_id TEXT REFERENCES branches(id),
      firm_id TEXT REFERENCES firms(id),
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration INTEGER NOT NULL,
      status TEXT DEFAULT 'upcoming',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS appointment_services (
      id TEXT PRIMARY KEY,
      appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
      service_id TEXT NOT NULL REFERENCES services(id),
      price INTEGER NOT NULL,
      discount INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT UNIQUE NOT NULL,
      appointment_id TEXT UNIQUE REFERENCES appointments(id),
      client_id TEXT NOT NULL REFERENCES clients(id),
      firm_id TEXT NOT NULL REFERENCES firms(id),
      branch_id TEXT NOT NULL REFERENCES branches(id),
      subtotal INTEGER NOT NULL,
      discount INTEGER DEFAULT 0,
      tax_rate REAL DEFAULT 18,
      cgst INTEGER DEFAULT 0,
      sgst INTEGER DEFAULT 0,
      tax_amount INTEGER NOT NULL,
      total INTEGER NOT NULL,
      payment_method TEXT,
      payment_status TEXT DEFAULT 'pending',
      paid_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      hsn_sac TEXT,
      quantity INTEGER DEFAULT 1,
      unit_price INTEGER NOT NULL,
      discount INTEGER DEFAULT 0,
      total INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT UNIQUE,
      category TEXT,
      quantity INTEGER DEFAULT 0,
      unit TEXT DEFAULT 'pcs',
      cost_price INTEGER DEFAULT 0,
      sell_price INTEGER DEFAULT 0,
      reorder_level INTEGER DEFAULT 5,
      branch_id TEXT REFERENCES branches(id),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
    CREATE INDEX IF NOT EXISTS idx_appointments_staff ON appointments(staff_id);
    CREATE INDEX IF NOT EXISTS idx_appointments_branch ON appointments(branch_id);
    CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
    CREATE INDEX IF NOT EXISTS idx_staff_branch ON staff(branch_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_firm ON invoices(firm_id);
  `);
}

export default getDb;
