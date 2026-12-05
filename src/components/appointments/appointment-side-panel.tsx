"use client";

import { useCallback, useEffect, useState } from "react";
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
  Percent,
  Wallet,
  Gift,
  FileText,
  X,
  MessageSquare,
  Send,
  History,
  CalendarClock,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Appointment, Staff, Firm, Service } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";
import { Plus, Trash2 } from "lucide-react";

interface Props {
  appointment: Appointment | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
  staff?: Staff[];
  onStaffChange?: (id: string, staffId: string) => void;
  firms?: Firm[];
  onPaymentComplete?: () => void;
  onReschedule?: () => void;
  onServicesUpdated?: () => void;
}

type TabId = "details" | "payment" | "messages";

interface MessageLog {
  id: string;
  channel: string;
  direction: string;
  content_preview: string;
  status: string;
  sent_at: string;
  created_at: string;
}

interface AppointmentEvent {
  id: string;
  event_type: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  triggered_by: string;
  created_at: string;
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

const CHANNEL_ICON: Record<string, string> = {
  whatsapp: "🟢",
  sms: "💬",
  email: "📧",
};

const EVENT_LABELS: Record<string, string> = {
  appointment_created: "Appointment Created",
  status_changed: "Status Changed",
  payment_collected: "Payment Collected",
  service_completed: "Service Completed",
  appointment_cancelled: "Appointment Cancelled",
};

export function AppointmentSidePanel({
  appointment,
  open,
  onClose,
  onStatusChange,
  staff = [],
  onStaffChange,
  firms = [],
  onPaymentComplete,
  onReschedule,
  onServicesUpdated,
}: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("details");
  const [payMode, setPayMode] = useState(false);
  const [paymentLines, setPaymentLines] = useState<PaymentLine[]>([
    { method: "cash", amount: "", reference: "" },
  ]);
  const [processing, setProcessing] = useState(false);
  const [editingServices, setEditingServices] = useState(false);
  const [availableServices, setAvailableServices] = useState<Service[]>([]);
  const [editLines, setEditLines] = useState<Array<{ service_id: string; name: string; price: number; staff_id: string; duration: number }>>([]);
  const [savingServices, setSavingServices] = useState(false);
  const [success, setSuccess] = useState<{ invoice_number: string } | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [lineDiscounts, setLineDiscounts] = useState<
    { discount: string; type: "fixed" | "pct" }[]
  >([]);
  const [messages, setMessages] = useState<MessageLog[]>([]);
  const [events, setEvents] = useState<AppointmentEvent[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const fetchMessages = useCallback(async () => {
    if (!appointment) return;
    setMessagesLoading(true);
    const [msgRes, evtRes] = await Promise.all([
      fetch(`/api/appointments/${appointment.id}/messages`),
      fetch(`/api/appointments/${appointment.id}/events`),
    ]);
    if (msgRes.ok) setMessages(await msgRes.json());
    if (evtRes.ok) setEvents(await evtRes.json());
    setMessagesLoading(false);
  }, [appointment]);

  const startEditServices = useCallback(async () => {
    if (!appointment) return;
    setEditLines(
      appointment.services.map((s) => ({
        service_id: (s as Record<string, unknown>).service_id as string || "",
        name: s.name,
        price: s.price,
        staff_id: s.staff_id || appointment.staff_id,
        duration: s.duration || appointment.duration,
      })),
    );
    if (availableServices.length === 0) {
      const res = await fetch("/api/services");
      if (res.ok) {
        const data = await res.json();
        setAvailableServices(Array.isArray(data) ? data : data.services ?? []);
      }
    }
    setEditingServices(true);
  }, [appointment, availableServices.length]);

  const saveEditedServices = useCallback(async () => {
    if (!appointment || editLines.length === 0) return;
    setSavingServices(true);
    const res = await fetch(`/api/appointments/${appointment.id}/services`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        default_staff_id: appointment.staff_id,
        services: editLines.map((l) => ({
          service_id: l.service_id,
          price: l.price,
          staff_id: l.staff_id,
          duration: l.duration,
        })),
      }),
    });
    setSavingServices(false);
    if (res.ok) {
      setEditingServices(false);
      onServicesUpdated?.();
    }
  }, [appointment, editLines, onServicesUpdated]);

  useEffect(() => {
    if (open && activeTab === "messages" && appointment) {
      fetchMessages();
    }
  }, [open, activeTab, appointment, fetchMessages]);

  useEffect(() => {
    if (!open) {
      setActiveTab("details");
      setPayMode(false);
      setPaymentLines([{ method: "cash", amount: "", reference: "" }]);
      setSuccess(null);
      setPayError(null);
      setLineDiscounts([]);
      setMessages([]);
      setEvents([]);
      setEditingServices(false);
      setEditLines([]);
    }
  }, [open]);

  if (!appointment || !open) return null;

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
    setPayError(null);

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
        discount: 0,
        payments: validPayments,
      }),
    });

    const data = await res.json();
    setProcessing(false);
    if (!res.ok) {
      setPayError((data as { error?: string }).error ?? "Payment failed. Please try again.");
      return;
    }
    setPayError(null);
    setSuccess(data as { invoice_number: string });
    onPaymentComplete?.();
  };

  const tabs: { id: TabId; label: string; icon: typeof Clock }[] = [
    { id: "details", label: "Details", icon: Calendar },
    { id: "payment", label: "Payment", icon: Wallet },
    { id: "messages", label: "Messages", icon: MessageSquare },
  ];

  return (
    <div className="fixed top-12 bottom-0 right-0 w-full sm:w-[420px] bg-card border-l border-border shadow-2xl z-[500] flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-3 sm:px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold">Appointment</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
          {appt.type === "walk_in" && (
            <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-orange-100 text-orange-700">
              Walk-in
            </span>
          )}
        </div>
        <button onClick={onClose} className="rounded-full p-1.5 hover:bg-muted transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium transition-colors border-b-2 ${
              activeTab === tab.id
                ? "border-gold-500 text-gold-700"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-4">
        {activeTab === "details" && (
          <DetailsTab
            appt={appt}
            statusInfo={statusInfo}
            totalPrice={totalPrice}
            staff={staff}
            onStaffChange={onStaffChange}
            onAction={handleAction}
            onReschedule={onReschedule}
            onCompleteAndPay={() => {
              handleAction("completed");
              setActiveTab("payment");
            }}
            editingServices={editingServices}
            editLines={editLines}
            availableServices={availableServices}
            savingServices={savingServices}
            onStartEditServices={startEditServices}
            onSetEditLines={setEditLines}
            onSetEditingServices={setEditingServices}
            onSaveServices={saveEditedServices}
          />
        )}
        {activeTab === "payment" && (
          <PaymentTab
            appt={appt}
            computedServices={computedServices}
            totalPrice={totalPrice}
            paidTotal={paidTotal}
            amountDue={amountDue}
            paymentLines={paymentLines}
            lineDiscounts={lineDiscounts}
            processing={processing}
            success={success}
            payError={payError}
            payMode={payMode}
            setPayMode={setPayMode}
            setLineDiscounts={setLineDiscounts}
            addPaymentLine={addPaymentLine}
            removePaymentLine={removePaymentLine}
            updatePaymentLine={updatePaymentLine}
            fillRemainingAmount={fillRemainingAmount}
            handleCollect={handleCollect}
            onClose={onClose}
          />
        )}
        {activeTab === "messages" && (
          <MessagesTab
            messages={messages}
            events={events}
            loading={messagesLoading}
          />
        )}
      </div>
    </div>
  );
}

type EditLine = { service_id: string; name: string; price: number; staff_id: string; duration: number };

function DetailsTab({
  appt,
  statusInfo,
  totalPrice,
  staff,
  onStaffChange,
  onAction,
  onReschedule,
  onCompleteAndPay,
  editingServices,
  editLines,
  availableServices,
  savingServices,
  onStartEditServices,
  onSetEditLines,
  onSetEditingServices,
  onSaveServices,
}: {
  appt: Appointment;
  statusInfo: { label: string; color: string };
  totalPrice: number;
  staff: Staff[];
  onStaffChange?: (id: string, staffId: string) => void;
  onAction: (status: string) => void;
  onReschedule?: () => void;
  onCompleteAndPay?: () => void;
  editingServices: boolean;
  editLines: EditLine[];
  availableServices: Service[];
  savingServices: boolean;
  onStartEditServices: () => void;
  onSetEditLines: React.Dispatch<React.SetStateAction<EditLine[]>>;
  onSetEditingServices: (v: boolean) => void;
  onSaveServices: () => void;
}) {
  const [rescheduling, setRescheduling] = useState(false);
  const [reschedDate, setReschedDate] = useState(appt.date);
  const [reschedTime, setReschedTime] = useState(appt.start_time);
  const [reschedSaving, setReschedSaving] = useState(false);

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
  };

  return (
    <div className="space-y-4">
      {/* Client info */}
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

      {/* Grid info */}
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

      {/* Services (visit lines) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-muted-foreground">Services</h4>
          {!editingServices && appt.status !== "completed" && (appt.status as string) !== "invoiced" && appt.status !== "cancelled" && (
            <button
              type="button"
              onClick={onStartEditServices}
              className="text-muted-foreground hover:text-gold-700 transition-colors"
              aria-label="Edit services"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {editingServices ? (
          <div className="rounded-lg border border-gold-500 ring-1 ring-gold-500/40 divide-y divide-border/40">
            {editLines.map((line, i) => (
              <div key={i} className="px-3 py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={line.service_id}
                    onChange={(e) => {
                      const svc = availableServices.find((s) => s.id === e.target.value);
                      if (svc) {
                        onSetEditLines((prev: EditLine[]) =>
                          prev.map((l: EditLine, j: number) => j === i ? { ...l, service_id: svc.id, name: svc.name, price: svc.price, duration: svc.duration } : l),
                        );
                      }
                    }}
                    className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm"
                  >
                    <option value="">Select service...</option>
                    {availableServices.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({formatPaise(s.price)})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onSetEditLines((prev: EditLine[]) => prev.filter((_: EditLine, j: number) => j !== i))}
                    className="text-muted-foreground hover:text-red-600 transition-colors shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={line.staff_id}
                    onChange={(e) => onSetEditLines((prev: EditLine[]) => prev.map((l: EditLine, j: number) => j === i ? { ...l, staff_id: e.target.value } : l))}
                    className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-xs"
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{line.duration}m</span>
                </div>
              </div>
            ))}
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSetEditLines((prev: EditLine[]) => [...prev, { service_id: "", name: "", price: 0, staff_id: appt.staff_id, duration: 30 }])}
                className="flex items-center gap-1 text-xs text-gold-700 hover:text-gold-800 font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Add Service
              </button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSetEditingServices(false)}
                  className="text-xs h-7"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={onSaveServices}
                  disabled={savingServices || editLines.length === 0 || editLines.some((l: EditLine) => !l.service_id)}
                  className="text-xs h-7 bg-gold-700 hover:bg-gold-800 text-white"
                >
                  {savingServices ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-border divide-y divide-border/40">
            {appt.services.map((s, i) => (
              <div key={i} className="px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="text-sm font-semibold text-gold-700">
                    {formatPaise(s.price)}
                  </span>
                </div>
                {(s.staff_name || s.start_time) && (
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    {s.staff_name && s.staff_name !== appt.staff_name && (
                      <span className="flex items-center gap-1">
                        <Scissors className="h-3 w-3" />
                        {s.staff_name}
                      </span>
                    )}
                    {s.start_time && s.end_time && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {s.start_time}&ndash;{s.end_time}
                      </span>
                    )}
                    {s.duration && (
                      <span>{s.duration}m</span>
                    )}
                  </div>
                )}
              </div>
            ))}
            {appt.services.length > 1 && (
              <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                <span className="text-sm font-semibold">Total</span>
                <span className="text-sm font-bold text-gold-700">{formatPaise(totalPrice)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment status banner */}
      {appt.status === "completed" && (
        <div className={`rounded-lg px-3 sm:px-4 py-3 ${appt.is_paid ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200"}`}>
          <div className="flex items-center justify-between gap-2">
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

      {/* Notes */}
      {appt.notes && (
        <div className="rounded-lg bg-muted/50 px-4 py-3">
          <div className="flex items-center gap-1.5 mb-1">
            <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground">Notes</span>
          </div>
          <p className="text-sm">{appt.notes}</p>
        </div>
      )}

      {/* Reschedule form */}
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

      {/* Actions */}
      {appt.status !== "completed" && appt.status !== "cancelled" && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {appt.status === "upcoming" && (
            <Button
              size="sm"
              onClick={() => onAction("checked_in")}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              <UserCheck className="mr-1.5 h-3.5 w-3.5" />
              Check In
            </Button>
          )}
          {(appt.status === "upcoming" || appt.status === "checked_in") && (
            <Button
              size="sm"
              onClick={() => onAction("in_progress")}
              className="bg-violet-600 text-white hover:bg-violet-700"
            >
              <Play className="mr-1.5 h-3.5 w-3.5" />
              Start Service
            </Button>
          )}
          {(appt.status === "checked_in" || appt.status === "in_progress") && (
            <Button
              size="sm"
              onClick={() => onAction("completed")}
              className="bg-green-600 text-white hover:bg-green-700"
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Complete
            </Button>
          )}
          {(appt.status === "checked_in" || appt.status === "in_progress") && onCompleteAndPay && (
            <Button
              size="sm"
              onClick={onCompleteAndPay}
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
                onClick={() => onAction("no_show")}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                No Show
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onAction("cancelled")}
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
  );
}

function PaymentTab({
  appt,
  computedServices,
  totalPrice,
  paidTotal,
  amountDue,
  paymentLines,
  lineDiscounts,
  processing,
  success,
  payError,
  payMode,
  setPayMode,
  setLineDiscounts,
  addPaymentLine,
  removePaymentLine,
  updatePaymentLine,
  fillRemainingAmount,
  handleCollect,
  onClose,
}: {
  appt: Appointment;
  computedServices: { name: string; price: number; discountAmount: number; net: number }[];
  totalPrice: number;
  paidTotal: number;
  amountDue: number;
  paymentLines: PaymentLine[];
  lineDiscounts: { discount: string; type: "fixed" | "pct" }[];
  processing: boolean;
  success: { invoice_number: string } | null;
  payError: string | null;
  payMode: boolean;
  setPayMode: (v: boolean) => void;
  setLineDiscounts: (v: { discount: string; type: "fixed" | "pct" }[]) => void;
  addPaymentLine: () => void;
  removePaymentLine: (idx: number) => void;
  updatePaymentLine: (idx: number, field: keyof PaymentLine, value: string) => void;
  fillRemainingAmount: (idx: number) => void;
  handleCollect: () => void;
  onClose: () => void;
}) {
  if (success) {
    const methodSummary = paymentLines
      .filter((p) => parseFloat(p.amount) > 0)
      .map((p) => `${METHOD_META.find((m) => m.key === p.method)?.label}: ${formatPaise(Math.round(parseFloat(p.amount) * 100))}`)
      .join(" + ");

    return (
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
        <p className="text-2xl font-bold text-gold-700">{formatPaise(totalPrice)}</p>
        <p className="text-sm text-muted-foreground">{methodSummary}</p>
        <Button onClick={onClose} className="bg-gold-500 text-ink hover:bg-gold-500/90">
          Done
        </Button>
      </div>
    );
  }

  if (appt.is_paid) {
    return (
      <div className="py-8 text-center space-y-3">
        <BadgeCheck className="h-12 w-12 text-green-500 mx-auto" />
        <p className="font-semibold text-green-700">Payment Already Collected</p>
        <p className="text-sm text-muted-foreground">{formatPaise(totalPrice)}</p>
      </div>
    );
  }

  if (appt.status !== "completed") {
    return (
      <div className="py-8 text-center space-y-3">
        <Wallet className="h-12 w-12 text-muted-foreground mx-auto" />
        <p className="font-medium text-muted-foreground">
          Payment collection available after the appointment is marked as completed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Invoice Breakdown */}
      <div className="rounded-lg border border-border divide-y divide-border/40">
        {computedServices.map((s, i) => (
          <div key={i} className="px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{s.name}</span>
              <span className="text-sm font-semibold text-gold-700">{formatPaise(s.net)}</span>
            </div>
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
                  <Percent className="h-3 w-3" />
                ) : (
                  <IndianRupee className="h-3 w-3" />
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
          <span className="text-sm font-bold text-gold-700">{formatPaise(totalPrice)}</span>
        </div>
      </div>

      {/* Payment Lines */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-muted-foreground">Payment Methods</p>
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
            <div key={idx} className="rounded-lg border border-border p-2.5 sm:p-3 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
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
                  {paymentLines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePaymentLine(idx)}
                      className="text-muted-foreground hover:text-red-500 transition-colors sm:hidden"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                      ₹
                    </span>
                    <Input
                      type="number"
                      placeholder="0"
                      value={line.amount}
                      onChange={(e) => updatePaymentLine(idx, "amount", e.target.value)}
                      onFocus={() => { if (!line.amount) fillRemainingAmount(idx); }}
                      className="h-8 pl-6 text-sm font-semibold"
                    />
                  </div>
                  {paymentLines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePaymentLine(idx)}
                      className="text-muted-foreground hover:text-red-500 transition-colors hidden sm:block"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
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

      {/* Billing summary */}
      <div className="rounded-lg bg-muted/50 px-3 sm:px-4 py-3 space-y-1">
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

      {payError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {payError}
        </p>
      )}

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
  );
}

function MessagesTab({
  messages,
  events,
  loading,
}: {
  messages: MessageLog[];
  events: AppointmentEvent[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="py-8 text-center">
        <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground mt-2">Loading messages...</p>
      </div>
    );
  }

  const timeline = [
    ...messages.map((m) => ({
      type: "message" as const,
      id: m.id,
      date: m.sent_at || m.created_at,
      data: m,
    })),
    ...events.map((e) => ({
      type: "event" as const,
      id: e.id,
      date: e.created_at,
      data: e,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (timeline.length === 0) {
    return (
      <div className="py-8 text-center space-y-3">
        <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto" />
        <p className="font-medium text-muted-foreground">No messages or events yet</p>
        <p className="text-xs text-muted-foreground">
          Messages will appear here once the automation pipeline processes this appointment.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Messages are in <span className="font-medium text-amber-600">simulated mode</span> — no real messages sent.
      </p>
      {timeline.map((item) => (
        <div key={item.id} className="rounded-lg border border-border p-3">
          {item.type === "message" ? (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="shrink-0">{CHANNEL_ICON[item.data.channel] || "📨"}</span>
                  <span className="text-xs font-medium capitalize">{item.data.channel}</span>
                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                    item.data.status === "simulated"
                      ? "bg-amber-50 text-amber-700"
                      : item.data.status === "sent"
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                  }`}>
                    {item.data.status}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {new Date(item.date).toLocaleString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-mono whitespace-pre-wrap">
                {item.data.content_preview}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <History className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1">
                <span className="text-xs font-medium">
                  {EVENT_LABELS[item.data.event_type] || item.data.event_type}
                </span>
                {typeof item.data.old_value?.status === "string" && typeof item.data.new_value?.status === "string" && (
                  <span className="text-xs text-muted-foreground ml-1.5">
                    {item.data.old_value.status} → {item.data.new_value.status}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground">
                {new Date(item.date).toLocaleString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
          )}
        </div>
      ))}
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
          className="mt-1 w-full rounded-md border border-input bg-background px-2 py-1 text-sm font-semibold"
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
