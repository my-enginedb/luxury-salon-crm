# Luxury Salon CRM — System Architecture

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 16.4 (React 19, TypeScript) | Server-side rendering, App Router, Partial Prerender |
| Styling | Tailwind CSS v4, shadcn/ui | Dark luxury theme, responsive layout, accessible components |
| Database | Supabase (PostgreSQL) | Managed cloud database, real-time capable, row-level security |
| API | Next.js API Routes | RESTful endpoints, server-side logic |
| Hosting | Localhost / Vercel-ready | Auto-scaling, CDN, edge functions |
| Version Control | GitHub (private) | Code management, CI/CD ready |

## Multi-Tenancy Architecture

The system uses **tenant-level isolation** across all tables:

- Every database table includes a `tenant_id` column
- All queries filter by `tenant_id` automatically
- Table prefix: `salon_` on all tables (e.g., `salon_clients`, `salon_appointments`)
- Currently configured for single tenant: `tenant_feruzan`
- Architecture supports multiple tenants without code changes

## Multi-Branch & Multi-Firm Structure

```
Tenant (Feruzan Salon)
├── Branch: Boat Club Road (branch_bcr)
│   ├── Firm: Feruzan Salon BCR
│   ├── Firm: Feruzan Hair Studio BCR
│   └── Firm: Feruzan Academy BCR
└── Branch: Kalyani Nagar (branch_kn)
    ├── Firm: Feruzan Salon KN
    └── Firm: Feruzan Hair Studio KN
```

- **2 Branches**: Boat Club Road, Kalyani Nagar
- **5 Firms**: Each with independent billing, GST registration, invoice prefixes
- **3 GST-registered firms**: CGST 2.5% + SGST 2.5% on services (SAC code), 18% on retail products
- Branch-level filtering throughout the application

## Module Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    SALON CRM                             │
├──────────┬──────────┬──────────┬──────────┬─────────────┤
│ Appoint- │ Client   │ Staff    │  POS &   │  Inventory  │
│ ments    │ Mgmt     │ Mgmt     │ Billing  │  Mgmt       │
├──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Calendar │ Profiles │ Roster   │ Invoice  │ Product     │
│ Booking  │ History  │ Attend-  │ Payment  │ Catalog     │
│ Status   │ Products │ ance     │ GST      │ Stock       │
│ Tracking │ Invoices │ Salary   │ Multi-   │ Low-stock   │
│          │          │ Commis-  │ firm     │ Alerts      │
│          │          │ sion     │          │             │
├──────────┴──────────┴──────────┴──────────┴─────────────┤
│                   Services Catalog                       │
│          Categories · Pricing · Duration · SAC           │
├──────────────────────────────────────────────────────────┤
│                   Reports & Analytics                    │
│     Revenue · GST · Staff Performance · Appointments     │
├──────────────────────────────────────────────────────────┤
│                   Settings & Config                      │
│         Branches · Firms · GST · Invoice Prefixes        │
└─────────────────────────────────────────────────────────┘
```

## Data Flow — Appointment to Invoice

```
Client Booking
    │
    ▼
Appointment Created (status: upcoming)
    │
    ▼
Check-In → In Progress → Completed
    │
    ▼
POS & Billing
    │
    ├── Select services rendered
    ├── Auto-calculate pricing from service catalog
    ├── Apply GST (CGST 2.5% + SGST 2.5% for services)
    ├── Select firm for invoice
    └── Generate invoice
         │
         ▼
    Payment Collection (Cash / Card / UPI / Split)
         │
         ▼
    Invoice Marked Paid
         │
         ▼
    Reflects in Reports (Revenue, GST, Staff Performance)
```

## Data Flow — Client Product History

```
Client Visit
    │
    ▼
Stylist applies hair colour / product
    │
    ▼
Record in Product History
    ├── Product name, brand, shade
    ├── Quantity used
    ├── Applied by (staff member)
    └── Date
         │
         ▼
    Available in Client Detail Page
    (Full colour history for repeat visits)
```

## Data Flow — Inventory Management

```
Product Catalog
    │
    ├── Add products (name, brand, SKU, category)
    ├── Set pricing (cost price, selling price in paise)
    ├── Track stock levels
    └── Low-stock threshold alerts
         │
         ▼
    Stock Adjustments
    (Manual adjustment with reason tracking)
```

## Database Schema (Key Tables)

| Table | Purpose | Key Fields |
|-------|---------|-----------|
| `salon_clients` | Client profiles | name, phone, email, gender, notes |
| `salon_appointments` | Bookings | client_id, staff_id, date, start_time, status |
| `salon_appointment_services` | Services per appointment | appointment_id, service_id, price |
| `salon_services` | Service catalog | name, duration, price, category_id |
| `salon_service_categories` | Service grouping | name, sac_code |
| `salon_staff` | Employee records | name, role, commission_pct, basic_salary |
| `salon_invoices` | Billing records | client_id, firm_id, total, payment_status |
| `salon_invoice_items` | Line items | invoice_id, description, amount, tax |
| `salon_inventory_products` | Product catalog | name, sku, cost_price, selling_price, stock_qty |
| `salon_inventory_adjustments` | Stock changes | product_id, quantity_change, reason |
| `salon_client_product_history` | Colour/product usage | client_id, product_name, brand, shade |
| `salon_attendance` | Daily attendance | staff_id, date, status, check_in, check_out |
| `salon_leave_requests` | Leave management | staff_id, start_date, end_date, status |
| `salon_branches` | Branch config | name, location, address |
| `salon_firms` | Firm config | name, branch_id, gstin, invoice_prefix |
| `salon_tenants` | Multi-tenant root | id, name |

## Indian Compliance

- **GST**: Services taxed at 5% (CGST 2.5% + SGST 2.5%), retail products at 18%
- **SAC Codes**: Service Accounting Codes from service categories, displayed on invoices
- **INR**: All monetary values stored as integer paise, displayed with `en-IN` formatting
- **Phone**: Indian format `+91 XXXXX XXXXX`
- **Timezone**: IST (Asia/Kolkata) throughout — date grouping, attendance tracking

## Security Architecture (Current & Planned)

| Feature | Status |
|---------|--------|
| Multi-tenant data isolation | ✅ Implemented (tenant_id on all tables) |
| Row-Level Security policies | 🔲 Prepared (RLS disabled until auth) |
| User authentication | 🔲 Planned (Supabase Auth) |
| Role-based access control | 🔲 Planned |
| API rate limiting | 🔲 Planned |

## Responsive Design

- Full sidebar navigation collapses on mobile
- Responsive grid layouts (2-col → 1-col on mobile)
- Touch-friendly action buttons
- Mobile-optimised appointment calendar
