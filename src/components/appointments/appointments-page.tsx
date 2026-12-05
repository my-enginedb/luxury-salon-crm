"use client";

import { useEffect, useRef, useState } from "react";


import { format, addDays, subDays, isToday, startOfWeek, eachDayOfInterval, isSameDay } from "date-fns";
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
  const [weekAppointments, setWeekAppointments] = useState<Map<string, Appointment[]>>(new Map());
  const [selectedStaffIdx, setSelectedStaffIdx] = useState(0);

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
    hasScrolledToNow.current = false;
  }, [viewMode]);

  useEffect(() => {
    if (viewMode !== "Week" || !selectedBranch || !date) return;
    const ws = startOfWeek(date, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: ws, end: addDays(ws, 6) });
    Promise.all(
      days.map((d) => {
        const ds = format(d, "yyyy-MM-dd");
        return fetch(`/api/appointments?date=${ds}&branch=${selectedBranch}`)
          .then((r) => r.json())
          .then((data: { appointments: Appointment[] }) => [ds, data.appointments] as const);
      })
    ).then((results) => {
      const map = new Map<string, Appointment[]>();
      for (const [ds, appts] of results) map.set(ds, appts);
      setWeekAppointments(map);
    });
  }, [viewMode, selectedBranch, dateStr, refreshKey]);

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

  const getStaffAppointments = (staffId: string) => {
    const result: Array<Appointment & { _isLinked?: boolean; _linkedServiceNames?: string; _linkedDuration?: number }> = [];
    for (const a of appointments) {
      if (a.staff_id === staffId) {
        result.push(a);
      } else {
        const staffSvcs = a.services?.filter((svc) => svc.staff_id === staffId);
        if (staffSvcs && staffSvcs.length > 0) {
          result.push({
            ...a,
            _isLinked: true,
            _linkedServiceNames: staffSvcs.map((svc) => svc.name).join(", "),
            _linkedDuration: staffSvcs.reduce((sum, svc) => sum + (svc.duration || 0), 0) || a.duration,
          });
        }
      }
    }
    return result;
  };

  const getSlotPosition = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    const totalMin = (h - START_HOUR) * 60 + m;
    return (totalMin / 15) * SLOT_H;
  };

  const nowLineTop = ((nowMinutes - START_HOUR * 60) / 15) * SLOT_H;

  useEffect(() => {
    if (!hasScrolledToNow.current && showNowLine && gridScrollRef.current) {
      const offset = Math.max(0, nowLineTop - 120);
      gridScrollRef.current.scrollTop = offset;
      if (staff.length > 0) hasScrolledToNow.current = true;
    }
  }, [showNowLine, staff.length, nowLineTop, viewMode]);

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

  const displayStaff = viewMode === "Staff" && staff.length > 0
    ? [staff[Math.min(selectedStaffIdx, staff.length - 1)]]
    : staff;
  const staffCount = displayStaff.length || 1;
  const weekDays = date
    ? eachDayOfInterval({ start: startOfWeek(date, { weekStartsOn: 1 }), end: addDays(startOfWeek(date, { weekStartsOn: 1 }), 6) })
    : [];

  if (!date) return null;

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 48px - 24px)" }}>
      {/* Row 1: Branch, Date, spacer, action buttons */}
      <div className="mb-1 flex flex-wrap items-center gap-2">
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
            onClick={() => setDate(subDays(date, viewMode === "Week" ? 7 : 1))}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent transition-colors"
            aria-label={viewMode === "Week" ? "Previous week" : "Previous day"}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold whitespace-nowrap">
            {viewMode === "Week"
              ? `${format(weekDays[0], "d MMM")} – ${format(weekDays[6], "d MMM yyyy")}`
              : `${isToday(date) ? "Today" : format(date, "EEE")}, ${format(date, "d MMM yyyy")}`}
          </span>
          <button
            onClick={() => setDate(addDays(date, viewMode === "Week" ? 7 : 1))}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent transition-colors"
            aria-label={viewMode === "Week" ? "Next week" : "Next day"}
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
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
          <StatBadge icon={<CalendarIcon className="h-3.5 w-3.5 text-gold-700" />} value={stats.total} label="All" onClick={() => setListFilter("all")} />
          <StatBadge icon={<Clock className="h-3.5 w-3.5 text-amber-600" />} value={stats.upcoming} label="Upcoming" onClick={() => setListFilter("upcoming")} />
          <StatBadge icon={<UserCheck className="h-3.5 w-3.5 text-blue-600" />} value={stats.checked_in} label="Checked In" onClick={() => setListFilter("checked_in")} />
          <StatBadge icon={<Play className="h-3 w-3 text-violet-600 fill-violet-600" />} value={stats.in_service} label="In Service" onClick={() => setListFilter("in_progress")} />
          <StatBadge icon={<CheckCircle2 className="h-3.5 w-3.5 text-green-600" />} value={stats.completed} label="Done" onClick={() => setListFilter("completed")} />
          <StatBadge icon={<XCircle className="h-3.5 w-3.5 text-red-500" />} value={stats.no_show} label="No Show" onClick={() => setListFilter("no_show")} />
        </div>

        <div className="flex-1" />

        <div className="flex gap-0.5 rounded-md bg-muted p-0.5 shrink-0">
          {(["Day", "Week", "Staff", "Room"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => mode !== "Room" && setViewMode(mode)}
              disabled={mode === "Room"}
              title={mode === "Room" ? "Coming soon" : undefined}
              className={cn(
                "rounded px-3 py-1 text-xs font-medium transition-colors",
                mode === "Room"
                  ? "text-muted-foreground/40 cursor-not-allowed"
                  : viewMode === mode
                    ? "bg-gold-500 text-ink shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Grid area — conditional on viewMode */}
      {viewMode === "Room" ? (
        <div className="flex-1 min-h-0 rounded-xl border border-border bg-card flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <CalendarIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium">Room View</p>
            <p className="text-xs mt-1">Coming soon</p>
          </div>
        </div>
      ) : viewMode === "Week" ? (
        <div className="flex-1 min-h-0 rounded-xl border border-border bg-card overflow-hidden">
          <div ref={gridScrollRef} className="h-full overflow-y-auto overflow-x-auto">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `5rem repeat(7, minmax(100px, 1fr))`,
                gridTemplateRows: `auto ${SLOT_COUNT * SLOT_H}px`,
              }}
            >
              <div className="sticky top-0 left-0 z-30 border-b border-r border-border bg-card h-11" />

              {weekDays.map((d) => {
                const isCurrent = isToday(d);
                const isSelected = isSameDay(d, date);
                return (
                  <div
                    key={format(d, "yyyy-MM-dd")}
                    className={cn(
                      "sticky top-0 z-20 border-b border-r border-border bg-card px-2 py-2 text-center cursor-pointer hover:bg-accent/30 last:border-r-0",
                      isCurrent && "bg-gold-50",
                    )}
                    onClick={() => { setDate(d); setViewMode("Day"); }}
                  >
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{format(d, "EEE")}</div>
                    <div className={cn(
                      "text-sm font-bold",
                      isCurrent && "text-gold-700",
                      isSelected && !isCurrent && "text-primary",
                    )}>{format(d, "d")}</div>
                  </div>
                );
              })}

              <div className="sticky left-0 z-10 bg-card">
                {TIME_SLOTS.map((slot) => {
                  const min = parseInt(slot.split(":")[1], 10);
                  const isHour = min === 0;
                  const isHalf = min === 30;
                  return (
                    <div
                      key={`time-w-${slot}`}
                      className={cn(
                        "flex items-start justify-end border-r border-r-gold-light/60 pr-3 pt-0.5",
                        isHour ? "border-b border-gold-light/70" : isHalf ? "border-b border-gold-light/40" : "border-b border-gold-light/20",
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

              {weekDays.map((d) => {
                const ds = format(d, "yyyy-MM-dd");
                const dayAppts = weekAppointments.get(ds) || [];
                const isCurrent = isToday(d);
                return (
                  <div key={`col-${ds}`} className={cn("relative border-r border-gold-light/60 last:border-r-0", isCurrent && "bg-gold-50/30")}>
                    {TIME_SLOTS.map((slot) => {
                      const min = parseInt(slot.split(":")[1], 10);
                      const isHour = min === 0;
                      const isHalf = min === 30;
                      return (
                        <div
                          key={`${slot}-${ds}`}
                          className={cn(
                            "cursor-pointer transition-colors",
                            isHour ? "border-b border-gold-light/70" : isHalf ? "border-b border-gold-light/40" : "border-b border-gold-light/20",
                          )}
                          style={{ height: `${SLOT_H}px`, backgroundColor: "color-mix(in srgb, var(--gold-light) 18%, transparent)" }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "color-mix(in srgb, var(--gold-light) 35%, transparent)"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "color-mix(in srgb, var(--gold-light) 18%, transparent)"; }}
                          onClick={() => { setDate(d); setViewMode("Day"); }}
                        />
                      );
                    })}

                    {dayAppts.map((appt) => {
                      const top = getSlotPosition(appt.start_time);
                      const height = (appt.duration / 15) * SLOT_H;
                      return (
                        <div
                          key={appt.id}
                          className="absolute left-0.5 right-0.5 rounded-md px-1.5 py-0.5 text-[10px] shadow-sm cursor-pointer z-10 border-l-[3px] hover:shadow-md transition-shadow"
                          style={{
                            top: `${top}px`,
                            height: `${Math.max(height - 2, 22)}px`,
                            backgroundColor: `${appt.staff_color}18`,
                            borderLeftColor: appt.staff_color,
                          }}
                          onClick={(e) => { e.stopPropagation(); setSelectedAppt(appt); }}
                        >
                          <p className="truncate font-semibold leading-tight text-foreground">{appt.client_name}</p>
                          {height > 28 && (
                            <p className="truncate text-muted-foreground leading-tight">{appt.services?.[0]?.name}</p>
                          )}
                        </div>
                      );
                    })}

                    {showNowLine && isCurrent && nowLineTop > 0 && nowLineTop < SLOT_COUNT * SLOT_H && (
                      <div className="pointer-events-none absolute left-0 right-0 z-20" style={{ top: `${nowLineTop}px` }}>
                        <div className="flex items-center">
                          <div className="h-2 w-2 rounded-full bg-red-500 -ml-0.5" />
                          <div className="h-px flex-1 bg-red-500" />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 rounded-xl border border-border bg-card overflow-hidden flex flex-col">
          {viewMode === "Staff" && staff.length > 0 && (
            <div className="flex items-center gap-1 border-b border-border px-3 py-2 overflow-x-auto shrink-0">
              {staff.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStaffIdx(idx)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                    selectedStaffIdx === idx
                      ? "text-ink shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                  style={selectedStaffIdx === idx ? { backgroundColor: s.color } : undefined}
                >
                  <div
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: selectedStaffIdx === idx ? "rgba(255,255,255,0.4)" : s.color }}
                  />
                  {s.name}
                </button>
              ))}
            </div>
          )}
          <div ref={gridScrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `5rem repeat(${staffCount}, minmax(90px, 1fr))`,
                gridTemplateRows: `auto ${SLOT_COUNT * SLOT_H}px`,
              }}
            >
              <div className="sticky top-0 left-0 z-30 border-b border-r border-border bg-card h-14" />

              {displayStaff.map((s) => (
                <div
                  key={s.id}
                  className="sticky top-0 z-20 flex flex-col items-center justify-center gap-1 border-b border-r border-border bg-card px-1 py-2 last:border-r-0"
                  title={`${s.name} — ${s.role}`}
                >
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <div className="w-full text-center min-w-0">
                    <div className="truncate font-semibold text-[11px] leading-tight">{s.name.split(" ")[0]}</div>
                    <div className="truncate text-[10px] text-muted-foreground leading-tight">{s.role}</div>
                  </div>
                </div>
              ))}

              <div className="sticky left-0 z-10 bg-card">
                {TIME_SLOTS.map((slot) => {
                  const min = parseInt(slot.split(":")[1], 10);
                  const isHour = min === 0;
                  const isHalf = min === 30;
                  return (
                    <div
                      key={`time-${slot}`}
                      className={cn(
                        "flex items-start justify-end border-r border-r-gold-light/60 pr-3 pt-0.5",
                        isHour ? "border-b border-gold-light/70" : isHalf ? "border-b border-gold-light/40" : "border-b border-gold-light/20",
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

              {displayStaff.map((s, colIdx) => (
                <div key={s.id} className="relative border-r border-gold-light/60 last:border-r-0">
                  {TIME_SLOTS.map((slot) => {
                    const min = parseInt(slot.split(":")[1], 10);
                    const isHour = min === 0;
                    const isHalf = min === 30;
                    return (
                      <div
                        key={`${slot}-${s.id}`}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isHour ? "border-b border-gold-light/70" : isHalf ? "border-b border-gold-light/40" : "border-b border-gold-light/20",
                        )}
                        style={{ height: `${SLOT_H}px`, backgroundColor: "color-mix(in srgb, var(--gold-light) 18%, transparent)" }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "color-mix(in srgb, var(--gold-light) 35%, transparent)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "color-mix(in srgb, var(--gold-light) 18%, transparent)"; }}
                        onClick={() => handleSlotClick(s.id, slot)}
                      />
                    );
                  })}

                  {getStaffAppointments(s.id).map((appt) => {
                    const isLinked = !!(appt as unknown as Record<string, unknown>)._isLinked;
                    const linkedNames = (appt as unknown as Record<string, unknown>)._linkedServiceNames as string | undefined;
                    const linkedDur = (appt as unknown as Record<string, unknown>)._linkedDuration as number | undefined;
                    const top = getSlotPosition(appt.start_time);
                    const displayDuration = isLinked && linkedDur ? linkedDur : appt.duration;
                    const height = (appt.duration / 15) * SLOT_H;
                    const serviceName = isLinked && linkedNames ? linkedNames : (appt.services?.[0]?.name || "Service");
                    const colorKey = appt.status === "completed" && appt.is_paid ? "paid" : appt.status;
                    const colors = STATUS_COLORS[colorKey] ?? STATUS_COLORS.upcoming;
                    const isUnbilled = appt.status === "completed" && !appt.is_paid;

                    return (
                      <div
                        key={isLinked ? `${appt.id}-linked` : appt.id}
                        className={cn(
                          "absolute left-0.5 right-0.5 rounded-lg border-l-4 px-1.5 py-1 shadow-sm cursor-pointer transition-all hover:shadow-md hover:scale-[1.01] z-10",
                          colors.bg,
                          colors.border,
                          isLinked && "border-l-dashed",
                        )}
                        style={{
                          top: `${top}px`,
                          height: `${Math.max(height - 2, 44)}px`,
                        }}
                        onClick={() => setSelectedAppt(appt)}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="shrink-0">{getStatusIcon(appt.status, appt.is_paid)}</span>
                            <p className="truncate text-xs font-semibold text-foreground leading-tight">
                              {appt.client_name}
                            </p>
                            {isLinked && (
                              <span className="shrink-0 inline-flex items-center justify-center rounded-full bg-gold-700 text-white text-[9px] font-bold w-4 h-4 leading-none">#</span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-muted-foreground mt-0.5 leading-tight">
                            {serviceName}
                            <span className="ml-1 opacity-60">({displayDuration}m)</span>
                          </p>
                          {(appt.type === "walk_in" || isUnbilled || isLinked) && (
                            <div className="flex items-center gap-1 mt-0.5">
                              {isLinked && (
                                <span className="rounded bg-gold-100 px-1 py-0.5 text-[8px] font-bold text-gold-700 leading-none">
                                  SHARED
                                </span>
                              )}
                              {appt.type === "walk_in" && (
                                <span className="rounded bg-orange-100 px-1 py-0.5 text-[8px] font-bold text-orange-700 leading-none">
                                  WALK-IN
                                </span>
                              )}
                              {isUnbilled && (
                                <span className="rounded bg-amber-100 px-1 py-0.5 text-[8px] font-bold text-amber-700 leading-none">
                                  UNBILLED
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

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
      )}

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
        onReschedule={() => { setSelectedAppt(null); setRefreshKey((k) => k + 1); }}
        onServicesUpdated={() => setRefreshKey((k) => k + 1)}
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
      <span className="text-[10px] text-muted-foreground leading-none">{label}</span>
    </button>
  );
}

function formatTime12(time: string) {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}
