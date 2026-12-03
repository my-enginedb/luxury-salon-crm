"use client";

import { useEffect, useState } from "react";
import { Package, ShoppingCart, IndianRupee, Calendar } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

interface PurchaseEntry {
  date: string;
  product: string;
  brand: string;
  category: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
}

export default function PurchaseEntriesPage() {
  const { selectedBranch } = useBranch();
  const [entries, setEntries] = useState<PurchaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/inventory?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((d) => {
        const rows: PurchaseEntry[] = [];
        for (const p of d.products ?? []) {
          for (const adj of p.adjustments ?? []) {
            if (adj.type === "purchase") {
              rows.push({
                date: adj.created_at?.slice(0, 10) ?? "",
                product: p.name,
                brand: p.brand ?? "-",
                category: p.category ?? "-",
                quantity: adj.quantity,
                unit_cost: p.cost_price ?? 0,
                total_cost: (p.cost_price ?? 0) * adj.quantity,
              });
            }
          }
        }
        rows.sort((a, b) => b.date.localeCompare(a.date));
        setEntries(rows);
      })
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const filtered = entries.filter((e) => {
    if (from && e.date < from) return false;
    if (to && e.date > to) return false;
    return true;
  });

  const totalValue = filtered.reduce((s, e) => s + e.total_cost, 0);
  const totalItems = filtered.reduce((s, e) => s + e.quantity, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">Purchase Entries</h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          From
        </div>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">To</div>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-1">
            <IndianRupee className="h-4 w-4 text-gold-500" />
            <p className="text-xs text-muted-foreground">Total Purchase Value</p>
          </div>
          <p className="text-lg font-bold">{fmt(totalValue)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-1">
            <Package className="h-4 w-4 text-blue-500" />
            <p className="text-xs text-muted-foreground">Items Purchased</p>
          </div>
          <p className="text-lg font-bold">{totalItems}</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              {["Date", "Product", "Brand", "Category", "Qty", "Unit Cost", "Total Cost"].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-border/40">
                  {Array.from({ length: 7 }).map((__, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="animate-pulse bg-muted rounded h-4 w-16" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <Package className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">No purchase entries recorded yet</p>
                  <p className="text-xs text-muted-foreground/70 mt-1">
                    Purchase entries appear when stock adjustments of type &ldquo;purchase&rdquo; are made in Inventory
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((e, i) => (
                <tr key={i} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="px-4 py-2.5 text-xs">{e.date}</td>
                  <td className="px-4 py-2.5 text-sm font-medium">{e.product}</td>
                  <td className="px-4 py-2.5 text-xs">{e.brand}</td>
                  <td className="px-4 py-2.5 text-xs capitalize">{e.category}</td>
                  <td className="px-4 py-2.5 text-xs">{e.quantity}</td>
                  <td className="px-4 py-2.5 text-xs">{fmt(e.unit_cost)}</td>
                  <td className="px-4 py-2.5 text-xs font-medium">{fmt(e.total_cost)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
