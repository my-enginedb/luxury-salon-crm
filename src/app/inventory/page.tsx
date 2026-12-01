"use client";

import { Package, AlertTriangle, TrendingDown, Construction } from "lucide-react";

export default function InventoryPage() {
  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-2xl font-bold">Inventory</h1>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
          Coming Soon
        </span>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <Package className="h-8 w-8 text-gold-700" />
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
      <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
        <Construction className="h-10 w-10 text-muted-foreground/50" />
        <p className="text-muted-foreground">Inventory management is under development</p>
      </div>
    </div>
  );
}
