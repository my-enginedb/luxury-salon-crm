"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Phone, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBranch } from "@/components/providers/branch-provider";
import type { Staff } from "@/lib/types";
import { formatPhone } from "@/lib/format";

export default function StaffPage() {
  const { branches, firms, selectedBranch, setSelectedBranch } = useBranch();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedBranch) return;
    fetch(`/api/staff?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then(setStaff)
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Staff & Roster</h1>
        <Button className="bg-gold-500 text-ink hover:bg-gold-500/90">
          <Plus className="mr-2 h-4 w-4" />
          Add Staff
        </Button>
      </div>

      <div className="mb-6">
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading && staff.length === 0 && Array.from({ length: 6 }).map((_, i) => (
          <div key={`skel-${i}`} className="rounded-xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="h-12 w-12 animate-pulse rounded-full bg-muted" />
              <div className="space-y-2">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-3 w-16 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-3 w-full animate-pulse rounded bg-muted" />
              <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
        {!loading && staff.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-card p-5 hover:shadow-md transition-shadow">
            <Link href={`/staff/${s.id}`} className="mb-4 flex items-center gap-3 group">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full text-ink text-lg font-bold"
                style={{ backgroundColor: s.color }}
              >
                {s.first_name[0]}
              </div>
              <div>
                <h3 className="font-semibold group-hover:text-gold-500 transition-colors">{s.name}</h3>
                <p className="text-sm text-muted-foreground">{s.designation || s.role}</p>
              </div>
            </Link>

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
                    <span>{formatPhone(s.phone)}</span>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Commission</span>
                <span className="font-medium">{s.commission_pct}%</span>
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
