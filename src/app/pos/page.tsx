"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Receipt,
  CreditCard,
  FileText,
  CheckCircle2,
  IndianRupee,
  X,
  Banknote,
  Smartphone,
  Printer,
  Search,
  Plus,
  Trash2,
  Percent,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBranch } from "@/components/providers/branch-provider";
import { useToast } from "@/components/providers/toast-provider";
import { formatPaise } from "@/lib/types";
import type { Service, Client } from "@/lib/types";
import { formatPhone, amountInWords } from "@/lib/format";

/* ───── local types ───── */

interface BillableAppointment {
  id: string;
  client_id: string;
  client_name: string;
  client_phone: string;
  staff_id: string;
  staff_name: string;
  staff_color: string;
  branch_id: string;
  firm_id: string;
  firm_name: string;
  date: string;
  start_time: string;
  end_time: string;
  duration: number;
  services: { service_id: string; name: string; price: number; charged_price: number; sac_code?: string }[];
}

interface InvoiceRecord {
  id: string;
  invoice_number: string;
  client_name: string;
  client_phone: string;
  firm_name: string;
  firm_address: string | null;
  firm_state: string | null;
  firm_state_code: string | null;
  branch_name: string;
  is_gst_registered: number;
  gstin: string | null;
  subtotal: number;
  discount: number;
  tax_rate: number;
  cgst: number;
  sgst: number;
  tax_amount: number;
  total: number;
  payment_method: string | null;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
  items: {
    description: string;
    hsn_sac: string;
    quantity: number;
    unit_price: number;
    discount: number;
    total: number;
  }[];
}

interface WalkInLine {
  service_id: string;
  name: string;
  price: number;
}

type Tab = "bill" | "walkin" | "history";
type DiscountMode = "flat" | "percent";

/* ───── shared sub-components ───── */

function DiscountControl({
  mode,
  setMode,
  input,
  setInput,
}: {
  mode: DiscountMode;
  setMode: (m: DiscountMode) => void;
  input: string;
  setInput: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-muted-foreground">Discount:</label>
      <div className="flex items-center rounded border border-border">
        <button
          type="button"
          onClick={() => setMode(mode === "flat" ? "percent" : "flat")}
          className="flex items-center justify-center border-r border-border px-2 py-1 text-muted-foreground transition-colors hover:bg-muted"
          aria-label={
            mode === "flat"
              ? "Switch to percentage discount"
              : "Switch to flat discount"
          }
        >
          {mode === "flat" ? (
            <IndianRupee className="h-3.5 w-3.5" />
          ) : (
            <Percent className="h-3.5 w-3.5" />
          )}
        </button>
        <input
          type="number"
          min={0}
          step={mode === "percent" ? 1 : 100}
          max={mode === "percent" ? 100 : undefined}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="0"
          className="w-20 bg-transparent py-1 pl-2 text-sm focus:outline-none"
        />
      </div>
    </div>
  );
}

interface PaymentLine {
  method: string;
  amount: string;
}

const PAY_METHODS = [
  { key: "cash", label: "Cash", icon: Banknote },
  { key: "card", label: "Card", icon: CreditCard },
  { key: "upi", label: "UPI", icon: Smartphone },
] as const;

function SplitPaymentInput({
  lines,
  onChange,
  totalPaise,
}: {
  lines: PaymentLine[];
  onChange: (lines: PaymentLine[]) => void;
  totalPaise: number;
}) {
  const isSingle = lines.length === 1 && !lines[0].amount;

  const updateLine = (idx: number, field: keyof PaymentLine, value: string) =>
    onChange(lines.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));

  const addLine = () => {
    const used = new Set(lines.map((l) => l.method));
    const next = PAY_METHODS.find((m) => !used.has(m.key))?.key ?? "cash";
    onChange([...lines, { method: next, amount: "" }]);
  };

  const removeLine = (idx: number) => onChange(lines.filter((_, i) => i !== idx));

  const fillRemaining = (idx: number) => {
    const other = lines.reduce(
      (s, l, i) => s + (i !== idx ? (parseFloat(l.amount) || 0) * 100 : 0),
      0,
    );
    updateLine(idx, "amount", (Math.max(0, totalPaise - other) / 100).toString());
  };

  if (isSingle) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {PAY_METHODS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => onChange([{ method: key, amount: "" }])}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                lines[0].method === key
                  ? "border-gold-500 bg-gold-500/10 text-gold-700"
                  : "border-border hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const first = lines[0].method;
            const second = PAY_METHODS.find((m) => m.key !== first)?.key ?? "card";
            onChange([
              { method: first, amount: "" },
              { method: second, amount: "" },
            ]);
          }}
          className="text-xs text-gold-700 hover:underline font-medium"
        >
          + Split Payment
        </button>
      </div>
    );
  }

  const paidTotal = lines.reduce((s, l) => s + (parseFloat(l.amount) || 0) * 100, 0);
  const due = Math.max(0, totalPaise - paidTotal);

  return (
    <div className="space-y-2">
      {lines.map((line, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <select
            value={line.method}
            onChange={(e) => updateLine(idx, "method", e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm flex-1"
          >
            {PAY_METHODS.map((m) => (
              <option key={m.key} value={m.key}>{m.label}</option>
            ))}
          </select>
          <div className="relative flex-1">
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
            <input
              type="number"
              placeholder="0"
              value={line.amount}
              onChange={(e) => updateLine(idx, "amount", e.target.value)}
              onFocus={() => { if (!line.amount) fillRemaining(idx); }}
              className="h-9 w-full rounded-md border border-input bg-background pl-6 pr-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>
          {lines.length > 1 && (
            <button type="button" onClick={() => removeLine(idx)} className="text-muted-foreground hover:text-red-500 transition-colors">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ))}
      <div className="flex items-center justify-between">
        {lines.length < PAY_METHODS.length && (
          <button type="button" onClick={addLine} className="text-xs text-gold-700 hover:underline font-medium">
            + Add Method
          </button>
        )}
        <span className={`text-xs font-medium ${due > 0 ? "text-amber-600" : "text-green-600"}`}>
          {due > 0 ? `Due: ${formatPaise(due)}` : "Fully covered"}
        </span>
      </div>
    </div>
  );
}

/* ───── component ───── */

export default function POSPage() {
  const searchParams = useSearchParams();
  const { branches, firms, selectedBranch, setSelectedBranch } = useBranch();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("bill");

  /* billable state */
  const [billable, setBillable] = useState<BillableAppointment[]>([]);
  const [billingAppt, setBillingAppt] = useState<BillableAppointment | null>(
    null
  );
  const [discountMode, setDiscountMode] = useState<DiscountMode>("flat");
  const [discountInput, setDiscountInput] = useState("");
  const [paymentLines, setPaymentLines] = useState<PaymentLine[]>([{ method: "cash", amount: "" }]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  /* walk-in state */
  const [allServices, setAllServices] = useState<Service[]>([]);
  const [allClients, setAllClients] = useState<Client[]>([]);
  const [walkInClient, setWalkInClient] = useState<Client | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [walkInLines, setWalkInLines] = useState<WalkInLine[]>([]);
  const [walkInDiscountMode, setWalkInDiscountMode] =
    useState<DiscountMode>("flat");
  const [walkInDiscountInput, setWalkInDiscountInput] = useState("");
  const [walkInPaymentLines, setWalkInPaymentLines] = useState<PaymentLine[]>([{ method: "cash", amount: "" }]);
  const [walkInFirmId, setWalkInFirmId] = useState("");
  const [walkInLoading, setWalkInLoading] = useState(false);

  /* invoice history state */
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatus, setHistoryStatus] = useState<string>("all");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");

  /* modals */
  const [viewInvoice, setViewInvoice] = useState<InvoiceRecord | null>(null);
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [collectPaymentLines, setCollectPaymentLines] = useState<PaymentLine[]>([{ method: "cash", amount: "" }]);

  const pendingApptRef = useRef<string | null>(searchParams.get("appointment"));

  /* ───── data fetching ───── */

  useEffect(() => {
    if (!selectedBranch) return;
    fetch(`/api/appointments/billable?branch=${selectedBranch}`)
      .then((r) => r.json())
      .then((data: BillableAppointment[]) => {
        setBillable(data);
        const apptId = pendingApptRef.current;
        if (apptId) {
          const match = data.find((a) => a.id === apptId);
          if (match) {
            setBillingAppt(match);
            setTab("bill");
          }
          pendingApptRef.current = null;
        }
      });
  }, [selectedBranch, refreshKey]);

  const fetchInvoices = useCallback(() => {
    if (!selectedBranch) return;
    const qs = new URLSearchParams({ branch: selectedBranch });
    if (historyStatus !== "all") qs.set("payment_status", historyStatus);
    if (historyFrom) qs.set("from", historyFrom);
    if (historyTo) qs.set("to", historyTo);
    fetch(`/api/invoices?${qs}`)
      .then((r) => r.json())
      .then(setInvoices);
  }, [selectedBranch, historyStatus, historyFrom, historyTo]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices, refreshKey]);

  useEffect(() => {
    if (tab === "walkin" && allServices.length === 0) {
      fetch("/api/services")
        .then((r) => r.json())
        .then(setAllServices);
      fetch("/api/clients?limit=1000")
        .then((r) => r.json())
        .then((d: { clients: Client[] }) => setAllClients(d.clients));
    }
  }, [tab, allServices.length]);

  const branchFirms = useMemo(
    () => firms.filter((f) => !selectedBranch || f.branch_id === selectedBranch),
    [firms, selectedBranch],
  );

  const effectiveWalkInFirmId = useMemo(() => {
    if (branchFirms.length === 1) return branchFirms[0].id;
    if (branchFirms.some((f) => f.id === walkInFirmId)) return walkInFirmId;
    return "";
  }, [branchFirms, walkInFirmId]);

  /* ───── discount helpers ───── */

  function computeDiscount(
    subtotal: number,
    mode: DiscountMode,
    input: string
  ): number {
    const val = Math.max(0, Number(input) || 0);
    if (mode === "percent") return Math.round(subtotal * (Math.min(val, 100) / 100));
    return Math.round(val * 100);
  }

  const discount = useMemo(() => {
    if (!billingAppt) return 0;
    const sub = billingAppt.services.reduce(
      (s, sv) => s + sv.charged_price,
      0
    );
    return computeDiscount(sub, discountMode, discountInput);
  }, [discountMode, discountInput, billingAppt]);

  const walkInDiscount = useMemo(() => {
    const sub = walkInLines.reduce((s, l) => s + l.price, 0);
    return computeDiscount(sub, walkInDiscountMode, walkInDiscountInput);
  }, [walkInDiscountMode, walkInDiscountInput, walkInLines]);

  /* ───── generate bill (appointment) ───── */

  const generateBill = async () => {
    if (!billingAppt) return;
    setLoading(true);

    const firmId =
      billingAppt.firm_id ||
      firms.find((f) => f.branch_id === billingAppt.branch_id)?.id;
    if (!firmId) {
      setLoading(false);
      return;
    }

    const isSplit = paymentLines.length > 1 || paymentLines[0].amount;
    const payments = isSplit
      ? paymentLines
          .filter((p) => parseFloat(p.amount) > 0)
          .map((p) => ({ method: p.method, amount: Math.round(parseFloat(p.amount) * 100) }))
      : [{ method: paymentLines[0].method, amount: 0 }];

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointment_id: billingAppt.id,
        client_id: billingAppt.client_id,
        firm_id: firmId,
        branch_id: billingAppt.branch_id,
        service_ids: billingAppt.services.map((s) => s.service_id),
        discount,
        payments,
      }),
    });

    if (res.ok) {
      toast("Invoice created", "success");
      setBillingAppt(null);
      setDiscountInput("");
      setPaymentLines([{ method: "cash", amount: "" }]);
      setRefreshKey((k) => k + 1);
      setTab("history");
    } else {
      const data = await res.json().catch(() => null);
      toast(data?.error ?? "Failed to create invoice", "error");
    }
    setLoading(false);
  };

  /* ───── generate walk-in bill ───── */

  const generateWalkInBill = async () => {
    if (!walkInClient || walkInLines.length === 0) return;
    setWalkInLoading(true);

    const branch = branches.find((b) => b.id === selectedBranch);
    const firm = firms.find((f) => f.id === effectiveWalkInFirmId);
    if (!firm || !branch) {
      toast("Select a branch and billing firm", "error");
      setWalkInLoading(false);
      return;
    }

    try {
      const wiIsSplit = walkInPaymentLines.length > 1 || walkInPaymentLines[0].amount;
      const wiPayments = wiIsSplit
        ? walkInPaymentLines
            .filter((p) => parseFloat(p.amount) > 0)
            .map((p) => ({ method: p.method, amount: Math.round(parseFloat(p.amount) * 100) }))
        : [{ method: walkInPaymentLines[0].method, amount: 0 }];

      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: walkInClient.id,
          firm_id: firm.id,
          branch_id: selectedBranch,
          service_ids: walkInLines.map((l) => l.service_id),
          discount: walkInDiscount,
          payments: wiPayments,
        }),
      });

      if (res.ok) {
        toast("Walk-in bill created", "success");
        setWalkInClient(null);
        setClientSearch("");
        setWalkInLines([]);
        setWalkInDiscountInput("");
        setWalkInPaymentLines([{ method: "cash", amount: "" }]);
        setRefreshKey((k) => k + 1);
        setTab("history");
      } else {
        const data = await res.json().catch(() => null);
        toast(data?.error ?? "Failed to create bill", "error");
      }
    } catch {
      toast("Network error — please try again", "error");
    } finally {
      setWalkInLoading(false);
    }
  };

  /* ───── collect payment ───── */

  const collectPayment = async (invoiceId: string, totalPaise: number) => {
    const cpIsSplit = collectPaymentLines.length > 1 || collectPaymentLines[0].amount;
    const cpPayments = cpIsSplit
      ? collectPaymentLines
          .filter((p) => parseFloat(p.amount) > 0)
          .map((p) => ({ method: p.method, amount: Math.round(parseFloat(p.amount) * 100) }))
      : [{ method: collectPaymentLines[0].method, amount: totalPaise }];

    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payments: cpPayments }),
      });
      if (!res.ok) throw new Error();
      toast("Payment collected", "success");
      window.dispatchEvent(new Event("salon:payment-collected"));
    } catch {
      toast("Failed to collect payment", "error");
    }
    setRefreshKey((k) => k + 1);
    setCollectingId(null);
    setCollectPaymentLines([{ method: "cash", amount: "" }]);
    setViewInvoice(null);
  };

  /* ───── print ───── */

  const handlePrint = () => {
    if (!viewInvoice) return;
    const inv = viewInvoice;
    const isGst = !!inv.is_gst_registered;
    const dateStr = new Date(inv.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

    const itemRows = inv.items
      .map(
        (item, i) => `<tr>
          <td class="c">${i + 1}</td>
          <td>${item.description}</td>
          <td class="c">${item.hsn_sac}</td>
          <td class="r">${item.quantity}</td>
          <td class="r">${fmt(item.unit_price)}</td>
          <td class="r">${fmt(item.total)}</td>
          ${isGst ? `<td class="r">2.5%</td><td class="r">${fmt(Math.round(item.total * 0.025))}</td><td class="r">2.5%</td><td class="r">${fmt(Math.round(item.total * 0.025))}</td>` : ""}
          <td class="r"><b>${fmt(item.total + (isGst ? Math.round(item.total * 0.05) : 0))}</b></td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
      <style>
        *{margin:0;padding:0;box-sizing:border-box}
        body{font-family:'Segoe UI',sans-serif;font-size:11px;color:#111;padding:20px;max-width:800px;margin:0 auto}
        h1{font-size:16px;text-transform:uppercase;letter-spacing:1px}
        .header{display:flex;justify-content:space-between;border-bottom:2px solid #333;padding-bottom:10px;margin-bottom:10px}
        .meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;padding:8px;background:#f9f9f9;border:1px solid #ddd}
        .meta .label{font-size:10px;color:#666;text-transform:uppercase}
        .meta .value{font-weight:600}
        table{width:100%;border-collapse:collapse;margin:10px 0}
        th{background:#333;color:#fff;padding:6px 8px;font-size:10px;text-transform:uppercase;font-weight:600}
        td{padding:5px 8px;border-bottom:1px solid #eee}
        .c{text-align:center} .r{text-align:right}
        .totals{margin-top:8px;border-top:2px solid #333;padding-top:8px}
        .totals .row{display:flex;justify-content:space-between;padding:2px 0;font-size:12px}
        .totals .grand{font-size:16px;font-weight:bold;border-top:1px solid #333;margin-top:4px;padding-top:6px}
        .words{margin-top:6px;font-style:italic;font-size:11px;color:#333}
        .footer{margin-top:24px;display:flex;justify-content:space-between;padding-top:12px;border-top:1px dashed #ccc}
        .sig{text-align:right;min-width:200px}
        .sig .line{border-top:1px solid #333;margin-top:40px;padding-top:4px;font-size:10px;color:#666}
        .badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:600}
        .paid{background:#d1fae5;color:#065f46} .pending{background:#fef3c7;color:#92400e}
        @media print{body{padding:10px}}
      </style></head><body>
      <div class="header">
        <div>
          <h1>${inv.firm_name}</h1>
          ${inv.firm_address ? `<div style="color:#666;margin-top:2px">${inv.firm_address}</div>` : ""}
          ${inv.gstin ? `<div style="margin-top:2px"><b>GSTIN:</b> ${inv.gstin}</div>` : ""}
          ${inv.firm_state ? `<div><b>State:</b> ${inv.firm_state} (${inv.firm_state_code})</div>` : ""}
        </div>
        <div style="text-align:right">
          <div style="font-size:14px;font-weight:700;color:#333">${isGst ? "TAX INVOICE" : "BILL OF SUPPLY"}</div>
          <div style="font-size:10px;color:#666;margin-top:4px">Original for Recipient</div>
        </div>
      </div>
      <div class="meta">
        <div><span class="label">Invoice No.</span><div class="value">${inv.invoice_number}</div></div>
        <div><span class="label">Date</span><div class="value">${dateStr}</div></div>
        <div><span class="label">Bill To</span><div class="value">${inv.client_name}</div><div>${formatPhone(inv.client_phone)}</div></div>
        <div><span class="label">Place of Supply</span><div class="value">${inv.firm_state ?? "Maharashtra"} (${inv.firm_state_code ?? "27"})</div></div>
      </div>
      <table>
        <thead><tr>
          <th class="c">#</th><th>Description</th><th class="c">HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Taxable</th>
          ${isGst ? '<th class="r">CGST%</th><th class="r">CGST</th><th class="r">SGST%</th><th class="r">SGST</th>' : ""}
          <th class="r">Total</th>
        </tr></thead>
        <tbody>${itemRows}</tbody>
      </table>
      <div class="totals">
        <div class="row"><span>Subtotal</span><span>${fmt(inv.subtotal)}</span></div>
        ${inv.discount > 0 ? `<div class="row"><span>Discount</span><span>-${fmt(inv.discount)}</span></div>` : ""}
        ${isGst ? `<div class="row"><span>CGST (2.5%)</span><span>${fmt(inv.cgst)}</span></div><div class="row"><span>SGST (2.5%)</span><span>${fmt(inv.sgst)}</span></div>` : ""}
        <div class="row grand"><span>Grand Total</span><span>₹${(inv.total / 100).toLocaleString("en-IN")}</span></div>
      </div>
      <div class="words">${amountInWords(inv.total)}</div>
      <div class="footer">
        <div>
          <span class="badge ${inv.payment_status === "paid" ? "paid" : "pending"}">${inv.payment_status === "paid" ? `Paid via ${inv.payment_method}` : "Payment Pending"}</span>
        </div>
        <div class="sig">
          <div>For <b>${inv.firm_name}</b></div>
          <div class="line">Authorised Signatory</div>
        </div>
      </div>
    </body></html>`;

    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  function fmt(paise: number): string {
    return `₹${(paise / 100).toLocaleString("en-IN")}`;
  }

  /* ───── derived values ───── */

  const billingFirm = billingAppt
    ? firms.find((f) => f.id === billingAppt.firm_id) ??
      firms.find((f) => f.branch_id === billingAppt.branch_id) ??
      null
    : null;
  const billingSubtotal = billingAppt
    ? billingAppt.services.reduce((sum, s) => sum + s.charged_price, 0) -
      discount
    : 0;
  const billingTax = billingFirm?.is_gst_registered
    ? Math.round(billingSubtotal * 0.05)
    : 0;
  const billingTotal = billingSubtotal + billingTax;

  const filteredInvoices = invoices.filter((inv) => {
    if (!historySearch) return true;
    const q = historySearch.toLowerCase();
    return (
      inv.invoice_number.toLowerCase().includes(q) ||
      inv.client_name.toLowerCase().includes(q) ||
      inv.client_phone.includes(q)
    );
  });

  const filteredClients = clientSearch.length >= 2
    ? allClients.filter(
        (c) =>
          c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
          c.phone.includes(clientSearch)
      )
    : [];

  /* ───── render ───── */

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">POS & Billing</h1>
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-lg bg-muted p-1 w-fit">
        {(
          [
            { key: "bill", label: "Generate Bill", icon: Receipt, count: billable.length },
            { key: "walkin", label: "Walk-in Bill", icon: Plus, count: null },
            { key: "history", label: "Invoice History", icon: FileText, count: invoices.length },
          ] as const
        ).map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? "bg-gold-500 text-ink shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {count !== null && ` (${count})`}
          </button>
        ))}
      </div>

      {/* ═══ TAB: BILL (from appointment) ═══ */}
      {tab === "bill" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Billable Appointments */}
          <div>
            <h2 className="mb-3 text-lg font-semibold">
              Completed — Ready to Bill
            </h2>
            {billable.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-green-500" />
                <p className="text-muted-foreground">
                  All completed appointments have been billed
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {billable.map((appt) => (
                  <div
                    key={appt.id}
                    className={`cursor-pointer rounded-xl border bg-card p-4 transition-all hover:shadow-md ${
                      billingAppt?.id === appt.id
                        ? "border-gold-500 ring-2 ring-gold-500/30"
                        : "border-border"
                    }`}
                    onClick={() => {
                      setBillingAppt(appt);
                      setDiscountInput("");
                      setDiscountMode("flat");
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-full text-ink text-sm font-bold"
                          style={{ backgroundColor: appt.staff_color }}
                        >
                          {appt.staff_name[0]}
                        </div>
                        <div>
                          <p className="font-semibold">{appt.client_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {appt.staff_name} · {appt.start_time}–
                            {appt.end_time}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gold-700">
                          {formatPaise(
                            appt.services.reduce(
                              (s, sv) => s + sv.charged_price,
                              0
                            )
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {appt.firm_name}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {appt.services.map((s, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-muted px-2 py-0.5 text-xs"
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Billing Panel */}
          <div>
            {billingAppt ? (
              <div className="rounded-xl border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <h2 className="font-semibold">
                    {billingFirm?.is_gst_registered
                      ? "Tax Invoice"
                      : "Bill of Supply"}
                  </h2>
                  <button
                    onClick={() => setBillingAppt(null)}
                    className="rounded-full p-1 hover:bg-muted"
                    aria-label="Close billing panel"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex justify-between text-sm">
                    <div>
                      <p className="font-medium">{billingAppt.client_name}</p>
                      <p className="text-muted-foreground">
                        {formatPhone(billingAppt.client_phone)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{billingFirm?.name}</p>
                      {billingFirm?.gstin && (
                        <p className="font-mono text-xs text-muted-foreground">
                          GSTIN: {billingFirm.gstin}
                        </p>
                      )}
                    </div>
                  </div>

                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 text-left font-medium">Service</th>
                        <th className="py-2 text-left font-medium">SAC</th>
                        <th className="py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billingAppt.services.map((s, i) => (
                        <tr key={i} className="border-b border-border/40">
                          <td className="py-2">{s.name}</td>
                          <td className="py-2 font-mono text-xs text-muted-foreground">{s.sac_code ?? "—"}</td>
                          <td className="py-2 text-right">
                            {formatPaise(s.charged_price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <DiscountControl
                    mode={discountMode}
                    setMode={setDiscountMode}
                    input={discountInput}
                    setInput={setDiscountInput}
                  />

                  {/* Totals */}
                  <div className="space-y-1 border-t border-border pt-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatPaise(billingSubtotal)}</span>
                    </div>
                    {billingFirm?.is_gst_registered ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            CGST (2.5%)
                          </span>
                          <span>
                            {formatPaise(Math.round(billingSubtotal * 0.025))}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            SGST (2.5%)
                          </span>
                          <span>
                            {formatPaise(Math.round(billingSubtotal * 0.025))}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs italic text-muted-foreground">
                        Not GST registered — no tax applicable
                      </div>
                    )}
                    {discount > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Discount</span>
                        <span>-{formatPaise(discount)}</span>
                      </div>
                    )}
                    <div className="mt-2 flex justify-between border-t border-border pt-2 text-lg font-bold">
                      <span>Total</span>
                      <span className="text-gold-700">
                        {formatPaise(billingTotal)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Payment Method
                    </label>
                    <SplitPaymentInput
                      lines={paymentLines}
                      onChange={setPaymentLines}
                      totalPaise={billingTotal}
                    />
                  </div>

                  <Button
                    onClick={generateBill}
                    disabled={loading}
                    className="h-12 w-full bg-gold-500 text-ink text-base hover:bg-gold-500/90"
                  >
                    <Receipt className="mr-2 h-5 w-5" />
                    {loading
                      ? "Generating..."
                      : "Generate Invoice & Collect Payment"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
                <Receipt className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                <p className="text-muted-foreground">
                  Select a completed appointment to generate a bill
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ TAB: WALK-IN BILL ═══ */}
      {tab === "walkin" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Client + Services */}
          <div className="space-y-6">
            {/* Client picker */}
            <div>
              <h2 className="mb-3 text-lg font-semibold">Select Client</h2>
              {walkInClient ? (
                <div className="flex items-center justify-between rounded-xl border border-gold-500 bg-card p-4 ring-2 ring-gold-500/30">
                  <div>
                    <p className="font-semibold">{walkInClient.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatPhone(walkInClient.phone)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setWalkInClient(null);
                      setClientSearch("");
                    }}
                    className="rounded-full p-1 hover:bg-muted"
                    aria-label="Change client"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Search by name or phone..."
                    className="w-full rounded-lg border border-border bg-card py-2.5 pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                  />
                  {filteredClients.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
                      {filteredClients.slice(0, 8).map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setWalkInClient(c);
                            setClientSearch("");
                          }}
                          className="flex w-full items-center justify-between px-4 py-2.5 text-sm hover:bg-muted"
                        >
                          <span className="font-medium">{c.name}</span>
                          <span className="text-muted-foreground">
                            {formatPhone(c.phone)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Service picker */}
            <div>
              <h2 className="mb-3 text-lg font-semibold">Add Services</h2>
              <div className="max-h-72 overflow-y-auto rounded-xl border border-border bg-card">
                {allServices.map((svc) => {
                  const added = walkInLines.some(
                    (l) => l.service_id === svc.id
                  );
                  return (
                    <button
                      key={svc.id}
                      onClick={() => {
                        if (added) {
                          setWalkInLines((prev) =>
                            prev.filter((l) => l.service_id !== svc.id)
                          );
                        } else {
                          setWalkInLines((prev) => [
                            ...prev,
                            {
                              service_id: svc.id,
                              name: svc.name,
                              price: svc.price,
                            },
                          ]);
                        }
                      }}
                      className={`flex w-full items-center justify-between border-b border-border/40 px-4 py-3 text-sm transition-colors last:border-0 ${
                        added ? "bg-gold-500/10" : "hover:bg-muted"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {added && (
                          <CheckCircle2 className="h-4 w-4 text-gold-700" />
                        )}
                        <span className={added ? "font-medium" : ""}>
                          {svc.name}
                        </span>
                        {svc.category_name && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                            {svc.category_name}
                          </span>
                        )}
                      </div>
                      <span className="font-medium text-gold-700">
                        {formatPaise(svc.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Walk-in billing summary */}
          <div>
            {walkInLines.length > 0 ? (
              <div className="rounded-xl border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                  <h2 className="font-semibold">Walk-in Bill</h2>
                </div>
                <div className="space-y-4 p-5">
                  {walkInClient && (
                    <div className="text-sm">
                      <p className="font-medium">{walkInClient.name}</p>
                      <p className="text-muted-foreground">
                        {formatPhone(walkInClient.phone)}
                      </p>
                    </div>
                  )}

                  {/* Firm selector */}
                  {branchFirms.length > 1 && (
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Billing Firm
                      </label>
                      <select
                        value={effectiveWalkInFirmId}
                        onChange={(e) => setWalkInFirmId(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                      >
                        <option value="">Select firm...</option>
                        {branchFirms.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                            {f.is_gst_registered ? ` (${f.gstin})` : " (Non-GST)"}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 text-left font-medium">Service</th>
                        <th className="py-2 text-right font-medium">Amount</th>
                        <th className="w-8" />
                      </tr>
                    </thead>
                    <tbody>
                      {walkInLines.map((l) => (
                        <tr key={l.service_id} className="border-b border-border/40">
                          <td className="py-2">{l.name}</td>
                          <td className="py-2 text-right">
                            {formatPaise(l.price)}
                          </td>
                          <td className="py-2 text-right">
                            <button
                              onClick={() =>
                                setWalkInLines((prev) =>
                                  prev.filter(
                                    (x) => x.service_id !== l.service_id
                                  )
                                )
                              }
                              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-red-500"
                              aria-label={`Remove ${l.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <DiscountControl
                    mode={walkInDiscountMode}
                    setMode={setWalkInDiscountMode}
                    input={walkInDiscountInput}
                    setInput={setWalkInDiscountInput}
                  />

                  {(() => {
                    const walkInFirm = effectiveWalkInFirmId
                      ? firms.find((f) => f.id === effectiveWalkInFirmId)
                      : undefined;
                    const sub =
                      walkInLines.reduce((s, l) => s + l.price, 0) -
                      walkInDiscount;
                    const tax = walkInFirm?.is_gst_registered
                      ? Math.round(sub * 0.05)
                      : 0;
                    const total = sub + tax;
                    return (
                      <>
                        <div className="space-y-1 border-t border-border pt-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              Subtotal
                            </span>
                            <span>{formatPaise(sub)}</span>
                          </div>
                          {walkInFirm?.is_gst_registered ? (
                            <>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">
                                  CGST (2.5%)
                                </span>
                                <span>
                                  {formatPaise(Math.round(sub * 0.025))}
                                </span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">
                                  SGST (2.5%)
                                </span>
                                <span>
                                  {formatPaise(Math.round(sub * 0.025))}
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="text-xs italic text-muted-foreground">
                              Not GST registered — no tax applicable
                            </div>
                          )}
                          {walkInDiscount > 0 && (
                            <div className="flex justify-between text-sm text-green-600">
                              <span>Discount</span>
                              <span>-{formatPaise(walkInDiscount)}</span>
                            </div>
                          )}
                          <div className="mt-2 flex justify-between border-t border-border pt-2 text-lg font-bold">
                            <span>Total</span>
                            <span className="text-gold-700">
                              {formatPaise(total)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-3">
                          <label className="mb-2 block text-sm font-medium">
                            Payment Method
                          </label>
                          <SplitPaymentInput
                            lines={walkInPaymentLines}
                            onChange={setWalkInPaymentLines}
                            totalPaise={total}
                          />
                        </div>
                      </>
                    );
                  })()}

                  <Button
                    onClick={generateWalkInBill}
                    disabled={walkInLoading || !walkInClient || !effectiveWalkInFirmId}
                    className="h-12 w-full bg-gold-500 text-ink text-base hover:bg-gold-500/90"
                  >
                    <Receipt className="mr-2 h-5 w-5" />
                    {!walkInClient
                      ? "Select a client first"
                      : !effectiveWalkInFirmId
                        ? "Select a billing firm"
                        : walkInLoading
                          ? "Generating..."
                          : "Generate Invoice & Collect Payment"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
                <Plus className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                <p className="text-muted-foreground">
                  Add services from the left to build a walk-in bill
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ TAB: INVOICE HISTORY ═══ */}
      {tab === "history" && (
        <div>
          {/* Filters */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search invoices..."
                className="rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
            </div>
            <select
              value={historyStatus}
              onChange={(e) => setHistoryStatus(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>From</span>
              <input
                type="date"
                value={historyFrom}
                onChange={(e) => setHistoryFrom(e.target.value)}
                className="rounded-lg border border-border bg-card px-2 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
              <span>to</span>
              <input
                type="date"
                value={historyTo}
                onChange={(e) => setHistoryTo(e.target.value)}
                className="rounded-lg border border-border bg-card px-2 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
            </div>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
              <FileText className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-muted-foreground">No invoices found</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">
                      Invoice #
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">
                      Client
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">
                      Firm
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">
                      Type
                    </th>
                    <th className="px-5 py-3 text-right text-sm font-medium text-muted-foreground">
                      Total
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">
                      Payment
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="px-5 py-3 text-right text-sm font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="border-b border-border/40 hover:bg-muted/20"
                    >
                      <td className="px-5 py-3 font-mono text-sm font-medium">
                        {inv.invoice_number}
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-sm font-medium">
                          {inv.client_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatPhone(inv.client_phone)}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm">{inv.firm_name}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            inv.is_gst_registered
                              ? "bg-blue-100 text-blue-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {inv.is_gst_registered
                            ? "Tax Invoice"
                            : "Bill of Supply"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-gold-700">
                        {formatPaise(inv.total)}
                      </td>
                      <td className="px-5 py-3 text-sm capitalize">
                        {inv.payment_method || "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            inv.payment_status === "paid"
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {inv.payment_status === "paid" ? "Paid" : "Pending"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewInvoice(inv)}
                            className="rounded p-1.5 transition-colors hover:bg-muted"
                            aria-label={`View invoice ${inv.invoice_number}`}
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          {inv.payment_status !== "paid" && (
                            <button
                              onClick={() => {
                                setCollectingId(inv.id);
                                setCollectPaymentLines([{ method: "cash", amount: "" }]);
                              }}
                              className="rounded p-1.5 text-green-600 transition-colors hover:bg-muted"
                              aria-label={`Collect payment for ${inv.invoice_number}`}
                            >
                              <CreditCard className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ═══ MODAL: Collect Payment ═══ */}
      {collectingId && (
        <div className="fixed inset-0 z-[25000] flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Collect Payment</h2>
              <button
                onClick={() => setCollectingId(null)}
                className="rounded-full p-1 hover:bg-muted"
                aria-label="Cancel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SplitPaymentInput
              lines={collectPaymentLines}
              onChange={setCollectPaymentLines}
              totalPaise={invoices.find((i) => i.id === collectingId)?.total ?? 0}
            />
            <Button
              onClick={() => collectPayment(collectingId, invoices.find((i) => i.id === collectingId)?.total ?? 0)}
              className="mt-4 h-11 w-full bg-gold-500 text-ink hover:bg-gold-500/90"
            >
              <CreditCard className="mr-2 h-4 w-4" />
              Mark as Paid
            </Button>
          </div>
        </div>
      )}

      {/* ═══ MODAL: View Invoice (GST Tax Invoice) ═══ */}
      {viewInvoice && (() => {
        const isGst = !!viewInvoice.is_gst_registered;
        const invDate = new Date(viewInvoice.created_at).toLocaleDateString("en-IN", {
          day: "2-digit", month: "short", year: "numeric",
        });
        return (
          <div className="fixed inset-0 z-[25000] flex items-center justify-center bg-black/50">
            <div className="mx-4 w-full max-w-2xl rounded-2xl bg-card shadow-xl max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border px-6 py-4 shrink-0">
                <div>
                  <h2 className="text-lg font-bold">
                    {isGst ? "Tax Invoice" : "Bill of Supply"}
                  </h2>
                  <p className="font-mono text-sm text-muted-foreground">
                    {viewInvoice.invoice_number}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrint}
                    className="rounded-full p-1.5 hover:bg-muted"
                    aria-label="Print invoice"
                  >
                    <Printer className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setViewInvoice(null)}
                    className="rounded-full p-1.5 hover:bg-muted"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto p-6 space-y-4">
                {/* Firm + Client meta */}
                <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-muted/30 p-4 text-sm">
                  <div>
                    <p className="font-semibold">{viewInvoice.firm_name}</p>
                    {viewInvoice.firm_address && (
                      <p className="text-muted-foreground text-xs mt-0.5">{viewInvoice.firm_address}</p>
                    )}
                    {viewInvoice.gstin && (
                      <p className="font-mono text-xs mt-1">GSTIN: {viewInvoice.gstin}</p>
                    )}
                    {viewInvoice.firm_state && (
                      <p className="text-xs text-muted-foreground">
                        State: {viewInvoice.firm_state} ({viewInvoice.firm_state_code})
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Invoice Date</p>
                    <p className="font-medium">{invDate}</p>
                    <p className="text-xs text-muted-foreground mt-2">Place of Supply</p>
                    <p className="font-medium text-xs">
                      {viewInvoice.firm_state ?? "Maharashtra"} ({viewInvoice.firm_state_code ?? "27"})
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-border p-3 text-sm">
                  <p className="text-xs text-muted-foreground mb-1">Bill To</p>
                  <p className="font-medium">{viewInvoice.client_name}</p>
                  <p className="text-muted-foreground text-xs">{formatPhone(viewInvoice.client_phone)}</p>
                </div>

                {/* Items table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-border">
                        <th className="py-2 text-left text-xs font-semibold text-muted-foreground w-6">#</th>
                        <th className="py-2 text-left text-xs font-semibold text-muted-foreground">Description</th>
                        <th className="py-2 text-center text-xs font-semibold text-muted-foreground">HSN/SAC</th>
                        <th className="py-2 text-right text-xs font-semibold text-muted-foreground">Taxable</th>
                        {isGst && (
                          <>
                            <th className="py-2 text-right text-xs font-semibold text-muted-foreground">CGST</th>
                            <th className="py-2 text-right text-xs font-semibold text-muted-foreground">SGST</th>
                          </>
                        )}
                        <th className="py-2 text-right text-xs font-semibold text-muted-foreground">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewInvoice.items.map((item, i) => {
                        const itemCgst = isGst ? Math.round(item.total * 0.025) : 0;
                        const itemSgst = isGst ? Math.round(item.total * 0.025) : 0;
                        return (
                          <tr key={i} className="border-b border-border/40">
                            <td className="py-2 text-muted-foreground">{i + 1}</td>
                            <td className="py-2">{item.description}</td>
                            <td className="py-2 text-center font-mono text-xs">{item.hsn_sac}</td>
                            <td className="py-2 text-right">{formatPaise(item.total)}</td>
                            {isGst && (
                              <>
                                <td className="py-2 text-right text-xs">
                                  <span className="text-muted-foreground">2.5% </span>{formatPaise(itemCgst)}
                                </td>
                                <td className="py-2 text-right text-xs">
                                  <span className="text-muted-foreground">2.5% </span>{formatPaise(itemSgst)}
                                </td>
                              </>
                            )}
                            <td className="py-2 text-right font-medium">
                              {formatPaise(item.total + itemCgst + itemSgst)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="space-y-1 border-t-2 border-border pt-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPaise(viewInvoice.subtotal)}</span>
                  </div>
                  {viewInvoice.discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount</span>
                      <span>-{formatPaise(viewInvoice.discount)}</span>
                    </div>
                  )}
                  {isGst && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">CGST (2.5%)</span>
                        <span>{formatPaise(viewInvoice.cgst)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">SGST (2.5%)</span>
                        <span>{formatPaise(viewInvoice.sgst)}</span>
                      </div>
                    </>
                  )}
                  <div className="mt-2 flex justify-between border-t-2 border-border pt-2 text-lg font-bold">
                    <span>Grand Total</span>
                    <span className="text-gold-700">{formatPaise(viewInvoice.total)}</span>
                  </div>
                </div>

                {/* Amount in words */}
                <p className="text-xs italic text-muted-foreground">
                  {amountInWords(viewInvoice.total)}
                </p>

                {/* Payment status + collect */}
                <div className="flex items-center justify-between pt-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      viewInvoice.payment_status === "paid"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {viewInvoice.payment_status === "paid"
                      ? `Paid via ${viewInvoice.payment_method}`
                      : "Payment Pending"}
                  </span>
                  {viewInvoice.payment_status !== "paid" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCollectingId(viewInvoice.id);
                        setCollectPaymentLines([{ method: "cash", amount: "" }]);
                        setViewInvoice(null);
                      }}
                      className="capitalize"
                    >
                      <CreditCard className="mr-1 h-3.5 w-3.5" />
                      Collect Payment
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
