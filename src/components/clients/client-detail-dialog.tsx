"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  User,
  Phone,
  Mail,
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
} from "lucide-react";
import { formatPhone } from "@/lib/format";
import { formatPaise } from "@/lib/types";

interface ClientDetailProps {
  clientId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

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

export function ClientDetailDialog({
  clientId,
  open,
  onOpenChange,
}: ClientDetailProps) {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [tab, setTab] = useState<Tab>("visits");
  const [showAddProduct, setShowAddProduct] = useState(false);

  const loading = open && (data === null || data.client.id !== clientId);

  useEffect(() => {
    if (!clientId || !open) return;
    let cancelled = false;
    fetch(`/api/clients/${clientId}`)
      .then((r) => r.json())
      .then((d: ApiResponse) => {
        if (!cancelled) {
          setData(d);
          setTab("visits");
        }
      });
    return () => { cancelled = true; };
  }, [clientId, open]);

  if (!open) return null;

  const client = data?.client;
  const appointments = data?.appointments ?? [];
  const products = data?.productHistory ?? [];
  const invoices = data?.invoices ?? [];
  const totalSpent = data?.totalSpent ?? 0;
  const completedVisits = appointments.filter(
    (a) => a.status === "completed"
  ).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Client Profile</DialogTitle>
        </DialogHeader>

        {loading || !client ? (
          <div className="py-12 text-center text-muted-foreground">
            Loading...
          </div>
        ) : (
          <div className="flex flex-col gap-4 overflow-hidden">
            {/* Client info header */}
            <div className="rounded-lg border border-border bg-card px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-500/20 text-gold-700 text-lg font-bold">
                  {client.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-lg">{client.name}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-muted-foreground">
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
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-3 gap-3">
              <KPI
                label="Total Visits"
                value={String(completedVisits)}
                icon={<Calendar className="h-4 w-4" />}
              />
              <KPI
                label="Total Spent"
                value={formatPaise(totalSpent)}
                icon={<IndianRupee className="h-4 w-4" />}
              />
              <KPI
                label="Products Used"
                value={String(products.length)}
                icon={<Palette className="h-4 w-4" />}
              />
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b border-border">
              {(
                [
                  ["visits", "Visit History", appointments.length],
                  ["products", "Product History", products.length],
                  ["invoices", "Invoices", invoices.length],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                    tab === key
                      ? "border-gold-500 text-gold-700"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}{" "}
                  <span className="text-xs opacity-60">({count})</span>
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="overflow-y-auto -mx-6 px-6 pb-2 flex-1 min-h-0">
              {tab === "visits" && (
                <VisitHistory appointments={appointments} />
              )}
              {tab === "products" && (
                <ProductHistory
                  products={products}
                  clientId={client.id}
                  showAdd={showAddProduct}
                  onToggleAdd={() => setShowAddProduct((v) => !v)}
                  onAdded={() => {
                    fetch(`/api/clients/${client.id}`)
                      .then((r) => r.json())
                      .then((d: ApiResponse) => setData(d));
                    setShowAddProduct(false);
                  }}
                />
              )}
              {tab === "invoices" && <InvoiceHistory invoices={invoices} />}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function KPI({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="mt-1 font-bold text-sm">{value}</p>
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
                  <div
                    key={i}
                    className="flex items-center justify-between px-3 py-1.5 text-sm"
                  >
                    <span>{svc.name}</span>
                    <span className="font-semibold text-gold-700">
                      {formatPaise(svc.price)}
                    </span>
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
        <Button
          size="sm"
          variant="outline"
          onClick={onToggleAdd}
          className="h-7 text-xs"
        >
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
                    {p.applied_by_name && (
                      <span>Applied by: {p.applied_by_name}</span>
                    )}
                  </div>
                  {p.notes && (
                    <p className="mt-0.5 text-xs text-muted-foreground/70 italic">
                      {p.notes}
                    </p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {p.date}
                </span>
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
  const [notes, setNotes] = useState("");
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
        notes: notes || null,
        date: new Date().toISOString().split("T")[0],
      }),
    });
    setSaving(false);
    onAdded();
  };

  return (
    <div className="mb-4 rounded-lg border border-border bg-muted/30 p-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">
            Product / Colour *
          </label>
          <Input
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. Schwarzkopf Igora"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">
            Shade
          </label>
          <Input
            value={shade}
            onChange={(e) => setShade(e.target.value)}
            placeholder="e.g. 6-1 Dark Ash Blonde"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">
            Brand
          </label>
          <Input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="e.g. Schwarzkopf"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">
            Quantity
          </label>
          <Input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="e.g. 60ml"
            className="h-8 text-sm"
          />
        </div>
        <div className="col-span-2">
          <label className="mb-1 block text-xs text-muted-foreground">
            Notes
          </label>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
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
        <div
          key={inv.id}
          className="flex items-center justify-between py-2.5"
        >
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
          <span className="font-bold text-sm text-gold-700">
            {formatPaise(inv.total)}
          </span>
        </div>
      ))}
    </div>
  );
}
