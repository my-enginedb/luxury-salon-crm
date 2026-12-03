"use client";

import { useEffect, useState } from "react";
import { BookOpen, Filter, IndianRupee, FileText } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface Invoice {
  id: string;
  invoice_number: string;
  date: string;
  total_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  payment_method: string;
  status: string;
  client_name?: string;
  net_amount: number;
}

type AccountType = "all" | "sales" | "gst" | "cash" | "bank";

interface LedgerEntry {
  date: string;
  particulars: string;
  voucher: string;
  debit: number;
  credit: number;
}

const fmt = (v: number) => (v ? `₹${(v / 100).toLocaleString("en-IN")}` : "—");

const TABS: { key: AccountType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "sales", label: "Sales" },
  { key: "gst", label: "GST Payable" },
  { key: "cash", label: "Cash" },
  { key: "bank", label: "Bank" },
];

function deriveEntries(invoices: Invoice[], account: AccountType): LedgerEntry[] {
  const paid = invoices.filter((i) => i.status === "paid");
  const sorted = [...paid].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  const entries: LedgerEntry[] = [];

  for (const inv of sorted) {
    const dateStr = new Date(inv.date).toLocaleDateString("en-IN");
    const ref = inv.invoice_number || inv.id.slice(0, 8);

    if (account === "all" || account === "sales") {
      entries.push({
        date: dateStr,
        particulars: `Sales — ${inv.client_name || "Walk-in"}`,
        voucher: ref,
        debit: 0,
        credit: inv.net_amount || inv.total_amount,
      });
    }

    if (account === "all" || account === "gst") {
      const gst = (inv.cgst_amount || 0) + (inv.sgst_amount || 0);
      if (gst > 0) {
        entries.push({
          date: dateStr,
          particulars: `GST Collected — CGST ₹${((inv.cgst_amount || 0) / 100).toFixed(0)} + SGST ₹${((inv.sgst_amount || 0) / 100).toFixed(0)}`,
          voucher: ref,
          debit: 0,
          credit: gst,
        });
      }
    }

    if (account === "all" || account === "cash") {
      if (inv.payment_method === "cash") {
        entries.push({
          date: dateStr,
          particulars: `Cash Received — ${inv.client_name || "Walk-in"}`,
          voucher: ref,
          debit: inv.total_amount,
          credit: 0,
        });
      }
    }

    if (account === "all" || account === "bank") {
      if (["card", "upi"].includes(inv.payment_method)) {
        entries.push({
          date: dateStr,
          particulars: `Bank Receipt (${inv.payment_method.toUpperCase()}) — ${inv.client_name || "Walk-in"}`,
          voucher: ref,
          debit: inv.total_amount,
          credit: 0,
        });
      }
    }
  }

  return entries;
}

export default function LedgersPage() {
  const { selectedBranch } = useBranch();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<AccountType>("all");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/invoices?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((d) => setInvoices(d.invoices ?? []))
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const entries = deriveEntries(invoices, account);

  let balance = 0;
  const rows = entries.map((e) => {
    balance += e.debit - e.credit;
    return { ...e, balance };
  });

  const totalDebit = entries.reduce((s, e) => s + e.debit, 0);
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">General Ledger</h1>
        </div>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setAccount(t.key)}
              className={
                account === t.key
                  ? "bg-gold-500 text-sidebar rounded-md px-3 py-1.5 text-xs font-medium"
                  : "text-muted-foreground hover:bg-muted rounded-md px-3 py-1.5 text-xs font-medium"
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse bg-muted rounded h-8 w-full" />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <Filter className="h-4 w-4" />
              {TABS.find((t) => t.key === account)?.label} Account
            </h2>
            <span className="text-xs text-muted-foreground">{entries.length} entries</span>
          </div>
          {rows.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No ledger entries found.</p>
          ) : (
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>
                  <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Date</th>
                  <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Particulars</th>
                  <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Voucher #</th>
                  <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Debit (₹)</th>
                  <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Credit (₹)</th>
                  <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Balance (₹)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-border/40 hover:bg-muted/20">
                    <td className="px-5 py-2.5 text-sm">{r.date}</td>
                    <td className="px-5 py-2.5 text-sm">{r.particulars}</td>
                    <td className="px-5 py-2.5 text-sm font-mono text-xs">{r.voucher}</td>
                    <td className="px-5 py-2.5 text-sm text-right">{fmt(r.debit)}</td>
                    <td className="px-5 py-2.5 text-sm text-right">{fmt(r.credit)}</td>
                    <td className="px-5 py-2.5 text-sm text-right font-medium">
                      <span className={r.balance >= 0 ? "text-green-500" : "text-red-500"}>
                        {fmt(Math.abs(r.balance))} {r.balance < 0 ? "Cr" : "Dr"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted/30 font-semibold">
                  <td className="px-5 py-3 text-sm" colSpan={3}>Totals</td>
                  <td className="px-5 py-3 text-sm text-right">{fmt(totalDebit)}</td>
                  <td className="px-5 py-3 text-sm text-right">{fmt(totalCredit)}</td>
                  <td className="px-5 py-3 text-sm text-right">
                    {fmt(Math.abs(totalDebit - totalCredit))}{" "}
                    {totalDebit - totalCredit >= 0 ? "Dr" : "Cr"}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
