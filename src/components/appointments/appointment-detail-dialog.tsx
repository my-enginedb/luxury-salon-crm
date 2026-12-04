"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Clock,
  User,
  Phone,
  Scissors,
  CheckCircle2,
  Play,
  XCircle,
  Ban,
  IndianRupee,
  Calendar,
  StickyNote,
  Pencil,
  X,
  CreditCard,
  UserCheck,
  BadgeCheck,
  Banknote,
  Smartphone,
  ArrowLeft,
  Loader2,
  Percent,
  Wallet,
  Gift,
  FileText,
  CalendarClock,
  RefreshCw,
} from "lucide-react";
import type { Appointment, Staff, Firm } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";

interface Props {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: (id: string, status: string) => void;
  staff?: Staff[];
  onStaffChange?: (id: string, staffId: string) => void;
  firms?: Firm[];
  onPaymentComplete?: () => void;
  onReschedule?: () => void;
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  upcoming: { label: "Upcoming", color: "bg-amber-100 text-amber-800" },
  checked_in: { label: "Checked In", color: "bg-blue-100 text-blue-800" },
  in_progress: { label: "In Progress", color: "bg-violet-100 text-violet-800" },
  completed: { label: "Completed", color: "bg-green-100 text-green-800" },
  no_show: { label: "No Show", color: "bg-red-100 text-red-800" },
  cancelled: { label: "Cancelled", color: "bg-gray-100 text-gray-700" },
};

type PaymentMethod = "cash" | "card" | "upi" | "cheque" | "gift_voucher";

interface PaymentLine {
  method: PaymentMethod;
  amount: string;
  reference: string;
}

const METHOD_META: { key: PaymentMethod; icon: typeof Banknote; label: string }[] = [
  { key: "cash", icon: Banknote, label: "Cash" },
  { key: "card", icon: CreditCard, label: "Card" },
  { key: "upi", icon: Smartphone, label: "UPI" },
  { key: "cheque", icon: FileText, label: "Cheque" },
  { key: "gift_voucher", icon: Gift, label: "Gift Voucher" },
];

export function AppointmentDetailDialog({
  appointment,
  open,
  onOpenChange,
  onStatusChange,
  staff = [],
  onStaffChange,
  firms = [],
  onPaymentComplete,
  onReschedule,
}: Props) {
  const [payMode, setPayMode] = useState(false);
  const [paymentLines, setPaymentLines] = useState<PaymentLine[]>([
    { method: "cash", amount: "", reference: "" },
  ]);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState<{ invoice_number: string } | null>(null);
  const [lineDiscounts, setLineDiscounts] = useState<
    { discount: string; type: "fixed" | "pct" }[]
  >([]);
  const [rescheduling, setRescheduling] = useState(false);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedTime, setReschedTime] = useState("");
  const [reschedSaving, setReschedSaving] = useState(false);

  if (!appointment) return null;

  const appt = appointment;
  const statusInfo = STATUS_LABEL[appt.status] ?? STATUS_LABEL.upcoming;

  const computedServices = appt.services.map((s, i) => {
    const disc = lineDiscounts[i];
    let discountAmount = 0;
    if (disc && disc.discount) {
      const val = parseFloat(disc.discount) || 0;
      discountAmount = disc.type === "pct" ? Math.round(s.price * val / 100) : Math.round(val * 100);
    }
    return { ...s, discountAmount, net: Math.max(0, s.price - discountAmount) };
  });

  const subtotal = computedServices.reduce((sum, s) => sum + s.net, 0);
  const totalPrice = subtotal;

  const paidTotal = paymentLines.reduce((s, p) => s + (parseFloat(p.amount) || 0) * 100, 0);
  const amountDue = Math.max(0, totalPrice - paidTotal);

  const handleAction = (status: string) => {
    onStatusChange(appt.id, status);
    onOpenChange(false);
  };

  const handleClose = (v: boolean) => {
    if (!v) {
      setPayMode(false);
      setPaymentLines([{ method: "cash", amount: "", reference: "" }]);
      setSuccess(null);
      setLineDiscounts([]);
      setRescheduling(false);
    }
    onOpenChange(v);
  };

  const handleReschedule = async () => {
    setReschedSaving(true);
    const [h, m] = reschedTime.split(":").map(Number);
    const endMin = h * 60 + m + appt.duration;
    const newEnd = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;

    await fetch(`/api/appointments/${appt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: reschedDate, start_time: reschedTime, end_time: newEnd }),
    });
    setReschedSaving(false);
    setRescheduling(false);
    onReschedule?.();
    handleClose(false);
  };

  const addPaymentLine = () => {
    const usedMethods = new Set(paymentLines.map((p) => p.method));
    const next = METHOD_META.find((m) => !usedMethods.has(m.key))?.key ?? "cash";
    setPaymentLines([...paymentLines, { method: next, amount: "", reference: "" }]);
  };

  const removePaymentLine = (idx: number) => {
    setPaymentLines(paymentLines.filter((_, i) => i !== idx));
  };

  const updatePaymentLine = (idx: number, field: keyof PaymentLine, value: string) => {
    setPaymentLines(paymentLines.map((p, i) => i === idx ? { ...p, [field]: value } : p));
  };

  const fillRemainingAmount = (idx: number) => {
    const otherPaid = paymentLines.reduce(
      (s, p, i) => s + (i !== idx ? (parseFloat(p.amount) || 0) * 100 : 0), 0
    );
    const remaining = Math.max(0, totalPrice - otherPaid);
    updatePaymentLine(idx, "amount", (remaining / 100).toString());
  };

  const handleCollect = async () => {
    const validPayments = paymentLines
      .filter((p) => parseFloat(p.amount) > 0)
      .map((p) => ({
        method: p.method,
        amount: Math.round(parseFloat(p.amount) * 100),
        reference: p.reference || undefined,
      }));

    if (validPayments.length === 0) return;
    setProcessing(true);

    const firm =
      firms.find((f) => f.id === appt.firm_id) ??
      firms.find((f) => f.branch_id === appt.branch_id);

    if (!firm) {
      setProcessing(false);
      return;
    }

    const serviceIds = appt.services.map((s) => {
      const match = s as unknown as { id?: string; service_id?: string };
      return match.id || match.service_id || "";
    }).filter(Boolean);

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointment_id: appt.id,
        client_id: appt.client_id,
        firm_id: firm.id,
        branch_id: appt.branch_id ?? firm.branch_id,
        service_ids: serviceIds.length > 0 ? serviceIds : undefined,
        items: serviceIds.length === 0 ? appt.services.map((s) => ({
          description: s.name,
          hsn_sac: "996311",
          quantity: 1,
          unit_price: s.price,
          discount: 0,
        })) : undefined,
        discount: 0,
        payments: validPayments,
      }),
    });

    const data = (await res.json()) as { invoice_number: string };
    setProcessing(false);
    setSuccess(data);
    onPaymentComplete?.();
  };

  if (success) {
    const methodSummary = paymentLines
      .filter((p) => parseFloat(p.amount) > 0)
      .map((p) => `${METHOD_META.find((m) => m.key === p.method)?.label}: ${formatPaise(Math.round(parseFloat(p.amount) * 100))}`)
      .join(" + ");

    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Payment Collected</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Invoice {success.invoice_number} generated
              </p>
            </div>
            <p className="text-2xl font-bold text-gold-700">
              {formatPaise(totalPrice)}
            </p>
            <p className="text-sm text-muted-foreground">
              {methodSummary}
            </p>
            <Button
              onClick={() => handleClose(false)}
              className="bg-gold-500 text-ink hover:bg-gold-500/90"
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (payMode) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { setPayMode(false); }}
                className="rounded-full p-1 hover:bg-muted transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              Collect Payment
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Invoice Breakdown */}
            <div className="rounded-lg border border-border divide-y divide-border/40">
              {computedServices.map((s, i) => (
                <div key={i} className="px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{s.name}</span>
                    <span className="text-sm font-semibold text-gold-700">
                      {formatPaise(s.net)}
                    </span>
                  </div>
                  {/* Per-line discount */}
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs text-muted-foreground">Disc:</span>
                    <Input
                      type="number"
                      placeholder="0"
                      className="h-7 w-20 text-xs"
                      value={lineDiscounts[i]?.discount ?? ""}
                      onChange={(e) => {
                        const updated = [...lineDiscounts];
                        while (updated.length <= i) updated.push({ discount: "", type: "fixed" });
                        updated[i] = { ...updated[i], discount: e.target.value };
                        setLineDiscounts(updated);
                      }}
                    />
                    <button
                      type="button"
                      className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium transition-colors ${
                        (lineDiscounts[i]?.type ?? "fixed") === "pct"
                          ? "bg-gold-500/20 text-gold-700"
                          : "bg-muted text-muted-foreground"
                      }`}
                      onClick={() => {
                        const updated = [...lineDiscounts];
                        while (updated.length <= i) updated.push({ discount: "", type: "fixed" });
                        updated[i] = {
                          ...updated[i],
                          type: updated[i].type === "pct" ? "fixed" : "pct",
                        };
                        setLineDiscounts(updated);
                      }}
                    >
                      {(lineDiscounts[i]?.type ?? "fixed") === "pct" ? (
                        <><Percent className="h-3 w-3" /></>
                      ) : (
                        <><IndianRupee className="h-3 w-3" /></>
                      )}
                    </button>
                    {s.discountAmount > 0 && (
                      <span className="text-xs text-red-500">-{formatPaise(s.discountAmount)}</span>
                    )}
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                <span className="text-sm font-semibold">Total</span>
                <span className="text-sm font-bold text-gold-700">
                  {formatPaise(totalPrice)}
                </span>
              </div>
            </div>

            {/* Split Payment Lines */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-muted-foreground">
                  Payment Methods
                </p>
                {paymentLines.length < METHOD_META.length && (
                  <button
                    type="button"
                    onClick={addPaymentLine}
                    className="text-xs text-gold-700 hover:underline font-medium"
                  >
                    + Add Split
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {paymentLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <select
                        value={line.method}
                        onChange={(e) => updatePaymentLine(idx, "method", e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm flex-1"
                      >
                        {METHOD_META.map((m) => (
                          <option key={m.key} value={m.key}>{m.label}</option>
                        ))}
                      </select>
                      <div className="relative flex-1">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                          ₹
                        </span>
                        <Input
                          type="number"
                          placeholder="0"
                          value={line.amount}
                          onChange={(e) => updatePaymentLine(idx, "amount", e.target.value)}
                          onFocus={() => {
                            if (!line.amount) fillRemainingAmount(idx);
                          }}
                          className="h-8 pl-6 text-sm font-semibold"
                        />
                      </div>
                      {paymentLines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePaymentLine(idx)}
                          className="text-muted-foreground hover:text-red-500 transition-colors"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {(line.method === "card" || line.method === "upi" || line.method === "cheque") && (
                      <Input
                        placeholder={line.method === "cheque" ? "Cheque number" : "Transaction reference"}
                        value={line.reference}
                        onChange={(e) => updatePaymentLine(idx, "reference", e.target.value)}
                        className="h-7 text-xs"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Live billing summary */}
            <div className="rounded-lg bg-muted/50 px-4 py-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Invoice Total</span>
                <span className="font-semibold">{formatPaise(totalPrice)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Payments</span>
                <span className={`font-semibold ${paidTotal > 0 ? "text-green-600" : ""}`}>
                  {formatPaise(paidTotal)}
                </span>
              </div>
              <div className="flex justify-between text-sm border-t border-border pt-1">
                <span className="font-semibold">Amount Due</span>
                <span className={`font-bold text-lg ${amountDue > 0 ? "text-amber-600" : "text-green-600"}`}>
                  {amountDue > 0 ? formatPaise(amountDue) : "Paid"}
                </span>
              </div>
              {paidTotal > totalPrice && (
                <div className="flex justify-between text-sm text-amber-600">
                  <span>Change to return</span>
                  <span className="font-semibold">{formatPaise(paidTotal - totalPrice)}</span>
                </div>
              )}
            </div>

            <Button
              onClick={handleCollect}
              disabled={paidTotal <= 0 || processing}
              className="w-full h-11 bg-gold-500 text-ink hover:bg-gold-500/90 font-semibold"
            >
              {processing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Confirm Payment &amp; Generate Receipt
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span>Appointment Details</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.color}`}
            >
              {statusInfo.label}
            </span>
            {appt.type === "walk_in" ? (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-orange-100 text-orange-700">
                Walk-in
              </span>
            ) : null}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink text-sm font-bold"
                style={{ backgroundColor: appt.staff_color }}
              >
                {appt.client_name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-semibold">{appt.client_name}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {formatPhone(appt.client_phone)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <StylistCell
              appointment={appt}
              staff={staff}
              editable={
                (appt.status === "upcoming" || appt.status === "in_progress") &&
                staff.length > 1 &&
                !!onStaffChange
              }
              onStaffChange={onStaffChange}
            />
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Date</span>
              </div>
              <p className="mt-1 font-semibold text-sm">{appt.date}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Time</span>
              </div>
              <p className="mt-1 font-semibold text-sm">
                {appt.start_time} &ndash; {appt.end_time}
              </p>
            </div>
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Duration</span>
              </div>
              <p className="mt-1 font-semibold text-sm">{appt.duration} min</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2">
              Services
            </h4>
            <div className="rounded-lg border border-border divide-y divide-border/40">
              {appt.services.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="text-sm font-semibold text-gold-700">
                    {formatPaise(s.price)}
                  </span>
                </div>
              ))}
              {appt.services.length > 1 && (
                <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="text-sm font-bold text-gold-700">
                    {formatPaise(totalPrice)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {appt.status === "completed" && (
            <div className={`rounded-lg px-4 py-3 ${appt.is_paid ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {appt.is_paid ? (
                    <BadgeCheck className="h-4 w-4 text-green-600" />
                  ) : (
                    <Wallet className="h-4 w-4 text-amber-600" />
                  )}
                  <span className={`text-sm font-semibold ${appt.is_paid ? "text-green-700" : "text-amber-700"}`}>
                    {appt.is_paid ? "Payment Collected" : "Payment Due"}
                  </span>
                </div>
                <span className={`text-lg font-bold ${appt.is_paid ? "text-green-700" : "text-amber-700"}`}>
                  {appt.is_paid ? "Settled" : formatPaise(totalPrice)}
                </span>
              </div>
            </div>
          )}

          {appt.status === "completed" && !appt.is_paid && (
            <Button
              onClick={() => setPayMode(true)}
              className="w-full h-11 bg-gold-500 text-ink hover:bg-gold-500/90 font-semibold"
            >
              <Wallet className="mr-2 h-4 w-4" />
              Collect Payment
            </Button>
          )}

          {appt.notes && (
            <div className="rounded-lg bg-muted/50 px-4 py-3">
              <div className="flex items-center gap-1.5 mb-1">
                <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground">
                  Notes
                </span>
              </div>
              <p className="text-sm">{appt.notes}</p>
            </div>
          )}

          {rescheduling && (
            <div className="rounded-lg border border-gold-500 ring-1 ring-gold-500/40 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-gold-700" />
                  <span className="text-sm font-semibold">Reschedule</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRescheduling(false)}
                  className="rounded-full p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground">Date</label>
                  <Input
                    type="date"
                    value={reschedDate}
                    onChange={(e) => setReschedDate(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Start Time</label>
                  <Input
                    type="time"
                    value={reschedTime}
                    onChange={(e) => setReschedTime(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={handleReschedule}
                disabled={reschedSaving || (reschedDate === appt.date && reschedTime === appt.start_time)}
                className="w-full bg-gold-500 text-ink hover:bg-gold-500/90"
              >
                {reschedSaving ? (
                  <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />Saving...</>
                ) : (
                  <><RefreshCw className="mr-1.5 h-3.5 w-3.5" />Confirm Reschedule</>
                )}
              </Button>
            </div>
          )}

          {appt.status !== "completed" && appt.status !== "cancelled" && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              {appt.status === "upcoming" && (
                <Button
                  size="sm"
                  onClick={() => handleAction("checked_in")}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  <UserCheck className="mr-1.5 h-3.5 w-3.5" />
                  Check In
                </Button>
              )}
              {(appt.status === "upcoming" || appt.status === "checked_in") && (
                <Button
                  size="sm"
                  onClick={() => handleAction("in_progress")}
                  className="bg-violet-600 text-white hover:bg-violet-700"
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  Start Service
                </Button>
              )}
              {(appt.status === "checked_in" ||
                appt.status === "in_progress") && (
                <Button
                  size="sm"
                  onClick={() => handleAction("completed")}
                  className="bg-green-600 text-white hover:bg-green-700"
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Complete
                </Button>
              )}
              {(appt.status === "checked_in" || appt.status === "in_progress") && (
                <Button
                  size="sm"
                  onClick={() => { handleAction("completed"); setPayMode(true); }}
                  className="bg-gold-500 text-ink hover:bg-gold-500/90"
                >
                  <Wallet className="mr-1.5 h-3.5 w-3.5" />
                  Complete &amp; Pay
                </Button>
              )}
              {(appt.status === "upcoming" || appt.status === "checked_in") && !rescheduling && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setRescheduling(true); setReschedDate(appt.date); setReschedTime(appt.start_time); }}
                  className="text-gold-700 border-gold-200 hover:bg-gold-50"
                >
                  <CalendarClock className="mr-1.5 h-3.5 w-3.5" />
                  Reschedule
                </Button>
              )}
              {appt.status === "upcoming" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAction("no_show")}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                    No Show
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAction("cancelled")}
                    className="text-gray-600 border-gray-200 hover:bg-gray-50"
                  >
                    <Ban className="mr-1.5 h-3.5 w-3.5" />
                    Cancel Appt
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StylistCell({
  appointment,
  staff,
  editable,
  onStaffChange,
}: {
  appointment: Appointment;
  staff: Staff[];
  editable: boolean;
  onStaffChange?: (id: string, staffId: string) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing && editable) {
    return (
      <div className="rounded-lg border border-gold-500 ring-1 ring-gold-500/40 px-3 py-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Scissors className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Change Stylist</span>
          </div>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-full p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Cancel editing"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
        <select
          autoFocus
          defaultValue={appointment.staff_id}
          onChange={(e) => {
            onStaffChange?.(appointment.id, e.target.value);
            setEditing(false);
          }}
          className="mt-1 w-full rounded-md border border-input bg-background px-2 py-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} - {s.role}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border px-3 py-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Scissors className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Stylist</span>
        </div>
        {editable && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-muted-foreground hover:text-gold-700 transition-colors"
            aria-label="Change stylist"
          >
            <Pencil className="h-3 w-3" />
          </button>
        )}
      </div>
      <p className="mt-1 font-semibold text-sm">{appointment.staff_name}</p>
    </div>
  );
}
