"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Save, Phone, Mail, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBranch } from "@/components/providers/branch-provider";
import { useToast } from "@/components/providers/toast-provider";
import type { Staff } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";

const ROLES = ["Hairstylist", "Senior Hairstylist", "Receptionist", "Accountant", "Office Assistant", "Driver", "Manager"];

export default function StaffDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { branches, firms } = useBranch();
  const { toast } = useToast();

  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [commissionPct, setCommissionPct] = useState("");
  const [basicSalary, setBasicSalary] = useState("");
  const [role, setRole] = useState("");
  const [designation, setDesignation] = useState("");
  const [firmId, setFirmId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    fetch(`/api/staff/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((s: Staff) => {
        setStaff(s);
        setCommissionPct(String(s.commission_pct));
        setBasicSalary(String(s.basic_salary));
        setRole(s.role);
        setDesignation(s.designation || "");
        setFirmId(s.firm_id || "");
        setBranchId(s.branch_id || "");
        setPhone(s.phone || "");
        setEmail(s.email || "");
      })
      .catch(() => {
        toast("Staff member not found", "error");
        router.push("/staff");
      })
      .finally(() => setLoading(false));
  }, [id, router, toast]);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/staff/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commission_pct: parseFloat(commissionPct) || 0,
          basic_salary: parseInt(basicSalary, 10) || 0,
          role,
          designation: designation || null,
          firm_id: firmId || null,
          branch_id: branchId || null,
          phone: phone || null,
          email: email || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Save failed");
      }
      const updated: Staff = await res.json();
      setStaff(updated);
      toast("Staff details saved", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid gap-6 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (!staff) return null;

  const firmName = firms.find((f) => f.id === staff.firm_id)?.name || "Unassigned";
  const branchName = branches.find((b) => b.id === staff.branch_id)?.name || "—";

  return (
    <div>
      <button
        onClick={() => router.push("/staff")}
        className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Staff
      </button>

      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full text-ink text-xl font-bold"
            style={{ backgroundColor: staff.color }}
          >
            {staff.first_name[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{staff.name}</h1>
            <p className="text-muted-foreground">{staff.designation || staff.role} &middot; {branchName}</p>
          </div>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-gold-500 text-ink hover:bg-gold-500/90">
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>

      {/* Overview cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Commission</p>
          <p className="text-2xl font-bold">{staff.commission_pct}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Basic Salary</p>
          <p className="text-2xl font-bold">{formatPaise(staff.basic_salary)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Firm</p>
          <p className="text-lg font-semibold truncate">{firmName}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Status</p>
          <p className="text-lg font-semibold">{staff.is_active ? "Active" : "Inactive"}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Commission & Salary */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Commission & Salary</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Commission %</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={commissionPct}
                onChange={(e) => setCommissionPct(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
              <p className="mt-1 text-xs text-muted-foreground">Percentage of service revenue paid as commission</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Basic Salary (paise)</label>
              <input
                type="number"
                min="0"
                step="100"
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Monthly base pay &middot; currently {formatPaise(parseInt(basicSalary, 10) || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Role & Assignment */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Role & Assignment</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Lead Stylist"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Branch</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                <option value="">Unassigned</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Firm</label>
              <select
                value={firmId}
                onChange={(e) => setFirmId(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                <option value="">Unassigned</option>
                {firms.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Contact Details */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Contact Details</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1 flex items-center gap-1 text-sm font-medium">
                <Phone className="h-3.5 w-3.5" /> Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
              {phone && (
                <p className="mt-1 text-xs text-muted-foreground">Displays as {formatPhone(phone)}</p>
              )}
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-sm font-medium">
                <Mail className="h-3.5 w-3.5" /> Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@example.com"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Info */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Info</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Staff ID</span>
              <span className="font-mono text-xs">{staff.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Color Tag</span>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-full border border-border" style={{ backgroundColor: staff.color }} />
                <span className="font-mono text-xs">{staff.color}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Firm</span>
              <div className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{firmName}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
