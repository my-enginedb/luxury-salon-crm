"use client";

import { useEffect, useState } from "react";
import { TrendingUp, Award, BarChart3, Star } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface StaffPerf {
  name: string;
  appointments: number;
  revenue: number;
  commission_earned: number;
}

const fmt = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

const PERIODS = [
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
  { key: "all", label: "All Time" },
] as const;

export default function PerformancePage() {
  const { selectedBranch } = useBranch();
  const [period, setPeriod] = useState<string>("30d");
  const [data, setData] = useState<StaffPerf[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?branch=${selectedBranch}&period=${period}`)
      .then((r) => r.json())
      .then((d) => setData(d.staff_performance ?? []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [selectedBranch, period]);

  const sorted = [...data].sort((a, b) => b.revenue - a.revenue);
  const totalRevenue = data.reduce((s, d) => s + d.revenue, 0);
  const totalAppointments = data.reduce((s, d) => s + d.appointments, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Performance</h1>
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
        {[
          { label: "Total Revenue", value: fmt(totalRevenue), icon: TrendingUp, color: "text-green-500" },
          { label: "Total Appointments", value: String(totalAppointments), icon: BarChart3, color: "text-blue-500" },
          { label: "Team Size", value: String(data.length), icon: Award, color: "text-gold-500" },
        ].map((c) => (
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
          <Star className="h-4 w-4 text-gold-500" />
          <h2 className="font-semibold">Staff Leaderboard</h2>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-muted rounded h-16 w-full" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No performance data for this period.
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {sorted.map((s, idx) => {
              const avg = s.appointments > 0 ? Math.round(s.revenue / s.appointments) : 0;
              const isTop = idx === 0 && s.revenue > 0;
              return (
                <div
                  key={s.name}
                  className={`px-5 py-4 flex items-center gap-4 ${isTop ? "bg-gold-500/5" : "hover:bg-muted/20"}`}
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                      isTop
                        ? "bg-gold-500 text-sidebar"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {s.name}
                      {isTop && (
                        <span className="ml-2 text-[10px] font-semibold bg-gold-500/20 text-gold-500 rounded-full px-2 py-0.5">
                          TOP PERFORMER
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="grid grid-cols-4 gap-6 text-right">
                    <div>
                      <p className="text-xs text-muted-foreground">Appointments</p>
                      <p className="text-sm font-semibold">{s.appointments}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Revenue</p>
                      <p className="text-sm font-semibold">{fmt(s.revenue)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Commission</p>
                      <p className="text-sm font-semibold text-green-500">{fmt(s.commission_earned)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Avg / Appt</p>
                      <p className="text-sm font-semibold">{fmt(avg)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
