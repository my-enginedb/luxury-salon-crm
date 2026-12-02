"use client";

import { useCallback, useEffect, useState } from "react";
import { useBranch } from "@/components/providers/branch-provider";
import { Pencil, Plus, Trash2, Check, X } from "lucide-react";

interface MessageTemplate {
  id: string;
  name: string;
  trigger_type: string;
  channel: string;
  body_template: string;
  variables: string[];
  is_active: boolean;
  send_delay_minutes: number;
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

const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
};

export function MessageTemplateEditor() {
  const { selectedBranch } = useBranch();
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [editName, setEditName] = useState("");

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    const qs = selectedBranch ? `?branch=${selectedBranch}` : "";
    const res = await fetch(`/api/message-templates${qs}`);
    if (res.ok) {
      setTemplates(await res.json());
    }
    setLoading(false);
  }, [selectedBranch]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  async function toggleActive(tpl: MessageTemplate) {
    await fetch(`/api/message-templates/${tpl.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !tpl.is_active }),
    });
    fetchTemplates();
  }

  function startEdit(tpl: MessageTemplate) {
    setEditingId(tpl.id);
    setEditName(tpl.name);
    setEditBody(tpl.body_template);
  }

  async function saveEdit(tpl: MessageTemplate) {
    await fetch(`/api/message-templates/${tpl.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, body_template: editBody }),
    });
    setEditingId(null);
    fetchTemplates();
  }

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading templates...</div>;
  }

  return (
    <div>
      <h3 className="font-medium mb-3">Message Templates</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Templates define the message content sent for each trigger. Use {"{{variable}}"} placeholders.
        Messages are currently in <span className="font-medium text-amber-600">simulated mode</span> — no real messages are sent.
      </p>

      <div className="space-y-2">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-lg border border-border p-3 hover:bg-muted/20 transition-colors"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleActive(tpl)}
                  className={`w-8 h-4 rounded-full relative transition-colors ${tpl.is_active ? "bg-green-500" : "bg-gray-300"}`}
                >
                  <span
                    className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-transform ${tpl.is_active ? "left-4" : "left-0.5"}`}
                  />
                </button>
                {editingId === tpl.id ? (
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="text-sm font-medium bg-transparent border-b border-primary outline-none"
                  />
                ) : (
                  <span className="text-sm font-medium">{tpl.name}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                  {TRIGGER_LABELS[tpl.trigger_type] || tpl.trigger_type}
                </span>
                <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-[10px] font-medium">
                  {CHANNEL_LABELS[tpl.channel] || tpl.channel}
                </span>
                {tpl.send_delay_minutes > 0 && (
                  <span className="rounded-full bg-amber-50 text-amber-700 px-2 py-0.5 text-[10px] font-medium">
                    +{tpl.send_delay_minutes}m
                  </span>
                )}
                {editingId === tpl.id ? (
                  <>
                    <button onClick={() => saveEdit(tpl)} className="p-1 text-green-600 hover:bg-green-50 rounded">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setEditingId(null)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <button onClick={() => startEdit(tpl)} className="p-1 text-muted-foreground hover:bg-muted rounded">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            {editingId === tpl.id ? (
              <textarea
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                rows={3}
                className="w-full mt-2 text-xs font-mono bg-muted/30 border border-border rounded p-2 resize-none outline-none focus:border-primary"
              />
            ) : (
              <p className="text-xs text-muted-foreground font-mono whitespace-pre-wrap mt-1">
                {tpl.body_template}
              </p>
            )}
            {editingId === tpl.id && tpl.variables.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {tpl.variables.map((v) => (
                  <button
                    key={v}
                    onClick={() => setEditBody((b) => b + `{{${v}}}`)}
                    className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-mono text-primary hover:bg-primary/20"
                  >
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {templates.length === 0 && (
        <p className="text-sm text-muted-foreground italic">
          No templates configured. Apply the database migration first.
        </p>
      )}
    </div>
  );
}
