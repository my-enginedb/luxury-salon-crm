"use client";

import { useEffect, useState } from "react";
import { Plus, Clock, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ServiceDetailDialog } from "@/components/services/service-detail-dialog";
import type { Service } from "@/lib/types";
import { formatPaise } from "@/lib/types";

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDuration, setNewDuration] = useState("30");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((data: Service[]) => {
        setServices(data);
        const cats = [...new Map(data.map((s) => [s.category_id, { id: s.category_id, name: s.category_name || "Uncategorized" }])).values()];
        setCategories(cats as { id: string; name: string }[]);
      })
      .finally(() => setLoading(false));
  }, [refreshKey]);

  const handleAdd = async () => {
    if (!newName || !newPrice || !newCategory) return;
    setSaving(true);
    await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        duration: parseInt(newDuration),
        price: Math.round(parseFloat(newPrice) * 100),
        category_id: newCategory,
      }),
    });
    setSaving(false);
    setShowAdd(false);
    setNewName("");
    setNewDuration("30");
    setNewPrice("");
    setNewCategory("");
    setRefreshKey((k) => k + 1);
  };

  const grouped = categories.map((cat) => ({
    ...cat,
    services: services.filter((s) => s.category_id === cat.id),
  }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Services</h1>
        <Button onClick={() => setShowAdd(!showAdd)} className="bg-gold-500 text-ink hover:bg-gold-500/90">
          <Plus className="mr-2 h-4 w-4" />
          Add Service
        </Button>
      </div>

      {showAdd && (
        <div className="mb-6 rounded-xl border border-border bg-card p-5">
          <h3 className="mb-4 font-semibold">New Service</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Name *</label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Service name" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Category *</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Duration (min) *</label>
              <Input type="number" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Price (INR) *</label>
              <Input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="e.g. 500" />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving} className="bg-gold-500 text-ink hover:bg-gold-500/90">
              {saving ? "Saving..." : "Save Service"}
            </Button>
          </div>
        </div>
      )}

      {/* Service Categories */}
      <div className="space-y-6">
        {loading && services.length === 0 && Array.from({ length: 2 }).map((_, i) => (
          <div key={`skel-${i}`} className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="border-b border-border bg-muted/30 px-5 py-3">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            </div>
            {Array.from({ length: 3 }).map((__, j) => (
              <div key={j} className="flex items-center justify-between border-b border-border/40 px-5 py-3">
                <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                <div className="flex gap-6">
                  <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ))}
        {!loading && grouped.map((cat) => (
          <div key={cat.id} className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="border-b border-border bg-muted/30 px-5 py-3">
              <h2 className="font-semibold">{cat.name}</h2>
              <p className="text-sm text-muted-foreground">{cat.services.length} services</p>
            </div>
            <div className="divide-y divide-border/40">
              {cat.services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedService(s)}
                  className="flex w-full items-center justify-between px-5 py-3 hover:bg-muted/20 transition-colors cursor-pointer text-left"
                >
                  <div>
                    <span className="font-medium">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {s.duration} min
                    </div>
                    <div className="flex items-center gap-1 text-sm font-semibold text-gold-700">
                      <IndianRupee className="h-3.5 w-3.5" />
                      {formatPaise(s.price)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <ServiceDetailDialog
        service={selectedService}
        open={selectedService !== null}
        onOpenChange={(open) => { if (!open) setSelectedService(null); }}
      />
    </div>
  );
}
