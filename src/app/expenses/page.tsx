"use client";

import { useCallback, useEffect, useState } from "react";
import { Receipt, Plus, Trash2, IndianRupee, Filter } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

const CATEGORIES = [
  "Rent",
  "Utilities",
  "Supplies",
  "Marketing",
  "Maintenance",
  "Staff Welfare",
  "Miscellaneous",
] as const;

interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  created_at: string;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function ExpensesPage() {
  const { selectedBranch } = useBranch();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [catFilter, setCatFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [formDate, setFormDate] = useState(todayStr());
  const [formCategory, setFormCategory] = useState<string>(CATEGORIES[0]);
  const [formDesc, setFormDesc] = useState("");
  const [formAmount, setFormAmount] = useState("");

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ branch: selectedBranch });
      const res = await fetch(`/api/expenses?${params}`);
      const data = await res.json();
      setExpenses(Array.isArray(data) ? data : []);
    } catch {
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const addExpense = useCallback(async () => {
    const amt = Math.round(parseFloat(formAmount) * 100);
    if (!formDesc.trim() || isNaN(amt) || amt <= 0) return;
    await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: formDate,
        category: formCategory,
        description: formDesc.trim(),
        amount: amt,
        branch_id: selectedBranch,
      }),
    });
    setFormDesc("");
    setFormAmount("");
    setShowForm(false);
    fetchExpenses();
  }, [formDate, formCategory, formDesc, formAmount, selectedBranch, fetchExpenses]);

  const deleteExpense = useCallback(
    async (id: string) => {
      await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      fetchExpenses();
    },
    [fetchExpenses],
  );

  const filtered = expenses.filter((e) => {
    if (catFilter !== "all" && e.category !== catFilter) return false;
    if (from && e.date < from) return false;
    if (to && e.date > to) return false;
    return true;
  });

  const totalAll = filtered.reduce((s, e) => s + e.amount, 0);
  const thisMonth = todayStr().slice(0, 7);
  const monthlyTotal = expenses
    .filter((e) => e.date.startsWith(thisMonth))
    .reduce((s, e) => s + e.amount, 0);

  const catTotals = filtered.reduce<Record<string, number>>((m, e) => {
    m[e.category] = (m[e.category] ?? 0) + e.amount;
    return m;
  }, {});
  const largestCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Receipt className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">Expenses</h1>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-semibold text-sidebar hover:bg-gold-500/90 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Expense
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-border bg-card p-5 mb-6">
          <h3 className="font-semibold text-sm mb-3">New Expense</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Date</label>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="h-8 w-full rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Category</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="h-8 w-full rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Description</label>
              <input
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="What was it for?"
                className="h-8 w-full rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Amount (₹)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="0.00"
                  className="h-8 flex-1 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
                />
                <button
                  onClick={addExpense}
                  className="h-8 rounded-lg bg-gold-500 px-4 text-xs font-semibold text-sidebar hover:bg-gold-500/90 transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-1">
            <IndianRupee className="h-4 w-4 text-red-500" />
            <p className="text-xs text-muted-foreground">Total Expenses</p>
          </div>
          <p className="text-lg font-bold">{fmt(totalAll)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground mb-1">This Month</p>
          <p className="text-lg font-bold">{fmt(monthlyTotal)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground mb-1">Largest Category</p>
          <p className="text-lg font-bold">{largestCat ? largestCat[0] : "-"}</p>
          {largestCat && <p className="text-xs text-muted-foreground">{fmt(largestCat[1])}</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Filter className="h-3.5 w-3.5 text-muted-foreground" />
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
        <span className="text-xs text-muted-foreground">to</span>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              {["Date", "Category", "Description", "Amount", ""].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Loading...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No expenses recorded yet. Click &ldquo;Add Expense&rdquo; to start tracking.
                </td>
              </tr>
            ) : (
              filtered.map((e) => (
                <tr key={e.id} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="px-4 py-2.5 text-xs">{e.date}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium">
                      {e.category}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-sm">{e.description}</td>
                  <td className="px-4 py-2.5 text-sm font-medium">{fmt(e.amount)}</td>
                  <td className="px-4 py-2.5">
                    <button
                      onClick={() => deleteExpense(e.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-red-100 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
