"use client";

import { useEffect, useState } from "react";
import { FileText, IndianRupee, Building2, Calculator } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

interface GstSummary {
  cgst: number;
  sgst: number;
  total_tax: number;
  taxable_value: number;
}

interface FirmRevenue {
  firm_name: string;
  gross: number;
  net: number;
  gst: number;
}

interface ReportData {
  gst_summary: GstSummary | null;
  revenue_by_firm: FirmRevenue[];
}

type Period = "30d" | "90d" | "365d" | "all";

const fmt = (v: number) => `₹${(v / 100).toLocaleString("en-IN")}`;

const PERIODS: { key: Period; label: string }[] = [
  { key: "30d", label: "This Month" },
  { key: "90d", label: "This Quarter" },
  { key: "365d", label: "This Year" },
  { key: "all", label: "All Time" },
];

export default function GstTaxPage() {
  const { selectedBranch } = useBranch();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("30d");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?branch=${selectedBranch}&period=${period}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [selectedBranch, period]);

  const gst = data?.gst_summary ?? { cgst: 0, sgst: 0, total_tax: 0, taxable_value: 0 };
  const firms = data?.revenue_by_firm ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Calculator className="h-6 w-6 text-gold-500" />
          <h1 className="text-2xl font-bold">GST & Tax Reports</h1>
        </div>
        <div className="flex gap-1">
          {PERIODS.map((p) => (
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
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-muted rounded h-24 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <IndianRupee className="h-4 w-4" />
                Taxable Value
              </div>
              <p className="text-xl font-bold">{fmt(gst.taxable_value)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="text-sm text-muted-foreground mb-1">CGST (9%)</div>
              <p className="text-xl font-bold">{fmt(gst.cgst)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="text-sm text-muted-foreground mb-1">SGST (9%)</div>
              <p className="text-xl font-bold">{fmt(gst.sgst)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <FileText className="h-4 w-4" />
                Total GST Liability
              </div>
              <p className="text-xl font-bold text-gold-500">{fmt(gst.total_tax)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden mb-6">
            <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-gold-700" />
              <h2 className="font-semibold">Firm-wise GST Breakdown</h2>
            </div>
            {firms.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No firm data available.</p>
            ) : (
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Firm</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Taxable Value</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">CGST</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">SGST</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Total Tax</th>
                  </tr>
                </thead>
                <tbody>
                  {firms.map((f) => {
                    const halfGst = f.gst / 2;
                    return (
                      <tr key={f.firm_name} className="border-b border-border/40 hover:bg-muted/20">
                        <td className="px-5 py-3 text-sm font-medium">{f.firm_name}</td>
                        <td className="px-5 py-3 text-sm text-right">{fmt(f.net)}</td>
                        <td className="px-5 py-3 text-sm text-right">{fmt(halfGst)}</td>
                        <td className="px-5 py-3 text-sm text-right">{fmt(halfGst)}</td>
                        <td className="px-5 py-3 text-sm text-right font-medium">{fmt(f.gst)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-muted/30 font-semibold">
                    <td className="px-5 py-3 text-sm">Totals</td>
                    <td className="px-5 py-3 text-sm text-right">{fmt(gst.taxable_value)}</td>
                    <td className="px-5 py-3 text-sm text-right">{fmt(gst.cgst)}</td>
                    <td className="px-5 py-3 text-sm text-right">{fmt(gst.sgst)}</td>
                    <td className="px-5 py-3 text-sm text-right text-gold-500">{fmt(gst.total_tax)}</td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <h2 className="font-semibold">GSTR-1 Summary</h2>
                <p className="text-xs text-muted-foreground">Outward Supplies</p>
              </div>
              <div className="p-5 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">B2C (Small) Invoices</span>
                  <span className="font-medium">{firms.length > 0 ? firms.length : 0} invoices</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Taxable Value</span>
                  <span className="font-medium">{fmt(gst.taxable_value)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Tax Amount</span>
                  <span className="font-medium">{fmt(gst.total_tax)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-5 py-3">
                <h2 className="font-semibold">GSTR-3B Summary</h2>
                <p className="text-xs text-muted-foreground">Monthly Return</p>
              </div>
              <div className="p-5 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Output Tax (CGST)</span>
                  <span className="font-medium">{fmt(gst.cgst)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Output Tax (SGST)</span>
                  <span className="font-medium">{fmt(gst.sgst)}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-border pt-2">
                  <span className="font-medium">Net Tax Payable</span>
                  <span className="font-bold text-gold-500">{fmt(gst.total_tax)}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
