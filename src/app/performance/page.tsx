"use client";

import { useEffect, useState } from "react";
import {
  TrendingUp,
  Award,
  BarChart3,
  Star,
  CheckCircle2,
  XCircle,
  Users,
  Loader2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
} from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { formatPaise } from "@/lib/types";

interface StaffPerf {
  id: string;
  name: string;
  role: string;
  total: number;
  completed: number;
  noShows: number;
  cancelled: number;
  revenue: number;
  commissionEarned: number;
  commissionPct: number;
}

interface PerfData {
  staff: StaffPerf[];
  summary: {
    totalRevenue: number;
    totalAppointments: number;
    totalCompleted: number;
    teamSize: number;
  };
}

const PERIODS = [
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
  { key: "all", label: "All Time" },
] as const;

interface ServiceLog {
  id: string;
  appointment_id: string;
  service_name: string;
  price: number;
  start_time: string | null;
  end_time: string | null;
  duration: number | null;
  line_status: string | null;
  date: string;
  client_name: string;
  appointment_status: string;
}

export default function PerformancePage() {
  const { selectedBranch: branchId } = useBranch();
  const [period, setPeriod] = useState<string>("30d");
  const [data, setData] = useState<PerfData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);
  const [staffLogs, setStaffLogs] = useState<Record<string, ServiceLog[]>>({});
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    setStaffLogs({});
    setExpandedStaff(null);
  }, [period, branchId]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (branchId) params.set("branch_id", branchId);
    params.set("period", period);
    fetch(`/api/staff-performance?${params}`)
      .then((r) => r.json())
      .then((d) => setData(d as PerfData))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [branchId, period]);

  const staff = data?.staff ?? [];
  const summary = data?.summary ?? {
    totalRevenue: 0,
    totalAppointments: 0,
    totalCompleted: 0,
    teamSize: 0,
  };
  const withAppts = staff.filter((s) => s.total > 0);
  const maxRevenue = withAppts.length > 0 ? withAppts[0].revenue : 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Staff Performance</h1>
        <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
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

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <SummaryCard
          label="Total Revenue"
          value={formatPaise(summary.totalRevenue)}
          icon={TrendingUp}
          color="text-emerald-500"
        />
        <SummaryCard
          label="Appointments"
          value={String(summary.totalAppointments)}
          icon={BarChart3}
          color="text-blue-500"
          sub={`${summary.totalCompleted} completed`}
        />
        <SummaryCard
          label="Team Size"
          value={String(summary.teamSize)}
          icon={Users}
          color="text-gold-500"
        />
        <SummaryCard
          label="Avg / Staff"
          value={
            withAppts.length > 0
              ? formatPaise(
                  Math.round(summary.totalRevenue / withAppts.length),
                )
              : formatPaise(0)
          }
          icon={Award}
          color="text-purple-500"
        />
      </div>

      {/* Leaderboard */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Star className="h-4 w-4 text-gold-500" />
          <h2 className="font-semibold">Staff Leaderboard</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-gold-500" />
          </div>
        ) : withAppts.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No performance data for this period.
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {withAppts.map((s, idx) => {
              const avg =
                s.completed > 0 ? Math.round(s.revenue / s.completed) : 0;
              const completionRate =
                s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
              const isTop = idx === 0 && s.revenue > 0;
              const barWidth =
                maxRevenue > 0
                  ? Math.max(4, Math.round((s.revenue / maxRevenue) * 100))
                  : 0;

              return (
                <div
                  key={s.id}
                  className={`px-5 py-4 ${isTop ? "bg-gold-500/5" : "hover:bg-muted/20"} transition-colors`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                        isTop
                          ? "bg-gold-500 text-sidebar"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{s.name}</p>
                        {isTop && (
                          <span className="text-[10px] font-semibold bg-gold-500/20 text-gold-700 rounded-full px-2 py-0.5 whitespace-nowrap">
                            TOP PERFORMER
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{s.role}</p>
                    </div>

                    <div className="hidden sm:grid grid-cols-4 gap-6 text-right">
                      <div>
                        <p className="text-xs text-muted-foreground">Appts</p>
                        <p className="text-sm font-semibold">
                          {s.completed}
                          <span className="text-muted-foreground font-normal">
                            /{s.total}
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Revenue</p>
                        <p className="text-sm font-semibold">
                          {formatPaise(s.revenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Commission
                        </p>
                        <p className="text-sm font-semibold text-emerald-600">
                          {formatPaise(s.commissionEarned)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Avg / Appt
                        </p>
                        <p className="text-sm font-semibold">
                          {formatPaise(avg)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Revenue bar + stats row for mobile, visual on desktop */}
                  <div className="mt-2 ml-12">
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gold-500 transition-all duration-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <div className="sm:hidden flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {formatPaise(s.revenue)}
                      </span>
                      <span>
                        {s.completed}/{s.total} appts
                      </span>
                      <span className="flex items-center gap-0.5">
                        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                        {completionRate}%
                      </span>
                      {s.noShows > 0 && (
                        <span className="flex items-center gap-0.5 text-red-500">
                          <XCircle className="h-3 w-3" />
                          {s.noShows}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (expandedStaff === s.id) {
                          setExpandedStaff(null);
                          return;
                        }
                        setExpandedStaff(s.id);
                        if (!staffLogs[s.id]) {
                          setLogsLoading(true);
                          const res = await fetch(`/api/staff/${s.id}/service-logs?period=${period}`);
                          if (res.ok) {
                            const logs = await res.json();
                            setStaffLogs((prev) => ({ ...prev, [s.id]: logs }));
                          }
                          setLogsLoading(false);
                        }
                      }}
                      className="mt-2 flex items-center gap-1 text-xs text-gold-700 hover:text-gold-800 font-medium transition-colors"
                    >
                      <ClipboardList className="h-3 w-3" />
                      Service Logs
                      {expandedStaff === s.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </button>
                  </div>

                  {expandedStaff === s.id && (
                    <div className="mt-3 ml-12">
                      {logsLoading && !staffLogs[s.id] ? (
                        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" /> Loading logs...
                        </div>
                      ) : (staffLogs[s.id] ?? []).length === 0 ? (
                        <p className="text-xs text-muted-foreground py-2">No service logs for this period.</p>
                      ) : (
                        <div className="rounded-lg border border-border overflow-hidden">
                          <table className="w-full text-xs">
                            <thead className="bg-muted/40">
                              <tr>
                                <th className="text-left px-3 py-2 font-medium text-muted-foreground">Date</th>
                                <th className="text-left px-3 py-2 font-medium text-muted-foreground">Client</th>
                                <th className="text-left px-3 py-2 font-medium text-muted-foreground">Service</th>
                                <th className="text-right px-3 py-2 font-medium text-muted-foreground">Amount</th>
                                <th className="text-center px-3 py-2 font-medium text-muted-foreground">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/40">
                              {(staffLogs[s.id] ?? []).map((log) => (
                                <tr key={log.id} className="hover:bg-muted/20">
                                  <td className="px-3 py-2 whitespace-nowrap">{log.date}</td>
                                  <td className="px-3 py-2 truncate max-w-[120px]">{log.client_name}</td>
                                  <td className="px-3 py-2 truncate max-w-[140px]">{log.service_name}</td>
                                  <td className="px-3 py-2 text-right font-medium">{formatPaise(log.price)}</td>
                                  <td className="px-3 py-2 text-center">
                                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      log.appointment_status === "completed" ? "bg-green-100 text-green-700" :
                                      log.appointment_status === "cancelled" ? "bg-gray-100 text-gray-600" :
                                      log.appointment_status === "no_show" ? "bg-red-100 text-red-700" :
                                      "bg-amber-100 text-amber-700"
                                    }`}>
                                      {(log.appointment_status || "").replace("_", " ")}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
      <div className={`rounded-lg bg-muted p-2 ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold">{value}</p>
        {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}
