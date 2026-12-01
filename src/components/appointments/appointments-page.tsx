"use client";

import { useEffect, useState, useCallback } from "react";
import { format, addDays, subDays } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { NewAppointmentDialog } from "@/components/appointments/new-appointment-dialog";
import type { Appointment, Staff, Branch, DayStats } from "@/lib/types";

const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const hour = Math.floor(i / 2) + 9;
  const min = i % 2 === 0 ? "00" : "30";
  return `${String(hour).padStart(2, "0")}:${min}`;
});

export default function AppointmentsPage() {
  const [date, setDate] = useState<Date | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [staff, setStaff] = useState<Staff[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<DayStats>({ total: 0, completed: 0, in_service: 0, upcoming: 0, no_show: 0 });
  const [viewMode, setViewMode] = useState<"Day" | "Week" | "Staff" | "Room">("Day");
  const [showNewAppt, setShowNewAppt] = useState(false);

  useEffect(() => {
    setDate(new Date());
  }, []);

  const dateStr = date ? format(date, "yyyy-MM-dd") : "";

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((data) => {
        setBranches(data.branches);
        if (data.branches.length > 0) setSelectedBranch(data.branches[0].id);
      });
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedBranch || !dateStr) return;
    const [staffRes, apptRes] = await Promise.all([
      fetch(`/api/staff?branch=${selectedBranch}&service_only=true`),
      fetch(`/api/appointments?date=${dateStr}&branch=${selectedBranch}`),
    ]);
    const staffData = await staffRes.json();
    const apptData = await apptRes.json();
    setStaff(staffData);
    setAppointments(apptData.appointments);
    setStats(apptData.stats);
  }, [dateStr, selectedBranch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getStaffAppointments = (staffId: string) =>
    appointments.filter((a) => a.staff_id === staffId);

  const getSlotPosition = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    const totalMin = (h - 9) * 60 + m;
    return (totalMin / 30) * 56;
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchData();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "in_progress":
        return <Play className="h-3.5 w-3.5 text-blue-600 fill-blue-600" />;
      case "upcoming":
        return <ChevronRight className="h-4 w-4 text-amber-600" />;
      case "no_show":
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Appointments</h1>
        <Button
          onClick={() => setShowNewAppt(true)}
          className="bg-[#c8a45c] text-white hover:bg-[#a68940]"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Appointment
        </Button>
      </div>

      {/* Branch Selector & Date Navigation & View Tabs */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#c8a45c]"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          <div className="flex items-center gap-3">
            <button
              onClick={() => date && setDate(subDays(date, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-accent transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-lg font-semibold">
              {date ? `Today, ${format(date, "EEE d MMM yyyy")}` : "Loading..."}
            </span>
            <button
              onClick={() => date && setDate(addDays(date, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-accent transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {(["Day", "Week", "Staff", "Room"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
                viewMode === mode
                  ? "bg-[#c8a45c] text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="mb-6 grid grid-cols-5 gap-4">
        <StatCard icon={<CalendarIcon className="h-5 w-5 text-[#c8a45c]" />} label="Bookings" value={stats.total} />
        <StatCard icon={<CheckCircle2 className="h-5 w-5 text-green-600" />} label="Completed" value={stats.completed} />
        <StatCard icon={<Clock className="h-5 w-5 text-blue-600" />} label="In Service" value={stats.in_service} />
        <StatCard icon={<CalendarIcon className="h-5 w-5 text-amber-600" />} label="Upcoming" value={stats.upcoming} />
        <StatCard icon={<XCircle className="h-5 w-5 text-red-600" />} label="No Show" value={stats.no_show} />
      </div>

      {/* Day View Grid */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Staff Header */}
        <div className="flex border-b border-border bg-card sticky top-0 z-10">
          <div className="w-20 shrink-0 border-r border-border" />
          {staff.map((s) => (
            <div
              key={s.id}
              className="flex flex-1 items-center gap-3 border-r border-border px-4 py-3 last:border-r-0"
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full text-white text-sm font-bold"
                style={{ backgroundColor: s.color }}
              >
                {s.name[0]}
              </div>
              <div>
                <div className="font-semibold text-sm">{s.name}</div>
                <div className="text-xs text-muted-foreground">{s.role}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Time Grid */}
        <div className="relative overflow-y-auto" style={{ maxHeight: "calc(100vh - 380px)" }}>
          <div className="flex">
            {/* Time Column */}
            <div className="w-20 shrink-0 border-r border-border">
              {TIME_SLOTS.map((slot) => (
                <div
                  key={slot}
                  className="flex h-14 items-start justify-end border-b border-border/40 pr-3 pt-0.5"
                >
                  <span className="text-xs text-muted-foreground">
                    {formatTime12(slot)}
                  </span>
                </div>
              ))}
            </div>

            {/* Staff Columns */}
            {staff.map((s) => (
              <div key={s.id} className="relative flex-1 border-r border-border last:border-r-0">
                {TIME_SLOTS.map((slot) => (
                  <div key={slot} className="h-14 border-b border-border/20" />
                ))}

                {getStaffAppointments(s.id).map((appt) => {
                  const top = getSlotPosition(appt.start_time);
                  const height = (appt.duration / 30) * 56;
                  const serviceName = appt.services?.[0]?.name || "Service";

                  return (
                    <div
                      key={appt.id}
                      className="absolute left-1 right-1 rounded-lg border-l-4 px-2.5 py-1.5 shadow-sm cursor-pointer transition-all hover:shadow-md hover:scale-[1.01]"
                      style={{
                        top: `${top}px`,
                        height: `${Math.max(height - 2, 44)}px`,
                        backgroundColor: `${s.color}20`,
                        borderLeftColor: s.color,
                      }}
                      onClick={() => {
                        if (appt.status === "upcoming") updateStatus(appt.id, "in_progress");
                        else if (appt.status === "in_progress") updateStatus(appt.id, "completed");
                      }}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground leading-tight">
                            {appt.client_name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground mt-0.5">
                            {serviceName}
                            <span className="ml-1.5 opacity-60">({appt.duration}m)</span>
                          </p>
                        </div>
                        <div className="mt-0.5 shrink-0">{getStatusIcon(appt.status)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <NewAppointmentDialog
        open={showNewAppt}
        onOpenChange={setShowNewAppt}
        date={dateStr}
        staff={staff}
        branchId={selectedBranch}
        onCreated={fetchData}
      />
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
      {icon}
      <div>
        <span className="text-2xl font-bold">{value}</span>
        <span className="ml-2 text-sm text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

function formatTime12(time: string) {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}
