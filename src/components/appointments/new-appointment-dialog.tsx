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
import { X, AlertTriangle, Check, Search } from "lucide-react";
import type { Staff, Service } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { useToast } from "@/components/providers/toast-provider";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  staff: Staff[];
  branchId: string;
  onCreated: () => void;
  prefillStaffId?: string;
  prefillTime?: string;
  prefillWalkIn?: boolean;
}

interface ValidationErrors {
  client?: string;
  staff?: string;
  services?: string;
  date?: string;
  time?: string;
}

interface ClashInfo {
  id: string;
  start_time: string;
  end_time: string;
  status: string;
}

export function NewAppointmentDialog({
  open,
  onOpenChange,
  date,
  staff,
  branchId,
  onCreated,
  prefillStaffId,
  prefillTime,
  prefillWalkIn,
}: Props) {
  const { toast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [clientResults, setClientResults] = useState<
    { id: string; name: string; phone: string }[]
  >([]);
  const [selectedClient, setSelectedClient] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [selectedStaff, setSelectedStaff] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [appointmentDate, setAppointmentDate] = useState(date);
  const [startTime, setStartTime] = useState("10:00");
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [clashResult, setClashResult] = useState<{
    key: string;
    clashes: ClashInfo[];
  } | null>(null);
  const [serviceSearch, setServiceSearch] = useState("");
  const [isWalkIn, setIsWalkIn] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/services")
      .then((r) => r.json())
      .then((data: Service[]) => {
        setServices(data);
        if (prefillStaffId) setSelectedStaff(prefillStaffId);
        if (prefillTime) {
          setStartTime(prefillTime);
        } else if (prefillWalkIn) {
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, "0");
          const mm = String(Math.floor(now.getMinutes() / 15) * 15).padStart(2, "0");
          setStartTime(`${hh}:${mm}`);
        }
        setAppointmentDate(date);
        if (prefillWalkIn) setIsWalkIn(true);
      });
  }, [open, prefillStaffId, prefillTime, prefillWalkIn, date]);

  useEffect(() => {
    const promise =
      clientSearch.length >= 2
        ? fetch(`/api/clients?q=${encodeURIComponent(clientSearch)}`).then(
            (r) => r.json(),
          )
        : Promise.resolve([] as { id: string; name: string; phone: string }[]);
    promise.then(setClientResults);
  }, [clientSearch]);

  const clashKey = `${selectedStaff}|${appointmentDate}|${startTime}|${selectedServices.length}`;
  const clashes = clashResult?.key === clashKey ? clashResult.clashes : [];
  const clashChecked = clashResult?.key === clashKey;

  const pickedServices = services.filter((s) =>
    selectedServices.includes(s.id),
  );
  const totalDuration = pickedServices.reduce((sum, s) => sum + s.duration, 0);
  const totalPrice = pickedServices.reduce((sum, s) => sum + s.price, 0);

  const computeEndTime = () => {
    if (!startTime || totalDuration === 0) return "";
    const [h, m] = startTime.split(":").map(Number);
    const endMinutes = h * 60 + m + totalDuration;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
  };

  const endTime = computeEndTime();

  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId],
    );
  };

  const validate = (): ValidationErrors => {
    const errs: ValidationErrors = {};
    if (!selectedClient && !isNewClient) errs.client = "Select or add a client";
    if (isNewClient && !newClientName.trim())
      errs.client = "Client name is required";
    if (isNewClient && !newClientPhone.trim())
      errs.client = "Client phone is required";
    if (
      isNewClient &&
      newClientPhone.trim() &&
      !/^\+?[\d\s]{10,15}$/.test(newClientPhone.trim())
    )
      errs.client = "Invalid phone number";
    if (!selectedStaff) errs.staff = "Select a staff member";
    if (selectedServices.length === 0)
      errs.services = "Select at least one service";
    if (!appointmentDate) errs.date = "Date is required";
    if (!startTime) errs.time = "Start time is required";
    return errs;
  };

  const checkClash = async (): Promise<boolean> => {
    if (!selectedStaff || !appointmentDate || !startTime || !endTime) {
      return false;
    }
    const params = new URLSearchParams({
      staff_id: selectedStaff,
      date: appointmentDate,
      start_time: startTime,
      end_time: endTime,
    });
    const res = await fetch(`/api/appointments/clash?${params}`);
    const data = (await res.json()) as { clashes: ClashInfo[] };
    setClashResult({ key: clashKey, clashes: data.clashes });
    return data.clashes.length === 0;
  };

  const handleSubmit = async (keepOpen = false) => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);

    // Clash check
    const noClash = await checkClash();
    if (!noClash) {
      setSaving(false);
      return;
    }

    let clientId = selectedClient?.id;

    try {
      if (isNewClient && newClientName && newClientPhone) {
        const res = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newClientName, phone: newClientPhone }),
        });
        if (res.status === 409) {
          const data = await res.json();
          clientId = data.existing?.id;
          if (!clientId) {
            toast("Client with this phone already exists", "error");
            setSaving(false);
            return;
          }
        } else if (!res.ok) {
          toast("Failed to create client", "error");
          setSaving(false);
          return;
        } else {
          const newClient = (await res.json()) as { id: string };
          clientId = newClient.id;
        }
      }

      if (!clientId) {
        setSaving(false);
        return;
      }

      const apptRes = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          staff_id: selectedStaff,
          branch_id: branchId,
          date: appointmentDate,
          start_time: startTime,
          end_time: endTime,
          duration: totalDuration,
          type: isWalkIn ? "walk_in" : "booked",
          services: pickedServices.map((s) => ({ id: s.id, price: s.price })),
        }),
      });

      if (apptRes.status === 409) {
        toast("Staff member has an overlapping appointment", "error");
        setSaving(false);
        return;
      }
      if (!apptRes.ok) {
        toast("Failed to create appointment", "error");
        setSaving(false);
        return;
      }

      toast("Appointment booked", "success");
      onCreated();

      if (keepOpen) {
        setSelectedServices([]);
        setServiceSearch("");
        setStartTime(endTime || startTime);
        setClashResult(null);
      } else {
        onOpenChange(false);
        resetForm();
      }
    } catch {
      toast("Network error — please try again", "error");
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setClientSearch("");
    setSelectedClient(null);
    setSelectedStaff("");
    setSelectedServices([]);
    setStartTime("10:00");
    setIsNewClient(false);
    setNewClientName("");
    setNewClientPhone("");
    setErrors({});
    setClashResult(null);
    setServiceSearch("");
    setIsWalkIn(false);
  };

  // Group services by category, filtered by search
  const searchLower = serviceSearch.toLowerCase();
  const servicesByCategory = services.reduce<
    Record<string, { category: string; items: Service[] }>
  >((acc, s) => {
    if (
      serviceSearch &&
      !s.name.toLowerCase().includes(searchLower) &&
      !(s.category_name ?? "").toLowerCase().includes(searchLower)
    )
      return acc;
    const cat = s.category_name ?? "Other";
    if (!acc[cat]) acc[cat] = { category: cat, items: [] };
    acc[cat].items.push(s);
    return acc;
  }, {});

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isWalkIn ? "Walk-in Booking" : "New Appointment"}</DialogTitle>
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
                          <span className="text-muted-foreground">
                            {c.phone}
                          </span>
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
              {errors.client && (
                <p className="text-sm text-red-600">{errors.client}</p>
              )}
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
                placeholder="+91 98765 43210"
                value={newClientPhone}
                onChange={(e) => setNewClientPhone(e.target.value)}
              />
              <button
                className="text-sm text-gold-700 hover:underline"
                onClick={() => setIsNewClient(false)}
              >
                Search existing client
              </button>
              {errors.client && (
                <p className="text-sm text-red-600">{errors.client}</p>
              )}
            </div>
          )}

          {/* Walk-in toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isWalkIn}
              onChange={(e) => setIsWalkIn(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-gold-500"
            />
            <span className="text-sm font-medium">Walk-in</span>
          </label>

          {/* Staff */}
          <div className="space-y-2">
            <Label>Staff</Label>
            <select
              value={selectedStaff}
              onChange={(e) => setSelectedStaff(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              <option value="">Select staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} &mdash; {s.role}
                </option>
              ))}
            </select>
            {errors.staff && (
              <p className="text-sm text-red-600">{errors.staff}</p>
            )}
          </div>

          {/* Services — multi-select grouped by category */}
          <div className="space-y-2">
            <Label>Services</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search services..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="max-h-48 overflow-y-auto rounded-lg border p-2 space-y-3">
              {Object.values(servicesByCategory).map((group) => (
                <div key={group.category}>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                    {group.category}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((s) => {
                      const checked = selectedServices.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleService(s.id)}
                          className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                            checked
                              ? "bg-gold-500/15 text-foreground"
                              : "hover:bg-accent text-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                                checked
                                  ? "border-gold-500 bg-gold-500"
                                  : "border-muted-foreground/40"
                              }`}
                            >
                              {checked && (
                                <Check className="h-3 w-3 text-ink" />
                              )}
                            </div>
                            <span className="font-medium">{s.name}</span>
                            <span className="text-muted-foreground">
                              ({s.duration}m)
                            </span>
                          </div>
                          <span className="text-gold-700 font-medium">
                            {formatPaise(s.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Selected service chips */}
            {pickedServices.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {pickedServices.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1 rounded-full bg-gold-500/15 px-2.5 py-0.5 text-xs font-medium text-foreground"
                  >
                    {s.name}
                    <button
                      type="button"
                      onClick={() => toggleService(s.id)}
                      className="hover:text-red-600 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {errors.services && (
              <p className="text-sm text-red-600">{errors.services}</p>
            )}
          </div>

          {/* Date & Time row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
              />
              {errors.date && (
                <p className="text-sm text-red-600">{errors.date}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Start Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              {errors.time && (
                <p className="text-sm text-red-600">{errors.time}</p>
              )}
            </div>
          </div>

          {/* Summary bar */}
          {pickedServices.length > 0 && (
            <div className="rounded-lg bg-muted px-3 py-2 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-muted-foreground">Duration:</span>{" "}
                  <span className="font-medium">{totalDuration} min</span>
                  {endTime && (
                    <>
                      <span className="mx-1.5 text-muted-foreground">
                        &middot;
                      </span>
                      <span className="text-muted-foreground">
                        {startTime} &rarr; {endTime}
                      </span>
                    </>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground">Total:</span>{" "}
                  <span className="font-semibold text-gold-700">
                    {formatPaise(totalPrice)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Clash warning */}
          {clashChecked && clashes.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium text-amber-800">
                  Time clash detected
                </p>
                {clashes.map((c) => (
                  <p key={c.id} className="text-amber-700">
                    Existing: {c.start_time} &ndash; {c.end_time} ({c.status})
                  </p>
                ))}
                <p className="mt-1 text-amber-600">
                  Change the time or staff to continue.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              onClick={() => handleSubmit(true)}
              disabled={saving}
            >
              Book &amp; Continue
            </Button>
            <Button
              onClick={() => handleSubmit(false)}
              disabled={saving}
              className="bg-gold-500 text-ink hover:bg-gold-500/90"
            >
              {saving ? "Booking..." : "Book Appointment"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
