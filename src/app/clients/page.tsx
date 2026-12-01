"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Search, Phone, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Client } from "@/lib/types";

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newGender, setNewGender] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchClients = useCallback(async () => {
    const q = search ? `?q=${encodeURIComponent(search)}` : "";
    const res = await fetch(`/api/clients${q}`);
    setClients(await res.json());
  }, [search]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleAdd = async () => {
    if (!newName || !newPhone) return;
    setSaving(true);
    await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, phone: newPhone, email: newEmail || null, gender: newGender || null }),
    });
    setSaving(false);
    setShowAdd(false);
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setNewGender("");
    fetchClients();
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clients</h1>
        <Button onClick={() => setShowAdd(!showAdd)} className="bg-[#c8a45c] text-white hover:bg-[#a68940]">
          <Plus className="mr-2 h-4 w-4" />
          Add Client
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Add Client Form */}
      {showAdd && (
        <div className="mb-6 rounded-xl border border-border bg-card p-5">
          <h3 className="mb-4 font-semibold">New Client</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Name *</label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full name" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Phone *</label>
              <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="Phone number" />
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
            <Button onClick={handleAdd} disabled={saving} className="bg-[#c8a45c] text-white hover:bg-[#a68940]">
              {saving ? "Saving..." : "Save Client"}
            </Button>
          </div>
        </div>
      )}

      {/* Client List */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Name</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Phone</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Email</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-muted-foreground">Gender</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c8a45c]/20 text-[#c8a45c]">
                      <User className="h-4 w-4" />
                    </div>
                    <span className="font-medium">{c.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {c.phone}
                  </div>
                </td>
                <td className="px-5 py-3">
                  {c.email ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      {c.email}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground/50">-</span>
                  )}
                </td>
                <td className="px-5 py-3 text-sm capitalize text-muted-foreground">{c.gender || "-"}</td>
              </tr>
            ))}
            {clients.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No clients found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
