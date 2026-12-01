"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Clock, ChevronRight } from "lucide-react";
import type { Appointment } from "@/lib/types";

interface Props {
  appointments: Appointment[];
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (appointment: Appointment) => void;
}

const STATUS_DOT: Record<string, string> = {
  upcoming: "bg-amber-400",
  checked_in: "bg-blue-500",
  in_progress: "bg-violet-500",
  completed: "bg-green-500",
  no_show: "bg-red-500",
  cancelled: "bg-gray-400",
};

export function AppointmentListDialog({
  appointments,
  title,
  open,
  onOpenChange,
  onSelect,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {title}{" "}
            <span className="text-muted-foreground font-normal">
              ({appointments.length})
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="-mx-6 max-h-[60vh] overflow-y-auto px-6">
          {appointments.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No appointments
            </p>
          ) : (
            <div className="divide-y divide-border/40">
              {appointments.map((appt) => {
                const serviceName = appt.services[0]?.name ?? "Service";
                const dot = STATUS_DOT[appt.status] ?? STATUS_DOT.upcoming;

                return (
                  <button
                    key={appt.id}
                    type="button"
                    onClick={() => onSelect(appt)}
                    className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-muted/30"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink text-sm font-bold"
                      style={{ backgroundColor: appt.staff_color }}
                    >
                      {appt.client_name[0]}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                        <p className="truncate text-sm font-semibold">
                          {appt.client_name}
                        </p>
                      </div>
                      <p className="truncate text-xs text-muted-foreground mt-0.5">
                        {serviceName}
                        {appt.services.length > 1 && (
                          <span className="ml-1 opacity-60">
                            +{appt.services.length - 1} more
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-1 text-sm font-medium">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        {appt.start_time}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {appt.staff_name}
                      </p>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
