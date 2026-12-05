"use client";

import { useEffect, useState } from "react";
import {
  User,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  Palette,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";

interface ClientProfile {
  client: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    gender: string | null;
    notes: string | null;
    created_at: string;
  };
  appointments: {
    id: string;
    date: string;
    start_time: string;
    end_time: string;
    status: string;
    staff_name: string;
    services?: { name: string; price: number }[];
  }[];
  invoices: {
    id: string;
    invoice_number: string;
    total: number;
    payment_status: string;
    created_at: string;
  }[];
  productHistory: {
    id: string;
    product_name: string;
    brand: string | null;
    shade: string | null;
    date: string;
    applied_by_name: string | null;
  }[];
  totalSpent: number;
  fySpent: number;
}

export default function ClientProfilePage({ clientId }: { clientId?: string }) {
  const [data, setData] = useState<ClientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"visits" | "billing" | "colour">("visits");

  useEffect(() => {
    if (!clientId) { setLoading(false); return; }
    setLoading(true);
    fetch(`/api/clients/${clientId}`)
      .then((r) => r.json())
      .then((d) => setData(d as ClientProfile))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [clientId]);

  if (!clientId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2 p-8">
        <User className="h-10 w-10" />
        <p className="text-sm">Select a client from the Clients list to view their profile.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-gold-500" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground gap-2">
        <AlertCircle className="h-5 w-5" />
        Client not found
      </div>
    );
  }

  const { client: c, appointments, invoices, productHistory, totalSpent, fySpent } = data;
  const totalVisits = appointments.length;
  const completed = appointments.filter((a) => a.status === "completed").length;
  const noShows = appointments.filter((a) => a.status === "no_show").length;
  const lastVisit = appointments.length > 0 ? appointments[0].date : null;

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-4xl mx-auto overflow-y-auto max-h-[80vh]">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-500/20 text-gold-700 shrink-0">
          <User className="h-7 w-7" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold">{c.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{formatPhone(c.phone)}</span>
            {c.email && <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{c.email}</span>}
            {c.gender && <span className="capitalize">{c.gender}</span>}
          </div>
          {c.notes && <p className="text-xs text-muted-foreground mt-1 italic">{c.notes}</p>}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Total Visits</p>
          <p className="text-xl font-bold mt-0.5">{totalVisits}</p>
          <p className="text-xs text-muted-foreground">{completed} completed</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Lifetime Spend</p>
          <p className="text-xl font-bold mt-0.5 text-gold-700">{formatPaise(totalSpent)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">FY Spend</p>
          <p className="text-xl font-bold mt-0.5">{formatPaise(fySpent)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Last Visit</p>
          <p className="text-sm font-semibold mt-0.5">
            {lastVisit
              ? new Date(lastVisit + "T00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
              : "Never"}
          </p>
          {noShows > 0 && <p className="text-xs text-red-500">{noShows} no-show{noShows > 1 ? "s" : ""}</p>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border/60 gap-1">
        {([
          { key: "visits" as const, label: "Visit History", icon: Calendar },
          { key: "billing" as const, label: "Billing", icon: CreditCard },
          { key: "colour" as const, label: "Colour History", icon: Palette },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors -mb-[1px] ${
              activeTab === tab.key
                ? "border-gold-500 text-gold-700"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "visits" ? (
        appointments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No visit history yet.</p>
        ) : (
          <div className="space-y-2">
            {appointments.slice(0, 30).map((a) => (
              <div key={a.id} className="rounded-lg border border-border p-3 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {new Date(a.date + "T00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                    <span className="text-xs text-muted-foreground">{a.start_time?.slice(0, 5)} - {a.end_time?.slice(0, 5)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                    <span>{a.staff_name}</span>
                    {a.services && a.services.length > 0 && (
                      <>
                        <span>&middot;</span>
                        <span className="truncate">{a.services.map((s) => s.name).join(", ")}</span>
                      </>
                    )}
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        )
      ) : activeTab === "billing" ? (
        invoices.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No invoices yet.</p>
        ) : (
          <div className="rounded-lg border overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="bg-muted/50 text-left">
                  <th className="px-3 py-2 font-semibold">Invoice #</th>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold text-right">Total</th>
                  <th className="px-3 py-2 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-t border-border/50">
                    <td className="px-3 py-2 font-medium">{inv.invoice_number}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {new Date(inv.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-gold-700">{formatPaise(inv.total)}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        inv.payment_status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {inv.payment_status === "paid" ? "Paid" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        productHistory.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No colour/product history yet.</p>
        ) : (
          <div className="space-y-2">
            {productHistory.map((ph) => (
              <div key={ph.id} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{ph.product_name}</span>
                  {ph.brand && (
                    <span className="rounded-full bg-gold-500/10 px-2 py-0.5 text-[10px] font-medium text-gold-700">
                      {ph.brand}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                  <span>{new Date(ph.date + "T00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                  {ph.shade && <><span>&middot;</span><span>Shade: {ph.shade}</span></>}
                  {ph.applied_by_name && <><span>&middot;</span><span>{ph.applied_by_name}</span></>}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { bg: string; text: string; label: string; icon: React.ComponentType<{ className?: string }> }> = {
    completed: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Completed", icon: CheckCircle2 },
    booked: { bg: "bg-blue-100", text: "text-blue-700", label: "Booked", icon: Clock },
    confirmed: { bg: "bg-blue-100", text: "text-blue-700", label: "Confirmed", icon: Clock },
    checked_in: { bg: "bg-amber-100", text: "text-amber-700", label: "Checked In", icon: Clock },
    in_service: { bg: "bg-gold-500/10", text: "text-gold-700", label: "In Service", icon: Clock },
    no_show: { bg: "bg-red-100", text: "text-red-700", label: "No Show", icon: XCircle },
    cancelled: { bg: "bg-gray-100", text: "text-gray-700", label: "Cancelled", icon: XCircle },
  };

  const s = styles[status] || { bg: "bg-gray-100", text: "text-gray-700", label: status, icon: Clock };

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}>
      <s.icon className="h-3 w-3" />
      {s.label}
    </span>
  );
}
