"use client";

import { useEffect, useRef, useState } from "react";


import { format, addDays, subDays, isToday } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  Play,
  UserCheck,
  BadgeCheck,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { NewAppointmentDialog } from "@/components/appointments/new-appointment-dialog";
import { AppointmentSidePanel } from "@/components/appointments/appointment-side-panel";
import { AppointmentListDialog } from "@/components/appointments/appointment-list-dialog";
import { useBranch } from "@/components/providers/branch-provider";
import type { Appointment, Staff, DayStats } from "@/lib/types";

const SLOT_H = 28;
const START_HOUR = 9;
const SLOT_COUNT = 48;

const TIME_SLOTS = Array.from({ length: SLOT_COUNT }, (_, i) => {
  const hour = Math.floor(i / 4) + START_HOUR;
  const min = (i % 4) * 15;
  return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
});

const STATUS_COLORS: Record<string, { bg: string; border: string }> = {
  upcoming: { bg: "bg-amber-50", border: "border-l-amber-400" },
  checked_in: { bg: "bg-blue-50", border: "border-l-blue-500" },
  in_progress: { bg: "bg-violet-50", border: "border-l-violet-500" },
  completed: { bg: "bg-green-50", border: "border-l-green-500" },
  paid: { bg: "bg-card", border: "border-l-gray-200" },
  no_show: { bg: "bg-red-50", border: "border-l-red-400" },
  cancelled: { bg: "bg-gray-50", border: "border-l-gray-400" },
};

export default function AppointmentsPage() {
  const { branches, firms, selectedBranch, setSelectedBranch } = useBranch();
  const [date, setDate] = useState<Date | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<DayStats>({ total: 0, completed: 0, checked_in: 0, in_service: 0, upcoming: 0, no_show: 0 });
  const [viewMode, setViewMode] = useState<"Day" | "Week" | "Staff" | "Room">("Day");
  const [showNewAppt, setShowNewAppt] = useState(false);
  const [walkInMode, setWalkInMode] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [prefillStaffId, setPrefillStaffId] = useState<string | undefined>();
  const [prefillTime, setPrefillTime] = useState<string | undefined>();
  const [nowMinutes, setNowMinutes] = useState(0);
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [listFilter, setListFilter] = useState<string | null>(null);
  const gridScrollRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      const now = new Date();
      setDate(now);
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    });
  }, []);

  const dateStr = date ? format(date, "yyyy-MM-dd") : "";
  const showNowLine = date ? isToday(date) : false;

  useEffect(() => {
    if (!selectedBranch || !dateStr) return;
    Promise.all([
      fetch(`/api/staff?branch=${selectedBranch}&service_only=true`).then((r) => r.json()),
      fetch(`/api/appointments?date=${dateStr}&branch=${selectedBranch}`).then((r) => r.json()),
    ]).then(([staffData, apptData]: [Staff[], { appointments: Appointment[]; stats: DayStats }]) => {
      setStaff(staffData);
      setAppointments(apptData.appointments);
      setStats(apptData.stats);
      setSelectedAppt((prev) => {
        if (!prev) return null;
        return apptData.appointments.find((a: Appointment) => a.id === prev.id) ?? null;
      });
    });
  }, [dateStr, selectedBranch, refreshKey]);

  useEffect(() => {
    const onPayment = () => setRefreshKey((k) => k + 1);
    window.addEventListener("salon:payment-collected", onPayment);
    return () => window.removeEventListener("salon:payment-collected", onPayment);
  }, []);

  useEffect(() => {
    if (!showNowLine) return;
    const id = setInterval(() => {
      const n = new Date();
      setNowMinutes(n.getHours() * 60 + n.getMinutes());
    }, 60_000);
    return () => clearInterval(id);
  }, [showNowLine]);

  const listAppointments =
    listFilter === "all"
      ? appointments
      : listFilter
        ? appointments.filter((a) => a.status === listFilter)
        : [];

  const listTitle: Record<string, string> = {
    all: "All Bookings",
    upcoming: "Upcoming",
    checked_in: "Checked In",
    in_progress: "In Service",
    completed: "Completed",
    no_show: "No Show",
  };

  const getStaffAppointments = (staffId: string) =>
    appointments.filter((a) => a.staff_id === staffId);

  const getSlotPosition = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    const totalMin = (h - START_HOUR) * 60 + m;
    return (totalMin / 15) * SLOT_H;
  };

  const nowLineTop = ((nowMinutes - START_HOUR * 60) / 15) * SLOT_H;

  useEffect(() => {
    if (!hasScrolledToNow.current && showNowLine && gridScrollRef.current && staff.length > 0) {
      hasScrolledToNow.current = true;
      const offset = Math.max(0, nowLineTop - 120);
      gridScrollRef.current.scrollTop = offset;
    }
  }, [showNowLine, staff.length, nowLineTop]);

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setRefreshKey((k) => k + 1);
  };

  const updateStaff = async (id: string, staffId: string) => {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staff_id: staffId }),
    });
    setSelectedAppt(null);
    setRefreshKey((k) => k + 1);
  };

  const handleSlotClick = (staffId: string, time: string) => {
    setPrefillStaffId(staffId);
    setPrefillTime(time);
    setWalkInMode(false);
    setShowNewAppt(true);
  };

  const getStatusIcon = (status: string, isPaid: number) => {
    if (status === "completed" && isPaid) {
      return <BadgeCheck className="h-3.5 w-3.5 text-gray-400" />;
    }
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />;
      case "in_progress":
        return <Play className="h-3 w-3 text-violet-600 fill-violet-600" />;
      case "checked_in":
        return <UserCheck className="h-3.5 w-3.5 text-blue-600" />;
      case "upcoming":
        return <Clock className="h-3.5 w-3.5 text-amber-600" />;
      case "no_show":
        return <XCircle className="h-3.5 w-3.5 text-red-500" />;
      default:
        return null;
    }
  };

  const staffCount = staff.length || 1;

  if (!date) return null;

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 48px - 24px)" }}>
      {/* Row 1: Branch, Date, spacer, action buttons */}
      <div className="mb-1 flex items-center gap-2">
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="rounded-md border border-border bg-card px-2 py-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setDate(subDays(date, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent transition-colors"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold whitespace-nowrap">
            {isToday(date) ? "Today" : format(date, "EEE")},{" "}
            {format(date, "d MMM yyyy")}
          </span>
          <button
            onClick={() => setDate(addDays(date, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent transition-colors"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1" />

        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={() => {
            setPrefillStaffId(undefined);
            setPrefillTime(undefined);
            setWalkInMode(true);
            setShowNewAppt(true);
          }}
        >
          <UserPlus className="mr-1 h-3.5 w-3.5" />
          Walk-in
        </Button>
        <Button
          size="sm"
          className="h-7 text-xs bg-gold-500 text-ink hover:bg-gold-500/90"
          onClick={() => {
            setPrefillStaffId(undefined);
            setPrefillTime(undefined);
            setWalkInMode(false);
            setShowNewAppt(true);
          }}
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          New
        </Button>
      </div>

      {/* Row 2: Stats, spacer, View tabs */}
      <div className="mb-1 flex items-center gap-2">
        <div className="flex items-center gap-1">
          <StatBadge icon={<CalendarIcon className="h-3.5 w-3.5 text-gold-700" />} value={stats.total} label="All" onClick={() => setListFilter("all")} />
          <StatBadge icon={<Clock className="h-3.5 w-3.5 text-amber-600" />} value={stats.upcoming} label="Upcoming" onClick={() => setListFilter("upcoming")} />
          <StatBadge icon={<UserCheck className="h-3.5 w-3.5 text-blue-600" />} value={stats.checked_in} label="Checked In" onClick={() => setListFilter("checked_in")} />
          <StatBadge icon={<Play className="h-3 w-3 text-violet-600 fill-violet-600" />} value={stats.in_service} label="In Service" onClick={() => setListFilter("in_progress")} />
          <StatBadge icon={<CheckCircle2 className="h-3.5 w-3.5 text-green-600" />} value={stats.completed} label="Done" onClick={() => setListFilter("completed")} />
          <StatBadge icon={<XCircle className="h-3.5 w-3.5 text-red-500" />} value={stats.no_show} label="No Show" onClick={() => setListFilter("no_show")} />
        </div>

        <div className="flex-1" />

        <div className="flex gap-0.5 rounded-md bg-muted p-0.5">
          {(["Day", "Week", "Staff", "Room"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={cn(
                "rounded px-3 py-1 text-xs font-medium transition-colors",
                viewMode === mode
                  ? "bg-gold-500 text-ink shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Day View Grid — CSS Grid */}
      <div className="flex-1 min-h-0 rounded-xl border border-border bg-card overflow-hidden">
        <div ref={gridScrollRef} className="h-full overflow-y-auto overflow-x-auto">
          <div
            className="grid"
            style={{
              gridTemplateColumns: `5rem repeat(${staffCount}, minmax(140px, 1fr))`,
              gridTemplateRows: `auto ${SLOT_COUNT * SLOT_H}px`,
            }}
          >
            {/* Corner cell (sticky top-left) */}
            <div className="sticky top-0 left-0 z-30 border-b border-r border-border bg-card" />

            {/* Staff header cells (sticky top) */}
            {staff.map((s) => (
              <div
                key={s.id}
                className="sticky top-0 z-20 flex items-center gap-3 border-b border-r border-border bg-card px-4 py-3 last:border-r-0"
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink text-sm font-bold"
                  style={{ backgroundColor: s.color }}
                >
                  {s.name[0]}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-sm">{s.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{s.role}</div>
                </div>
              </div>
            ))}

            {/* Time label column */}
            <div className="sticky left-0 z-10 bg-card">
              {TIME_SLOTS.map((slot) => {
                const min = parseInt(slot.split(":")[1], 10);
                const isHour = min === 0;
                const isHalf = min === 30;
                return (
                  <div
                    key={`time-${slot}`}
                    className={cn(
                      "flex items-start justify-end border-r pr-3 pt-0.5",
                      isHour ? "border-b border-border/60" : isHalf ? "border-b border-border/30" : "border-b border-border/15",
                    )}
                    style={{ height: `${SLOT_H}px` }}
                  >
                    {(isHour || isHalf) && (
                      <span className={cn("text-xs", isHour ? "font-medium text-muted-foreground" : "text-muted-foreground/60")}>
                        {formatTime12(slot)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Staff columns — slot cells + appointment cards in one relative container */}
            {staff.map((s, colIdx) => (
              <div key={s.id} className="relative border-r border-border/20 last:border-r-0">
                {/* Slot click targets */}
                {TIME_SLOTS.map((slot) => {
                  const min = parseInt(slot.split(":")[1], 10);
                  const isHour = min === 0;
                  const isHalf = min === 30;
                  return (
                    <div
                      key={`${slot}-${s.id}`}
                      className={cn(
                        "cursor-pointer hover:bg-accent/30 transition-colors",
                        isHour ? "border-b border-border/40" : isHalf ? "border-b border-border/20" : "border-b border-border/10",
                      )}
                      style={{ height: `${SLOT_H}px` }}
                      onClick={() => handleSlotClick(s.id, slot)}
                    />
                  );
                })}

                {/* Appointment cards (positioned on top of slots) */}
                {getStaffAppointments(s.id).map((appt) => {
                  const top = getSlotPosition(appt.start_time);
                  const height = (appt.duration / 15) * SLOT_H;
                  const serviceName = appt.services?.[0]?.name || "Service";
                  const colorKey = appt.status === "completed" && appt.is_paid ? "paid" : appt.status;
                  const colors = STATUS_COLORS[colorKey] ?? STATUS_COLORS.upcoming;
                  const isUnbilled = appt.status === "completed" && !appt.is_paid;

                  return (
                    <div
                      key={appt.id}
                      className={cn(
                        "absolute left-1 right-1 rounded-lg border-l-4 px-2.5 py-1.5 shadow-sm cursor-pointer transition-all hover:shadow-md hover:scale-[1.01] z-10",
                        colors.bg,
                        colors.border,
                      )}
                      style={{
                        top: `${top}px`,
                        height: `${Math.max(height - 2, 44)}px`,
                      }}
                      onClick={() => setSelectedAppt(appt)}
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
                        <div className="mt-0.5 shrink-0 flex items-center gap-1">
                          {appt.type === "walk_in" && (
                            <span className="rounded bg-orange-100 px-1 py-0.5 text-[9px] font-bold text-orange-700 leading-none">
                              WALK-IN
                            </span>
                          )}
                          {isUnbilled && (
                            <span className="rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-700 leading-none">
                              UNBILLED
                            </span>
                          )}
                          {getStatusIcon(appt.status, appt.is_paid)}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Now-line segment */}
                {showNowLine && nowLineTop > 0 && nowLineTop < SLOT_COUNT * SLOT_H && colIdx === 0 && (
                  <div
                    className="pointer-events-none absolute left-0 z-20"
                    style={{
                      top: `${nowLineTop}px`,
                      width: `calc(${staffCount} * 100%)`,
                    }}
                  >
                    <div className="flex items-center">
                      <div className="h-2.5 w-2.5 rounded-full bg-red-500 -ml-1" />
                      <div className="h-px flex-1 bg-red-500" />
                    </div>
                  </div>
                )}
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
        onCreated={() => setRefreshKey((k) => k + 1)}
        prefillStaffId={prefillStaffId}
        prefillTime={prefillTime}
        prefillWalkIn={walkInMode}
      />

      <AppointmentSidePanel
        appointment={selectedAppt}
        open={selectedAppt !== null}
        onClose={() => setSelectedAppt(null)}
        onStatusChange={(id, status) => {
          updateStatus(id, status);
          setSelectedAppt(null);
        }}
        staff={staff}
        onStaffChange={updateStaff}
        firms={firms}
        onPaymentComplete={() => setRefreshKey((k) => k + 1)}
      />

      <AppointmentListDialog
        appointments={listAppointments}
        title={listFilter ? listTitle[listFilter] ?? "" : ""}
        open={listFilter !== null}
        onOpenChange={(open) => { if (!open) setListFilter(null); }}
        onSelect={(appt) => { setListFilter(null); setSelectedAppt(appt); }}
      />
    </div>
  );
}

function StatBadge({ icon, value, label, onClick }: { icon: React.ReactNode; value: number; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="flex items-center gap-1 rounded-md border border-border/50 bg-card px-1.5 py-0.5 text-left transition-all cursor-pointer hover:border-gold-500/50 hover:bg-muted/30"
    >
      {icon}
      <span className="text-sm font-bold leading-none">{value}</span>
      <span className="text-[10px] text-muted-foreground leading-none hidden sm:inline">{label}</span>
    </button>
  );
}

function formatTime12(time: string) {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}
