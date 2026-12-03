"use client";

import { useEffect, useState } from "react";
import { PieChart, TrendingUp, TrendingDown, IndianRupee, FileText } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface TopService {
  name: string;
  count: number;
  revenue: number;
}

interface FirmRevenue {
  firm_name: string;
  gross: number;
  net: number;
  gst: number;
}

interface ReportData {
  gross_revenue: number;
  net_revenue: number;
  gst_collected: number;
  total_appointments: number;
  top_services: TopService[];
  revenue_by_firm: FirmRevenue[];
}

type Period = "30d" | "90d" | "365d" | "all";

const fmt = (v: number) => `₹${(v / 100).toLocaleString("en-IN")}`;

const PERIODS: { key: Period; label: string }[] = [
  { key: "30d", label: "This Month" },
  { key: "90d", label: "This Quarter" },
  { key: "365d", label: "This Year" },
  { key: "all", label: "All Time" },
];

export default function FinancialReportsPage() {
  const { selectedBranch } = useBranch();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("30d");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?branch=${selectedBranch}&period=${period}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [selectedBranch, period]);

  const gross = data?.gross_revenue ?? 0;
  const gst = data?.gst_collected ?? 0;
  const net = data?.net_revenue ?? 0;

  const expensesRaw =
    typeof window !== "undefined"
      ? localStorage.getItem(`salon_expenses_${selectedBranch}`)
      : null;
  let totalExpenses = 0;
  if (expensesRaw) {
    try {
      const items = JSON.parse(expensesRaw) as { amount: number }[];
      totalExpenses = items.reduce((s, e) => s + e.amount, 0);
    } catch {
      /* ignore */
    }
  }

  const profit = net - totalExpenses;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <PieChart className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">Financial Reports</h1>
        </div>
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={
                period === p.key
                  ? "bg-gold-500 text-sidebar rounded-md px-3 py-1.5 text-xs font-medium"
                  : "text-muted-foreground hover:bg-muted rounded-md px-3 py-1.5 text-xs font-medium"
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-muted rounded h-24 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card overflow-hidden mb-6">
            <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-gold-700" />
              <h2 className="font-semibold">Profit & Loss Statement</h2>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex justify-between text-sm py-2">
                <span className="font-medium">Gross Revenue</span>
                <span className="font-medium">{fmt(gross)}</span>
              </div>
              <div className="flex justify-between text-sm py-2 text-muted-foreground">
                <span className="pl-4">Less: GST Collected</span>
                <span>({fmt(gst)})</span>
              </div>
              <div className="flex justify-between text-sm py-2 border-t border-border">
                <span className="font-semibold">Net Revenue</span>
                <span className="font-semibold">{fmt(net)}</span>
              </div>
              <div className="flex justify-between text-sm py-2 text-muted-foreground">
                <span className="pl-4">Less: Operating Expenses</span>
                {totalExpenses > 0 ? (
                  <span>({fmt(totalExpenses)})</span>
                ) : (
                  <span className="italic text-xs">No expense data — add via Expenses module</span>
                )}
              </div>
              <div className="flex justify-between text-sm py-3 border-t-2 border-border">
                <span className="font-bold text-base flex items-center gap-2">
                  {profit >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                  Net {profit >= 0 ? "Profit" : "Loss"}
                </span>
                <span
                  className={`font-bold text-base ${profit >= 0 ? "text-green-500" : "text-red-500"}`}
                >
                  {fmt(Math.abs(profit))}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <h2 className="font-semibold">Revenue by Service</h2>
              </div>
              {(data?.top_services ?? []).length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">No service data.</p>
              ) : (
                <div className="p-5 space-y-3">
                  {(data?.top_services ?? []).slice(0, 10).map((s, i) => (
                    <div key={s.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground w-4">{i + 1}.</span>
                        <span>{s.name}</span>
                        <span className="text-xs text-muted-foreground">×{s.count}</span>
                      </div>
                      <span className="font-medium">{fmt(s.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <h2 className="font-semibold">Revenue by Firm</h2>
              </div>
              {(data?.revenue_by_firm ?? []).length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">No firm data.</p>
              ) : (
                <table className="w-full">
                  <thead className="border-b border-border">
                    <tr>
                      <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Firm</th>
                      <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Gross</th>
                      <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">GST</th>
                      <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.revenue_by_firm ?? []).map((f) => (
                      <tr key={f.firm_name} className="border-b border-border/40 hover:bg-muted/20">
                        <td className="px-5 py-3 text-sm font-medium">{f.firm_name}</td>
                        <td className="px-5 py-3 text-sm text-right">{fmt(f.gross)}</td>
                        <td className="px-5 py-3 text-sm text-right text-muted-foreground">{fmt(f.gst)}</td>
                        <td className="px-5 py-3 text-sm text-right font-medium">{fmt(f.net)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-card p-5 text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Appointments</p>
              <p className="text-2xl font-bold">{data?.total_appointments ?? 0}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 text-center">
              <p className="text-sm text-muted-foreground mb-1">Avg per Appointment</p>
              <p className="text-2xl font-bold">
                {data?.total_appointments
                  ? fmt(Math.round(gross / data.total_appointments))
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 text-center">
              <p className="text-sm text-muted-foreground mb-1">Profit Margin</p>
              <p className={`text-2xl font-bold ${profit >= 0 ? "text-green-500" : "text-red-500"}`}>
                {net > 0 ? `${((profit / net) * 100).toFixed(1)}%` : "—"}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
