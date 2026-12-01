"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  Palmtree,
  Save,
  Plus,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBranch } from "@/components/providers/branch-provider";

type AttendanceStatus = "unmarked" | "present" | "absent" | "half_day" | "leave";

interface StaffAttendanceRow {
  staff_id: string;
  first_name: string;
  last_name: string;
  role: string;
  branch_id: string | null;
  attendance_id: string | null;
  status: AttendanceStatus | null;
  check_in: string | null;
  check_out: string | null;
  notes: string | null;
}

interface LeaveRequest {
  id: string;
  staff_id: string;
  staff_name: string;
  role: string;
  branch_id: string | null;
  leave_type: string;
  from_date: string;
  to_date: string;
  days: number;
  reason: string | null;
  status: string;
  approved_by_name: string | null;
  notes: string | null;
  created_at: string;
}

interface StaffOption {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

const STATUS_CFG: Record<AttendanceStatus, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  unmarked: { label: "Unmarked", color: "bg-muted text-muted-foreground border-border", icon: Clock },
  present: { label: "Present", color: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30", icon: CheckCircle2 },
  absent: { label: "Absent", color: "bg-red-500/15 text-red-500 border-red-500/30", icon: XCircle },
  half_day: { label: "Half Day", color: "bg-amber-500/15 text-amber-600 border-amber-500/30", icon: Clock },
  leave: { label: "Leave", color: "bg-blue-500/15 text-blue-600 border-blue-500/30", icon: Palmtree },
};

const LEAVE_STATUS_COLOR: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-600",
  approved: "bg-emerald-500/15 text-emerald-600",
  rejected: "bg-red-500/15 text-red-500",
};

function todayIST(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export default function AttendancePage() {
  const { branches, selectedBranch, setSelectedBranch } = useBranch();
  const [tab, setTab] = useState<"mark" | "leaves">("mark");
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<StaffAttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Map<string, { status: AttendanceStatus; check_in: string; check_out: string; notes: string }>>(new Map());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveFilter, setLeaveFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [showNewLeave, setShowNewLeave] = useState(false);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [newLeave, setNewLeave] = useState({
    staff_id: "",
    leave_type: "casual",
    from_date: "",
    to_date: "",
    reason: "",
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);

  useEffect(() => {
    const today = todayIST();
    Promise.resolve().then(() => {
      setDate(today);
      setNewLeave((p) => ({ ...p, from_date: today, to_date: today }));
    });
  }, []);

  const fetchAttendance = useCallback(() => {
    if (!date) return;
    const params = new URLSearchParams({ date });
    if (selectedBranch) params.set("branch", selectedBranch);
    fetch(`/api/attendance?${params}`)
      .then((r) => r.json())
      .then((data: StaffAttendanceRow[]) => {
        setRows(data);
        const map = new Map<string, { status: AttendanceStatus; check_in: string; check_out: string; notes: string }>();
        for (const row of data) {
          map.set(row.staff_id, {
            status: row.status ?? "unmarked",
            check_in: row.check_in ?? "",
            check_out: row.check_out ?? "",
            notes: row.notes ?? "",
          });
        }
        setEdits(map);
        setSaved(false);
      })
      .finally(() => setLoading(false));
  }, [date, selectedBranch]);

  const fetchLeaves = useCallback(() => {
    const params = new URLSearchParams();
    if (selectedBranch) params.set("branch", selectedBranch);
    if (leaveFilter !== "all") params.set("status", leaveFilter);
    fetch(`/api/leave-requests?${params}`)
      .then((r) => r.json())
      .then((data: LeaveRequest[]) => setLeaveRequests(data));
  }, [selectedBranch, leaveFilter]);

  useEffect(() => {
    if (tab === "mark") fetchAttendance();
    else fetchLeaves();
  }, [tab, fetchAttendance, fetchLeaves]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedBranch) params.set("branch", selectedBranch);
    fetch(`/api/staff?${params}`)
      .then((r) => r.json())
      .then((data: StaffOption[]) => setStaffList(data));
  }, [selectedBranch]);

  const updateField = (staffId: string, field: string, value: string) => {
    setEdits((prev) => {
      const next = new Map(prev);
      const current = next.get(staffId) ?? { status: "unmarked" as AttendanceStatus, check_in: "", check_out: "", notes: "" };
      next.set(staffId, { ...current, [field]: value });
      return next;
    });
    setSaved(false);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    const entries = rows.map((row) => {
      const edit = edits.get(row.staff_id);
      return {
        staff_id: row.staff_id,
        date,
        status: edit?.status ?? "unmarked",
        check_in: edit?.check_in || null,
        check_out: edit?.check_out || null,
        notes: edit?.notes || null,
      };
    });
    await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entries),
    });
    setSaving(false);
    setSaved(true);
  };

  const handleSubmitLeave = async () => {
    if (!newLeave.staff_id || !newLeave.from_date || !newLeave.to_date) return;
    setSubmittingLeave(true);
    await fetch("/api/leave-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newLeave),
    });
    setSubmittingLeave(false);
    setShowNewLeave(false);
    setNewLeave({ staff_id: "", leave_type: "casual", from_date: date || todayIST(), to_date: date || todayIST(), reason: "" });
    fetchLeaves();
  };

  const handleLeaveAction = async (id: string, status: "approved" | "rejected") => {
    await fetch("/api/leave-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    fetchLeaves();
  };

  const unmarkedCount = Array.from(edits.values()).filter((e) => e.status === "unmarked").length;
  const presentCount = Array.from(edits.values()).filter((e) => e.status === "present").length;
  const absentCount = Array.from(edits.values()).filter((e) => e.status === "absent").length;
  const halfDayCount = Array.from(edits.values()).filter((e) => e.status === "half_day").length;
  const leaveCount = Array.from(edits.values()).filter((e) => e.status === "leave").length;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Attendance & Leaves</h1>
        <div className="flex items-center gap-3">
          {branches.length > 1 && (
            <div className="relative">
              <select
                value={selectedBranch ?? ""}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="h-9 appearance-none rounded-lg border border-border bg-card pl-3 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              >
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-xl bg-muted/50 p-1">
        {(["mark", "leaves"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "mark" ? "Mark Attendance" : "Leave Requests"}
          </button>
        ))}
      </div>

      {tab === "mark" && (
        <>
          {/* Date picker + stats */}
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-44"
              />
            </div>
            <div className="flex items-center gap-3 text-sm">
              {unmarkedCount > 0 && (
                <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">{unmarkedCount} Unmarked</span>
              )}
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-600">{presentCount} Present</span>
              <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-red-500">{absentCount} Absent</span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-600">{halfDayCount} Half Day</span>
              <span className="rounded-full bg-blue-500/15 px-2.5 py-1 text-blue-600">{leaveCount} Leave</span>
            </div>
            <div className="ml-auto">
              <Button
                onClick={handleSaveAll}
                disabled={saving}
                className="bg-gold-500 text-ink hover:bg-gold-500/90"
              >
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {saved ? "Saved!" : "Save All"}
              </Button>
            </div>
          </div>

          {/* Attendance table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Role</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Check In</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Check Out</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Notes</th>
                </tr>
              </thead>
              <tbody>
                {loading && rows.length === 0 && Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`skel-${i}`} className="border-b border-border/40">
                    <td className="px-5 py-3"><div className="h-5 w-28 animate-pulse rounded bg-muted" /></td>
                    <td className="px-5 py-3"><div className="h-5 w-20 animate-pulse rounded bg-muted" /></td>
                    <td className="px-5 py-3"><div className="flex gap-1">{Array.from({ length: 4 }).map((__, j) => <div key={j} className="h-7 w-16 animate-pulse rounded bg-muted" />)}</div></td>
                    <td className="px-5 py-3"><div className="h-5 w-16 animate-pulse rounded bg-muted" /></td>
                    <td className="px-5 py-3"><div className="h-5 w-16 animate-pulse rounded bg-muted" /></td>
                    <td className="px-5 py-3"><div className="h-5 w-24 animate-pulse rounded bg-muted" /></td>
                  </tr>
                ))}
                {rows.map((row) => {
                  const edit = edits.get(row.staff_id);
                  const status = edit?.status ?? "unmarked";
                  return (
                    <tr key={row.staff_id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3 font-medium">
                        {row.first_name} {row.last_name}
                      </td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{row.role}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1">
                          {(Object.keys(STATUS_CFG) as AttendanceStatus[]).map((s) => {
                            const c = STATUS_CFG[s];
                            const Icon = c.icon;
                            return (
                              <button
                                key={s}
                                onClick={() => updateField(row.staff_id, "status", s)}
                                title={c.label}
                                className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition-colors ${
                                  status === s ? c.color : "border-transparent text-muted-foreground/50 hover:text-muted-foreground"
                                }`}
                              >
                                <Icon className="h-3 w-3" />
                                {c.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <Input
                          type="time"
                          value={edit?.check_in ?? ""}
                          onChange={(e) => updateField(row.staff_id, "check_in", e.target.value)}
                          className="h-8 w-28 text-sm"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <Input
                          type="time"
                          value={edit?.check_out ?? ""}
                          onChange={(e) => updateField(row.staff_id, "check_out", e.target.value)}
                          className="h-8 w-28 text-sm"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <Input
                          value={edit?.notes ?? ""}
                          onChange={(e) => updateField(row.staff_id, "notes", e.target.value)}
                          placeholder="Notes..."
                          className="h-8 text-sm"
                        />
                      </td>
                    </tr>
                  );
                })}
                {!loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                      No staff found for the selected branch
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "leaves" && (
        <>
          {/* Leave filter + new request */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex gap-1 rounded-lg bg-muted/50 p-1">
              {(["all", "pending", "approved", "rejected"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setLeaveFilter(f)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                    leaveFilter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <Button onClick={() => setShowNewLeave(!showNewLeave)} className="bg-gold-500 text-ink hover:bg-gold-500/90">
              <Plus className="mr-2 h-4 w-4" />
              Request Leave
            </Button>
          </div>

          {/* New leave form */}
          {showNewLeave && (
            <div className="mb-6 rounded-xl border border-border bg-card p-5">
              <h3 className="mb-4 font-semibold">New Leave Request</h3>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Staff *</label>
                  <div className="relative">
                    <select
                      value={newLeave.staff_id}
                      onChange={(e) => setNewLeave((p) => ({ ...p, staff_id: e.target.value }))}
                      className="h-10 w-full appearance-none rounded-md border border-input bg-background pl-3 pr-8 text-sm"
                    >
                      <option value="">Select staff</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Leave Type</label>
                  <div className="relative">
                    <select
                      value={newLeave.leave_type}
                      onChange={(e) => setNewLeave((p) => ({ ...p, leave_type: e.target.value }))}
                      className="h-10 w-full appearance-none rounded-md border border-input bg-background pl-3 pr-8 text-sm"
                    >
                      <option value="casual">Casual Leave</option>
                      <option value="sick">Sick Leave</option>
                      <option value="earned">Earned Leave</option>
                      <option value="unpaid">Unpaid Leave</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">From *</label>
                  <Input
                    type="date"
                    value={newLeave.from_date}
                    onChange={(e) => setNewLeave((p) => ({ ...p, from_date: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">To *</label>
                  <Input
                    type="date"
                    value={newLeave.to_date}
                    onChange={(e) => setNewLeave((p) => ({ ...p, to_date: e.target.value }))}
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-sm text-muted-foreground">Reason</label>
                  <Input
                    value={newLeave.reason}
                    onChange={(e) => setNewLeave((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="Reason for leave..."
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowNewLeave(false)}>Cancel</Button>
                <Button
                  onClick={handleSubmitLeave}
                  disabled={submittingLeave || !newLeave.staff_id}
                  className="bg-gold-500 text-ink hover:bg-gold-500/90"
                >
                  {submittingLeave ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </div>
          )}

          {/* Leave requests list */}
          <div className="space-y-3">
            {leaveRequests.map((lr) => (
              <div key={lr.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{lr.staff_name}</span>
                      <span className="text-sm text-muted-foreground">({lr.role})</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${LEAVE_STATUS_COLOR[lr.status] ?? ""}`}>
                        {lr.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="capitalize">{lr.leave_type.replace("_", " ")} Leave</span>
                      <span>{lr.from_date} → {lr.to_date}</span>
                      <span>{lr.days} day{lr.days > 1 ? "s" : ""}</span>
                    </div>
                    {lr.reason && <p className="mt-1 text-sm text-muted-foreground">{lr.reason}</p>}
                    {lr.approved_by_name && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {lr.status === "approved" ? "Approved" : "Rejected"} by {lr.approved_by_name}
                      </p>
                    )}
                  </div>
                  {lr.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleLeaveAction(lr.id, "approved")}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleLeaveAction(lr.id, "rejected")}
                        className="border-red-500/30 text-red-500 hover:bg-red-500/10"
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {leaveRequests.length === 0 && (
              <div className="rounded-xl border border-border bg-card p-10 text-center text-muted-foreground">
                No leave requests found
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
