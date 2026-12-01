"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Clock,
  User,
  Phone,
  Scissors,
  CheckCircle2,
  Play,
  XCircle,
  Ban,
  IndianRupee,
  Calendar,
  StickyNote,
} from "lucide-react";
import type { Appointment } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { formatPhone } from "@/lib/format";

interface Props {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: (id: string, status: string) => void;
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  upcoming: { label: "Upcoming", color: "bg-amber-100 text-amber-800" },
  in_progress: { label: "In Progress", color: "bg-blue-100 text-blue-800" },
  completed: { label: "Completed", color: "bg-green-100 text-green-800" },
  no_show: { label: "No Show", color: "bg-red-100 text-red-800" },
  cancelled: { label: "Cancelled", color: "bg-gray-100 text-gray-700" },
};

export function AppointmentDetailDialog({
  appointment,
  open,
  onOpenChange,
  onStatusChange,
}: Props) {
  if (!appointment) return null;

  const appt = appointment;
  const statusInfo = STATUS_LABEL[appt.status] ?? STATUS_LABEL.upcoming;
  const totalPrice = appt.services.reduce((sum, s) => sum + s.price, 0);

  const handleAction = (status: string) => {
    onStatusChange(appt.id, status);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span>Appointment Details</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.color}`}
            >
              {statusInfo.label}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Client info */}
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink text-sm font-bold"
                style={{ backgroundColor: appt.staff_color }}
              >
                {appt.client_name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-semibold">{appt.client_name}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {formatPhone(appt.client_phone)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Staff & Schedule */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Stylist</span>
              </div>
              <p className="mt-1 font-semibold text-sm">{appt.staff_name}</p>
            </div>
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Date</span>
              </div>
              <p className="mt-1 font-semibold text-sm">{appt.date}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Time</span>
              </div>
              <p className="mt-1 font-semibold text-sm">
                {appt.start_time} &ndash; {appt.end_time}
              </p>
            </div>
            <div className="rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Duration</span>
              </div>
              <p className="mt-1 font-semibold text-sm">{appt.duration} min</p>
            </div>
          </div>

          {/* Services list */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2">
              Services
            </h4>
            <div className="rounded-lg border border-border divide-y divide-border/40">
              {appt.services.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="flex items-center gap-1 text-sm font-semibold text-gold-700">
                    <IndianRupee className="h-3 w-3" />
                    {formatPaise(s.price)}
                  </span>
                </div>
              ))}
              {appt.services.length > 1 && (
                <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="flex items-center gap-1 text-sm font-bold text-gold-700">
                    <IndianRupee className="h-3 w-3" />
                    {formatPaise(totalPrice)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {appt.notes && (
            <div className="rounded-lg bg-muted/50 px-4 py-3">
              <div className="flex items-center gap-1.5 mb-1">
                <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground">
                  Notes
                </span>
              </div>
              <p className="text-sm">{appt.notes}</p>
            </div>
          )}

          {/* Action buttons */}
          {appt.status !== "completed" && appt.status !== "cancelled" && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              {appt.status === "upcoming" && (
                <Button
                  size="sm"
                  onClick={() => handleAction("in_progress")}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  Start Service
                </Button>
              )}
              {(appt.status === "upcoming" ||
                appt.status === "in_progress") && (
                <Button
                  size="sm"
                  onClick={() => handleAction("completed")}
                  className="bg-green-600 text-white hover:bg-green-700"
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Complete
                </Button>
              )}
              {appt.status === "upcoming" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAction("no_show")}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                    No Show
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAction("cancelled")}
                    className="text-gray-600 border-gray-200 hover:bg-gray-50"
                  >
                    <Ban className="mr-1.5 h-3.5 w-3.5" />
                    Cancel
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
