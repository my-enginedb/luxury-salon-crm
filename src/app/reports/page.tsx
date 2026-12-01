"use client";

import { useEffect, useState } from "react";
import {
  IndianRupee,
  BarChart3,
  Users,
  TrendingUp,
  Receipt,
  CreditCard,
  Banknote,
  Smartphone,
  ArrowUpRight,
} from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { formatPaise } from "@/lib/types";

type Period = "today" | "7d" | "30d" | "90d" | "all";

function periodDates(period: Period): { from: string; to: string } | null {
  if (period === "all") return null;
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  const offset =
    period === "today" ? 0 : period === "7d" ? 6 : period === "30d" ? 29 : 89;
  const from = new Date(now.getTime() - offset * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

const PERIOD_LABELS: Record<Period, string> = {
  today: "Today",
  "7d": "7 Days",
  "30d": "30 Days",
  "90d": "90 Days",
  all: "All Time",
};

interface ReportData {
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

export default function ReportsPage() {
  const { branches, selectedBranch, setSelectedBranch } = useBranch();
  const [data, setData] = useState<ReportData | null>(null);
  const [period, setPeriod] = useState<Period>("30d");

  useEffect(() => {
    if (!selectedBranch) return;
    const params = new URLSearchParams({ branch: selectedBranch });
    const dates = periodDates(period);
    if (dates) {
      params.set("from", dates.from);
      params.set("to", dates.to);
    }
    fetch(`/api/reports?${params.toString()}`)
      .then((r) => r.json())
      .then(setData);
  }, [selectedBranch, period]);

  if (!data) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-muted" />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  const netRevenue = data.revenue.total_subtotal - data.revenue.total_discount;
  const maxServiceRevenue = Math.max(
    ...data.topServices.map((s) => s.total_revenue),
    1
  );
  const maxStaffRevenue = Math.max(
    ...data.staffPerformance.map((s) => s.revenue_generated),
    1
  );

  const paymentIcons: Record<string, typeof Banknote> = {
    cash: Banknote,
    card: CreditCard,
    upi: Smartphone,
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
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
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          icon={<IndianRupee className="h-5 w-5" />}
          label="Gross Revenue"
          value={formatPaise(data.revenue.total_revenue)}
          sub={`${data.revenue.invoice_count} invoices (incl. tax)`}
          accent
        />
        <KPICard
          icon={<Receipt className="h-5 w-5" />}
          label="Net Revenue"
          value={formatPaise(netRevenue)}
          sub={data.revenue.total_discount > 0 ? `After ${formatPaise(data.revenue.total_discount)} discount` : "Before tax"}
        />
        <KPICard
          icon={<TrendingUp className="h-5 w-5" />}
          label="GST Collected"
          value={formatPaise(data.revenue.total_tax)}
          sub={`CGST ${formatPaise(data.revenue.total_cgst)} + SGST ${formatPaise(data.revenue.total_sgst)}`}
        />
        <KPICard
          icon={<Users className="h-5 w-5" />}
          label="Appointments"
          value={String(data.appointmentStats.total)}
          sub={`${data.appointmentStats.completed} done · ${data.appointmentStats.upcoming} upcoming`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue by Firm */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-gold-700" />
            Revenue by Firm
          </h2>
          {data.revenueByFirm.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet</p>
          ) : (
            <div className="space-y-3">
              {data.revenueByFirm.map((f) => (
                <div key={f.firm_name}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{f.firm_name}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                          f.is_gst_registered
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {f.is_gst_registered ? "GST" : "Non-GST"}
                      </span>
                    </div>
                    <span className="font-semibold text-gold-700">
                      {formatPaise(f.total)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gold-500"
                      style={{
                        width: `${(f.total / data.revenue.total_revenue) * 100}%`,
                      }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {f.invoice_count} invoice{f.invoice_count !== 1 ? "s" : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Services */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-gold-700" />
            Top Services
          </h2>
          {data.topServices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet</p>
          ) : (
            <div className="space-y-3">
              {data.topServices.map((s, i) => (
                <div key={s.service_name} className="flex items-center gap-3">
                  <span className="w-5 text-right text-xs font-bold text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-sm">
                      <span className="truncate font-medium">{s.service_name}</span>
                      <span className="ml-2 font-semibold text-gold-700">
                        {formatPaise(s.total_revenue)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-light"
                        style={{
                          width: `${(s.total_revenue / maxServiceRevenue) * 100}%`,
                        }}
                      />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {s.times_sold} time{s.times_sold !== 1 ? "s" : ""} sold
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Staff Performance */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-gold-700" />
            Staff Performance
          </h2>
          {data.staffPerformance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet</p>
          ) : (
            <div className="space-y-3">
              {data.staffPerformance.map((s) => (
                <div key={s.staff_name} className="flex items-center gap-3">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full text-ink text-xs font-bold shrink-0"
                    style={{ backgroundColor: s.color }}
                  >
                    {s.staff_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{s.staff_name}</span>
                      <span className="font-semibold text-gold-700">
                        {formatPaise(s.revenue_generated)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(s.revenue_generated / maxStaffRevenue) * 100}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {s.appointments_completed} appointment{s.appointments_completed !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment Breakdown */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-gold-700" />
            Payment Methods
          </h2>
          {data.paymentBreakdown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet</p>
          ) : (
            <div className="space-y-3">
              {data.paymentBreakdown.map((p) => {
                const Icon = paymentIcons[p.payment_method] || CreditCard;
                const totalPayments = data.paymentBreakdown.reduce(
                  (sum, x) => sum + x.count,
                  0
                );
                const pct = totalPayments > 0 ? Math.round((p.count / totalPayments) * 100) : 0;
                return (
                  <div key={p.payment_method} className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium capitalize">
                          {p.payment_method || "Unknown"}
                        </span>
                        <span className="font-semibold text-gold-700">
                          {formatPaise(p.total)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gold-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-10 text-right">
                          {pct}%
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {p.count} transaction{p.count !== 1 ? "s" : ""}
                      </p>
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
              <p className="text-lg font-bold">
                {formatPaise(netRevenue)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">CGST (9%)</p>
              <p className="text-lg font-bold">{formatPaise(data.revenue.total_cgst)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">SGST (9%)</p>
              <p className="text-lg font-bold">{formatPaise(data.revenue.total_sgst)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Tax</p>
              <p className="text-lg font-bold text-gold-700">
                {formatPaise(data.revenue.total_tax)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KPICard({
  icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className={`mt-2 text-2xl font-bold ${accent ? "text-gold-700" : ""}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
