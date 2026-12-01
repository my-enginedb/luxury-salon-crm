"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Phone, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Staff, Branch, Firm } from "@/lib/types";
import { formatPaise } from "@/lib/types";

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("");

  const fetchBranches = useCallback(async () => {
    const res = await fetch("/api/branches");
    const data = await res.json();
    setBranches(data.branches);
    setFirms(data.firms);
    if (data.branches.length > 0) setSelectedBranch(data.branches[0].id);
  }, []);

  const fetchStaff = useCallback(async () => {
    if (!selectedBranch) return;
    const res = await fetch(`/api/staff?branch=${selectedBranch}`);
    setStaff(await res.json());
  }, [selectedBranch]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Staff & Roster</h1>
        <Button className="bg-[#c8a45c] text-white hover:bg-[#a68940]">
          <Plus className="mr-2 h-4 w-4" />
          Add Staff
        </Button>
      </div>

      {/* Branch Filter */}
      <div className="mb-6">
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#c8a45c]"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {staff.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-card p-5 hover:shadow-md transition-shadow">
            <div className="mb-4 flex items-center gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full text-white text-lg font-bold"
                style={{ backgroundColor: s.color }}
              >
                {s.first_name[0]}
              </div>
              <div>
                <h3 className="font-semibold">{s.name}</h3>
                <p className="text-sm text-muted-foreground">{s.designation || s.role}</p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Role</span>
                <span className="font-medium">{s.role}</span>
              </div>
              {s.phone && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Phone</span>
                  <div className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{s.phone}</span>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Commission</span>
                <span className="font-medium">{s.commission_pct}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Basic Salary</span>
                <span className="font-medium text-[#c8a45c]">{formatPaise(s.basic_salary)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1 rounded-lg bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
              <Building2 className="h-3.5 w-3.5" />
              {firms.find((f) => f.id === s.firm_id)?.name || "Unassigned"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
