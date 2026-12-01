"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Receipt,
  CreditCard,
  FileText,
  CheckCircle2,
  IndianRupee,
  Clock,
  User,
  Printer,
  X,
  Banknote,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Branch, Firm } from "@/lib/types";
import { formatPaise } from "@/lib/types";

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
  services: { name: string; price: number; charged_price: number }[];
}

interface InvoiceRecord {
  id: string;
  invoice_number: string;
  client_name: string;
  client_phone: string;
  firm_name: string;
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
  items: { description: string; hsn_sac: string; quantity: number; unit_price: number; discount: number; total: number }[];
}

type Tab = "bill" | "history";

export default function POSPage() {
  const [tab, setTab] = useState<Tab>("bill");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [billable, setBillable] = useState<BillableAppointment[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [billingAppt, setBillingAppt] = useState<BillableAppointment | null>(null);
  const [viewInvoice, setViewInvoice] = useState<InvoiceRecord | null>(null);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((data) => {
        setBranches(data.branches);
        setFirms(data.firms);
        if (data.branches.length > 0) setSelectedBranch(data.branches[0].id);
      });
  }, []);

  const fetchBillable = useCallback(async () => {
    if (!selectedBranch) return;
    const res = await fetch(`/api/appointments/billable?branch=${selectedBranch}`);
    setBillable(await res.json());
  }, [selectedBranch]);

  const fetchInvoices = useCallback(async () => {
    if (!selectedBranch) return;
    const res = await fetch(`/api/invoices?branch=${selectedBranch}`);
    setInvoices(await res.json());
  }, [selectedBranch]);

  useEffect(() => {
    fetchBillable();
    fetchInvoices();
  }, [fetchBillable, fetchInvoices]);

  const generateBill = async () => {
    if (!billingAppt) return;
    setLoading(true);

    const items = billingAppt.services.map((s) => ({
      service_id: "",
      description: s.name,
      hsn_sac: "996311",
      quantity: 1,
      unit_price: s.charged_price,
      discount: 0,
    }));

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointment_id: billingAppt.id,
        client_id: billingAppt.client_id,
        firm_id: billingAppt.firm_id,
        branch_id: billingAppt.branch_id,
        items,
        discount,
        payment_method: paymentMethod,
      }),
    });

    if (res.ok) {
      setBillingAppt(null);
      setDiscount(0);
      fetchBillable();
      fetchInvoices();
      setTab("history");
    }
    setLoading(false);
  };

  const collectPayment = async (invoiceId: string, method: string) => {
    await fetch(`/api/invoices/${invoiceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_method: method }),
    });
    fetchInvoices();
    setViewInvoice(null);
  };

  const billingFirm = billingAppt
    ? firms.find((f) => f.id === billingAppt.firm_id)
    : null;
  const billingSubtotal = billingAppt
    ? billingAppt.services.reduce((sum, s) => sum + s.charged_price, 0) - discount
    : 0;
  const billingTax = billingFirm?.is_gst_registered ? Math.round(billingSubtotal * 0.18) : 0;
  const billingTotal = billingSubtotal + billingTax;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">POS & Billing</h1>
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#c8a45c]"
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
        <button
          onClick={() => setTab("bill")}
          className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            tab === "bill"
              ? "bg-[#c8a45c] text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Receipt className="h-4 w-4" />
          Generate Bill ({billable.length})
        </button>
        <button
          onClick={() => setTab("history")}
          className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            tab === "history"
              ? "bg-[#c8a45c] text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="h-4 w-4" />
          Invoice History ({invoices.length})
        </button>
      </div>

      {tab === "bill" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Billable Appointments */}
          <div>
            <h2 className="mb-3 text-lg font-semibold">Completed — Ready to Bill</h2>
            {billable.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-green-500" />
                <p className="text-muted-foreground">All completed appointments have been billed</p>
              </div>
            ) : (
              <div className="space-y-3">
                {billable.map((appt) => (
                  <div
                    key={appt.id}
                    className={`cursor-pointer rounded-xl border bg-card p-4 transition-all hover:shadow-md ${
                      billingAppt?.id === appt.id
                        ? "border-[#c8a45c] ring-2 ring-[#c8a45c]/30"
                        : "border-border"
                    }`}
                    onClick={() => {
                      setBillingAppt(appt);
                      setDiscount(0);
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-full text-white text-sm font-bold"
                          style={{ backgroundColor: appt.staff_color }}
                        >
                          {appt.staff_name[0]}
                        </div>
                        <div>
                          <p className="font-semibold">{appt.client_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {appt.staff_name} · {appt.start_time}–{appt.end_time}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#c8a45c]">
                          {formatPaise(
                            appt.services.reduce((s, sv) => s + sv.charged_price, 0)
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

          {/* Billing Panel */}
          <div>
            {billingAppt ? (
              <div className="rounded-xl border border-border bg-card">
                <div className="border-b border-border px-5 py-3 flex items-center justify-between">
                  <h2 className="font-semibold">
                    {billingFirm?.is_gst_registered ? "Tax Invoice" : "Bill of Supply"}
                  </h2>
                  <button
                    onClick={() => setBillingAppt(null)}
                    className="rounded-full p-1 hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  {/* Customer & Firm Info */}
                  <div className="flex justify-between text-sm">
                    <div>
                      <p className="font-medium">{billingAppt.client_name}</p>
                      <p className="text-muted-foreground">{billingAppt.client_phone}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{billingFirm?.name}</p>
                      {billingFirm?.gstin && (
                        <p className="text-xs text-muted-foreground font-mono">
                          GSTIN: {billingFirm.gstin}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Line Items */}
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 text-left font-medium">Service</th>
                        <th className="py-2 text-left font-medium">HSN/SAC</th>
                        <th className="py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billingAppt.services.map((s, i) => (
                        <tr key={i} className="border-b border-border/40">
                          <td className="py-2">{s.name}</td>
                          <td className="py-2 font-mono text-xs">996311</td>
                          <td className="py-2 text-right">
                            {formatPaise(s.charged_price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Discount */}
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-muted-foreground">Discount:</label>
                    <div className="flex items-center rounded border border-border px-2">
                      <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={discount / 100}
                        onChange={(e) => setDiscount(Math.round(Number(e.target.value) * 100))}
                        className="w-24 bg-transparent py-1 pl-1 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="space-y-1 border-t border-border pt-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatPaise(billingSubtotal)}</span>
                    </div>
                    {billingFirm?.is_gst_registered ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">CGST (9%)</span>
                          <span>{formatPaise(Math.round(billingSubtotal * 0.09))}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">SGST (9%)</span>
                          <span>{formatPaise(Math.round(billingSubtotal * 0.09))}</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-muted-foreground italic">
                        Not GST registered — no tax applicable
                      </div>
                    )}
                    {discount > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Discount</span>
                        <span>-{formatPaise(discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold border-t border-border pt-2 mt-2">
                      <span>Total</span>
                      <span className="text-[#c8a45c]">{formatPaise(billingTotal)}</span>
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="mb-2 block text-sm font-medium">Payment Method</label>
                    <div className="flex gap-2">
                      {[
                        { key: "cash", label: "Cash", icon: Banknote },
                        { key: "card", label: "Card", icon: CreditCard },
                        { key: "upi", label: "UPI", icon: Smartphone },
                      ].map(({ key, label, icon: Icon }) => (
                        <button
                          key={key}
                          onClick={() => setPaymentMethod(key)}
                          className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                            paymentMethod === key
                              ? "border-[#c8a45c] bg-[#c8a45c]/10 text-[#c8a45c]"
                              : "border-border hover:bg-muted"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Generate Button */}
                  <Button
                    onClick={generateBill}
                    disabled={loading}
                    className="w-full bg-[#c8a45c] text-white hover:bg-[#a68940] h-12 text-base"
                  >
                    <Receipt className="mr-2 h-5 w-5" />
                    {loading ? "Generating..." : "Generate Invoice & Collect Payment"}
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

      {tab === "history" && (
        <div>
          {invoices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
              <FileText className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-muted-foreground">No invoices generated yet</p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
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
                  {invoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="border-b border-border/40 hover:bg-muted/20"
                    >
                      <td className="px-5 py-3 font-mono text-sm font-medium">
                        {inv.invoice_number}
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-sm font-medium">{inv.client_name}</div>
                        <div className="text-xs text-muted-foreground">{inv.client_phone}</div>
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
                          {inv.is_gst_registered ? "Tax Invoice" : "Bill of Supply"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-[#c8a45c]">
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
                            className="rounded p-1.5 hover:bg-muted transition-colors"
                            title="View"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          {inv.payment_status !== "paid" && (
                            <button
                              onClick={() => collectPayment(inv.id, "cash")}
                              className="rounded p-1.5 hover:bg-muted transition-colors text-green-600"
                              title="Collect Payment"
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

      {/* Invoice View Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-lg rounded-2xl bg-card shadow-xl">
            <div className="border-b border-border px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">
                  {viewInvoice.is_gst_registered ? "Tax Invoice" : "Bill of Supply"}
                </h2>
                <p className="text-sm text-muted-foreground font-mono">
                  {viewInvoice.invoice_number}
                </p>
              </div>
              <button
                onClick={() => setViewInvoice(null)}
                className="rounded-full p-1.5 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex justify-between text-sm">
                <div>
                  <p className="text-muted-foreground">Bill To</p>
                  <p className="font-medium">{viewInvoice.client_name}</p>
                  <p className="text-muted-foreground">{viewInvoice.client_phone}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{viewInvoice.firm_name}</p>
                  {viewInvoice.gstin && (
                    <p className="text-xs font-mono text-muted-foreground">
                      GSTIN: {viewInvoice.gstin}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {viewInvoice.branch_name}
                  </p>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2 text-left font-medium text-muted-foreground">
                      Description
                    </th>
                    <th className="py-2 text-left font-medium text-muted-foreground">
                      HSN/SAC
                    </th>
                    <th className="py-2 text-right font-medium text-muted-foreground">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {viewInvoice.items.map((item, i) => (
                    <tr key={i} className="border-b border-border/40">
                      <td className="py-2">{item.description}</td>
                      <td className="py-2 font-mono text-xs">{item.hsn_sac}</td>
                      <td className="py-2 text-right">{formatPaise(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 border-t border-border pt-3">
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
                {viewInvoice.is_gst_registered ? (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">CGST (9%)</span>
                      <span>{formatPaise(viewInvoice.cgst)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">SGST (9%)</span>
                      <span>{formatPaise(viewInvoice.sgst)}</span>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-between text-lg font-bold border-t border-border pt-2 mt-2">
                  <span>Total</span>
                  <span className="text-[#c8a45c]">
                    {formatPaise(viewInvoice.total)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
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
                </div>
                {viewInvoice.payment_status !== "paid" && (
                  <div className="flex gap-2">
                    {["cash", "card", "upi"].map((m) => (
                      <Button
                        key={m}
                        size="sm"
                        variant="outline"
                        onClick={() => collectPayment(viewInvoice.id, m)}
                        className="capitalize"
                      >
                        {m}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
