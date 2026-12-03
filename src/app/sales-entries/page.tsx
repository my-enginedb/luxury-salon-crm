"use client";

import { useEffect, useState } from "react";
import { FileText, Search, IndianRupee } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

interface Invoice {
  id: string;
  invoice_number: string;
  client_name: string;
  date: string;
  total_amount: number;
  discount_amount: number;
  cgst: number;
  sgst: number;
  payment_method: string;
  status: string;
}

const STATUS_STYLE: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function SalesEntriesPage() {
  const { selectedBranch } = useBranch();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/invoices?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((d) => setInvoices(d.invoices ?? []))
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const filtered = invoices.filter((inv) => {
    if (search) {
      const q = search.toLowerCase();
      if (
        !inv.invoice_number?.toLowerCase().includes(q) &&
        !inv.client_name?.toLowerCase().includes(q)
      )
        return false;
    }
    if (from && inv.date < from) return false;
    if (to && inv.date > to) return false;
    return true;
  });

  const totalSales = filtered.reduce((s, i) => s + (i.total_amount ?? 0), 0);
  const totalGst = filtered.reduce((s, i) => s + (i.cgst ?? 0) + (i.sgst ?? 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <FileText className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">Sales Entries</h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            placeholder="Search invoice or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-56 rounded-lg border border-border bg-background pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-8 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total Sales</p>
          <p className="text-lg font-bold">{fmt(totalSales)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total GST</p>
          <p className="text-lg font-bold">{fmt(totalGst)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Invoices</p>
          <p className="text-lg font-bold">{filtered.length}</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              {["Date", "Invoice #", "Client", "Amount", "GST", "Total", "Payment", "Status"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border/40">
                  {Array.from({ length: 8 }).map((__, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="animate-pulse bg-muted rounded h-4 w-20" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No sales entries found
                </td>
              </tr>
            ) : (
              filtered.map((inv) => {
                const gst = (inv.cgst ?? 0) + (inv.sgst ?? 0);
                const taxable = (inv.total_amount ?? 0) - gst;
                return (
                  <tr key={inv.id} className="border-b border-border/40 hover:bg-muted/20">
                    <td className="px-4 py-2.5 text-xs">{inv.date}</td>
                    <td className="px-4 py-2.5 text-xs font-mono">{inv.invoice_number}</td>
                    <td className="px-4 py-2.5 text-sm font-medium">{inv.client_name}</td>
                    <td className="px-4 py-2.5 text-xs">{fmt(taxable)}</td>
                    <td className="px-4 py-2.5 text-xs">{fmt(gst)}</td>
                    <td className="px-4 py-2.5 text-xs font-medium">{fmt(inv.total_amount ?? 0)}</td>
                    <td className="px-4 py-2.5 text-xs capitalize">{inv.payment_method}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLE[inv.status] ?? "bg-gray-100 text-gray-600"}`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
