"use client";

import { Building2, Users, Shield, MessageSquare, Monitor } from "lucide-react";
import { useBranch } from "@/components/providers/branch-provider";
import { useWindowManager } from "@/components/workspace/window-manager-provider";
import { MessageTemplateEditor } from "@/components/settings/message-template-editor";
import { AutomationRulesConfig } from "@/components/settings/automation-rules-config";

function isValidGstin(gstin: string): boolean {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z0-9]$/.test(gstin);
}

const MAX_WINDOW_OPTIONS = [
  { value: 2, label: "2 windows" },
  { value: 3, label: "3 windows" },
  { value: 4, label: "4 windows" },
  { value: 0, label: "Unlimited" },
];

export default function SettingsPage() {
  const { branches, firms } = useBranch();
  const { maxWindows, setMaxWindows } = useWindowManager();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Settings</h1>

      <div className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Monitor className="h-5 w-5 text-gold-700" />
          <h2 className="font-semibold">Workspace</h2>
        </div>
        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Maximum open windows</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Limit how many module windows can be open at once. The oldest window closes automatically when the limit is reached.
            </p>
          </div>
          <select
            value={maxWindows}
            onChange={(e) => setMaxWindows(Number(e.target.value))}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          >
            {MAX_WINDOW_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-gold-700" />
          <h2 className="font-semibold">Branches</h2>
        </div>
        <div className="divide-y divide-border/40">
          {branches.map((b) => (
            <div key={b.id} className="flex items-center justify-between px-5 py-3">
              <span className="font-medium">{b.name}</span>
              {b.address && <span className="text-sm text-muted-foreground">{b.address}</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Users className="h-5 w-5 text-gold-700" />
          <h2 className="font-semibold">Firms</h2>
        </div>
        <table className="w-full">
          <thead className="border-b border-border">
            <tr>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Name</th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Type</th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">GSTIN</th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">GST Registered</th>
              <th className="px-5 py-2 text-left text-sm font-medium text-muted-foreground">Invoice Prefix</th>
            </tr>
          </thead>
          <tbody>
            {firms.map((f) => {
              const gstinValid = f.gstin ? isValidGstin(f.gstin) : true;
              return (
                <tr key={f.id} className="border-b border-border/40 hover:bg-muted/20">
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
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${f.is_gst_registered ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {f.is_gst_registered ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm font-mono">{f.invoice_prefix || "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-gold-700" />
          <h2 className="font-semibold">Communication &amp; Automation</h2>
        </div>
        <div className="p-5 space-y-6">
          <MessageTemplateEditor />
          <AutomationRulesConfig />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Shield className="h-5 w-5 text-gold-700" />
          <h2 className="font-semibold">Access Control</h2>
        </div>
        <div className="p-5 text-sm text-muted-foreground">
          <p>3 login tiers configured:</p>
          <ul className="mt-2 space-y-1 ml-4 list-disc">
            <li>Boat Club Road Receptionist — branch-limited access</li>
            <li>Kalyani Nagar Receptionist — branch-limited access</li>
            <li>Accounts Department — full access across all branches and firms</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
