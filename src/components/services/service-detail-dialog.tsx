"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Clock, IndianRupee, Tag } from "lucide-react";
import type { Service } from "@/lib/types";
import { formatPaise } from "@/lib/types";

interface Props {
  service: Service | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ServiceDetailDialog({ service, open, onOpenChange }: Props) {
  if (!service) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{service.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-4">
            <DetailItem
              icon={<Tag className="h-4 w-4 text-muted-foreground" />}
              label="Category"
              value={service.category_name ?? "Uncategorized"}
            />
            <DetailItem
              icon={<Clock className="h-4 w-4 text-muted-foreground" />}
              label="Duration"
              value={`${service.duration} min`}
            />
          </div>

          <div className="rounded-lg bg-muted/50 px-4 py-3">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-gold-700" />
              <span className="text-sm text-muted-foreground">Price</span>
            </div>
            <p className="mt-1 text-2xl font-bold text-gold-700">
              {formatPaise(service.price)}
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div
              className={`h-2 w-2 rounded-full ${service.is_active ? "bg-green-500" : "bg-red-500"}`}
            />
            {service.is_active ? "Active" : "Inactive"}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}
