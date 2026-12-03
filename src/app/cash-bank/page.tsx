"use client";

import { useEffect, useState } from "react";
import { Wallet, Landmark, IndianRupee, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface Invoice {
  id: string;
  invoice_number: string;
  date: string;
  total_amount: number;
  payment_method: string;
  status: string;
  client_name?: string;
}

type Period = "today" | "week" | "month";

const fmt = (v: number) => `₹${(v / 100).toLocaleString("en-IN")}`;

function matchesPeriod(dateStr: string, period: Period): boolean {
  const d = new Date(dateStr);
  const now = new Date();
  if (period === "today") {
    return d.toDateString() === now.toDateString();
  }
  if (period === "week") {
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    return d >= weekAgo;
  }
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

export default function CashBankPage() {
  const { selectedBranch } = useBranch();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("month");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/invoices?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((d) => setInvoices(d.invoices ?? []))
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const paid = invoices.filter((i) => i.status === "paid" && matchesPeriod(i.date, period));

  const cashTotal = paid
    .filter((i) => i.payment_method === "cash")
    .reduce((s, i) => s + i.total_amount, 0);
  const bankTotal = paid
    .filter((i) => ["card", "upi"].includes(i.payment_method))
    .reduce((s, i) => s + i.total_amount, 0);

  const transactions = [...paid].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  let runningBalance = 0;
  const rows = transactions.map((inv) => {
    const isCash = inv.payment_method === "cash";
    const cashIn = isCash ? inv.total_amount : 0;
    const bankIn = !isCash ? inv.total_amount : 0;
    runningBalance += inv.total_amount;
    return { ...inv, cashIn, bankIn, balance: runningBalance };
  });

  const periods: { key: Period; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Cash & Bank</h1>
        <div className="flex gap-1">
          {periods.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={
                period === p.key
                  ? "bg-gold-500 text-sidebar rounded-md px-3 py-1.5 text-xs font-medium"
                  : "text-muted-foreground hover:bg-muted rounded-md px-3 py-1.5 text-xs font-medium"
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-muted rounded h-24 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Wallet className="h-4 w-4" />
                Cash in Hand
              </div>
              <p className="text-2xl font-bold">{fmt(cashTotal)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Landmark className="h-4 w-4" />
                Bank Balance
              </div>
              <p className="text-2xl font-bold">{fmt(bankTotal)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <IndianRupee className="h-4 w-4" />
                Total Balance
              </div>
              <p className="text-2xl font-bold text-gold-500">{fmt(cashTotal + bankTotal)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="border-b border-border bg-muted/30 px-5 py-3">
              <h2 className="font-semibold">Transactions</h2>
            </div>
            {rows.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No transactions for this period.</p>
            ) : (
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Date</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Description</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Cash In</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Bank In</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-5 py-3 text-sm">{new Date(r.date).toLocaleDateString("en-IN")}</td>
                      <td className="px-5 py-3 text-sm">
                        <span className="font-mono text-xs">{r.invoice_number}</span>
                        {r.client_name && (
                          <span className="text-muted-foreground ml-2">— {r.client_name}</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-sm text-right">
                        {r.cashIn > 0 && (
                          <span className="text-green-500 flex items-center justify-end gap-1">
                            <ArrowUpRight className="h-3 w-3" />
                            {fmt(r.cashIn)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-sm text-right">
                        {r.bankIn > 0 && (
                          <span className="text-blue-400 flex items-center justify-end gap-1">
                            <ArrowUpRight className="h-3 w-3" />
                            {fmt(r.bankIn)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-sm text-right font-medium">{fmt(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-muted/30 font-semibold">
                    <td className="px-5 py-3 text-sm" colSpan={2}>Totals</td>
                    <td className="px-5 py-3 text-sm text-right text-green-500">{fmt(cashTotal)}</td>
                    <td className="px-5 py-3 text-sm text-right text-blue-400">{fmt(bankTotal)}</td>
                    <td className="px-5 py-3 text-sm text-right">{fmt(cashTotal + bankTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
