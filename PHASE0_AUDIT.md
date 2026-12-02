# Phase 0 — Existing Project Audit

**Date:** 2026-12-03  
**Branch:** `feat/popup-workspace`  
**Supabase project:** `jfborznvsyhhhkjvizex`  
**Tenant:** `tenant_feruzan`

---

## 1. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.4.6 |
| React | React 19 | 19.3.0 |
| Database | Supabase (PostgreSQL) | JS SDK 2.120.0 |
| Styling | Tailwind CSS 4 + shadcn/ui | 4.3.3 / 4.23.1 |
| Language | TypeScript (strict) | 5.x |
| Auth | None (anon key, single tenant) | — |
| Hosting | Vercel (auto-deploy) + Netlify (manual) | — |

---

## 2. Existing Database Schema

### 2.1 Salon Tables (21 tables, all RLS disabled)

| Table | Rows | Purpose |
|-------|------|---------|
| `salon_tenants` | 1 | Single tenant "Feruzan" |
| `salon_branches` | 2 | Multi-branch structure |
| `salon_firms` | 5 | Billing entities (GST/non-GST per branch) |
| `salon_staff` | 17 | Employees with commission_pct, basic_salary |
| `salon_clients` | 26 | Customer master |
| `salon_services` | 30 | Service catalog with gst_rate_bps, category_id |
| `salon_service_categories` | 6 | Service groups with SAC codes |
| `salon_appointments` | 23 | Bookings (date/time/staff/client) |
| `salon_appointment_services` | 23 | Per-appointment services with per-service staff_id |
| `salon_invoices` | 1 | Invoices with GST split (cgst/sgst) |
| `salon_invoice_items` | 1 | Line items with hsn_sac, gst_rate_bps, cgst, sgst |
| `salon_invoice_counters` | 0 | Firm+FY sequence counter |
| `salon_inventory` | 15 | Stock items (qty, cost/sell price, reorder level) |
| `salon_products` | 15 | Product catalog (brand, hsn_code, cost/sell price) |
| `salon_product_categories` | 6 | Product groups |
| `salon_product_service_map` | 0 | Service-to-product usage mapping |
| `salon_client_product_history` | 0 | Product usage per client visit |
| `salon_attendance` | 0 | Staff daily attendance |
| `salon_leave_requests` | 0 | Leave management |
| `salon_staff_weekly_off` | 0 | Weekly off schedule |
| `salon_cancel_codes` | 0 | Appointment cancellation reasons |
| `salon_debtors` | 0 | Debtor ledger (unused) |
| `salon_suppliers` | 0 | Supplier master (unused) |
| `salon_stock_movements` | 0 | Inventory movement log (unused) |

### 2.2 Views (3)

| View | Joins |
|------|-------|
| `salon_appointments_full` | appointments + clients + staff + is_paid flag |
| `salon_invoices_full` | invoices + clients + firms + branches |
| `salon_leave_requests_full` | leave_requests + staff |

### 2.3 RPC Functions (7)

| Function | Returns | Purpose |
|----------|---------|---------|
| `salon_appointment_stats` | jsonb | Status count for a date/branch |
| `salon_clients_list` | jsonb | Paginated client list with visit count |
| `salon_next_invoice_seq` | integer | Auto-incrementing invoice number per firm+FY |
| `salon_report_dashboard` | jsonb | Revenue, top services, staff perf, daily trend |
| `salon_report_commission` | jsonb | Staff commission calculation |
| `salon_report_daily_collection` | jsonb | Daily collection by payment method |
| `salon_report_clients` | jsonb | Client spend ranking |

---

## 3. Existing CRM Modules

### 3.1 Pages & Routes

| Module | Page | API Routes | Status |
|--------|------|------------|--------|
| Appointments | `/` (home) | GET/POST `/api/appointments`, `/api/appointments/billable`, `/api/appointments/clash`, `/api/appointments/[id]` | Working (fixed Dec 2) |
| Clients | `/clients`, `/clients/[id]` | GET/POST `/api/clients`, GET/PATCH `/api/clients/[id]` | Working |
| Staff | `/staff`, `/staff/[id]` | GET/POST `/api/staff`, GET/PATCH `/api/staff/[id]` | Working |
| Services | `/services` | GET/POST/PATCH/DELETE `/api/services` | Working |
| POS & Billing | `/pos` | GET/POST `/api/invoices`, GET/PATCH `/api/invoices/[id]` | **BROKEN** (see section 4) |
| Inventory | `/inventory` | GET/POST/PATCH/DELETE `/api/inventory/[id]` | Partial |
| Reports | `/reports` | GET `/api/reports` (4 types) | Working |
| Attendance | `/attendance` | GET/POST `/api/attendance` | Scaffolded |
| Marketing | `/marketing` | — | Scaffolded |
| Settings | `/settings` | GET `/api/branches`, `/api/masters` | Basic |

### 3.2 Component Architecture

- **Popup workspace system**: Windowed UI with taskbar, module registry, window manager
- **Branch provider**: Global branch/firm context via React context
- **Layout**: Shell + sidebar + top-bar with z-index hierarchy (popup < taskbar < topbar < nav < overlays)

---

## 4. CRITICAL BUGS — Migration 5 Never Applied

**Migration file** `20261202000005_billing_split_payments.sql` exists in the codebase but was **never applied to the remote database**. This migration defines:

| Object | Type | Status in DB |
|--------|------|-------------|
| `salon_payments` | Table | **MISSING** |
| `salon_customer_ledger` | Table | **MISSING** |
| `salon_invoice_appointments` | Table | **MISSING** |
| `salon_invoice_corrections` | Table | **MISSING** |
| `salon_gift_vouchers` | Table | **MISSING** |
| `salon_status_config` | Table | **MISSING** |
| `salon_invoices.amount_paid` | Column | **MISSING** |
| `salon_invoices.amount_due` | Column | **MISSING** |
| `salon_appointments.is_walkin` | Column | **MISSING** |
| `salon_appointments.group_id` | Column | **MISSING** |
| `salon_appointment_services.discount_type` | Column | **MISSING** |
| `salon_invoice_items.discount_type` | Column | **MISSING** |
| `salon_invoice_counters.branch_id` | Column | **MISSING** |
| `salon_clients.advance_balance` | Column | **MISSING** |

### 4.1 Broken Invoicing (same class of bug as the appointment fix)

**POST `/api/invoices`** (line 231): Insert includes `amount_paid` and `amount_due` columns that don't exist → **invoice insert silently fails**, returning 500.

**POST `/api/invoices`** (line 278): Inserts into `salon_payments` table that doesn't exist → **payment recording fails silently**.

**GET `/api/invoices`** (line 34): Queries `salon_payments` → **error (table doesn't exist)**.

**GET `/api/invoices/[id]`** (line 25): Queries `salon_payments` → **error**.

**PATCH `/api/invoices/[id]`** (line 56): Inserts into `salon_payments` → **collect payment fails**.

**Impact**: The entire POS/Billing module is non-functional. Generating invoices from completed appointments or walk-ins will fail. Collecting payments on pending invoices will fail.

### 4.2 Previously Fixed (Dec 2, 2026)

- **Appointment booking** was broken due to non-existent columns (`type`, `checked_in_at`, `is_walk_in`) in the insert — fixed by removing them and adding error handling.
- **Client search** dropdown never appeared due to API response shape mismatch — fixed.

---

## 5. Existing Financial/Accounting Logic

### 5.1 What Exists

| Feature | Implementation | Quality |
|---------|---------------|---------|
| **Invoice generation** | Server-side in `/api/invoices` POST | Good — idempotency key, fiscal year sequencing |
| **GST calculation** | Per-line CGST/SGST from `gst_rate_bps` | Good — proper basis points, per-firm GST registration |
| **Firm-level GST** | `salon_firms.is_gst_registered`, `gstin`, `state_code` | Good |
| **SAC codes** | `salon_service_categories.sac_code`, fallback "999729" | Good |
| **HSN codes** | `salon_products.hsn_code` | Good |
| **Invoice numbering** | `salon_next_invoice_seq` RPC, `seq/FYFY` format | Good — atomic, per-firm, per-FY |
| **Tax Invoice vs Bill of Supply** | Auto-detected from `firm.is_gst_registered` | Good |
| **Print layout** | Client-side HTML generation with GST format | Good — proper tax invoice layout |
| **Discount** | Flat or percentage, applied pre-tax | Good |
| **Split payments** | UI supports cash/card/UPI split | UI exists, **backend broken** (no salon_payments table) |
| **Commission tracking** | `salon_report_commission` RPC | Basic — `basic_salary + (net_revenue * commission_pct)` |
| **Dashboard reports** | Revenue, top services, staff performance, daily trend | Working |

### 5.2 What Does NOT Exist (required by ERP blueprint)

| Feature | Blueprint Requirement | Gap Severity |
|---------|----------------------|-------------|
| Chart of Accounts | Full COA with account types | **Major** — no double-entry |
| Journal entries / General Ledger | Every transaction as debit+credit | **Major** — core of accounting |
| Double-entry bookkeeping | Automatic journal on invoice/payment | **Major** |
| Purchase invoices (bills) | Supplier bills, GRN | **Major** — no expense tracking |
| Expense management | Categorized expenses | **Major** |
| Bank reconciliation | Match bank statements to ledger | **Major** |
| GST returns data (GSTR-1, GSTR-3B) | Filing-ready JSON | **Medium** — data exists, format missing |
| IGST handling | Inter-state supply | **Medium** — currently only intra-state CGST+SGST |
| Reverse charge mechanism | For specified services | **Low** (rare for salons) |
| Tally XML export | Integration | **Medium** |
| Trial Balance / P&L / Balance Sheet | Financial statements | **Major** |
| Multi-currency | Not needed for India salon | **N/A** |
| TDS tracking | Tax deducted at source | **Low** |
| Credit notes / debit notes | Invoice corrections | **Medium** — table designed but not applied |
| Customer advance ledger | Track prepayments | **Medium** — table designed but not applied |
| Financial year close | Period-end process | **Low** initially |
| Audit trail | Change tracking | **Low** — `salon_invoice_corrections` designed but not applied |
| Role-based access | Accountant vs owner vs staff | **Medium** — no auth at all currently |

---

## 6. Gap Analysis Summary

### 6.1 Immediate Blockers (must fix before ANY new work)

1. **Apply migration 5** — The split payments migration must be applied to restore POS/Billing functionality. The tables and columns it defines are already referenced throughout the codebase.

2. **Fix invoice insert** — Remove `amount_paid` and `amount_due` from the insert if migration is NOT being applied, OR apply the migration. Add error handling (same pattern as the appointment fix).

3. **RLS on all 21 salon tables** — Every salon table has RLS disabled. The anon key is public in `NEXT_PUBLIC_*` env vars. Anyone with the key can read/modify all data. This must be addressed before any accounting data is stored.

### 6.2 Architecture Gaps for ERP

| Gap | Effort | Dependency |
|-----|--------|-----------|
| No authentication/authorization | High | Blocks all role-based features |
| No double-entry accounting engine | High | Core ERP requirement |
| Invoice = only financial document | Medium | Need purchase bills, expenses, credit notes |
| No Chart of Accounts | Medium | Foundation for GL |
| Commission is report-only, not ledger-based | Low | Build on top of GL |
| Inventory has no cost accounting | Medium | FIFO/weighted average needed |
| No GST return data aggregation | Medium | Data exists, needs GSTR-1/3B format |

### 6.3 What Can Be Reused

- **Firm/Branch/Tenant multi-entity model** — solid foundation for multi-branch accounting
- **Invoice + line items with GST** — per-line `gst_rate_bps`, `hsn_sac`, `cgst`, `sgst` is correct
- **Invoice numbering** — atomic sequence per firm per FY, correct format
- **Service categories with SAC codes** — proper Indian accounting classification
- **Products with HSN codes** — proper for goods classification
- **Supplier master** — table exists, just empty
- **Debtor master** — table exists, just empty
- **Split payments design** — migration file is well-designed, just needs to be applied
- **Customer ledger design** — in migration 5, well-structured
- **Commission calculation** — basic_salary + commission_pct model is correct

---

## 7. Recommended Implementation Sequence

### Phase 0.5 — Stabilize (immediate, before ERP work)

1. **Apply migration 5** to remote database (with your explicit approval)
2. **Fix invoices route** to handle errors properly (same pattern as appointment fix)
3. **Verify POS end-to-end** — create invoice, collect payment, view history
4. **Plan RLS strategy** — at minimum, tenant-scoped policies

### Phase 1 — Accounting Foundation

1. Create `salon_chart_of_accounts` table (account_code, name, type, parent_id, is_active)
2. Seed default COA for Indian salon business (assets, liabilities, income, expenses, equity)
3. Create `salon_journal_entries` + `salon_journal_lines` (double-entry)
4. Auto-create journal entries on invoice creation and payment collection
5. Build Trial Balance report from journal entries

### Phase 2 — Purchase & Expenses

1. Create `salon_purchase_bills` + `salon_purchase_bill_items`
2. Add expense categories
3. Auto-journal on purchase bill entry
4. Supplier payment tracking
5. GST input credit tracking

### Phase 3 — GST Compliance

1. GSTR-1 data aggregation (B2B, B2C, HSN summary)
2. GSTR-3B summary generation
3. GST reconciliation view
4. IGST for inter-state (if needed)

### Phase 4 — Financial Statements

1. P&L statement from GL
2. Balance Sheet from GL
3. Cash Flow statement
4. Tally XML export

### Phase 5 — Advanced

1. Bank reconciliation
2. Financial year close
3. Credit notes / debit notes
4. TDS (if needed)
5. Audit trail / approval workflows

---

## 8. Data Safety Reminders

Per the guardrails established in this session:

- Do NOT delete existing records or drop existing tables
- Do NOT rename database fields without a migration plan
- Do NOT change historical invoices or GST calculations
- Do NOT break existing login credentials or appointment workflows
- Do NOT create duplicate employee or client records
- Any schema change must use reversible migrations
- Never run DDL with `execute_sql`; use migration files only
- Do NOT apply any migration without explicit user approval
- Never print or commit secrets (service-role key stays server-side only)

---

## 9. Security Advisory

**21 salon tables have RLS disabled.** The `NEXT_PUBLIC_SUPABASE_ANON_KEY` is exposed in the client bundle. Anyone who extracts this key can read or modify every row in every salon table directly via the Supabase REST API. This is acceptable only for a demo/trial but must be addressed before storing real financial/accounting data.
