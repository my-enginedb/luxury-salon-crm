"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

type Shift = "" | "morning" | "afternoon" | "fullday" | "off";

const SHIFTS: Shift[] = ["", "morning", "afternoon", "fullday", "off"];

const SHIFT_LABEL: Record<Shift, string> = {
  "": "—",
  morning: "Morning",
  afternoon: "Afternoon",
  fullday: "Full Day",
  off: "Off",
};

const SHIFT_TIME: Record<Shift, string> = {
  "": "",
  morning: "9 AM – 3 PM",
  afternoon: "3 PM – 9 PM",
  fullday: "9 AM – 9 PM",
  off: "",
};

const SHIFT_COLOR: Record<Shift, string> = {
  "": "",
  morning: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  afternoon: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  fullday: "bg-green-500/15 text-green-400 border-green-500/30",
  off: "bg-red-500/15 text-red-400 border-red-500/30",
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

interface StaffMember {
  id: string;
  name: string;
}

type RosterData = Record<string, Record<string, Shift>>;

export default function RosterPage() {
  const { selectedBranch } = useBranch();
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roster, setRoster] = useState<RosterData>({});
  const [loading, setLoading] = useState(true);

  const fetchRoster = useCallback(async () => {
    try {
      const from = fmtDate(weekStart);
      const to = fmtDate(addDays(weekStart, 6));
      const params = new URLSearchParams({ branch: selectedBranch, from, to });
      const res = await fetch(`/api/roster?${params}`);
      const data = await res.json();
      setRoster(typeof data === "object" && !Array.isArray(data) && !data.error ? data : {});
    } catch {
      setRoster({});
    }
  }, [selectedBranch, weekStart]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/staff?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((d) => setStaff(Array.isArray(d) ? d : d.staff ?? []))
      .catch(() => setStaff([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const cycleShift = useCallback(
    async (staffId: string, dayIdx: number) => {
      const dateKey = fmtDate(addDays(weekStart, dayIdx));
      const current: Shift = roster[staffId]?.[dateKey] ?? "";
      const nextIdx = (SHIFTS.indexOf(current) + 1) % SHIFTS.length;
      const nextShift = SHIFTS[nextIdx];

      setRoster((prev) => ({
        ...prev,
        [staffId]: { ...(prev[staffId] || {}), [dateKey]: nextShift },
      }));

      await fetch("/api/roster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staff_id: staffId,
          date: dateKey,
          shift: nextShift,
          branch_id: selectedBranch,
        }),
      });
    },
    [weekStart, roster, selectedBranch],
  );

  const weekEnd = addDays(weekStart, 6);
  const weekLabel = `${weekStart.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${weekEnd.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">Staff Roster</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWeekStart(addDays(weekStart, -7))}
            className="rounded-lg border border-border p-1.5 hover:bg-muted transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-medium min-w-[180px] text-center">{weekLabel}</span>
          <button
            onClick={() => setWeekStart(addDays(weekStart, 7))}
            className="rounded-lg border border-border p-1.5 hover:bg-muted transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => setWeekStart(getMonday(new Date()))}
            className="ml-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
          >
            This Week
          </button>
        </div>
      </div>

      <div className="flex gap-3 mb-4 flex-wrap">
        {(["morning", "afternoon", "fullday", "off"] as Shift[]).map((s) => (
          <span key={s} className={`text-[10px] font-medium rounded-full px-2.5 py-1 border ${SHIFT_COLOR[s]}`}>
            {SHIFT_LABEL[s]} {SHIFT_TIME[s] ? `(${SHIFT_TIME[s]})` : ""}
          </span>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-muted rounded h-12 w-full" />
            ))}
          </div>
        ) : staff.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No staff found for this branch.
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="px-4 py-2.5 text-left text-sm font-medium text-muted-foreground w-40">Staff</th>
                {DAYS.map((d, i) => {
                  const date = addDays(weekStart, i);
                  const isToday = fmtDate(date) === fmtDate(new Date());
                  return (
                    <th
                      key={d}
                      className={`px-2 py-2.5 text-center text-sm font-medium ${
                        isToday ? "text-gold-500" : "text-muted-foreground"
                      }`}
                    >
                      {d}
                      <span className="block text-[10px] font-normal">
                        {date.toLocaleDateString("en-IN", { day: "numeric" })}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {staff.map((m) => (
                <tr key={m.id} className="border-b border-border/40">
                  <td className="px-4 py-2 text-sm font-medium">{m.name}</td>
                  {DAYS.map((_, dayIdx) => {
                    const dateKey = fmtDate(addDays(weekStart, dayIdx));
                    const shift: Shift = roster[m.id]?.[dateKey] ?? "";
                    return (
                      <td key={dayIdx} className="px-1 py-1.5 text-center">
                        <button
                          onClick={() => cycleShift(m.id, dayIdx)}
                          className={`w-full rounded-md border px-1 py-1.5 text-[10px] font-medium transition-colors ${
                            shift ? SHIFT_COLOR[shift] : "border-border/50 text-muted-foreground/40 hover:bg-muted/50"
                          }`}
                        >
                          {shift ? SHIFT_LABEL[shift] : "—"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
