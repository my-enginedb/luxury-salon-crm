"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
  CreditCard,
  UserCheck,
  BadgeCheck,
  Banknote,
  Smartphone,
  ArrowLeft,
  Loader2,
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
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  upcoming: { label: "Upcoming", color: "bg-amber-100 text-amber-800" },
  checked_in: { label: "Checked In", color: "bg-blue-100 text-blue-800" },
  in_progress: { label: "In Progress", color: "bg-violet-100 text-violet-800" },
  completed: { label: "Completed", color: "bg-green-100 text-green-800" },
  no_show: { label: "No Show", color: "bg-red-100 text-red-800" },
  cancelled: { label: "Cancelled", color: "bg-gray-100 text-gray-700" },
};

type PaymentMethod = "cash" | "card" | "upi";

const DENOMINATIONS = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1] as const;

export function AppointmentDetailDialog({
  appointment,
  open,
  onOpenChange,
  onStatusChange,
  staff = [],
  onStaffChange,
  firms = [],
  onPaymentComplete,
}: Props) {
  const [payMode, setPayMode] = useState(false);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState<{ invoice_number: string } | null>(null);

  if (!appointment) return null;

  const appt = appointment;
  const statusInfo = STATUS_LABEL[appt.status] ?? STATUS_LABEL.upcoming;
  const totalPrice = appt.services.reduce((sum, s) => sum + s.price, 0);

  const handleAction = (status: string) => {
    onStatusChange(appt.id, status);
    onOpenChange(false);
  };

  const handleClose = (v: boolean) => {
    if (!v) {
      setPayMode(false);
      setMethod(null);
      setSuccess(null);
    }
    onOpenChange(v);
  };

  const handleCollect = async () => {
    if (!method) return;
    setProcessing(true);

    const firm =
      firms.find((f) => f.id === appt.firm_id) ??
      firms.find((f) => f.branch_id === appt.branch_id);

    if (!firm) {
      setProcessing(false);
      return;
    }

    const items = appt.services.map((s) => ({
      service_id: "",
      description: s.name,
      hsn_sac: "996311",
      quantity: 1,
      unit_price: s.price,
      discount: 0,
    }));

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointment_id: appt.id,
        client_id: appt.client_id,
        firm_id: firm.id,
        branch_id: appt.branch_id ?? firm.branch_id,
        items,
        discount: 0,
        payment_method: method,
      }),
    });

    const data = (await res.json()) as { invoice_number: string };
    setProcessing(false);
    setSuccess(data);
    onPaymentComplete?.();
  };

  if (success) {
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
            <p className="text-sm text-muted-foreground capitalize">
              Paid via {method}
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
    const totalRupees = totalPrice / 100;
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { setPayMode(false); setMethod(null); }}
                className="rounded-full p-1 hover:bg-muted transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              Collect Payment
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="rounded-lg bg-muted/50 px-4 py-3 text-center">
              <p className="text-xs text-muted-foreground">Amount to Collect</p>
              <p className="text-2xl font-bold text-gold-700 mt-1">
                {formatPaise(totalPrice)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {appt.client_name} &middot; {appt.services.length} service{appt.services.length > 1 ? "s" : ""}
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-2">
                Payment Method
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: "cash" as const, icon: Banknote, label: "Cash" },
                  { key: "card" as const, icon: CreditCard, label: "Card" },
                  { key: "upi" as const, icon: Smartphone, label: "UPI" },
                ]).map(({ key, icon: Icon, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMethod(key)}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border-2 px-3 py-3 transition-all ${
                      method === key
                        ? "border-gold-500 bg-gold-500/10 ring-1 ring-gold-500/40"
                        : "border-border hover:border-gold-500/40"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${method === key ? "text-gold-700" : "text-muted-foreground"}`} />
                    <span className={`text-sm font-semibold ${method === key ? "text-gold-700" : ""}`}>
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {method === "cash" && (
              <CashDenominations totalRupees={totalRupees} />
            )}

            <Button
              onClick={handleCollect}
              disabled={!method || processing}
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
                  <span className="flex items-center gap-1 text-sm font-semibold text-gold-700">
                    <IndianRupee className="h-3 w-3" />
                    {formatPaise(s.price)}
                  </span>
                </div>
              ))}
              {appt.services.length > 1 && (
                <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="flex items-center gap-1 text-sm font-bold text-gold-700">
                    <IndianRupee className="h-3 w-3" />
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
                    <IndianRupee className="h-4 w-4 text-amber-600" />
                  )}
                  <span className={`text-sm font-semibold ${appt.is_paid ? "text-green-700" : "text-amber-700"}`}>
                    {appt.is_paid ? "Payment Collected" : "Payment Due"}
                  </span>
                </div>
                <span className={`text-lg font-bold ${appt.is_paid ? "text-green-700" : "text-amber-700"}`}>
                  {appt.is_paid ? "₹0 due" : formatPaise(totalPrice)}
                </span>
              </div>
            </div>
          )}

          {appt.status === "completed" && !appt.is_paid && (
            <Button
              onClick={() => setPayMode(true)}
              className="w-full h-11 bg-gold-500 text-ink hover:bg-gold-500/90 font-semibold"
            >
              <CreditCard className="mr-2 h-4 w-4" />
              Collect Payment &amp; Generate Receipt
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
                    Cancel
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

function CashDenominations({ totalRupees }: { totalRupees: number }) {
  const breakdown: { note: number; count: number }[] = [];
  let remaining = Math.round(totalRupees);
  for (const note of DENOMINATIONS) {
    if (remaining >= note) {
      const count = Math.floor(remaining / note);
      breakdown.push({ note, count });
      remaining -= count * note;
    }
  }

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
        <Banknote className="h-3.5 w-3.5" />
        Cash Denomination Breakdown
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {breakdown.map(({ note, count }) => (
          <div key={note} className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              ₹{note.toLocaleString("en-IN")}
            </span>
            <span className="font-semibold">
              &times; {count}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 pt-2 border-t border-border flex items-center justify-between text-sm">
        <span className="font-semibold text-muted-foreground">Total Notes/Coins</span>
        <span className="font-bold">
          {breakdown.reduce((s, d) => s + d.count, 0)}
        </span>
      </div>
    </div>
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
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Cancel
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
              {s.name} &mdash; {s.role}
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
