"use client";

import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, AlertTriangle, Search, Plus, Clock, FileText, Layers, Palette, ChevronDown, ChevronUp, Trash2, Users, Loader2 } from "lucide-react";
import type { Staff, Service } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";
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
  services?: string;
  serviceStaff?: string;
  date?: string;
  time?: string;
}

interface ClashInfo {
  id: string;
  start_time: string;
  end_time: string;
  status: string;
}

interface BusySlot {
  staff_id: string;
  start_time: string;
  end_time: string;
}

interface SelectedServiceEntry {
  service: Service;
  staffId: string;
}

interface ClientInfo {
  id: string;
  name: string;
  phone: string;
  last_visit_date: string | null;
  advance_balance: number | null;
  lifetime_spend: number | null;
  total_visits: number | null;
}

interface ClientInvoice {
  id: string;
  invoice_number: string;
  created_at: string;
  total: number;
  payment_status: string;
  items?: { description: string; total: number }[];
}

interface ColourRecord {
  id: string;
  date: string;
  brand: string;
  product_name: string;
  shade: string;
  developer: string;
  formula_notes: string;
  processing_time: number | null;
  result_notes: string;
  staff_id: string | null;
  salon_staff?: { name: string } | null;
}

interface MultiSlot {
  key: number;
  clientName: string;
  clientPhone: string;
  clientId: string;
  serviceIds: string[];
  staffId: string;
  startTime: string;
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
  const [clientResults, setClientResults] = useState<ClientInfo[]>([]);
  const [clientSearching, setClientSearching] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientInfo | null>(null);
  const [selectedServices, setSelectedServices] = useState<SelectedServiceEntry[]>([]);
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
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false);
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);
  const [staffByCategory, setStaffByCategory] = useState<Record<string, string[]>>({});
  const [note, setNote] = useState("");
  const [activeTab, setActiveTab] = useState<"details" | "colour" | "billing" | "multi">("details");
  const [clientInvoices, setClientInvoices] = useState<ClientInvoice[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [colourRecords, setColourRecords] = useState<ColourRecord[]>([]);
  const [colourLoading, setColourLoading] = useState(false);
  const [showColourForm, setShowColourForm] = useState(false);
  const [colourSaving, setColourSaving] = useState(false);
  const [multiSlots, setMultiSlots] = useState<MultiSlot[]>([]);
  const [multiSaving, setMultiSaving] = useState(false);
  const [multiSlotCounter, setMultiSlotCounter] = useState(0);
  const serviceSearchRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      resetForm();
      return;
    }
    resetForm();
    setAppointmentDate(date);
    if (prefillWalkIn) setIsWalkIn(true);
    if (prefillTime) {
      setStartTime(prefillTime);
    } else if (prefillWalkIn) {
      const now = new Date();
      const h = now.getHours();
      const m = Math.floor(now.getMinutes() / 15) * 15;
      const clamped = h < 9 ? { h: 9, m: 0 } : h >= 21 ? { h: 20, m: 0 } : { h, m };
      setStartTime(
        `${String(clamped.h).padStart(2, "0")}:${String(clamped.m).padStart(2, "0")}`,
      );
    }
    fetch("/api/services")
      .then((r) => r.json())
      .then((data: Service[]) => setServices(data));
    fetch("/api/staff/categories")
      .then((r) => r.json())
      .then((data: Record<string, string[]>) => setStaffByCategory(data))
      .catch(() => setStaffByCategory({}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefillStaffId, prefillTime, prefillWalkIn, date]);

  useEffect(() => {
    if (clientSearch.length < 2) {
      setClientResults([]);
      setClientSearching(false);
      return;
    }
    let ignore = false;
    setClientSearching(true);
    const timer = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(clientSearch)}`)
        .then((r) => r.json())
        .then((data) => {
          if (!ignore) {
            setClientResults((data.clients ?? []) as ClientInfo[]);
            setClientSearching(false);
          }
        })
        .catch(() => { if (!ignore) { setClientResults([]); setClientSearching(false); } });
    }, 250);
    return () => { ignore = true; clearTimeout(timer); };
  }, [clientSearch]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        serviceSearchRef.current &&
        !serviceSearchRef.current.contains(e.target as Node)
      ) {
        setServiceDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (activeTab !== "billing" || !selectedClient) {
      setClientInvoices([]);
      return;
    }
    setInvoicesLoading(true);
    fetch(`/api/invoices?client_id=${selectedClient.id}`)
      .then((r) => r.json())
      .then((data) => setClientInvoices((data ?? []) as ClientInvoice[]))
      .catch(() => setClientInvoices([]))
      .finally(() => setInvoicesLoading(false));
  }, [activeTab, selectedClient]);

  useEffect(() => {
    if (activeTab !== "colour" || !selectedClient) {
      setColourRecords([]);
      return;
    }
    setColourLoading(true);
    fetch(`/api/colour-history?client_id=${selectedClient.id}`)
      .then((r) => r.json())
      .then((data) => setColourRecords((data ?? []) as ColourRecord[]))
      .catch(() => setColourRecords([]))
      .finally(() => setColourLoading(false));
  }, [activeTab, selectedClient]);

  const totalDuration = selectedServices.reduce((sum, e) => sum + e.service.duration, 0);
  const totalPrice = selectedServices.reduce((sum, e) => sum + e.service.price, 0);
  const primaryStaffId = selectedServices.length > 0 ? selectedServices[0].staffId : "";

  const computeEndTime = () => {
    if (!startTime || totalDuration === 0) return "";
    const [h, m] = startTime.split(":").map(Number);
    const endMinutes = h * 60 + m + totalDuration;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
  };

  const endTime = computeEndTime();

  useEffect(() => {
    const dur = selectedServices.reduce((s, e) => s + e.service.duration, 0);
    if (!open || !appointmentDate || !startTime || dur === 0) {
      setBusySlots([]);
      return;
    }
    const [h, m] = startTime.split(":").map(Number);
    const endMin = h * 60 + m + dur;
    const et = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
    const params = new URLSearchParams({
      date: appointmentDate,
      start_time: startTime,
      end_time: et,
      ...(branchId ? { branch: branchId } : {}),
    });
    fetch(`/api/appointments/busy-staff?${params}`)
      .then((r) => r.json())
      .then((data: { busy: BusySlot[] }) => setBusySlots(data.busy ?? []))
      .catch(() => setBusySlots([]));
  }, [open, appointmentDate, startTime, selectedServices, branchId]);

  const busyStaffIds = new Set(busySlots.map((b) => b.staff_id));

  const getBusyLabel = (staffId: string): string => {
    const slots = busySlots.filter((b) => b.staff_id === staffId);
    if (slots.length === 0) return "";
    return slots.map((s) => `${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}`).join(", ");
  };

  const clashKey = `${primaryStaffId}|${appointmentDate}|${startTime}|${selectedServices.length}`;
  const clashes = clashResult?.key === clashKey ? clashResult.clashes : [];
  const clashChecked = clashResult?.key === clashKey;

  const addService = (service: Service) => {
    if (selectedServices.some((e) => e.service.id === service.id)) return;
    setSelectedServices((prev) => [
      ...prev,
      { service, staffId: prefillStaffId || "" },
    ]);
    setServiceSearch("");
    setServiceDropdownOpen(false);
    setErrors((prev) => { const { services, ...rest } = prev; return rest; });
  };

  const removeService = (serviceId: string) => {
    setSelectedServices((prev) => prev.filter((e) => e.service.id !== serviceId));
  };

  const updateServiceStaff = (serviceId: string, staffId: string) => {
    setSelectedServices((prev) =>
      prev.map((e) =>
        e.service.id === serviceId ? { ...e, staffId } : e,
      ),
    );
    setErrors((prev) => { const { serviceStaff, ...rest } = prev; return rest; });
  };

  const searchLower = serviceSearch.toLowerCase();
  const filteredServices = serviceSearch.length >= 1
    ? services.filter(
        (s) =>
          !selectedServices.some((e) => e.service.id === s.id) &&
          (s.name.toLowerCase().includes(searchLower) ||
            (s.category_name ?? "").toLowerCase().includes(searchLower)),
      )
    : [];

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
    if (selectedServices.length === 0)
      errs.services = "Add at least one service";
    if (selectedServices.some((e) => !e.staffId))
      errs.serviceStaff = "Assign staff to each service";
    if (!appointmentDate) errs.date = "Date is required";
    if (!startTime) errs.time = "Start time is required";
    if (startTime) {
      const [sh, sm] = startTime.split(":").map(Number);
      if (sh < 9) errs.time = "Appointment starts before business hours (9 AM)";
      if (sh > 21 || (sh === 21 && sm > 0)) errs.time = "Appointment starts after business hours (9 PM)";
    }
    if (endTime) {
      const [eh, em] = endTime.split(":").map(Number);
      if (eh > 21 || (eh === 21 && em > 0)) errs.time = "Appointment ends past business hours (9 PM)";
    }
    return errs;
  };

  const checkClash = async (): Promise<boolean> => {
    if (!primaryStaffId || !appointmentDate || !startTime || !endTime) {
      return false;
    }
    const params = new URLSearchParams({
      staff_id: primaryStaffId,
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
          staff_id: primaryStaffId,
          branch_id: branchId,
          date: appointmentDate,
          start_time: startTime,
          end_time: endTime,
          duration: totalDuration,
          type: isWalkIn ? "walk_in" : "booked",
          note: note || undefined,
          services: selectedServices.map((e, idx) => {
            const [sh, sm] = startTime.split(":").map(Number);
            const priorDur = selectedServices.slice(0, idx).reduce((s, x) => s + x.service.duration, 0);
            const lineStartMin = sh * 60 + sm + priorDur;
            const lineEndMin = lineStartMin + e.service.duration;
            const fmt = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
            return {
              id: e.service.id,
              price: e.service.price,
              staff_id: e.staffId,
              start_time: fmt(lineStartMin),
              end_time: fmt(lineEndMin),
              duration: e.service.duration,
            };
          }),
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
        setNote("");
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
    setClientResults([]);
    setClientSearching(false);
    setSelectedClient(null);
    setSelectedServices([]);
    setStartTime("10:00");
    setIsNewClient(false);
    setNewClientName("");
    setNewClientPhone("");
    setSaving(false);
    setErrors({});
    setClashResult(null);
    setServiceSearch("");
    setIsWalkIn(false);
    setServiceDropdownOpen(false);
    setBusySlots([]);
    setStaffByCategory({});
    setNote("");
    setActiveTab("details");
    setClientInvoices([]);
    setInvoicesLoading(false);
    setColourRecords([]);
    setColourLoading(false);
    setShowColourForm(false);
    setColourSaving(false);
    setMultiSlots([]);
    setMultiSaving(false);
    setMultiSlotCounter(0);
  };

  const formatTime12 = (t: string) => {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
  };

  const addMultiSlot = () => {
    const nextKey = multiSlotCounter + 1;
    setMultiSlotCounter(nextKey);
    setMultiSlots((prev) => [
      ...prev,
      {
        key: nextKey,
        clientName: selectedClient?.name || "",
        clientPhone: selectedClient?.phone || "",
        clientId: selectedClient?.id || "",
        serviceIds: [],
        staffId: prefillStaffId || "",
        startTime: startTime || "10:00",
      },
    ]);
  };

  const updateMultiSlot = (key: number, patch: Partial<MultiSlot>) => {
    setMultiSlots((prev) =>
      prev.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    );
  };

  const removeMultiSlot = (key: number) => {
    setMultiSlots((prev) => prev.filter((s) => s.key !== key));
  };

  const handleMultiBook = async () => {
    if (multiSlots.length === 0) return;
    const invalid = multiSlots.some(
      (s) => !s.clientId || s.serviceIds.length === 0 || !s.staffId || !s.startTime,
    );
    if (invalid) {
      toast("Fill in all fields for each slot", "error");
      return;
    }

    setMultiSaving(true);
    let booked = 0;
    try {
      for (const slot of multiSlots) {
        const slotServices = slot.serviceIds
          .map((sid) => services.find((s) => s.id === sid))
          .filter(Boolean) as Service[];
        const dur = slotServices.reduce((sum, s) => sum + s.duration, 0);
        const [h, m] = slot.startTime.split(":").map(Number);
        const endMin = h * 60 + m + dur;
        const eTime = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;

        const res = await fetch("/api/appointments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: slot.clientId,
            staff_id: slot.staffId,
            branch_id: branchId,
            date: appointmentDate,
            start_time: slot.startTime,
            end_time: eTime,
            duration: dur,
            type: "booked",
            services: slotServices.map((s) => ({
              id: s.id,
              price: s.price,
              staff_id: slot.staffId,
            })),
          }),
        });
        if (res.ok) booked++;
      }
      toast(`${booked} of ${multiSlots.length} appointments booked`, booked === multiSlots.length ? "success" : "error");
      if (booked > 0) onCreated();
      if (booked === multiSlots.length) {
        onOpenChange(false);
        resetForm();
      }
    } catch {
      toast("Network error booking appointments", "error");
    } finally {
      setMultiSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-5 pb-0">
          <DialogTitle className="text-lg">{isWalkIn ? "Walk-in Booking" : "Create Appointment"}</DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex border-b border-border/60 px-4 sm:px-6 gap-0.5 sm:gap-1 overflow-x-auto scrollbar-hide">
          {([
            { key: "details" as const, label: "Details", fullLabel: "Appointment Details", icon: null },
            { key: "colour" as const, label: "Colour", fullLabel: "Colour History", icon: Palette },
            { key: "billing" as const, label: "Billing", fullLabel: "Billing History", icon: FileText },
            { key: "multi" as const, label: "Multi", fullLabel: "Multi Appointments", icon: Layers },
          ]).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors -mb-[1px] whitespace-nowrap shrink-0 ${
                activeTab === tab.key
                  ? "border-gold-500 text-gold-700"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              }`}
            >
              {tab.icon && <tab.icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
              <span className="sm:hidden">{tab.label}</span>
              <span className="hidden sm:inline">{tab.fullLabel}</span>
            </button>
          ))}
        </div>

        {activeTab === "details" ? (
        <div className="px-4 sm:px-6 pb-5 space-y-4 sm:space-y-5">

          {/* Client Section */}
          <div className="space-y-3">
            {!isNewClient ? (
              <>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    placeholder="Search customer by name or mobile..."
                    value={clientSearch}
                    onChange={(e) => { setClientSearch(e.target.value); setErrors((prev) => { const { client, ...rest } = prev; return rest; }); }}
                    className="pl-9"
                    autoFocus
                  />
                  {clientSearch.length >= 2 && (
                    <div className="absolute z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border bg-card shadow-lg">
                      {clientSearching ? (
                        <div className="px-3 py-2 text-sm text-muted-foreground">Searching...</div>
                      ) : clientResults.length > 0 ? (
                        clientResults.map((c) => (
                          <button
                            key={c.id}
                            className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-accent"
                            onClick={() => {
                              setSelectedClient(c);
                              setClientSearch("");
                              setClientResults([]);
                              setErrors((prev) => { const { client, ...rest } = prev; return rest; });
                            }}
                          >
                            <span className="font-medium">{c.name}</span>
                            <span className="text-muted-foreground">{formatPhone(c.phone)}</span>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                          No clients found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <button
                    className="text-sm text-gold-700 hover:underline font-medium"
                    onClick={() => { setIsNewClient(true); setErrors((prev) => { const { client, ...rest } = prev; return rest; }); }}
                  >
                    + Add New Customer
                  </button>
                  <label className="flex items-center gap-2 cursor-pointer ml-auto">
                    <input
                      type="checkbox"
                      checked={isWalkIn}
                      onChange={(e) => setIsWalkIn(e.target.checked)}
                      className="h-4 w-4 rounded border-input accent-gold-500"
                    />
                    <span className="text-sm font-medium">Walk-in</span>
                  </label>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Label className="text-sm font-semibold">New Customer</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Customer name"
                    value={newClientName}
                    onChange={(e) => { setNewClientName(e.target.value); setErrors((prev) => { const { client, ...rest } = prev; return rest; }); }}
                    autoFocus
                  />
                  <Input
                    placeholder="Mobile number"
                    value={newClientPhone}
                    onChange={(e) => { setNewClientPhone(e.target.value); setErrors((prev) => { const { client, ...rest } = prev; return rest; }); }}
                  />
                </div>
                <button
                  className="text-sm text-gold-700 hover:underline"
                  onClick={() => { setIsNewClient(false); setErrors((prev) => { const { client, ...rest } = prev; return rest; }); }}
                >
                  Search existing customer
                </button>
              </div>
            )}
            {errors.client && (
              <p className="text-sm text-red-600">{errors.client}</p>
            )}
          </div>

          {/* Client Info Card — shown after selecting an existing client */}
          {selectedClient && !isNewClient && (
            <div className="rounded-lg border bg-muted/40 px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-sm">{selectedClient.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => { setSelectedClient(null); setClientSearch(""); }}
                >
                  Change
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Mobile</span>
                  <p className="font-medium">{formatPhone(selectedClient.phone)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Last Visit</span>
                  <p className="font-medium">{selectedClient.last_visit_date || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Balance</span>
                  <p className="font-medium">{selectedClient.lifetime_spend != null ? formatPaise(selectedClient.lifetime_spend) : "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Advance</span>
                  <p className="font-medium">{selectedClient.advance_balance != null ? formatPaise(selectedClient.advance_balance) : "0.00"}</p>
                </div>
              </div>
            </div>
          )}

          {/* Services Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Services</Label>
            </div>

            {/* Service search with dropdown */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                ref={serviceSearchRef}
                placeholder="Search services..."
                value={serviceSearch}
                onChange={(e) => {
                  setServiceSearch(e.target.value);
                  setServiceDropdownOpen(e.target.value.length >= 1);
                }}
                onFocus={() => {
                  if (serviceSearch.length >= 1) setServiceDropdownOpen(true);
                }}
                className="pl-8"
              />
              {serviceDropdownOpen && filteredServices.length > 0 && (
                <div
                  ref={dropdownRef}
                  className="absolute z-50 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border bg-card shadow-lg"
                >
                  {filteredServices.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-accent transition-colors"
                      onClick={() => addService(s)}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-muted-foreground">({s.duration}m)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gold-700 font-medium">{formatPaise(s.price)}</span>
                        <span className="flex items-center gap-0.5 text-xs text-gold-700 font-medium">
                          <Plus className="h-3 w-3" /> Add
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {serviceDropdownOpen && serviceSearch.length >= 1 && filteredServices.length === 0 && (
                <div
                  ref={dropdownRef}
                  className="absolute z-50 mt-1 w-full rounded-lg border bg-card px-3 py-3 text-sm text-muted-foreground shadow-lg"
                >
                  No matching services found
                </div>
              )}
            </div>

            {/* Services Table */}
            {selectedServices.length > 0 && (
              <div className="rounded-lg border overflow-x-auto">
                <table className="w-full text-sm min-w-[500px]">
                  <thead>
                    <tr className="bg-muted/50 text-left">
                      <th className="px-3 py-2 font-semibold">Service</th>
                      <th className="px-3 py-2 font-semibold text-right w-24">Rate</th>
                      <th className="px-3 py-2 font-semibold w-44">Beautician</th>
                      <th className="px-3 py-2 font-semibold text-center w-20">Time</th>
                      <th className="px-3 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedServices.map((entry) => {
                      const allowed = staffByCategory[entry.service.category_id];
                      const filtered = allowed?.length
                        ? staff.filter((s) => allowed.includes(s.id))
                        : staff;
                      return (
                        <tr key={entry.service.id} className="border-t border-border/50">
                          <td className="px-3 py-2 font-medium">{entry.service.name}</td>
                          <td className="px-3 py-2 text-right text-gold-700 font-medium">{formatPaise(entry.service.price)}</td>
                          <td className="px-3 py-2">
                            <select
                              value={entry.staffId}
                              onChange={(e) => updateServiceStaff(entry.service.id, e.target.value)}
                              className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                            >
                              <option value="">Select staff</option>
                              {filtered.map((s) => {
                                const busy = busyStaffIds.has(s.id);
                                return (
                                  <option key={s.id} value={s.id}>
                                    {s.name}{busy ? ` (Busy ${getBusyLabel(s.id)})` : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </td>
                          <td className="px-3 py-2 text-center text-muted-foreground">{entry.service.duration}m</td>
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeService(entry.service.id)}
                              className="rounded-full p-1 hover:bg-red-100 hover:text-red-600 transition-colors text-muted-foreground"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {errors.services && (
              <p className="text-sm text-red-600">{errors.services}</p>
            )}
            {errors.serviceStaff && (
              <p className="text-sm text-red-600">{errors.serviceStaff}</p>
            )}
          </div>

          {/* Note */}
          <div className="space-y-1">
            <Label className="text-sm font-semibold">Note</Label>
            <Input
              placeholder="Add a note for this appointment..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Date, Start Time, End Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-sm font-semibold">Date</Label>
              <Input
                type="date"
                value={appointmentDate}
                onChange={(e) => { setAppointmentDate(e.target.value); setErrors((prev) => { const { date, ...rest } = prev; return rest; }); }}
              />
              {errors.date && (
                <p className="text-sm text-red-600">{errors.date}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-sm font-semibold">Start Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => { setStartTime(e.target.value); setErrors((prev) => { const { time, ...rest } = prev; return rest; }); }}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-sm font-semibold">End Time</Label>
              <Input
                type="time"
                value={endTime}
                readOnly
                className="bg-muted/50"
              />
              {errors.time && (
                <p className="text-sm text-red-600">{errors.time}</p>
              )}
            </div>
          </div>

          {/* Summary bar */}
          {selectedServices.length > 0 && (
            <div className="rounded-lg bg-muted px-3 sm:px-4 py-2.5 text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 sm:gap-0">
              <div className="flex items-center gap-4">
                <span>
                  <span className="text-muted-foreground">Duration:</span>{" "}
                  <span className="font-medium">{totalDuration} min</span>
                </span>
                {endTime && (
                  <span className="text-muted-foreground">
                    {formatTime12(startTime)} &rarr; {formatTime12(endTime)}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted-foreground">Total:</span>{" "}
                <span className="font-semibold text-gold-700">{formatPaise(totalPrice)}</span>
              </div>
            </div>
          )}

          {/* Clash warning */}
          {clashChecked && clashes.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium text-amber-800">Time clash detected</p>
                {clashes.map((c) => (
                  <p key={c.id} className="text-amber-700">
                    Existing: {c.start_time} &ndash; {c.end_time} ({c.status})
                  </p>
                ))}
                <p className="mt-1 text-amber-600">Change the time or staff to continue.</p>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1 border-t border-border/50">
            <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false); }}>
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
        ) : activeTab === "billing" ? (
        <div className="px-4 sm:px-6 pb-5 pt-2 min-h-[300px]">
          {!selectedClient && !isNewClient ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">Select a client first to view their billing history.</p>
            </div>
          ) : isNewClient ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">New clients have no billing history yet.</p>
            </div>
          ) : invoicesLoading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Loading invoices...</p>
            </div>
          ) : clientInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No invoices found for {selectedClient?.name}.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">{selectedClient?.name} &mdash; {clientInvoices.length} invoice{clientInvoices.length !== 1 ? "s" : ""}</h3>
              </div>
              <div className="rounded-lg border overflow-x-auto">
                <table className="w-full text-sm min-w-[480px]">
                  <thead>
                    <tr className="bg-muted/50 text-left">
                      <th className="px-3 py-2 font-semibold">Invoice #</th>
                      <th className="px-3 py-2 font-semibold">Date</th>
                      <th className="px-3 py-2 font-semibold">Services</th>
                      <th className="px-3 py-2 font-semibold text-right">Total</th>
                      <th className="px-3 py-2 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientInvoices.map((inv) => (
                      <tr key={inv.id} className="border-t border-border/50">
                        <td className="px-3 py-2 font-medium">{inv.invoice_number}</td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {new Date(inv.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground truncate max-w-[200px]">
                          {inv.items?.map((i) => i.description).join(", ") || "—"}
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-gold-700">{formatPaise(inv.total)}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            inv.payment_status === "paid"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}>
                            {inv.payment_status === "paid" ? "Paid" : "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        ) : activeTab === "colour" ? (
        <div className="px-4 sm:px-6 pb-5 pt-2 min-h-[300px]">
          {!selectedClient && !isNewClient ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <Palette className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">Select a client first to view their colour history.</p>
            </div>
          ) : isNewClient ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <Palette className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">New clients have no colour history yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Save the appointment first, then add colour records.</p>
            </div>
          ) : colourLoading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Loading colour history...</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">
                  {selectedClient?.name} &mdash; {colourRecords.length} record{colourRecords.length !== 1 ? "s" : ""}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowColourForm(!showColourForm)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gold-700 hover:underline"
                >
                  <Plus className="h-3 w-3" />
                  Add Record
                </button>
              </div>

              {showColourForm && (
                <ColourForm
                  clientId={selectedClient!.id}
                  branchId={branchId}
                  staff={staff}
                  saving={colourSaving}
                  onSave={async (record) => {
                    setColourSaving(true);
                    try {
                      const res = await fetch("/api/colour-history", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(record),
                      });
                      if (res.ok) {
                        const saved = await res.json();
                        setColourRecords([saved, ...colourRecords]);
                        setShowColourForm(false);
                      }
                    } finally {
                      setColourSaving(false);
                    }
                  }}
                  onCancel={() => setShowColourForm(false)}
                />
              )}

              {colourRecords.length === 0 && !showColourForm ? (
                <div className="flex flex-col items-center justify-center text-center py-8">
                  <div className="rounded-full bg-muted p-4 mb-4">
                    <Palette className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No colour records yet for {selectedClient?.name}.</p>
                  <p className="text-xs text-muted-foreground mt-1">Click &ldquo;Add Record&rdquo; above to add one.</p>
                </div>
              ) : (
                <div className="space-y-3 mt-3">
                  {colourRecords.map((rec) => (
                    <ColourCard key={rec.id} record={rec} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        ) : (
        <div className="px-4 sm:px-6 pb-5 pt-2 min-h-[300px]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold">Group / Family Booking</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Date: {new Date(appointmentDate + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-1 text-xs"
              onClick={addMultiSlot}
            >
              <Plus className="h-3 w-3" /> Add Slot
            </Button>
          </div>

          {multiSlots.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">
                Add appointment slots for a group visit. Each slot can have a different client, service, and stylist.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 gap-1"
                onClick={addMultiSlot}
              >
                <Plus className="h-3.5 w-3.5" /> Add First Slot
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {multiSlots.map((slot, idx) => (
                  <MultiSlotCard
                    key={slot.key}
                    slot={slot}
                    index={idx}
                    services={services}
                    staff={staff}
                    onUpdate={(patch) => updateMultiSlot(slot.key, patch)}
                    onRemove={() => removeMultiSlot(slot.key)}
                    branchId={branchId}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/50">
                <p className="text-xs text-muted-foreground">
                  {multiSlots.length} slot{multiSlots.length !== 1 ? "s" : ""} &middot;{" "}
                  {multiSlots.reduce((sum, s) => {
                    const svcDur = s.serviceIds.reduce((d, sid) => {
                      const svc = services.find((sv) => sv.id === sid);
                      return d + (svc?.duration || 0);
                    }, 0);
                    return sum + svcDur;
                  }, 0)} min total
                </p>
                <Button
                  onClick={handleMultiBook}
                  disabled={multiSaving || multiSlots.length === 0}
                  className="bg-gold-500 hover:bg-gold-600 text-white gap-1"
                  size="sm"
                >
                  {multiSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                  {multiSaving ? "Booking..." : `Book All (${multiSlots.length})`}
                </Button>
              </div>
            </>
          )}
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ColourCard({ record }: { record: ColourRecord }) {
  const [expanded, setExpanded] = useState(false);
  const stylistName = record.salon_staff?.name;

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-3 py-2.5 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm truncate">{record.shade || "No shade"}</span>
              {record.brand && (
                <span className="shrink-0 rounded-full bg-gold-500/10 px-2 py-0.5 text-[10px] font-medium text-gold-700">
                  {record.brand}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
              <span>{new Date(record.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
              {stylistName && <><span>&middot;</span><span>{stylistName}</span></>}
              {record.developer && <><span>&middot;</span><span>{record.developer}</span></>}
            </div>
          </div>
          {expanded ? <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
        </div>
      </button>
      {expanded && (
        <div className="border-t border-border/50 px-3 py-2.5 space-y-1.5 bg-muted/20 text-sm">
          {record.product_name && (
            <div className="flex gap-2"><span className="text-muted-foreground shrink-0 w-24">Product</span><span>{record.product_name}</span></div>
          )}
          {record.developer && (
            <div className="flex gap-2"><span className="text-muted-foreground shrink-0 w-24">Developer</span><span>{record.developer}</span></div>
          )}
          {record.formula_notes && (
            <div className="flex gap-2"><span className="text-muted-foreground shrink-0 w-24">Formula</span><span className="whitespace-pre-wrap">{record.formula_notes}</span></div>
          )}
          {record.processing_time && (
            <div className="flex gap-2"><span className="text-muted-foreground shrink-0 w-24">Processing</span><span>{record.processing_time} min</span></div>
          )}
          {record.result_notes && (
            <div className="flex gap-2"><span className="text-muted-foreground shrink-0 w-24">Result</span><span className="whitespace-pre-wrap">{record.result_notes}</span></div>
          )}
        </div>
      )}
    </div>
  );
}

function ColourForm({
  clientId,
  branchId,
  staff,
  saving,
  onSave,
  onCancel,
}: {
  clientId: string;
  branchId: string;
  staff: Staff[];
  saving: boolean;
  onSave: (record: Record<string, string | number | undefined>) => void;
  onCancel: () => void;
}) {
  const [brand, setBrand] = useState("");
  const [productName, setProductName] = useState("");
  const [shade, setShade] = useState("");
  const [developer, setDeveloper] = useState("");
  const [formulaNotes, setFormulaNotes] = useState("");
  const [processingTime, setProcessingTime] = useState("");
  const [resultNotes, setResultNotes] = useState("");
  const [staffId, setStaffId] = useState(staff[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  return (
    <div className="rounded-lg border border-gold-500 ring-1 ring-gold-500/40 p-3 space-y-3 mb-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5 text-gold-700" />
          New Colour Record
        </span>
        <button type="button" onClick={onCancel} className="rounded-full p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
          <X className="h-3 w-3" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted-foreground">Brand *</label>
          <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. L'Oréal, Schwarzkopf" className="h-8 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Shade *</label>
          <Input value={shade} onChange={(e) => setShade(e.target.value)} placeholder="e.g. 6.1 Dark Ash Blonde" className="h-8 text-sm" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted-foreground">Product Line</label>
          <Input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Majirel, Igora Royal" className="h-8 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Developer</label>
          <Input value={developer} onChange={(e) => setDeveloper(e.target.value)} placeholder="e.g. 20 vol, 30 vol" className="h-8 text-sm" />
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground">Formula / Mixing Notes</label>
        <textarea
          value={formulaNotes}
          onChange={(e) => setFormulaNotes(e.target.value)}
          placeholder="e.g. 1:1 ratio, 60g colour + 90ml developer"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[60px] resize-y"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="text-xs text-muted-foreground">Processing (min)</label>
          <Input type="number" value={processingTime} onChange={(e) => setProcessingTime(e.target.value)} placeholder="35" className="h-8 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Stylist</label>
          <select
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="">—</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Date</label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 text-sm" />
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground">Result Notes</label>
        <textarea
          value={resultNotes}
          onChange={(e) => setResultNotes(e.target.value)}
          placeholder="How did it turn out? Any adjustments for next time?"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[50px] resize-y"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button
          size="sm"
          disabled={!brand || !shade || saving}
          onClick={() => onSave({
            client_id: clientId,
            branch_id: branchId,
            staff_id: staffId || undefined,
            date,
            brand,
            product_name: productName,
            shade,
            developer,
            formula_notes: formulaNotes,
            processing_time: processingTime ? parseInt(processingTime) : undefined,
            result_notes: resultNotes,
          })}
          className="bg-gold-500 text-ink hover:bg-gold-500/90"
        >
          {saving ? "Saving..." : "Save Record"}
        </Button>
      </div>
    </div>
  );
}

function MultiSlotCard({
  slot,
  index,
  services,
  staff,
  onUpdate,
  onRemove,
  branchId,
}: {
  slot: MultiSlot;
  index: number;
  services: Service[];
  staff: Staff[];
  onUpdate: (patch: Partial<MultiSlot>) => void;
  onRemove: () => void;
  branchId: string;
}) {
  const [clientSearch, setClientSearch] = useState("");
  const [clientResults, setClientResults] = useState<ClientInfo[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (clientSearch.length < 2) { setClientResults([]); return; }
    let ignore = false;
    setSearching(true);
    const timer = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(clientSearch)}`)
        .then((r) => r.json())
        .then((data) => { if (!ignore) setClientResults((data.clients ?? []) as ClientInfo[]); })
        .catch(() => { if (!ignore) setClientResults([]); })
        .finally(() => { if (!ignore) setSearching(false); });
    }, 250);
    return () => { ignore = true; clearTimeout(timer); };
  }, [clientSearch]);

  const selectedServices = slot.serviceIds
    .map((sid) => services.find((s) => s.id === sid))
    .filter(Boolean) as Service[];
  const totalDur = selectedServices.reduce((sum, s) => sum + s.duration, 0);
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="rounded-lg border border-border p-3 space-y-2.5 bg-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">Slot {index + 1}</span>
        <button type="button" onClick={onRemove} className="text-muted-foreground hover:text-destructive transition-colors">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Client */}
      {slot.clientId ? (
        <div className="flex items-center justify-between bg-muted/40 rounded-md px-2.5 py-1.5">
          <div className="min-w-0">
            <span className="text-sm font-medium truncate block">{slot.clientName}</span>
            <span className="text-xs text-muted-foreground">{slot.clientPhone}</span>
          </div>
          <button type="button" onClick={() => { onUpdate({ clientId: "", clientName: "", clientPhone: "" }); setClientSearch(""); }} className="text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            placeholder="Search client..."
            value={clientSearch}
            onChange={(e) => setClientSearch(e.target.value)}
            className="w-full rounded-md border border-input bg-background pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gold-500"
          />
          {clientSearch.length >= 2 && (
            <div className="absolute z-50 mt-1 max-h-36 w-full overflow-y-auto rounded-lg border bg-card shadow-lg">
              {searching ? (
                <div className="px-3 py-2 text-xs text-muted-foreground">Searching...</div>
              ) : clientResults.length > 0 ? (
                clientResults.map((c) => (
                  <button
                    key={c.id}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-sm hover:bg-accent"
                    onClick={() => {
                      onUpdate({ clientId: c.id, clientName: c.name, clientPhone: c.phone });
                      setClientSearch("");
                      setClientResults([]);
                    }}
                  >
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.phone}</span>
                  </button>
                ))
              ) : (
                <div className="px-3 py-2 text-xs text-muted-foreground">No clients found</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Service + Staff + Time row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <select
            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gold-500"
            value=""
            onChange={(e) => {
              if (e.target.value && !slot.serviceIds.includes(e.target.value)) {
                onUpdate({ serviceIds: [...slot.serviceIds, e.target.value] });
              }
            }}
          >
            <option value="">+ Add service</option>
            {services
              .filter((s) => !slot.serviceIds.includes(s.id))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.duration}m)
                </option>
              ))}
          </select>
        </div>

        <div>
          <select
            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gold-500"
            value={slot.staffId}
            onChange={(e) => onUpdate({ staffId: e.target.value })}
          >
            <option value="">Select stylist</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div>
          <input
            type="time"
            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gold-500"
            value={slot.startTime}
            onChange={(e) => onUpdate({ startTime: e.target.value })}
            min="09:00"
            max="21:00"
          />
        </div>
      </div>

      {/* Selected services chips */}
      {selectedServices.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedServices.map((svc) => (
            <span
              key={svc.id}
              className="inline-flex items-center gap-1 rounded-full bg-gold-500/10 px-2 py-0.5 text-xs font-medium text-gold-700"
            >
              {svc.name}
              <button
                type="button"
                onClick={() => onUpdate({ serviceIds: slot.serviceIds.filter((id) => id !== svc.id) })}
                className="hover:text-destructive"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
          <span className="text-xs text-muted-foreground self-center ml-1">
            {totalDur}m &middot; {formatPaise(totalPrice)}
          </span>
        </div>
      )}
    </div>
  );
}
