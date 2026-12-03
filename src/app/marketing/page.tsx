"use client";

import { useCallback, useEffect, useState } from "react";
import { Megaphone, Gift, Star, MessageSquare, Plus, Send, X } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";

type Tab = "campaigns" | "packages" | "feedback";

interface Campaign {
  id: string;
  name: string;
  type: "SMS" | "WhatsApp" | "Email";
  target: string;
  status: "Draft" | "Sent" | "Scheduled";
  date: string;
  message: string;
}

interface ServicePackage {
  id: string;
  name: string;
  services: string;
  price: number;
  validity: string;
  active: boolean;
}

interface FeedbackEntry {
  id: string;
  client_name: string;
  rating: number;
  comment: string;
  date: string;
}

const fmt = (v: number) => `₹${(v / 100).toLocaleString("en-IN")}`;

export default function MarketingPage() {
  const { selectedBranch } = useBranch();
  const [tab, setTab] = useState<Tab>("campaigns");

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ branch: selectedBranch });
      const [campRes, pkgRes, fbRes] = await Promise.all([
        fetch(`/api/marketing/campaigns?${params}`),
        fetch(`/api/marketing/packages?${params}`),
        fetch(`/api/marketing/feedback?${params}`),
      ]);
      const [campData, pkgData, fbData] = await Promise.all([
        campRes.json(),
        pkgRes.json(),
        fbRes.json(),
      ]);
      setCampaigns(Array.isArray(campData) ? campData : []);
      setPackages(Array.isArray(pkgData) ? pkgData : []);
      setFeedback(Array.isArray(fbData) ? fbData : []);
    } catch {
      setCampaigns([]);
      setPackages([]);
      setFeedback([]);
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const tabs: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "campaigns", label: "Campaigns", icon: Megaphone },
    { key: "packages", label: "Packages", icon: Gift },
    { key: "feedback", label: "Feedback", icon: Star },
  ];

  async function addCampaign(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/marketing/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        type: fd.get("type"),
        target: fd.get("target"),
        message: fd.get("message"),
        branch_id: selectedBranch,
      }),
    });
    setShowForm(false);
    fetchAll();
  }

  async function addPackage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/marketing/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        services: fd.get("services"),
        price: Math.round(Number(fd.get("price")) * 100),
        validity: fd.get("validity"),
        branch_id: selectedBranch,
      }),
    });
    setShowForm(false);
    fetchAll();
  }

  async function addFeedback(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/marketing/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: fd.get("client_name"),
        rating: Number(fd.get("rating")),
        comment: fd.get("comment"),
        branch_id: selectedBranch,
      }),
    });
    setShowForm(false);
    fetchAll();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Marketing</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-semibold text-sidebar hover:bg-gold-500/90"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? "Cancel" : tab === "campaigns" ? "New Campaign" : tab === "packages" ? "Create Package" : "Add Feedback"}
        </button>
      </div>

      <div className="flex gap-1 mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setShowForm(false); }}
            className={`flex items-center gap-1.5 ${
              tab === t.key
                ? "bg-gold-500 text-sidebar rounded-md px-3 py-1.5 text-xs font-medium"
                : "text-muted-foreground hover:bg-muted rounded-md px-3 py-1.5 text-xs font-medium"
            }`}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {showForm && tab === "campaigns" && (
        <form onSubmit={addCampaign} className="rounded-xl border border-border bg-card p-5 mb-6 grid grid-cols-2 gap-4">
          <input name="name" required placeholder="Campaign Name" className="col-span-2 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <select name="type" className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
            <option value="SMS">SMS</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Email">Email</option>
          </select>
          <select name="target" className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
            <option value="All Clients">All Clients</option>
            <option value="Inactive (30+ days)">Inactive (30+ days)</option>
            <option value="Birthday This Month">Birthday This Month</option>
          </select>
          <textarea name="message" required placeholder="Message template..." rows={3} className="col-span-2 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <button type="submit" className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-sidebar">
            <Send className="h-4 w-4" /> Create Campaign
          </button>
        </form>
      )}

      {showForm && tab === "packages" && (
        <form onSubmit={addPackage} className="rounded-xl border border-border bg-card p-5 mb-6 grid grid-cols-2 gap-4">
          <input name="name" required placeholder="Package Name" className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <input name="price" required type="number" step="0.01" placeholder="Price (₹)" className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <input name="services" required placeholder="Services (comma-separated)" className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <select name="validity" className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
            <option value="30 days">30 Days</option>
            <option value="60 days">60 Days</option>
            <option value="90 days">90 Days</option>
            <option value="1 year">1 Year</option>
          </select>
          <button type="submit" className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-sidebar">
            <Plus className="h-4 w-4" /> Create Package
          </button>
        </form>
      )}

      {showForm && tab === "feedback" && (
        <form onSubmit={addFeedback} className="rounded-xl border border-border bg-card p-5 mb-6 grid grid-cols-2 gap-4">
          <input name="client_name" required placeholder="Client Name" className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <select name="rating" className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>{"★".repeat(r)}{"☆".repeat(5 - r)} ({r}/5)</option>
            ))}
          </select>
          <textarea name="comment" placeholder="Comments..." rows={2} className="col-span-2 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <button type="submit" className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-sidebar">
            <MessageSquare className="h-4 w-4" /> Save Feedback
          </button>
        </form>
      )}

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {tab === "campaigns" && (
          <>
            <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-gold-700" />
              <h2 className="font-semibold">Campaigns</h2>
              <span className="ml-auto text-xs text-muted-foreground">{campaigns.length} campaigns</span>
            </div>
            {loading ? (
              <p className="p-5 text-sm text-muted-foreground">Loading...</p>
            ) : campaigns.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No campaigns yet. Create one to get started.</p>
            ) : (
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Name</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Type</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Target</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Status</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => (
                    <tr key={c.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-5 py-3 text-sm font-medium">{c.name}</td>
                      <td className="px-5 py-3 text-sm">{c.type}</td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{c.target}</td>
                      <td className="px-5 py-3 text-sm">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.status === "Sent" ? "bg-green-100 text-green-700" : c.status === "Scheduled" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{c.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        {tab === "packages" && (
          <>
            <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
              <Gift className="h-4 w-4 text-gold-700" />
              <h2 className="font-semibold">Service Packages</h2>
              <span className="ml-auto text-xs text-muted-foreground">{packages.length} packages</span>
            </div>
            {loading ? (
              <p className="p-5 text-sm text-muted-foreground">Loading...</p>
            ) : packages.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No packages created yet.</p>
            ) : (
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Package</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Services</th>
                    <th className="px-5 py-2 text-right text-sm font-medium text-muted-foreground">Price</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Validity</th>
                    <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.map((p) => (
                    <tr key={p.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-5 py-3 text-sm font-medium">{p.name}</td>
                      <td className="px-5 py-3 text-sm text-muted-foreground max-w-[200px] truncate">{p.services}</td>
                      <td className="px-5 py-3 text-sm text-right font-medium">{fmt(p.price)}</td>
                      <td className="px-5 py-3 text-sm">{p.validity}</td>
                      <td className="px-5 py-3 text-sm">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                          {p.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        {tab === "feedback" && (
          <>
            <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
              <Star className="h-4 w-4 text-gold-700" />
              <h2 className="font-semibold">Client Feedback</h2>
              <span className="ml-auto text-xs text-muted-foreground">{feedback.length} reviews</span>
            </div>
            {loading ? (
              <p className="p-5 text-sm text-muted-foreground">Loading...</p>
            ) : feedback.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No feedback recorded yet.</p>
            ) : (
              <div className="divide-y divide-border/40">
                {feedback.map((f) => (
                  <div key={f.id} className="px-5 py-4 hover:bg-muted/20">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{f.client_name}</span>
                      <span className="text-xs text-muted-foreground">{f.date}</span>
                    </div>
                    <div className="text-gold-500 text-sm mb-1">
                      {"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}
                    </div>
                    {f.comment && <p className="text-sm text-muted-foreground">{f.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
