# Luxury Salon CRM — Complete Feature Inventory

## Module 1: Appointments & Calendar

**Path**: `/` (Homepage)
**Purpose**: Central scheduling hub for all salon appointments across branches and staff.

### Features
- **Day View**: Hourly time grid with staff columns, visual appointment blocks
- **Week View**: 7-day overview of all appointments per staff member
- **Staff View**: Filter and view schedule by individual staff member
- **Room View**: View appointments by room/station allocation
- **Branch Selector**: Switch between Boat Club Road and Kalyani Nagar
- **Date Navigation**: Previous/next day, date picker
- **Status Counters**: Real-time count of Bookings, Upcoming, Checked In, In Service, Completed, No Show
- **Status Workflow**: Upcoming → Checked In → In Progress → Completed (also: No Show, Cancelled)
- **New Appointment Dialog**: Client selection (search by name/phone), staff assignment, service selection, date/time, duration, notes
- **Walk-in Support**: Quick booking for walk-in clients with firm selector
- **Double-booking Prevention**: Validates time slot availability before booking
- **Colour-coded Staff**: Each staff member has a unique colour for visual identification
- **Global Client Search**: Top bar search across all clients by name or mobile number

### User Actions
- Create new appointment
- Change appointment status (check in, start service, complete, mark no show)
- View appointment details
- Navigate between days/weeks
- Filter by branch
- Search clients globally

### Business Value
Eliminates paper appointment books, prevents double-bookings, provides real-time visibility into salon capacity and staff utilisation.

---

## Module 2: Client Management

**Path**: `/clients` and `/clients/[id]`
**Purpose**: Centralised client database with complete history tracking.

### Features
- **Client List**: Paginated table with name, phone, last visit, gender, visit count
- **Search**: Filter clients by name or phone number
- **Add Client**: Name (required), phone (required, 10-digit validation), email, gender
- **Duplicate Phone Detection**: Prevents creating clients with the same phone number (409 error)
- **Clickable Client Names**: Navigate to full client detail page
- **Client Detail Page** (`/clients/[id]`):
  - Editable profile: name, phone, email, gender, notes
  - Phone format validation and display (`+91 XXXXX XXXXX`)
  - KPI Cards: Total Visits, Total Spent (INR), Products Used
  - Info Panel: Client ID, Member Since date, Total Appointments, Completed Visits, Total Invoices, Lifetime Spend
  - **Visit History Tab**: Expandable appointment list with date, time, staff, branch, duration, services with individual pricing, status badges
  - **Product History Tab**: Hair colour and product usage log with product name, brand, shade, quantity, applied-by staff, date. Includes inline "Add Entry" form
  - **Invoices Tab**: Invoice list with number, date, payment method, payment status (paid/unpaid), total amount

### Filters
- Text search (name or phone)
- Pagination (20 per page)

### Business Value
Complete client history at a glance — no more flipping through records to find a client's colour formula or visit history. Enables personalised service and builds client retention.

---

## Module 3: Services Catalog

**Path**: `/services`
**Purpose**: Manage the menu of salon services with pricing and categorisation.

### Features
- **Service Categories**: Group services (e.g., Hair, Skin, Nails, Spa)
- **SAC Codes**: Service Accounting Code per category for GST compliance
- **Service List**: Name, duration (minutes), price (INR), category, active/inactive status
- **Add/Edit Service**: Name, duration, price, category assignment
- **Active/Inactive Toggle**: Deactivate services without deleting
- **Category Management**: Add new categories with SAC codes

### Business Value
Standardised pricing across branches, GST-compliant service codes, easy menu updates without affecting historical records.

---

## Module 4: Staff & Roster Management

**Path**: `/staff` and `/staff/[id]`
**Purpose**: Complete employee management with compensation and assignment tracking.

### Features
- **Staff List**: Table with name, role, branch, firm, commission %, status (active/inactive)
- **Clickable Staff Names**: Navigate to full staff detail page
- **Colour-coded Avatars**: Each staff member identified by unique colour
- **Staff Detail Page** (`/staff/[id]`):
  - Overview Cards: Commission %, Basic Salary, Firm, Status
  - **Commission & Salary Section**: Editable commission percentage (0-100%), basic salary (in paise with INR display)
  - **Role & Assignment Section**: Role (Hairstylist, Senior Hairstylist, Receptionist, Accountant, Office Assistant, Driver, Manager), Designation, Branch, Firm
  - **Contact Details**: Phone (with formatted display), Email
  - **Info Panel**: Staff ID, Colour Tag
- **Roles**: Hairstylist, Senior Hairstylist, Receptionist, Accountant, Office Assistant, Driver, Manager

### Business Value
Transparent commission tracking, easy staff reallocation between branches and firms, centralised employee information.

---

## Module 5: Attendance Tracking

**Path**: `/attendance`
**Purpose**: Daily attendance recording for all staff with leave management.

### Features
- **Daily Attendance View**: Date-based grid showing all staff attendance status
- **Status Options**: Present, Absent, Half Day, Leave
- **Check-in/Check-out Times**: Record actual working hours
- **Leave Requests**: Staff can submit leave requests with date range
- **Leave Approval**: Approve or reject leave requests
- **Branch Filter**: View attendance by branch
- **Date Navigation**: Navigate between dates

### Business Value
Accurate attendance records for payroll calculation, leave tracking prevents scheduling conflicts, accountability for working hours.

---

## Module 6: POS & Billing

**Path**: `/pos`
**Purpose**: Point-of-sale system for generating GST-compliant invoices.

### Features
- **Billable Appointments**: List of completed appointments ready for billing
- **Service Selection**: Auto-populated from appointment services with pricing
- **Multi-firm Billing**: Select which firm issues the invoice (each with its own GSTIN and prefix)
- **GST Calculation**:
  - Services: 5% GST (CGST 2.5% + SGST 2.5%)
  - Products: 18% GST (CGST 9% + SGST 9%)
- **SAC Code Display**: Service Accounting Codes shown on billing preview
- **Invoice Generation**: Auto-numbered with firm-specific prefix
- **Payment Methods**: Cash, Card, UPI, Bank Transfer, Split Payment
- **Payment Status**: Paid, Unpaid, Partial
- **Invoice Preview**: Detailed breakdown with line items, tax components, totals

### Business Value
GST-compliant invoicing across 5 firms, eliminates manual tax calculation, proper SAC codes for audit compliance, multi-payment-method support.

---

## Module 7: Inventory Management

**Path**: `/inventory`
**Purpose**: Product catalog with stock tracking and low-stock alerting.

### Features
- **Product Catalog**: Name, brand, SKU, category, cost price, selling price
- **Stock Tracking**: Current quantity for each product
- **Low-Stock Alerts**: Visual indicators when stock falls below threshold
- **Stock Adjustment**: Manual adjustment with reason (purchase, usage, damaged, returned)
- **Add Product**: Full product form with pricing in paise
- **Edit Product**: Update any product details
- **Category Filtering**: Filter products by category
- **Search**: Search products by name or SKU

### Business Value
Real-time stock visibility prevents running out of essential salon products, cost tracking enables profit margin analysis, low-stock alerts for timely reordering.

---

## Module 8: Reports & Analytics

**Path**: `/reports`
**Purpose**: Business intelligence dashboards for management decision-making.

### Features
- **Revenue Reports**: Total revenue by date range, branch, firm
- **GST Reports**: CGST and SGST breakdowns for tax filing
- **Staff Performance**: Revenue per stylist, appointment count, commission earned
- **Appointment Analytics**: Booking counts, completion rates, no-show rates
- **Date Range Filtering**: Custom date ranges for all reports
- **Branch Filtering**: Filter reports by branch (including "All Branches")
- **IST Date Grouping**: All dates grouped by Indian Standard Time
- **INR Formatting**: All amounts displayed with Indian number formatting (en-IN)

### Business Value
Data-driven decisions — owner can see which stylists generate the most revenue, which services are most popular, GST totals ready for quarterly filing.

---

## Module 9: Marketing

**Path**: `/marketing`
**Purpose**: Planned module for client outreach and retention campaigns.

### Status: Coming Soon
- Placeholder page with "Soon" badge in navigation
- Module architecture prepared but not yet implemented

---

## Module 10: Settings & Configuration

**Path**: `/settings`
**Purpose**: System configuration for branches, firms, and business parameters.

### Features
- **Branch Configuration**: Name, location, address
- **Firm Configuration**: Name, branch assignment, type, GSTIN, GST registration status, invoice prefix, address, state, state code
- **Multi-firm Setup**: 5 firms across 2 branches, 3 with GST registration

### Business Value
Flexible business structure — supports the real-world complexity of multiple firms operating under one salon brand, each with independent GST registration and billing.

---

## Cross-Cutting Features

### Global Search
- Top navigation bar search
- Search clients by name or mobile number across all branches

### Branch Switching
- Persistent branch selector
- Filters all data (appointments, staff, billing) by selected branch

### Toast Notifications
- Success, error, and info notifications
- Non-blocking feedback on all user actions

### Form Validation
- Required field validation with inline error messages
- Phone number format validation (10-digit Indian mobile)
- Duplicate detection (phone numbers)

### Loading Skeletons
- Animated loading placeholders on all data-heavy pages
- Prevents layout shift during data loading

### Responsive Design
- Collapsible sidebar navigation
- Responsive grid layouts
- Mobile-friendly touch targets

### Indian Localisation
- IST timezone throughout
- INR currency with paise precision
- Indian phone format (+91 XXXXX XXXXX)
- GST compliance (CGST + SGST)
- SAC codes for service classification
