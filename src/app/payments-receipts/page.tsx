"use client";

import { useEffect, useState } from "react";
import { Receipt, CreditCard, Wallet, IndianRupee } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

interface PaymentEntry {
  id: string;
  date: string;
  invoice_number: string;
  client_name: string;
  total_amount: number;
  payment_method: string;
  status: string;
}

const METHOD_FILTERS = ["all", "cash", "card", "upi"] as const;

export default function PaymentsReceiptsPage() {
  const { selectedBranch } = useBranch();
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/invoices?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((d) => {
        const paid = (d.invoices ?? []).filter(
          (inv: PaymentEntry) => inv.status === "paid",
        );
        paid.sort(
          (a: PaymentEntry, b: PaymentEntry) => b.date.localeCompare(a.date),
        );
        setPayments(paid);
      })
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const filtered = payments.filter((p) => {
    if (methodFilter !== "all" && p.payment_method !== methodFilter) return false;
    if (from && p.date < from) return false;
    if (to && p.date > to) return false;
    return true;
  });

  const totalReceived = filtered.reduce((s, p) => s + (p.total_amount ?? 0), 0);
  const byMethod = (m: string) =>
    filtered.filter((p) => p.payment_method === m).reduce((s, p) => s + (p.total_amount ?? 0), 0);

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Receipt className="h-6 w-6 text-gold-500" />
        <h1 className="text-2xl font-bold">Payments &amp; Receipts</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {[
          { label: "Total Received", value: fmt(totalReceived), icon: IndianRupee, color: "text-green-500" },
          { label: "Cash", value: fmt(byMethod("cash")), icon: Wallet, color: "text-gold-500" },
          { label: "Card", value: fmt(byMethod("card")), icon: CreditCard, color: "text-blue-500" },
          { label: "UPI", value: fmt(byMethod("upi")), icon: Receipt, color: "text-purple-500" },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-1">
              <c.icon className={`h-4 w-4 ${c.color}`} />
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </div>
            <p className="text-lg font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex gap-1">
          {METHOD_FILTERS.map((m) => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${methodFilter === m ? "bg-gold-500 text-sidebar" : "text-muted-foreground hover:bg-muted"}`}
            >
              {m === "all" ? "All Methods" : m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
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
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              {["Date", "Receipt #", "Client", "Amount", "Payment Method"].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border/40">
                  {Array.from({ length: 5 }).map((__, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="animate-pulse bg-muted rounded h-4 w-20" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No payment records found
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="px-4 py-2.5 text-xs">{p.date}</td>
                  <td className="px-4 py-2.5 text-xs font-mono">{p.invoice_number}</td>
                  <td className="px-4 py-2.5 text-sm font-medium">{p.client_name}</td>
                  <td className="px-4 py-2.5 text-sm font-medium">{fmt(p.total_amount ?? 0)}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium capitalize">
                      {p.payment_method}
                    </span>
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
