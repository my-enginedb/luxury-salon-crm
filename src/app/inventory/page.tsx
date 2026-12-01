"use client";

import { useEffect, useState } from "react";
import {
  Package,
  AlertTriangle,
  IndianRupee,
  Plus,
  Search,
  ArrowUpDown,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBranch } from "@/components/providers/branch-provider";
import { useToast } from "@/components/providers/toast-provider";
import type { InventoryItem } from "@/lib/types";
import { formatPaise } from "@/lib/types";

type SortKey = "name" | "quantity" | "category" | "sell_price";

export default function InventoryPage() {
  const { selectedBranch } = useBranch();
  const { toast } = useToast();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [showLowOnly, setShowLowOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [newName, setNewName] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newUnit, setNewUnit] = useState("pcs");
  const [newSku, setNewSku] = useState("");
  const [newHsn, setNewHsn] = useState("");
  const [newCost, setNewCost] = useState("");
  const [newSell, setNewSell] = useState("");
  const [newQty, setNewQty] = useState("0");
  const [newReorder, setNewReorder] = useState("5");

  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustType, setAdjustType] = useState("adjustment");
  const [adjustReason, setAdjustReason] = useState("");

  useEffect(() => {
    if (!selectedBranch) return;
    const params = new URLSearchParams({ branch: selectedBranch });
    fetch(`/api/inventory?${params}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => {
        setItems(data.items);
        setTotalValue(data.totalValue);
        setLowStockCount(data.lowStockCount);
        setCategories(data.categories);
      })
      .catch(() => toast("Failed to load inventory", "error"))
      .finally(() => setLoading(false));
  }, [selectedBranch, refreshKey, toast]);

  const handleAdd = async () => {
    const errors: Record<string, string> = {};
    if (!newName.trim()) errors.name = "Required";
    if (!selectedBranch) errors.branch = "Select a branch";
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setSaving(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          brand: newBrand || null,
          category: newCategory || null,
          unit: newUnit,
          sku: newSku || null,
          hsn_code: newHsn || null,
          cost_price: Math.round(parseFloat(newCost || "0") * 100),
          sell_price: Math.round(parseFloat(newSell || "0") * 100),
          quantity: parseInt(newQty || "0"),
          reorder_level: parseInt(newReorder || "5"),
          branch_id: selectedBranch,
        }),
      });
      if (!res.ok) throw new Error();
      toast("Product added", "success");
      setShowAdd(false);
      resetForm();
      setRefreshKey((k) => k + 1);
    } catch {
      toast("Failed to add product", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAdjust = async () => {
    if (!adjustId || !adjustQty) return;
    const qty = parseInt(adjustQty);
    if (isNaN(qty) || qty === 0) {
      toast("Enter a non-zero quantity", "error");
      return;
    }
    try {
      const res = await fetch(`/api/inventory/${adjustId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adjustment: qty,
          movement_type: adjustType,
          reason: adjustReason || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Adjustment failed", "error");
        return;
      }
      toast(`Stock ${qty > 0 ? "added" : "removed"}`, "success");
      setAdjustId(null);
      setAdjustQty("");
      setAdjustType("adjustment");
      setAdjustReason("");
      setRefreshKey((k) => k + 1);
    } catch {
      toast("Failed to adjust stock", "error");
    }
  };

  function resetForm() {
    setNewName("");
    setNewBrand("");
    setNewCategory("");
    setNewUnit("pcs");
    setNewSku("");
    setNewHsn("");
    setNewCost("");
    setNewSell("");
    setNewQty("0");
    setNewReorder("5");
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const filtered = items
    .filter((i) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !i.name.toLowerCase().includes(q) &&
          !(i.sku ?? "").toLowerCase().includes(q) &&
          !(i.category ?? "").toLowerCase().includes(q)
        )
          return false;
      }
      if (catFilter && i.category !== catFilter) return false;
      if (showLowOnly && i.quantity > i.reorder_level) return false;
      return true;
    })
    .sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortKey === "name") return dir * a.name.localeCompare(b.name);
      if (sortKey === "quantity") return dir * (a.quantity - b.quantity);
      if (sortKey === "category") return dir * (a.category ?? "").localeCompare(b.category ?? "");
      if (sortKey === "sell_price") return dir * (a.sell_price - b.sell_price);
      return 0;
    });

  const retailItems = filtered.filter((i) => i.sell_price > 0);
  const internalItems = filtered.filter((i) => i.sell_price === 0);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Inventory</h1>
        <Button
          onClick={() => setShowAdd(!showAdd)}
          className="bg-gold-500 text-ink hover:bg-gold-500/90"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Product
        </Button>
      </div>

      {/* Summary cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
          <Package className="h-8 w-8 text-gold-700" />
          <div>
            <p className="text-sm text-muted-foreground">Total Products</p>
            <p className="text-xl font-bold">{items.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
          <IndianRupee className="h-8 w-8 text-green-600" />
          <div>
            <p className="text-sm text-muted-foreground">Stock Value (cost)</p>
            <p className="text-xl font-bold">{formatPaise(totalValue)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowLowOnly(!showLowOnly)}
          className={`flex items-center gap-4 rounded-xl border p-4 text-left transition-colors ${
            showLowOnly
              ? "border-amber-500 bg-amber-50"
              : lowStockCount > 0
                ? "border-amber-300 bg-card"
                : "border-border bg-card"
          }`}
        >
          <AlertTriangle
            className={`h-8 w-8 ${lowStockCount > 0 ? "text-amber-500" : "text-muted-foreground"}`}
          />
          <div>
            <p className="text-sm text-muted-foreground">Low Stock</p>
            <p className="text-xl font-bold">{lowStockCount}</p>
          </div>
        </button>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Add product form */}
      {showAdd && (
        <div className="mb-6 rounded-xl border border-border bg-card p-5">
          <h3 className="mb-4 font-semibold">New Product</h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="col-span-2">
              <label className="mb-1 block text-sm text-muted-foreground">Name *</label>
              <Input
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setFormErrors((prev) => {
                    const next = { ...prev };
                    delete next.name;
                    return next;
                  });
                }}
                placeholder="Product name"
                className={formErrors.name ? "border-red-500" : ""}
              />
              {formErrors.name && (
                <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Brand</label>
              <Input value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder="Brand" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Hair Care">Hair Care</option>
                <option value="Skin Care">Skin Care</option>
                <option value="Hair Color">Hair Color</option>
                <option value="Styling">Styling</option>
                <option value="Consumables">Consumables</option>
                <option value="Tools & Accessories">Tools & Accessories</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">SKU</label>
              <Input value={newSku} onChange={(e) => setNewSku(e.target.value)} placeholder="SKU" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">HSN Code</label>
              <Input value={newHsn} onChange={(e) => setNewHsn(e.target.value)} placeholder="HSN" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Unit</label>
              <select
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="pcs">pcs</option>
                <option value="bottle">bottle</option>
                <option value="tube">tube</option>
                <option value="jar">jar</option>
                <option value="pack">pack</option>
                <option value="box">box</option>
                <option value="roll">roll</option>
                <option value="ml">ml</option>
                <option value="g">g</option>
                <option value="kg">kg</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Cost Price (INR)</label>
              <Input
                type="number"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                placeholder="0"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Sell Price (INR)</label>
              <Input
                type="number"
                value={newSell}
                onChange={(e) => setNewSell(e.target.value)}
                placeholder="0 for internal use"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Initial Qty</label>
              <Input
                type="number"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Reorder Level</label>
              <Input
                type="number"
                value={newReorder}
                onChange={(e) => setNewReorder(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={saving}
              className="bg-gold-500 text-ink hover:bg-gold-500/90"
            >
              {saving ? "Saving..." : "Save Product"}
            </Button>
          </div>
        </div>
      )}

      {/* Stock adjustment dialog */}
      {adjustId && (
        <div className="mb-6 rounded-xl border border-gold-500 bg-card p-5">
          <h3 className="mb-4 font-semibold">
            Adjust Stock: {items.find((i) => i.id === adjustId)?.name}
          </h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Quantity (+/-)</label>
              <Input
                type="number"
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                placeholder="+5 or -3"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Type</label>
              <select
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="purchase">Purchase / Restock</option>
                <option value="usage">Usage</option>
                <option value="damaged">Damaged / Expired</option>
                <option value="return">Return</option>
                <option value="adjustment">Other Adjustment</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-sm text-muted-foreground">Reason (optional)</label>
              <Input
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g. Monthly restock"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAdjustId(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleAdjust}
              className="bg-gold-500 text-ink hover:bg-gold-500/90"
            >
              Apply
            </Button>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && items.length === 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="border-b border-border bg-muted/50 px-5 py-3">
            <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between border-b border-border/40 px-5 py-3">
              <div className="flex items-center gap-3">
                <div className="h-5 w-32 animate-pulse rounded bg-muted" />
                <div className="h-4 w-20 animate-pulse rounded bg-muted" />
              </div>
              <div className="flex gap-6">
                <div className="h-5 w-12 animate-pulse rounded bg-muted" />
                <div className="h-5 w-16 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Retail products (sellable) */}
      {!loading && retailItems.length > 0 && (
        <div className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
          <div className="border-b border-border bg-muted/30 px-5 py-3">
            <h2 className="font-semibold">Retail Products</h2>
            <p className="text-sm text-muted-foreground">{retailItems.length} items for sale</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border bg-muted/20">
                <tr>
                  <SortHeader label="Product" sortKey="name" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">SKU</th>
                  <SortHeader label="Category" sortKey="category" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <SortHeader label="Stock" sortKey="quantity" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <SortHeader label="Sell Price" sortKey="sell_price" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <th className="px-4 py-2 text-right text-xs font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {retailItems.map((item) => (
                  <InventoryRow key={item.id} item={item} onAdjust={setAdjustId} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Internal / consumable products */}
      {!loading && internalItems.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="border-b border-border bg-muted/30 px-5 py-3">
            <h2 className="font-semibold">Internal / Consumables</h2>
            <p className="text-sm text-muted-foreground">{internalItems.length} items for salon use</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border bg-muted/20">
                <tr>
                  <SortHeader label="Product" sortKey="name" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">SKU</th>
                  <SortHeader label="Category" sortKey="category" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <SortHeader label="Stock" sortKey="quantity" current={sortKey} asc={sortAsc} onSort={handleSort} />
                  <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Cost</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {internalItems.map((item) => (
                  <InventoryRow key={item.id} item={item} onAdjust={setAdjustId} showCost />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
          <Package className="h-10 w-10 text-muted-foreground/50" />
          <p className="text-muted-foreground">No inventory items yet</p>
          <Button onClick={() => setShowAdd(true)} variant="outline" size="sm">
            Add your first product
          </Button>
        </div>
      )}
    </div>
  );
}

function SortHeader({
  label,
  sortKey,
  current,
  asc,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  current: SortKey;
  asc: boolean;
  onSort: (key: SortKey) => void;
}) {
  return (
    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        {label}
        <ArrowUpDown className={`h-3 w-3 ${current === sortKey ? "text-gold-700" : ""}`} />
        {current === sortKey && <span className="text-[10px]">{asc ? "asc" : "desc"}</span>}
      </button>
    </th>
  );
}

function InventoryRow({
  item,
  onAdjust,
  showCost,
}: {
  item: InventoryItem;
  onAdjust: (id: string) => void;
  showCost?: boolean;
}) {
  const isLow = item.quantity <= item.reorder_level;

  return (
    <tr className="border-b border-border/40 hover:bg-muted/20 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-medium">{item.name}</span>
          {isLow && (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
              LOW
            </span>
          )}
        </div>
        {item.unit !== "pcs" && (
          <span className="text-xs text-muted-foreground">per {item.unit}</span>
        )}
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{item.sku || "-"}</td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{item.category || "-"}</td>
      <td className="px-4 py-3">
        <span
          className={`text-sm font-semibold ${
            isLow ? "text-amber-600" : "text-foreground"
          }`}
        >
          {item.quantity}
        </span>
        <span className="ml-1 text-xs text-muted-foreground">/ min {item.reorder_level}</span>
      </td>
      <td className="px-4 py-3 text-sm font-medium">
        {showCost ? formatPaise(item.cost_price) : formatPaise(item.sell_price)}
      </td>
      <td className="px-4 py-3 text-right">
        <div className="inline-flex gap-1">
          <button
            type="button"
            onClick={() => onAdjust(item.id)}
            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted transition-colors"
            title="Adjust stock"
          >
            <span className="inline-flex items-center gap-0.5">
              <Plus className="h-3 w-3" />
              <Minus className="h-3 w-3" />
            </span>
          </button>
        </div>
      </td>
    </tr>
  );
}
