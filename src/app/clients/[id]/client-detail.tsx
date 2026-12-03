"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Phone,
  Mail,
  User,
  Calendar,
  IndianRupee,
  Scissors,
  Palette,
  Clock,
  Plus,
  ChevronDown,
  ChevronUp,
  Receipt,
  CheckCircle2,
  AlertCircle,
  MapPin,
  StickyNote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/providers/toast-provider";
import { formatPhone } from "@/lib/format";
import { formatPaise } from "@/lib/types";

interface AppointmentRow {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  duration: number;
  status: string;
  notes: string | null;
  staff_name: string;
  branch_name: string | null;
  is_paid: number;
  services: { name: string; price: number }[];
}

interface ProductRow {
  id: string;
  product_name: string;
  brand: string | null;
  shade: string | null;
  quantity: string | null;
  notes: string | null;
  applied_by_name: string | null;
  date: string;
}

interface InvoiceRow {
  id: string;
  invoice_number: string;
  total: number;
  payment_method: string | null;
  payment_status: string;
  created_at: string;
}

interface ClientData {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  gender: string | null;
  notes: string | null;
  created_at: string;
}

interface ApiResponse {
  client: ClientData;
  appointments: AppointmentRow[];
  productHistory: ProductRow[];
  invoices: InvoiceRow[];
  totalSpent: number;
  fySpent: number;
}

type Tab = "visits" | "products" | "invoices";

const STATUS_BADGE: Record<string, string> = {
  upcoming: "bg-amber-100 text-amber-800",
  checked_in: "bg-blue-100 text-blue-800",
  in_progress: "bg-violet-100 text-violet-800",
  completed: "bg-green-100 text-green-800",
  no_show: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-700",
};

const GENDERS = ["male", "female", "other"];

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>("visits");
  const [showAddProduct, setShowAddProduct] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetch(`/api/clients/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((d: ApiResponse) => {
        setData(d);
        setName(d.client.name);
        setPhone(d.client.phone);
        setEmail(d.client.email ?? "");
        setGender(d.client.gender ?? "");
        setNotes(d.client.notes ?? "");
      })
      .catch(() => {
        toast("Client not found", "error");
        router.push("/clients");
      })
      .finally(() => setLoading(false));
  }, [id, router, toast]);

  async function handleSave() {
    if (!name.trim()) {
      toast("Name is required", "error");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      toast("Enter a valid 10-digit phone number", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone,
          email: email.trim() || null,
          gender: gender || null,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Save failed");
      }
      const updated: ClientData = await res.json();
      setData((prev) => (prev ? { ...prev, client: updated } : prev));
      toast("Client details saved", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  function refreshData() {
    fetch(`/api/clients/${id}`)
      .then((r) => r.json())
      .then((d: ApiResponse) => setData(d));
  }

  if (loading) return null;
  if (!data) return null;

  const { client, appointments, productHistory: products, invoices, totalSpent, fySpent } = data;
  const completedVisits = appointments.filter((a) => a.status === "completed").length;

  return (
    <div>
      <button
        onClick={() => router.push("/clients")}
        className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Clients
      </button>

      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-500/20 text-gold-700 text-xl font-bold">
            {client.name[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{client.name}</h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                {formatPhone(client.phone)}
              </span>
              {client.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {client.email}
                </span>
              )}
              {client.gender && (
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  <span className="capitalize">{client.gender}</span>
                </span>
              )}
            </div>
          </div>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-gold-500 text-ink hover:bg-gold-500/90">
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* KPI cards */}
      <div className="mb-8 grid grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span className="text-xs">Total Visits</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{completedVisits}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <IndianRupee className="h-4 w-4" />
            <span className="text-xs">Lifetime Spend</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{formatPaise(totalSpent)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <IndianRupee className="h-4 w-4" />
            <span className="text-xs">FY Spend</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{formatPaise(fySpent)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Palette className="h-4 w-4" />
            <span className="text-xs">Products Used</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{products.length}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile edit card */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Profile</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-sm font-medium">
                <Phone className="h-3.5 w-3.5" /> Phone *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
              {phone && (
                <p className="mt-1 text-xs text-muted-foreground">Displays as {formatPhone(phone)}</p>
              )}
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-sm font-medium">
                <Mail className="h-3.5 w-3.5" /> Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-sm font-medium">
                <User className="h-3.5 w-3.5" /> Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                <option value="">Not specified</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g} className="capitalize">{g.charAt(0).toUpperCase() + g.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-sm font-medium">
                <StickyNote className="h-3.5 w-3.5" /> Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Preferences, allergies, etc."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Info panel */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Info</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Client ID</span>
              <span className="font-mono text-xs">{client.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Member Since</span>
              <span>{client.created_at.split("T")[0]}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Appointments</span>
              <span className="font-semibold">{appointments.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Completed Visits</span>
              <span className="font-semibold">{completedVisits}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Invoices</span>
              <span className="font-semibold">{invoices.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Lifetime Spend</span>
              <span className="font-bold text-gold-700">{formatPaise(totalSpent)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs section */}
      <div className="mt-8">
        <div className="flex gap-1 border-b border-border">
          {([
            ["visits", "Visit History", appointments.length],
            ["products", "Product History", products.length],
            ["invoices", "Invoices", invoices.length],
          ] as const).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === key
                  ? "border-gold-500 text-gold-700"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {label} <span className="text-xs opacity-60">({count})</span>
            </button>
          ))}
        </div>

        <div className="mt-4">
          {tab === "visits" && <VisitHistory appointments={appointments} />}
          {tab === "products" && (
            <ProductHistory
              products={products}
              clientId={client.id}
              showAdd={showAddProduct}
              onToggleAdd={() => setShowAddProduct((v) => !v)}
              onAdded={() => {
                refreshData();
                setShowAddProduct(false);
              }}
            />
          )}
          {tab === "invoices" && <InvoiceHistory invoices={invoices} />}
        </div>
      </div>
    </div>
  );
}

function VisitHistory({ appointments }: { appointments: AppointmentRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (appointments.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No visits yet
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/40">
      {appointments.map((appt) => {
        const isOpen = expanded === appt.id;
        const total = appt.services.reduce((s, svc) => s + svc.price, 0);
        const badge = STATUS_BADGE[appt.status] ?? STATUS_BADGE.upcoming;

        return (
          <div key={appt.id}>
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? null : appt.id)}
              className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-muted/30"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-semibold">{appt.date}</span>
                  <span className="text-xs text-muted-foreground">
                    {appt.start_time} &ndash; {appt.end_time}
                  </span>
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge}`}
                  >
                    {appt.status.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Scissors className="h-3 w-3" />
                    {appt.staff_name}
                  </span>
                  {appt.branch_name && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {appt.branch_name}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {appt.duration} min
                  </span>
                  {total > 0 && (
                    <span className="flex items-center gap-1 font-semibold text-gold-700">
                      <IndianRupee className="h-3 w-3" />
                      {formatPaise(total)}
                    </span>
                  )}
                </div>
              </div>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
            </button>
            {isOpen && appt.services.length > 0 && (
              <div className="mb-3 ml-5 rounded-lg border border-border/60 divide-y divide-border/30">
                {appt.services.map((svc, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-1.5 text-sm">
                    <span>{svc.name}</span>
                    <span className="font-semibold text-gold-700">{formatPaise(svc.price)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ProductHistory({
  products,
  clientId,
  showAdd,
  onToggleAdd,
  onAdded,
}: {
  products: ProductRow[];
  clientId: string;
  showAdd: boolean;
  onToggleAdd: () => void;
  onAdded: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-muted-foreground">
          Hair Colours &amp; Product Usage
        </h4>
        <Button size="sm" variant="outline" onClick={onToggleAdd} className="h-7 text-xs">
          <Plus className="mr-1 h-3 w-3" />
          Add Entry
        </Button>
      </div>

      {showAdd && (
        <AddProductForm clientId={clientId} onAdded={onAdded} onCancel={onToggleAdd} />
      )}

      {products.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No product history recorded
        </p>
      ) : (
        <div className="divide-y divide-border/40">
          {products.map((p) => (
            <div key={p.id} className="py-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Palette className="h-3.5 w-3.5 text-muted-foreground" />
                    {p.product_name}
                    {p.shade && (
                      <span className="rounded-full bg-violet-100 text-violet-800 px-2 py-0.5 text-[10px] font-medium">
                        {p.shade}
                      </span>
                    )}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                    {p.brand && <span>Brand: {p.brand}</span>}
                    {p.quantity && <span>Qty: {p.quantity}</span>}
                    {p.applied_by_name && <span>Applied by: {p.applied_by_name}</span>}
                  </div>
                  {p.notes && (
                    <p className="mt-0.5 text-xs text-muted-foreground/70 italic">{p.notes}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground shrink-0">{p.date}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AddProductForm({
  clientId,
  onAdded,
  onCancel,
}: {
  clientId: string;
  onAdded: () => void;
  onCancel: () => void;
}) {
  const [productName, setProductName] = useState("");
  const [brand, setBrand] = useState("");
  const [shade, setShade] = useState("");
  const [quantity, setQuantity] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!productName) return;
    setSaving(true);
    await fetch(`/api/clients/${clientId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_name: productName,
        brand: brand || null,
        shade: shade || null,
        quantity: quantity || null,
        notes: formNotes || null,
        date: new Date()
          .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      }),
    });
    setSaving(false);
    onAdded();
  };

  return (
    <div className="mb-4 rounded-lg border border-border bg-muted/30 p-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Product / Colour *</label>
          <Input
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. Schwarzkopf Igora"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Shade</label>
          <Input
            value={shade}
            onChange={(e) => setShade(e.target.value)}
            placeholder="e.g. 6-1 Dark Ash Blonde"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Brand</label>
          <Input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="e.g. Schwarzkopf"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Quantity</label>
          <Input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="e.g. 60ml"
            className="h-8 text-sm"
          />
        </div>
        <div className="col-span-2">
          <label className="mb-1 block text-xs text-muted-foreground">Notes</label>
          <Input
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            placeholder="Processing time, developer used, etc."
            className="h-8 text-sm"
          />
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onCancel} className="h-7 text-xs">
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={saving || !productName}
          className="h-7 text-xs bg-gold-500 text-ink hover:bg-gold-500/90"
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}

function InvoiceHistory({ invoices }: { invoices: InvoiceRow[] }) {
  if (invoices.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No invoices yet
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/40">
      {invoices.map((inv) => (
        <div key={inv.id} className="flex items-center justify-between py-2.5">
          <div>
            <p className="text-sm font-semibold flex items-center gap-2">
              <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
              {inv.invoice_number}
            </p>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
              <span>{inv.created_at.split("T")[0]}</span>
              {inv.payment_method && <span>{inv.payment_method}</span>}
              <span className="flex items-center gap-1">
                {inv.payment_status === "paid" ? (
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                ) : (
                  <AlertCircle className="h-3 w-3 text-amber-500" />
                )}
                {inv.payment_status}
              </span>
            </div>
          </div>
          <span className="font-bold text-sm text-gold-700">{formatPaise(inv.total)}</span>
        </div>
      ))}
    </div>
  );
}
