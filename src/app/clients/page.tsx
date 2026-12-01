"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Phone, Calendar as CalendarIcon, User, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClientDetailDialog } from "@/components/clients/client-detail-dialog";
import { useToast } from "@/components/providers/toast-provider";
import type { Client } from "@/lib/types";
import { formatPhone } from "@/lib/format";

const PAGE_SIZE = 20;

interface ClientWithVisits extends Client {
  visit_count: number;
  last_visit: string | null;
}

export default function ClientsPage() {
  const { toast } = useToast();
  const [clients, setClients] = useState<ClientWithVisits[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newGender, setNewGender] = useState("");
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(page * PAGE_SIZE));
    const qs = params.toString();
    fetch(`/api/clients?${qs}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load clients");
        return r.json();
      })
      .then((data: { clients: ClientWithVisits[]; total: number }) => {
        setClients(data.clients);
        setTotalCount(data.total);
      })
      .catch(() => toast("Failed to load clients", "error"))
      .finally(() => setLoading(false));
  }, [search, page, refreshKey, toast]);

  useEffect(() => {
    Promise.resolve().then(() => setPage(0));
  }, [search]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const handleAdd = async () => {
    const errors: Record<string, string> = {};
    if (!newName.trim()) errors.name = "Name is required";
    if (!newPhone.trim()) {
      errors.phone = "Phone is required";
    } else {
      const digits = newPhone.replace(/\D/g, "");
      if (digits.length < 10) errors.phone = "Enter a valid 10-digit phone number";
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setSaving(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, phone: newPhone, email: newEmail || null, gender: newGender || null }),
      });
      if (res.status === 409) {
        const data = await res.json();
        toast(`Client already exists: ${data.existing?.name ?? "duplicate phone"}`, "error");
        setSaving(false);
        return;
      }
      if (!res.ok) throw new Error("Save failed");
      toast("Client added", "success");
      setShowAdd(false);
      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewGender("");
      setRefreshKey((k) => k + 1);
    } catch {
      toast("Failed to save client", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clients</h1>
        <Button onClick={() => setShowAdd(!showAdd)} className="bg-gold-500 text-ink hover:bg-gold-500/90">
          <Plus className="mr-2 h-4 w-4" />
          Add Client
        </Button>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {showAdd && (
        <div className="mb-6 rounded-xl border border-border bg-card p-5">
          <h3 className="mb-4 font-semibold">New Client</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Name *</label>
              <Input value={newName} onChange={(e) => { setNewName(e.target.value); setFormErrors((prev) => { const next = { ...prev }; delete next.name; return next; }); }} placeholder="Full name" className={formErrors.name ? "border-red-500" : ""} />
              {formErrors.name && <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Phone *</label>
              <Input value={newPhone} onChange={(e) => { setNewPhone(e.target.value); setFormErrors((prev) => { const next = { ...prev }; delete next.phone; return next; }); }} placeholder="+91 98765 43210" className={formErrors.phone ? "border-red-500" : ""} />
              {formErrors.phone && <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Email</label>
              <Input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email address" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Gender</label>
              <select
                value={newGender}
                onChange={(e) => setNewGender(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving} className="bg-gold-500 text-ink hover:bg-gold-500/90">
              {saving ? "Saving..." : "Save Client"}
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Name</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Phone</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Last Visit</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Gender</th>
            </tr>
          </thead>
          <tbody>
            {loading && clients.length === 0 && Array.from({ length: 5 }).map((_, i) => (
              <tr key={`skel-${i}`} className="border-b border-border/40">
                <td className="px-5 py-3"><div className="h-5 w-32 animate-pulse rounded bg-muted" /></td>
                <td className="px-5 py-3"><div className="h-5 w-28 animate-pulse rounded bg-muted" /></td>
                <td className="px-5 py-3"><div className="h-5 w-20 animate-pulse rounded bg-muted" /></td>
                <td className="px-5 py-3"><div className="h-5 w-16 animate-pulse rounded bg-muted" /></td>
              </tr>
            ))}
            {!loading && clients.map((c) => (
              <tr key={c.id} onClick={() => setSelectedClientId(c.id)} className="border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500/20 text-gold-700">
                      <User className="h-4 w-4" />
                    </div>
                    <span className="font-medium">{c.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {formatPhone(c.phone)}
                  </div>
                </td>
                <td className="px-5 py-3">
                  {c.last_visit ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {c.last_visit}
                      {c.visit_count > 1 && (
                        <span className="rounded-full bg-gold-500/15 px-1.5 py-0.5 text-[10px] font-medium text-gold-700">
                          {c.visit_count} visits
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground/50">No visits</span>
                  )}
                </td>
                <td className="px-5 py-3 text-sm capitalize text-muted-foreground">{c.gender || "-"}</td>
              </tr>
            ))}
            {!loading && clients.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No clients found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {page * PAGE_SIZE + 1}&ndash;{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount} clients
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-accent transition-colors disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-accent transition-colors disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <ClientDetailDialog
        clientId={selectedClientId}
        open={selectedClientId !== null}
        onOpenChange={(open) => { if (!open) setSelectedClientId(null); }}
      />
    </div>
  );
}
