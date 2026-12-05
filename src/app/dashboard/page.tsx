"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Users,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  UserCheck,
  Scissors,
  AlertCircle,
} from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { formatPaise } from "@/lib/types";

interface DashboardData {
  date: string;
  appointments: {
    total: number;
    completed: number;
    noShow: number;
    walkIns: number;
    upcoming: number;
    inService: number;
    checkedIn: number;
  };
  revenue: {
    total: number;
    paid: number;
    pending: number;
    invoiceCount: number;
  };
  clients: {
    total: number;
  };
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex items-start gap-3">
      <div className={`rounded-lg p-2 ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground font-medium">{label}</p>
        <p className="text-2xl font-bold mt-0.5">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function ApptStatusRow({
  label,
  count,
  icon: Icon,
  color,
}: {
  label: string;
  count: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between py-2 px-3">
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${color}`} />
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-sm font-semibold">{count}</span>
    </div>
  );
}

export default function DashboardPage() {
  const { selectedBranch: branchId } = useBranch();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ date: today });
    if (branchId) params.set("branch_id", branchId);
    fetch(`/api/dashboard?${params}`)
      .then((r) => r.json())
      .then((d) => setData(d as DashboardData))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [today, branchId]);

  if (loading) {
    return (
      <div className="p-6 animate-pulse space-y-6">
        <div className="h-7 w-48 rounded bg-muted" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-muted" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-48 rounded-xl bg-muted" />
          <div className="h-48 rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        <AlertCircle className="h-5 w-5 mr-2" />
        Failed to load dashboard data
      </div>
    );
  }

  const { appointments: a, revenue: r, clients: c } = data;
  const dateLabel = new Date(data.date + "T00:00").toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-lg font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">{dateLabel}</p>
      </div>

      {/* Top stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total Appointments"
          value={a.total}
          icon={Calendar}
          color="bg-blue-100 text-blue-700"
          sub={`${a.walkIns} walk-in${a.walkIns !== 1 ? "s" : ""}`}
        />
        <StatCard
          label="Today's Revenue"
          value={formatPaise(r.total)}
          icon={TrendingUp}
          color="bg-emerald-100 text-emerald-700"
          sub={`${r.invoiceCount} invoice${r.invoiceCount !== 1 ? "s" : ""}`}
        />
        <StatCard
          label="Completed"
          value={a.completed}
          icon={CheckCircle2}
          color="bg-green-100 text-green-700"
          sub={a.total > 0 ? `${Math.round((a.completed / a.total) * 100)}% completion` : undefined}
        />
        <StatCard
          label="Total Clients"
          value={c.total}
          icon={Users}
          color="bg-purple-100 text-purple-700"
        />
      </div>

      {/* Detail panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Appointment status breakdown */}
        <div className="rounded-xl border border-border bg-card">
          <div className="px-4 py-3 border-b border-border/50">
            <h2 className="text-sm font-semibold">Appointment Status</h2>
          </div>
          <div className="divide-y divide-border/30">
            <ApptStatusRow label="Upcoming" count={a.upcoming} icon={Clock} color="text-blue-500" />
            <ApptStatusRow label="Checked In" count={a.checkedIn} icon={UserCheck} color="text-amber-500" />
            <ApptStatusRow label="In Service" count={a.inService} icon={Scissors} color="text-gold-700" />
            <ApptStatusRow label="Completed" count={a.completed} icon={CheckCircle2} color="text-emerald-500" />
            <ApptStatusRow label="No Show" count={a.noShow} icon={XCircle} color="text-red-500" />
          </div>
        </div>

        {/* Revenue breakdown */}
        <div className="rounded-xl border border-border bg-card">
          <div className="px-4 py-3 border-b border-border/50">
            <h2 className="text-sm font-semibold">Revenue Breakdown</h2>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Paid</span>
              <span className="text-sm font-semibold text-emerald-600">{formatPaise(r.paid)}</span>
            </div>
            {r.total > 0 && (
              <div className="w-full bg-muted rounded-full h-2.5">
                <div
                  className="bg-emerald-500 h-2.5 rounded-full transition-all"
                  style={{ width: `${Math.min(100, (r.paid / r.total) * 100)}%` }}
                />
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-sm font-semibold text-amber-600">{formatPaise(r.pending)}</span>
            </div>
            <div className="pt-2 border-t border-border/50 flex items-center justify-between">
              <span className="text-sm font-medium">Total</span>
              <span className="text-base font-bold text-gold-700">{formatPaise(r.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
