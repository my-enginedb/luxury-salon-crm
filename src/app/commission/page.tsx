"use client";

import { useEffect, useState } from "react";
import { Award, IndianRupee, TrendingUp, Users } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface CommissionRow {
  name: string;
  appointments: number;
  revenue: number;
  commission_percent?: number;
  commission_earned: number;
}

const fmt = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
  { key: "all", label: "All" },
] as const;

export default function CommissionPage() {
  const { selectedBranch } = useBranch();
  const [period, setPeriod] = useState<string>("30d");
  const [data, setData] = useState<CommissionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?branch=${selectedBranch}&period=${period}`)
      .then((r) => r.json())
      .then((d) => setData(d.staff_performance ?? []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [selectedBranch, period]);

  const totalCommission = data.reduce((s, d) => s + d.commission_earned, 0);
  const highest = data.length
    ? data.reduce((best, d) => (d.commission_earned > best.commission_earned ? d : best), data[0])
    : null;
  const avg = data.length ? Math.round(totalCommission / data.length) : 0;

  const cards = [
    { label: "Total Commission Pool", value: fmt(totalCommission), icon: IndianRupee, color: "text-green-500" },
    { label: "Highest Earner", value: highest?.name ?? "—", icon: Award, color: "text-gold-500" },
    { label: "Average Commission", value: fmt(avg), icon: TrendingUp, color: "text-blue-500" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Commission & Incentives</h1>
        <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                period === p.key
                  ? "bg-gold-500 text-sidebar"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <div className={`rounded-lg bg-muted p-2 ${c.color}`}>
              <c.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <p className="text-lg font-semibold">{c.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Users className="h-4 w-4 text-gold-500" />
          <h2 className="font-semibold">Commission Breakdown</h2>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-muted rounded h-10 w-full" />
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No commission data for this period.
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-border">
              <tr>
                <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Staff Name</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Services Done</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Revenue Generated</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Commission Rate</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Commission Earned</th>
                <th className="px-5 py-2 text-center text-sm font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.name} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="px-5 py-3 font-medium">{row.name}</td>
                  <td className="px-5 py-3 text-sm text-right">{row.appointments}</td>
                  <td className="px-5 py-3 text-sm text-right font-mono">{fmt(row.revenue)}</td>
                  <td className="px-5 py-3 text-sm text-right">{row.commission_percent ?? "—"}%</td>
                  <td className="px-5 py-3 text-sm text-right font-mono text-green-500">{fmt(row.commission_earned)}</td>
                  <td className="px-5 py-3 text-center">
                    <span className="rounded-full bg-amber-500/15 text-amber-400 px-2 py-0.5 text-[10px] font-semibold">
                      Pending
                    </span>
                  </td>
                </tr>
              ))}
              <tr className="bg-muted/30 font-semibold">
                <td className="px-5 py-3">Total</td>
                <td className="px-5 py-3 text-right">
                  {data.reduce((s, d) => s + d.appointments, 0)}
                </td>
                <td className="px-5 py-3 text-right font-mono">
                  {fmt(data.reduce((s, d) => s + d.revenue, 0))}
                </td>
                <td className="px-5 py-3" />
                <td className="px-5 py-3 text-right font-mono text-green-500">{fmt(totalCommission)}</td>
                <td className="px-5 py-3" />
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
