"use client";

import { useCallback, useEffect, useState } from "react";
import { useBranch } from "@/components/providers/branch-provider";

interface AutomationRule {
  id: string;
  trigger_event: string;
  is_active: boolean;
  priority: number;
  salon_message_templates: {
    id: string;
    name: string;
    trigger_type: string;
    channel: string;
  } | null;
}

const TRIGGER_LABELS: Record<string, string> = {
  appointment_created: "Booking Confirmed",
  appointment_reminder_24h: "24h Reminder",
  appointment_reminder_2h: "2h Reminder",
  status_changed: "Status Changed",
  payment_collected: "Payment Receipt",
  service_completed: "Service Complete",
  review_request: "Review Request",
};

const CHANNEL_COLORS: Record<string, string> = {
  whatsapp: "bg-green-50 text-green-700",
  sms: "bg-purple-50 text-purple-700",
  email: "bg-blue-50 text-blue-700",
};

export function AutomationRulesConfig() {
  const { selectedBranch } = useBranch();
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRules = useCallback(async () => {
    setLoading(true);
    const qs = selectedBranch ? `?branch=${selectedBranch}` : "";
    const res = await fetch(`/api/automation-rules${qs}`);
    if (res.ok) {
      setRules(await res.json());
    }
    setLoading(false);
  }, [selectedBranch]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  async function toggleRule(rule: AutomationRule) {
    await fetch(`/api/automation-rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !rule.is_active }),
    });
    fetchRules();
  }

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading rules...</div>;
  }

  const grouped = rules.reduce<Record<string, AutomationRule[]>>((acc, rule) => {
    const key = rule.trigger_event;
    if (!acc[key]) acc[key] = [];
    acc[key].push(rule);
    return acc;
  }, {});

  return (
    <div>
      <h3 className="font-medium mb-3">Automation Rules</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Rules link triggers to templates. When a trigger fires, all active rules for that trigger send their template.
      </p>

      {Object.entries(grouped).map(([trigger, triggerRules]) => (
        <div key={trigger} className="mb-3">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
            {TRIGGER_LABELS[trigger] || trigger}
          </div>
          <div className="space-y-1">
            {triggerRules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleRule(rule)}
                    className={`w-8 h-4 rounded-full relative transition-colors ${rule.is_active ? "bg-green-500" : "bg-gray-300"}`}
                  >
                    <span
                      className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-transform ${rule.is_active ? "left-4" : "left-0.5"}`}
                    />
                  </button>
                  <span className="text-sm">
                    {rule.salon_message_templates?.name || "Unknown template"}
                  </span>
                </div>
                {rule.salon_message_templates && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${CHANNEL_COLORS[rule.salon_message_templates.channel] || "bg-gray-100 text-gray-600"}`}
                  >
                    {rule.salon_message_templates.channel}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {rules.length === 0 && (
        <p className="text-sm text-muted-foreground italic">
          No automation rules configured. Apply the database migration first.
        </p>
      )}
    </div>
  );
}
