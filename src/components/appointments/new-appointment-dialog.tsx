"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Staff, Service } from "@/lib/types";
import { formatPaise } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  staff: Staff[];
  branchId: string;
  onCreated: () => void;
  prefillStaffId?: string;
  prefillTime?: string;
}

export function NewAppointmentDialog({ open, onOpenChange, date, staff, branchId, onCreated, prefillStaffId, prefillTime }: Props) {
  const [services, setServices] = useState<Service[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [clientResults, setClientResults] = useState<{ id: string; name: string; phone: string }[]>([]);
  const [selectedClient, setSelectedClient] = useState<{ id: string; name: string } | null>(null);
  const [selectedStaff, setSelectedStaff] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/services")
      .then((r) => r.json())
      .then((data: Service[]) => {
        setServices(data);
        if (prefillStaffId) setSelectedStaff(prefillStaffId);
        if (prefillTime) setStartTime(prefillTime);
      });
  }, [open, prefillStaffId, prefillTime]);

  useEffect(() => {
    const promise = clientSearch.length >= 2
      ? fetch(`/api/clients?q=${encodeURIComponent(clientSearch)}`).then((r) => r.json())
      : Promise.resolve([] as { id: string; name: string; phone: string }[]);
    promise.then(setClientResults);
  }, [clientSearch]);

  const selectedSvc = services.find((s) => s.id === selectedService);

  const handleSubmit = async () => {
    setSaving(true);
    let clientId = selectedClient?.id;

    if (isNewClient && newClientName && newClientPhone) {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newClientName, phone: newClientPhone }),
      });
      const newClient = await res.json();
      clientId = newClient.id;
    }

    if (!clientId || !selectedStaff || !selectedSvc) {
      setSaving(false);
      return;
    }

    const [h, m] = startTime.split(":").map(Number);
    const endMinutes = h * 60 + m + selectedSvc.duration;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const endTime = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;

    await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        staff_id: selectedStaff,
        branch_id: branchId,
        date,
        start_time: startTime,
        end_time: endTime,
        duration: selectedSvc.duration,
        services: [{ id: selectedSvc.id, price: selectedSvc.price }],
      }),
    });

    setSaving(false);
    onOpenChange(false);
    resetForm();
    onCreated();
  };

  const resetForm = () => {
    setClientSearch("");
    setSelectedClient(null);
    setSelectedStaff("");
    setSelectedService("");
    setStartTime("10:00");
    setIsNewClient(false);
    setNewClientName("");
    setNewClientPhone("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Appointment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Client Selection */}
          {!isNewClient ? (
            <div className="space-y-2">
              <Label>Client</Label>
              {selectedClient ? (
                <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <span className="font-medium">{selectedClient.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedClient(null);
                      setClientSearch("");
                    }}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Input
                    placeholder="Search by name or phone..."
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                  />
                  {clientResults.length > 0 && (
                    <div className="absolute z-50 mt-1 max-h-40 w-full overflow-y-auto rounded-lg border bg-card shadow-lg">
                      {clientResults.map((c) => (
                        <button
                          key={c.id}
                          className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-accent"
                          onClick={() => {
                            setSelectedClient({ id: c.id, name: c.name });
                            setClientSearch("");
                            setClientResults([]);
                          }}
                        >
                          <span className="font-medium">{c.name}</span>
                          <span className="text-muted-foreground">{c.phone}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <button
                className="text-sm text-gold-700 hover:underline"
                onClick={() => setIsNewClient(true)}
              >
                + Add new client
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>New Client</Label>
              <Input
                placeholder="Client name"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
              />
              <Input
                placeholder="Phone number"
                value={newClientPhone}
                onChange={(e) => setNewClientPhone(e.target.value)}
              />
              <button
                className="text-sm text-gold-700 hover:underline"
                onClick={() => setIsNewClient(false)}
              >
                Search existing client
              </button>
            </div>
          )}

          {/* Staff */}
          <div className="space-y-2">
            <Label>Staff</Label>
            <Select value={selectedStaff} onValueChange={(v) => setSelectedStaff(v ?? "")}>
              <SelectTrigger>
                <SelectValue placeholder="Select staff" />
              </SelectTrigger>
              <SelectContent>
                {staff.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} - {s.role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Service */}
          <div className="space-y-2">
            <Label>Service</Label>
            <Select value={selectedService} onValueChange={(v) => setSelectedService(v ?? "")}>
              <SelectTrigger>
                <SelectValue placeholder="Select service" />
              </SelectTrigger>
              <SelectContent>
                {services.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({s.duration}m) - {formatPaise(s.price)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Time */}
          <div className="space-y-2">
            <Label>Start Time</Label>
            <Input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>

          {selectedSvc && (
            <div className="rounded-lg bg-muted px-3 py-2 text-sm">
              <span className="text-muted-foreground">Duration:</span>{" "}
              <span className="font-medium">{selectedSvc.duration} min</span>
              <span className="mx-2 text-muted-foreground">|</span>
              <span className="text-muted-foreground">Price:</span>{" "}
              <span className="font-medium">{formatPaise(selectedSvc.price)}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={saving || (!selectedClient && !isNewClient)}
              className="bg-gold-500 text-ink hover:bg-gold-500/90"
            >
              {saving ? "Saving..." : "Book Appointment"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
