export interface Branch {
  id: string;
  name: string;
  location: string;
  address: string | null;
}

export interface Firm {
  id: string;
  name: string;
  branch_id: string;
  type: string;
  gstin: string | null;
  is_gst_registered: number;
  invoice_prefix: string | null;
  address: string | null;
  state: string | null;
  state_code: string | null;
}

export interface Staff {
  id: string;
  title: string | null;
  first_name: string;
  last_name: string;
  name: string;
  role: string;
  designation: string | null;
  firm_id: string | null;
  branch_id: string | null;
  phone: string | null;
  email: string | null;
  color: string;
  is_active: number;
  commission_pct: number;
  basic_salary: number;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  gender: string | null;
  notes: string | null;
}

export interface ServiceCategory {
  id: string;
  name: string;
}

export interface Service {
  id: string;
  name: string;
  duration: number;
  price: number;
  category_id: string;
  category_name?: string;
  is_active: number;
}

export interface Appointment {
  id: string;
  client_id: string;
  client_name: string;
  client_phone: string;
  staff_id: string;
  staff_name: string;
  staff_color: string;
  branch_id: string | null;
  firm_id: string | null;
  date: string;
  start_time: string;
  end_time: string;
  duration: number;
  status: "upcoming" | "checked_in" | "in_progress" | "completed" | "no_show" | "cancelled";
  is_paid: number;
  type: "booked" | "walk_in";
  checked_in_at: string | null;
  group_id: string | null;
  notes: string | null;
  services: {
    service_id?: string;
    name: string;
    price: number;
    discount?: number;
    discount_type?: "fixed" | "pct";
    staff_id?: string | null;
    staff_name?: string | null;
    start_time?: string | null;
    end_time?: string | null;
    duration?: number | null;
    line_status?: string | null;
  }[];
}

export interface Payment {
  id: string;
  method: "cash" | "card" | "upi" | "cheque" | "gift_voucher" | "advance";
  amount: number;
  reference: string | null;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  appointment_id: string | null;
  client_id: string;
  client_name: string;
  firm_id: string;
  firm_name: string;
  branch_id: string;
  subtotal: number;
  discount: number;
  tax_rate: number;
  cgst: number;
  sgst: number;
  tax_amount: number;
  total: number;
  amount_paid: number;
  amount_due: number;
  payment_method: string | null;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
  items: InvoiceItem[];
  payments: Payment[];
}

export interface InvoiceItem {
  id: string;
  description: string;
  hsn_sac: string | null;
  quantity: number;
  unit_price: number;
  discount: number;
  discount_type: "fixed" | "pct";
  total: number;
  gst_rate_bps?: number;
  cgst?: number;
  sgst?: number;
}

export interface InventoryItem {
  id: string;
  product_id: string | null;
  name: string;
  sku: string | null;
  category: string | null;
  quantity: number;
  unit: string;
  cost_price: number;
  sell_price: number;
  reorder_level: number;
  branch_id: string | null;
  updated_at: string;
}

export interface DayStats {
  total: number;
  completed: number;
  checked_in: number;
  in_service: number;
  upcoming: number;
  no_show: number;
}

export function formatPaise(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}
