"use client";

import { useEffect, useState, useCallback } from "react";
import {
  IndianRupee,
  BarChart3,
  Users,
  TrendingUp,
  Receipt,
  CreditCard,
  FileText,
  Banknote,
  Smartphone,
  ArrowUpRight,
  CalendarDays,
  UserCheck,
  Phone,
} from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";

type Period = "today" | "7d" | "30d" | "90d" | "all";
type ReportTab = "dashboard" | "commission" | "daily" | "clients";

function todayIST(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function periodDates(period: Period): { from: string; to: string } | null {
  if (period === "all") return null;
  const to = todayIST();
  const offset =
    period === "today" ? 0 : period === "7d" ? 6 : period === "30d" ? 29 : 89;
  const [y, m, d] = to.split("-").map(Number);
  const base = new Date(y, m - 1, d);
  base.setDate(base.getDate() - offset);
  const from = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
  return { from, to };
}

const PERIOD_LABELS: Record<Period, string> = {
  today: "Today",
  "7d": "7 Days",
  "30d": "30 Days",
  "90d": "90 Days",
  all: "All Time",
};

const TAB_LABELS: { key: ReportTab; label: string; icon: typeof BarChart3 }[] = [
  { key: "dashboard", label: "Dashboard", icon: BarChart3 },
  { key: "commission", label: "Staff Commission", icon: UserCheck },
  { key: "daily", label: "Daily Collection", icon: CalendarDays },
  { key: "clients", label: "Client Report", icon: Users },
];

interface DashboardData {
  revenue: {
    invoice_count: number;
    total_subtotal: number;
    total_discount: number;
    total_tax: number;
    total_revenue: number;
    total_cgst: number;
    total_sgst: number;
  };
  revenueByFirm: { firm_name: string; is_gst_registered: number; invoice_count: number; total: number }[];
  topServices: { service_name: string; times_sold: number; total_revenue: number }[];
  staffPerformance: { staff_name: string; color: string; appointments_completed: number; revenue_generated: number }[];
  dailyRevenue: { day: string; total: number }[];
  paymentBreakdown: { payment_method: string; count: number; total: number }[];
  appointmentStats: { total: number; completed: number; cancelled: number; upcoming: number; in_progress: number };
}

interface CommissionRow {
  id: string;
  staff_name: string;
  role: string;
  color: string;
  commission_pct: number;
  basic_salary: number;
  appointments_done: number;
  net_revenue: number;
  commission_earned: number;
  total_payout: number;
}

interface DailyRow {
  day: string;
  payment_method: string;
  count: number;
  total: number;
}

interface ClientRow {
  id: string;
  name: string;
  phone: string;
  visit_count: number;
  total_spent: number;
  last_visit: string;
}

export default function ReportsPage() {
  const { branches, selectedBranch, setSelectedBranch } = useBranch();
  const [tab, setTab] = useState<ReportTab>("dashboard");
  const [period, setPeriod] = useState<Period>("30d");

  const [dashData, setDashData] = useState<DashboardData | null>(null);
  const [commissionData, setCommissionData] = useState<CommissionRow[] | null>(null);
  const [dailyData, setDailyData] = useState<DailyRow[] | null>(null);
  const [clientData, setClientData] = useState<ClientRow[] | null>(null);

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (selectedBranch) p.set("branch", selectedBranch);
    const dates = periodDates(period);
    if (dates) {
      p.set("from", dates.from);
      p.set("to", dates.to);
    }
    return p;
  }, [selectedBranch, period]);

  useEffect(() => {
    const p = buildParams();
    if (tab === "dashboard") {
      p.set("type", "dashboard");
      fetch(`/api/reports?${p}`).then((r) => r.json()).then(setDashData);
    } else if (tab === "commission") {
      p.set("type", "commission");
      fetch(`/api/reports?${p}`).then((r) => r.json()).then(setCommissionData);
    } else if (tab === "daily") {
      p.set("type", "daily");
      fetch(`/api/reports?${p}`).then((r) => r.json()).then(setDailyData);
    } else if (tab === "clients") {
      p.set("type", "clients");
      fetch(`/api/reports?${p}`).then((r) => r.json()).then(setClientData);
    }
  }, [selectedBranch, period, tab, buildParams]);

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  period === p
                    ? "bg-gold-500 text-ink shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-lg border border-border bg-muted/50 p-1">
        {TAB_LABELS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "dashboard" && <DashboardTab data={dashData} />}
      {tab === "commission" && <CommissionTab data={commissionData} />}
      {tab === "daily" && <DailyTab data={dailyData} />}
      {tab === "clients" && <ClientsTab data={clientData} />}
    </div>
  );
}

/* ═══════════ Dashboard Tab ═══════════ */

function DashboardTab({ data }: { data: DashboardData | null }) {
  if (!data) return <LoadingSkeleton />;

  const netRevenue = data.revenue.total_subtotal - data.revenue.total_discount;
  const maxServiceRevenue = Math.max(...data.topServices.map((s) => s.total_revenue), 1);
  const maxStaffRevenue = Math.max(...data.staffPerformance.map((s) => s.revenue_generated), 1);
  const paymentIcons: Record<string, typeof Banknote> = { cash: Banknote, card: CreditCard, upi: Smartphone, cheque: FileText, gift_voucher: Receipt, split: CreditCard };

  return (
    <>
      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard icon={<IndianRupee className="h-5 w-5" />} label="Gross Revenue" value={formatPaise(data.revenue.total_revenue)} sub={`${data.revenue.invoice_count} invoices (incl. tax)`} accent />
        <KPICard icon={<Receipt className="h-5 w-5" />} label="Net Revenue" value={formatPaise(netRevenue)} sub={data.revenue.total_discount > 0 ? `After ${formatPaise(data.revenue.total_discount)} discount` : "Before tax"} />
        <KPICard icon={<TrendingUp className="h-5 w-5" />} label="GST Collected" value={formatPaise(data.revenue.total_tax)} sub={`CGST ${formatPaise(data.revenue.total_cgst)} + SGST ${formatPaise(data.revenue.total_sgst)}`} />
        <KPICard icon={<Users className="h-5 w-5" />} label="Appointments" value={String(data.appointmentStats.total)} sub={`${data.appointmentStats.completed} done · ${data.appointmentStats.upcoming} upcoming`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue by Firm */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-gold-700" />Revenue by Firm
          </h2>
          {data.revenueByFirm.length === 0 ? <Empty /> : (
            <div className="space-y-3">
              {data.revenueByFirm.map((f) => (
                <div key={f.firm_name}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{f.firm_name}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${f.is_gst_registered ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                        {f.is_gst_registered ? "GST" : "Non-GST"}
                      </span>
                    </div>
                    <span className="font-semibold text-gold-700">{formatPaise(f.total)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full bg-gold-500" style={{ width: `${(f.total / data.revenue.total_revenue) * 100}%` }} />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{f.invoice_count} invoice{f.invoice_count !== 1 ? "s" : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Services */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-gold-700" />Top Services
          </h2>
          {data.topServices.length === 0 ? <Empty /> : (
            <div className="space-y-3">
              {data.topServices.map((s, i) => (
                <div key={s.service_name} className="flex items-center gap-3">
                  <span className="w-5 text-right text-xs font-bold text-muted-foreground">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-sm">
                      <span className="truncate font-medium">{s.service_name}</span>
                      <span className="ml-2 font-semibold text-gold-700">{formatPaise(s.total_revenue)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-light" style={{ width: `${(s.total_revenue / maxServiceRevenue) * 100}%` }} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{s.times_sold} time{s.times_sold !== 1 ? "s" : ""} sold</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Staff Performance */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-gold-700" />Staff Performance
          </h2>
          {data.staffPerformance.length === 0 ? <Empty /> : (
            <div className="space-y-3">
              {data.staffPerformance.map((s) => (
                <div key={s.staff_name} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full text-ink text-xs font-bold shrink-0" style={{ backgroundColor: s.color }}>
                    {s.staff_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{s.staff_name}</span>
                      <span className="font-semibold text-gold-700">{formatPaise(s.revenue_generated)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(s.revenue_generated / maxStaffRevenue) * 100}%`, backgroundColor: s.color }} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{s.appointments_completed} appointment{s.appointments_completed !== 1 ? "s" : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment Methods */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-gold-700" />Payment Methods
          </h2>
          {data.paymentBreakdown.length === 0 ? <Empty /> : (
            <div className="space-y-3">
              {data.paymentBreakdown.map((p) => {
                const Icon = paymentIcons[p.payment_method] || CreditCard;
                const totalPayments = data.paymentBreakdown.reduce((sum, x) => sum + x.count, 0);
                const pct = totalPayments > 0 ? Math.round((p.count / totalPayments) * 100) : 0;
                return (
                  <div key={p.payment_method} className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted"><Icon className="h-5 w-5" /></div>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium capitalize">{p.payment_method || "Unknown"}</span>
                        <span className="font-semibold text-gold-700">{formatPaise(p.total)}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-gold-500" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground w-10 text-right">{pct}%</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{p.count} transaction{p.count !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* GST Summary */}
      {data.revenue.total_tax > 0 && (
        <div className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold">GST Summary</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-sm text-muted-foreground">Taxable Value (Net)</p>
              <p className="text-lg font-bold">{formatPaise(netRevenue)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">CGST (2.5%)</p>
              <p className="text-lg font-bold">{formatPaise(data.revenue.total_cgst)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">SGST (2.5%)</p>
              <p className="text-lg font-bold">{formatPaise(data.revenue.total_sgst)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Tax</p>
              <p className="text-lg font-bold text-gold-700">{formatPaise(data.revenue.total_tax)}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ═══════════ Staff Commission Tab ═══════════ */

function CommissionTab({ data }: { data: CommissionRow[] | null }) {
  if (!data) return <LoadingSkeleton />;

  const totalCommission = data.reduce((s, r) => s + r.commission_earned, 0);
  const totalPayout = data.reduce((s, r) => s + r.total_payout, 0);

  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard icon={<UserCheck className="h-5 w-5" />} label="Total Commission" value={formatPaise(totalCommission)} sub={`${data.length} staff members`} accent />
        <KPICard icon={<IndianRupee className="h-5 w-5" />} label="Total Payout" value={formatPaise(totalPayout)} sub="Basic + Commission" />
        <KPICard icon={<Users className="h-5 w-5" />} label="Active Staff" value={String(data.filter((r) => r.appointments_done > 0).length)} sub={`of ${data.length} total`} />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="px-4 py-3 text-left font-semibold">Staff</th>
              <th className="px-4 py-3 text-left font-semibold">Role</th>
              <th className="px-4 py-3 text-right font-semibold">Appts</th>
              <th className="px-4 py-3 text-right font-semibold">Revenue</th>
              <th className="px-4 py-3 text-right font-semibold">Rate</th>
              <th className="px-4 py-3 text-right font-semibold">Commission</th>
              <th className="px-4 py-3 text-right font-semibold">Basic</th>
              <th className="px-4 py-3 text-right font-semibold text-gold-700">Total Payout</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="border-b border-border/40 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full text-ink text-xs font-bold" style={{ backgroundColor: r.color }}>
                      {r.staff_name[0]}
                    </div>
                    <span className="font-medium">{r.staff_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 capitalize text-muted-foreground">{r.role}</td>
                <td className="px-4 py-3 text-right">{r.appointments_done}</td>
                <td className="px-4 py-3 text-right">{formatPaise(r.net_revenue)}</td>
                <td className="px-4 py-3 text-right">{r.commission_pct}%</td>
                <td className="px-4 py-3 text-right font-medium">{formatPaise(r.commission_earned)}</td>
                <td className="px-4 py-3 text-right text-muted-foreground">{formatPaise(r.basic_salary)}</td>
                <td className="px-4 py-3 text-right font-bold text-gold-700">{formatPaise(r.total_payout)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border bg-muted/30">
              <td className="px-4 py-3 font-bold" colSpan={5}>Totals</td>
              <td className="px-4 py-3 text-right font-bold">{formatPaise(totalCommission)}</td>
              <td className="px-4 py-3 text-right font-bold">{formatPaise(data.reduce((s, r) => s + r.basic_salary, 0))}</td>
              <td className="px-4 py-3 text-right font-bold text-gold-700">{formatPaise(totalPayout)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

/* ═══════════ Daily Collection Tab ═══════════ */

function DailyTab({ data }: { data: DailyRow[] | null }) {
  if (!data) return <LoadingSkeleton />;

  const METHODS = ["cash", "card", "upi", "cheque", "gift_voucher"] as const;
  const METHOD_ICONS: Record<string, typeof Banknote> = { cash: Banknote, card: CreditCard, upi: Smartphone, cheque: FileText, gift_voucher: Receipt };
  const METHOD_LABELS: Record<string, string> = { cash: "Cash", card: "Card", upi: "UPI", cheque: "Cheque", gift_voucher: "Gift Voucher" };

  const grouped = new Map<string, Record<string, number> & { total: number; count: number }>();
  const seenMethods = new Set<string>();
  for (const row of data) {
    const existing = grouped.get(row.day) ?? { total: 0, count: 0 };
    existing[row.payment_method] = (existing[row.payment_method] as number ?? 0) + row.total;
    existing.total += row.total;
    existing.count += row.count;
    seenMethods.add(row.payment_method);
    grouped.set(row.day, existing);
  }
  const activeMethods = METHODS.filter((m) => seenMethods.has(m));

  const days = Array.from(grouped.entries()).sort(([a], [b]) => b.localeCompare(a));
  const grandTotal = days.reduce((s, [, d]) => s + d.total, 0);
  const cashTotal = days.reduce((s, [, d]) => s + ((d.cash as number) ?? 0), 0);
  const digitalTotal = days.reduce((s, [, d]) => s + ((d.card as number) ?? 0) + ((d.upi as number) ?? 0), 0);

  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard icon={<CalendarDays className="h-5 w-5" />} label="Total Collection" value={formatPaise(grandTotal)} sub={`${days.length} day${days.length !== 1 ? "s" : ""}`} accent />
        <KPICard icon={<Banknote className="h-5 w-5" />} label="Cash" value={formatPaise(cashTotal)} sub="Cash payments" />
        <KPICard icon={<Smartphone className="h-5 w-5" />} label="Digital (Card + UPI)" value={formatPaise(digitalTotal)} sub="Card & UPI payments" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-right font-semibold">Invoices</th>
              {activeMethods.map((m) => {
                const Icon = METHOD_ICONS[m] ?? CreditCard;
                return (
                  <th key={m} className="px-4 py-3 text-right font-semibold">
                    <div className="flex items-center justify-end gap-1"><Icon className="h-3.5 w-3.5" /> {METHOD_LABELS[m] ?? m}</div>
                  </th>
                );
              })}
              <th className="px-4 py-3 text-right font-semibold text-gold-700">Total</th>
            </tr>
          </thead>
          <tbody>
            {days.map(([day, d]) => (
              <tr key={day} className="border-b border-border/40 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3 font-medium">
                  {new Date(day + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                </td>
                <td className="px-4 py-3 text-right">{d.count}</td>
                {activeMethods.map((m) => {
                  const val = (d[m] as number) ?? 0;
                  return <td key={m} className="px-4 py-3 text-right">{val > 0 ? formatPaise(val) : "—"}</td>;
                })}
                <td className="px-4 py-3 text-right font-bold text-gold-700">{formatPaise(d.total)}</td>
              </tr>
            ))}
          </tbody>
          {days.length > 1 && (
            <tfoot>
              <tr className="border-t-2 border-border bg-muted/30">
                <td className="px-4 py-3 font-bold">Grand Total</td>
                <td className="px-4 py-3 text-right font-bold">{days.reduce((s, [, d]) => s + d.count, 0)}</td>
                {activeMethods.map((m) => (
                  <td key={m} className="px-4 py-3 text-right font-bold">{formatPaise(days.reduce((s, [, d]) => s + ((d[m] as number) ?? 0), 0))}</td>
                ))}
                <td className="px-4 py-3 text-right font-bold text-gold-700">{formatPaise(grandTotal)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}

/* ═══════════ Client Report Tab ═══════════ */

function ClientsTab({ data }: { data: ClientRow[] | null }) {
  if (!data) return <LoadingSkeleton />;

  const totalSpent = data.reduce((s, r) => s + r.total_spent, 0);
  const totalVisits = data.reduce((s, r) => s + r.visit_count, 0);

  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard icon={<Users className="h-5 w-5" />} label="Clients" value={String(data.length)} sub={`${totalVisits} total visits`} accent />
        <KPICard icon={<IndianRupee className="h-5 w-5" />} label="Total Revenue" value={formatPaise(totalSpent)} sub="From all clients" />
        <KPICard icon={<TrendingUp className="h-5 w-5" />} label="Avg per Client" value={data.length > 0 ? formatPaise(Math.round(totalSpent / data.length)) : "₹0"} sub="Average spend" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="px-4 py-3 text-left font-semibold">#</th>
              <th className="px-4 py-3 text-left font-semibold">Client</th>
              <th className="px-4 py-3 text-left font-semibold">Phone</th>
              <th className="px-4 py-3 text-right font-semibold">Visits</th>
              <th className="px-4 py-3 text-right font-semibold text-gold-700">Total Spent</th>
              <th className="px-4 py-3 text-right font-semibold">Last Visit</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={r.id} className="border-b border-border/40 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                <td className="px-4 py-3 font-medium">{r.name}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {formatPhone(r.phone)}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">{r.visit_count}</td>
                <td className="px-4 py-3 text-right font-bold text-gold-700">{formatPaise(r.total_spent)}</td>
                <td className="px-4 py-3 text-right text-muted-foreground">
                  {r.last_visit ? new Date(r.last_visit + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">No client data for this period</div>
        )}
      </div>
    </>
  );
}

/* ═══════════ Shared Components ═══════════ */

function KPICard({ icon, label, value, sub, accent }: { icon: React.ReactNode; label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className={`mt-2 text-2xl font-bold ${accent ? "text-gold-700" : ""}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground">No data yet</p>;
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 rounded-xl bg-muted" />)}
      </div>
      <div className="h-64 rounded-xl bg-muted" />
    </div>
  );
}
