"use client";

import {
  Building2,
  Users,
  Shield,
  MessageSquare,
  Monitor,
  Clock,
  Calendar,
  IndianRupee,
  Bell,
  Layout,
  Database,
  RotateCcw,
  Download,
} from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { useWindowManager } from "@/components/workspace/window-manager-provider";
import { MessageTemplateEditor } from "@/components/settings/message-template-editor";
import { AutomationRulesConfig } from "@/components/settings/automation-rules-config";
import { usePreference, PREF, type ClockFormat } from "@/lib/preferences";
import { DigitalClock } from "@/components/layout/digital-clock";

function isValidGstin(gstin: string): boolean {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z0-9]$/.test(gstin);
}

const MAX_WINDOW_OPTIONS = [
  { value: 2, label: "2 windows" },
  { value: 3, label: "3 windows" },
  { value: 4, label: "4 windows" },
  { value: 0, label: "Unlimited" },
];

const CLOCK_OPTIONS: { value: ClockFormat; label: string; desc: string }[] = [
  { value: "standard", label: "Standard", desc: "12-hour format" },
  { value: "digital", label: "LED Digital", desc: "24-hour with seconds" },
  { value: "elegant", label: "Elegant", desc: "Date + 12-hour" },
  { value: "minimal", label: "Minimal", desc: "24-hour compact" },
];

const DURATION_OPTIONS = [15, 20, 30, 45, 60, 90, 120];
const INTERVAL_OPTIONS = [10, 15, 20, 30, 60];
const BUFFER_OPTIONS = [0, 5, 10, 15, 30];
const PAYMENT_METHODS = ["cash", "card", "upi", "split"];
const DATE_FORMATS = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];

function SettingRow({
  label,
  desc,
  children,
}: {
  label: string;
  desc?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-3 border-b border-border/30 last:border-0">
      <div className="mr-4">
        <p className="text-sm font-medium">{label}</p>
        {desc && (
          <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string | number;
  onChange: (v: string) => void;
  options: { value: string | number; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? "bg-gold-500" : "bg-muted"}`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`}
      />
    </button>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
      <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
        <Icon className="h-5 w-5 text-gold-700" />
        <h2 className="font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { branches, firms } = useBranch();
  const { maxWindows, setMaxWindows } = useWindowManager();

  const [clockFormat, setClockFormat] = usePreference<ClockFormat>(
    PREF.CLOCK_FORMAT,
    "standard",
  );
  const [defaultDuration, setDefaultDuration] = usePreference<number>(
    PREF.DEFAULT_DURATION,
    30,
  );
  const [whStart, setWhStart] = usePreference<string>(
    PREF.WORKING_HOURS_START,
    "09:00",
  );
  const [whEnd, setWhEnd] = usePreference<string>(
    PREF.WORKING_HOURS_END,
    "21:00",
  );
  const [slotInterval, setSlotInterval] = usePreference<number>(
    PREF.SLOT_INTERVAL,
    30,
  );
  const [defaultPayment, setDefaultPayment] = usePreference<string>(
    PREF.DEFAULT_PAYMENT,
    "cash",
  );
  const [autoPrint, setAutoPrint] = usePreference<boolean>(
    PREF.AUTO_PRINT,
    false,
  );
  const [showTax, setShowTax] = usePreference<boolean>(PREF.SHOW_TAX, true);
  const [discountType, setDiscountType] = usePreference<string>(
    PREF.DISCOUNT_TYPE,
    "percentage",
  );
  const [compactMode, setCompactMode] = usePreference<boolean>(
    PREF.COMPACT_MODE,
    false,
  );
  const [dateFormat, setDateFormat] = usePreference<string>(
    PREF.DATE_FORMAT,
    "DD/MM/YYYY",
  );
  const [lowStockThreshold, setLowStockThreshold] = usePreference<number>(
    PREF.LOW_STOCK_THRESHOLD,
    5,
  );
  const [apptBuffer, setApptBuffer] = usePreference<number>(
    PREF.APPOINTMENT_BUFFER,
    0,
  );
  const [invoiceFooter, setInvoiceFooter] = usePreference<string>(
    PREF.INVOICE_FOOTER,
    "",
  );

  const [notifReminders, setNotifReminders] = usePreference<boolean>(
    "salon_notif_reminders",
    true,
  );
  const [notifLowStock, setNotifLowStock] = usePreference<boolean>(
    "salon_notif_low_stock",
    true,
  );
  const [notifPaymentDue, setNotifPaymentDue] = usePreference<boolean>(
    "salon_notif_payment_due",
    true,
  );
  const [notifDailyReport, setNotifDailyReport] = usePreference<boolean>(
    "salon_notif_daily_report",
    false,
  );

  const resetPreferences = () => {
    Object.values(PREF).forEach((key) => localStorage.removeItem(key));
    localStorage.removeItem("salon_notif_reminders");
    localStorage.removeItem("salon_notif_low_stock");
    localStorage.removeItem("salon_notif_payment_due");
    localStorage.removeItem("salon_notif_daily_report");
    window.location.reload();
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Settings</h1>

      {/* Workspace */}
      <Section icon={Monitor} title="Workspace">
        <SettingRow
          label="Maximum open windows"
          desc="Limit how many module windows can be open at once"
        >
          <SelectInput
            value={maxWindows}
            onChange={(v) => setMaxWindows(Number(v))}
            options={MAX_WINDOW_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
          />
        </SettingRow>
        <SettingRow label="Compact mode" desc="Reduce spacing across the UI">
          <Toggle checked={compactMode} onChange={setCompactMode} />
        </SettingRow>
      </Section>

      {/* Clock */}
      <Section icon={Clock} title="Clock Display">
        <div className="px-5 py-4">
          <p className="text-sm font-medium mb-3">Clock format</p>
          <div className="grid grid-cols-2 gap-3">
            {CLOCK_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setClockFormat(opt.value)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  clockFormat === opt.value
                    ? "border-gold-500 bg-gold-500/10"
                    : "border-border hover:border-gold-500/50"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold">{opt.label}</span>
                  {clockFormat === opt.value && (
                    <span className="text-[10px] font-medium text-gold-500">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mb-2">
                  {opt.desc}
                </p>
                <div className="bg-sidebar rounded px-2 py-1 inline-block">
                  <DigitalClock format={opt.value} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Appointments */}
      <Section icon={Calendar} title="Appointments">
        <SettingRow
          label="Default appointment duration"
          desc="Pre-selected duration when creating new appointments"
        >
          <SelectInput
            value={defaultDuration}
            onChange={(v) => setDefaultDuration(Number(v))}
            options={DURATION_OPTIONS.map((d) => ({
              value: d,
              label: `${d} min`,
            }))}
          />
        </SettingRow>
        <SettingRow
          label="Time slot interval"
          desc="Spacing between available slots on the calendar"
        >
          <SelectInput
            value={slotInterval}
            onChange={(v) => setSlotInterval(Number(v))}
            options={INTERVAL_OPTIONS.map((d) => ({
              value: d,
              label: `${d} min`,
            }))}
          />
        </SettingRow>
        <SettingRow
          label="Buffer between appointments"
          desc="Minimum gap between consecutive appointments"
        >
          <SelectInput
            value={apptBuffer}
            onChange={(v) => setApptBuffer(Number(v))}
            options={BUFFER_OPTIONS.map((d) => ({
              value: d,
              label: d === 0 ? "None" : `${d} min`,
            }))}
          />
        </SettingRow>
        <SettingRow label="Working hours start">
          <input
            type="time"
            value={whStart}
            onChange={(e) => setWhStart(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </SettingRow>
        <SettingRow label="Working hours end">
          <input
            type="time"
            value={whEnd}
            onChange={(e) => setWhEnd(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </SettingRow>
      </Section>

      {/* Billing & Invoice */}
      <Section icon={IndianRupee} title="Billing & Invoice">
        <SettingRow
          label="Default payment method"
          desc="Pre-selected method when generating bills"
        >
          <SelectInput
            value={defaultPayment}
            onChange={setDefaultPayment}
            options={PAYMENT_METHODS.map((m) => ({
              value: m,
              label: m.charAt(0).toUpperCase() + m.slice(1),
            }))}
          />
        </SettingRow>
        <SettingRow
          label="Default discount type"
          desc="Flat amount or percentage discount"
        >
          <SelectInput
            value={discountType}
            onChange={setDiscountType}
            options={[
              { value: "percentage", label: "Percentage (%)" },
              { value: "flat", label: "Flat (₹)" },
            ]}
          />
        </SettingRow>
        <SettingRow
          label="Show tax breakdown"
          desc="Display CGST/SGST split on invoices"
        >
          <Toggle checked={showTax} onChange={setShowTax} />
        </SettingRow>
        <SettingRow
          label="Auto-print invoice"
          desc="Open print dialog after generating a bill"
        >
          <Toggle checked={autoPrint} onChange={setAutoPrint} />
        </SettingRow>
        <div className="px-5 py-3 border-b border-border/30">
          <p className="text-sm font-medium mb-1">Invoice footer note</p>
          <p className="text-xs text-muted-foreground mb-2">
            Custom text printed at the bottom of every invoice
          </p>
          <textarea
            value={invoiceFooter}
            onChange={(e) => setInvoiceFooter(e.target.value)}
            placeholder="e.g. Thank you for visiting! We look forward to seeing you again."
            rows={2}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 resize-none"
          />
        </div>
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Notifications">
        <SettingRow
          label="Appointment reminders"
          desc="Alert before upcoming appointments"
        >
          <Toggle checked={notifReminders} onChange={setNotifReminders} />
        </SettingRow>
        <SettingRow
          label="Low stock alerts"
          desc="Notify when inventory items fall below threshold"
        >
          <Toggle checked={notifLowStock} onChange={setNotifLowStock} />
        </SettingRow>
        <SettingRow
          label="Payment due alerts"
          desc="Remind about pending invoice payments"
        >
          <Toggle checked={notifPaymentDue} onChange={setNotifPaymentDue} />
        </SettingRow>
        <SettingRow
          label="Daily summary report"
          desc="End-of-day revenue and appointment summary"
        >
          <Toggle checked={notifDailyReport} onChange={setNotifDailyReport} />
        </SettingRow>
      </Section>

      {/* Display */}
      <Section icon={Layout} title="Display">
        <SettingRow label="Date format" desc="How dates appear across the app">
          <SelectInput
            value={dateFormat}
            onChange={setDateFormat}
            options={DATE_FORMATS.map((f) => ({ value: f, label: f }))}
          />
        </SettingRow>
        <SettingRow
          label="Low stock threshold"
          desc="Items below this quantity trigger alerts"
        >
          <SelectInput
            value={lowStockThreshold}
            onChange={(v) => setLowStockThreshold(Number(v))}
            options={[2, 3, 5, 10, 15, 20].map((n) => ({
              value: n,
              label: `${n} units`,
            }))}
          />
        </SettingRow>
      </Section>

      {/* Branches */}
      <Section icon={Building2} title="Branches">
        <div className="divide-y divide-border/40">
          {branches.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between px-5 py-3"
            >
              <span className="font-medium">{b.name}</span>
              {b.address && (
                <span className="text-sm text-muted-foreground">
                  {b.address}
                </span>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* Firms */}
      <Section icon={Users} title="Firms">
        <table className="w-full">
          <thead className="border-b border-border">
            <tr>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">
                Name
              </th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">
                Type
              </th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">
                GSTIN
              </th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">
                GST Registered
              </th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">
                Invoice Prefix
              </th>
            </tr>
          </thead>
          <tbody>
            {firms.map((f) => {
              const gstinValid = f.gstin ? isValidGstin(f.gstin) : true;
              return (
                <tr
                  key={f.id}
                  className="border-b border-border/40 hover:bg-muted/20"
                >
                  <td className="px-5 py-3 font-medium">{f.name}</td>
                  <td className="px-5 py-3 text-sm capitalize">{f.type}</td>
                  <td className="px-5 py-3 text-sm font-mono">
                    {f.gstin ? (
                      <span className={gstinValid ? "" : "text-red-600"}>
                        {f.gstin}
                        {!gstinValid && (
                          <span className="ml-1.5 rounded bg-red-100 px-1 py-0.5 text-[10px] font-medium text-red-700">
                            Invalid
                          </span>
                        )}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${f.is_gst_registered ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}
                    >
                      {f.is_gst_registered ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm font-mono">
                    {f.invoice_prefix || "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>

      {/* Communication & Automation */}
      <Section icon={MessageSquare} title="Communication & Automation">
        <div className="p-5 space-y-6">
          <MessageTemplateEditor />
          <AutomationRulesConfig />
        </div>
      </Section>

      {/* Data Management */}
      <Section icon={Database} title="Data Management">
        <SettingRow
          label="Export preferences"
          desc="Download all settings as a JSON file"
        >
          <button
            onClick={() => {
              const data: Record<string, string | null> = {};
              Object.values(PREF).forEach((key) => {
                data[key] = localStorage.getItem(key);
              });
              const blob = new Blob([JSON.stringify(data, null, 2)], {
                type: "application/json",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "salon-preferences.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </SettingRow>
        <SettingRow
          label="Reset all preferences"
          desc="Restore all settings to their default values"
        >
          <button
            onClick={() => {
              if (
                window.confirm(
                  "Reset all preferences to defaults? This cannot be undone.",
                )
              ) {
                resetPreferences();
              }
            }}
            className="flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </SettingRow>
      </Section>

      {/* Access Control */}
      <Section icon={Shield} title="Access Control">
        <div className="p-5 text-sm text-muted-foreground">
          <p>3 login tiers configured:</p>
          <ul className="mt-2 space-y-1 ml-4 list-disc">
            <li>Boat Club Road Receptionist — branch-limited access</li>
            <li>Kalyani Nagar Receptionist — branch-limited access</li>
            <li>Accounts Department — full access across all branches and firms</li>
          </ul>
        </div>
      </Section>
    </div>
  );
}
