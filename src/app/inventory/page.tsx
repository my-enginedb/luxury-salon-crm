"use client";

import { Package, AlertTriangle, TrendingDown } from "lucide-react";

export default function InventoryPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Inventory</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <Package className="h-8 w-8 text-[#c8a45c]" />
          <div>
            <h3 className="font-semibold">Stock Levels</h3>
            <p className="mt-1 text-sm text-muted-foreground">Track product inventory across branches</p>
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <AlertTriangle className="h-8 w-8 text-amber-500" />
          <div>
            <h3 className="font-semibold">Low Stock Alerts</h3>
            <p className="mt-1 text-sm text-muted-foreground">Automatic reorder notifications</p>
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <TrendingDown className="h-8 w-8 text-red-500" />
          <div>
            <h3 className="font-semibold">Usage Tracking</h3>
            <p className="mt-1 text-sm text-muted-foreground">Products used per service</p>
          </div>
        </div>
      </div>
      <div className="mt-8 rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
        <p className="text-muted-foreground">Inventory management — coming next</p>
      </div>
    </div>
  );
}
