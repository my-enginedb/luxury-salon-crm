"use client";

import { useEffect, useState } from "react";
import { TrendingUp, IndianRupee, Receipt, PieChart, ArrowRight } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { useWindowManager } from "@/components/workspace/window-manager-provider";

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
  { value: "all", label: "All" },
];

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

interface ReportData {
  gross_revenue: number;
  net_revenue: number;
  gst_collected: number;
  appointment_count: number;
  revenue_by_firm: { firm_name: string; gross: number; net: number; gst: number }[];
  top_services: { name: string; count: number; revenue: number }[];
  staff_performance: { name: string; appointments: number; revenue: number }[];
  payment_methods: { method: string; total: number }[];
  gst_summary: { cgst: number; sgst: number; total_tax: number; taxable_value: number };
}

const QUICK_LINKS: { id: string; label: string }[] = [
  { id: "sales-entries", label: "Sales Entries" },
  { id: "purchase-entries", label: "Purchase Entries" },
  { id: "payments-receipts", label: "Payments & Receipts" },
  { id: "expenses", label: "Expenses" },
  { id: "ledgers", label: "Ledgers" },
  { id: "gst-tax", label: "GST & Tax" },
  { id: "financial-reports", label: "Financial Reports" },
];

export default function AccountingDashboardPage() {
  const { selectedBranch } = useBranch();
  const { openWindow } = useWindowManager();
  const [period, setPeriod] = useState("30d");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?branch=${selectedBranch}&period=${period}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [selectedBranch, period]);

  const paymentTotal = data?.payment_methods?.reduce((s, p) => s + p.total, 0) || 1;
  const maxFirmGross = data?.revenue_by_firm?.reduce((m, f) => Math.max(m, f.gross), 1) || 1;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Accounting Dashboard</h1>
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${period === p.value ? "bg-gold-500 text-sidebar" : "text-muted-foreground hover:bg-muted"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-muted rounded-xl h-24" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Gross Revenue", value: fmt(data?.gross_revenue ?? 0), icon: TrendingUp, color: "text-green-500" },
              { label: "Net Revenue", value: fmt(data?.net_revenue ?? 0), icon: IndianRupee, color: "text-gold-500" },
              { label: "GST Collected", value: fmt(data?.gst_collected ?? 0), icon: Receipt, color: "text-blue-500" },
              { label: "Appointments", value: String(data?.appointment_count ?? 0), icon: PieChart, color: "text-purple-500" },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                  <span className="text-xs text-muted-foreground">{kpi.label}</span>
                </div>
                <p className="text-xl font-bold">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <h2 className="font-semibold text-sm">Revenue by Firm</h2>
              </div>
              <div className="p-5 space-y-3">
                {data?.revenue_by_firm?.length ? (
                  data.revenue_by_firm.map((f) => (
                    <div key={f.firm_name}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{f.firm_name}</span>
                        <span>{fmt(f.gross)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gold-500"
                          style={{ width: `${(f.gross / maxFirmGross) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No revenue data for this period</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <h2 className="font-semibold text-sm">Payment Methods</h2>
              </div>
              <div className="p-5 space-y-3">
                {data?.payment_methods?.length ? (
                  data.payment_methods.map((pm) => {
                    const pct = Math.round((pm.total / paymentTotal) * 100);
                    return (
                      <div key={pm.method} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-gold-500" />
                          <span className="text-sm font-medium capitalize">{pm.method}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">{pct}%</span>
                          <span className="text-sm font-medium w-24 text-right">{fmt(pm.total)}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground">No payment data</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="border-b border-border bg-muted/30 px-5 py-3">
              <h2 className="font-semibold text-sm">Quick Access</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border">
              {QUICK_LINKS.map((link) => (
                <button
                  key={link.id}
                  onClick={() => openWindow(link.id as never, link.label, link.id)}
                  className="flex items-center justify-between bg-card px-4 py-3 text-sm font-medium hover:bg-muted/50 transition-colors"
                >
                  {link.label}
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
