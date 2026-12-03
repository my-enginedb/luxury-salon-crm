"use client";

import { useEffect, useState } from "react";
import { IndianRupee, Users, Calculator, FileText } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface StaffMember {
  id: string;
  name: string;
  role: string;
  salary: number;
  commission_percent: number;
}

const fmt = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function PayrollPage() {
  const { selectedBranch } = useBranch();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());

  useEffect(() => {
    setLoading(true);
    fetch(`/api/staff?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((data) => setStaff(Array.isArray(data) ? data : data.staff ?? []))
      .catch(() => setStaff([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const totalSalary = staff.reduce((s, m) => s + (m.salary || 0), 0);
  const avgSalary = staff.length ? Math.round(totalSalary / staff.length) : 0;

  const cards = [
    { label: "Total Staff", value: String(staff.length), icon: Users, color: "text-blue-500" },
    { label: "Total Payroll", value: fmt(totalSalary), icon: IndianRupee, color: "text-green-500" },
    { label: "Avg Salary", value: fmt(avgSalary), icon: Calculator, color: "text-gold-500" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Payroll</h1>
        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          >
            {MONTHS.map((m, i) => (
              <option key={i} value={i}>{m}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
            disabled
            className="ml-2 flex items-center gap-1.5 rounded-lg bg-gold-500/50 px-3 py-1.5 text-sm font-medium text-sidebar cursor-not-allowed"
          >
            <FileText className="h-4 w-4" />
            Generate Payslips
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <div className={`rounded-lg bg-muted p-2 ${c.color}`}>
              <c.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <p className="text-lg font-semibold">{c.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center justify-between">
          <h2 className="font-semibold">
            {MONTHS[month]} {year} — Staff Payroll
          </h2>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-muted rounded h-10 w-full" />
            ))}
          </div>
        ) : staff.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No staff found for this branch.
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-border">
              <tr>
                <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Staff Name</th>
                <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Role</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Basic Salary</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Commission %</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Est. Commission</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Deductions</th>
                <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Net Pay</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((m) => {
                const estCommission = Math.round((m.salary * (m.commission_percent || 0)) / 100);
                const deductions = Math.round(m.salary * 0.05);
                const netPay = m.salary + estCommission - deductions;
                return (
                  <tr key={m.id} className="border-b border-border/40 hover:bg-muted/20">
                    <td className="px-5 py-3 font-medium">{m.name}</td>
                    <td className="px-5 py-3 text-sm capitalize text-muted-foreground">{m.role || "—"}</td>
                    <td className="px-5 py-3 text-sm text-right font-mono">{fmt(m.salary || 0)}</td>
                    <td className="px-5 py-3 text-sm text-right">{m.commission_percent ?? 0}%</td>
                    <td className="px-5 py-3 text-sm text-right font-mono text-green-500">{fmt(estCommission)}</td>
                    <td className="px-5 py-3 text-sm text-right font-mono text-red-400">{fmt(deductions)}</td>
                    <td className="px-5 py-3 text-sm text-right font-mono font-semibold">{fmt(netPay)}</td>
                  </tr>
                );
              })}
              <tr className="bg-muted/30 font-semibold">
                <td className="px-5 py-3" colSpan={2}>Total</td>
                <td className="px-5 py-3 text-right font-mono">{fmt(totalSalary)}</td>
                <td className="px-5 py-3" />
                <td className="px-5 py-3 text-right font-mono text-green-500">
                  {fmt(staff.reduce((s, m) => s + Math.round(((m.salary || 0) * (m.commission_percent || 0)) / 100), 0))}
                </td>
                <td className="px-5 py-3 text-right font-mono text-red-400">
                  {fmt(staff.reduce((s, m) => s + Math.round((m.salary || 0) * 0.05), 0))}
                </td>
                <td className="px-5 py-3 text-right font-mono">
                  {fmt(
                    staff.reduce((s, m) => {
                      const sal = m.salary || 0;
                      return s + sal + Math.round((sal * (m.commission_percent || 0)) / 100) - Math.round(sal * 0.05);
                    }, 0),
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
