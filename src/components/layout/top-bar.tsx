"use client";

import { useState } from "react";
import { Search, Plus, Bell, User } from "lucide-react";
import { Input } from "@/components/ui/input";

export function TopBar() {
  const [search, setSearch] = useState("");

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search client (name / mobile)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72 pl-9 bg-background"
            aria-label="Search clients"
          />
        </div>
        <button
          className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Quick action"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Notifications, 4 unread"
        >
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white"
          >
            4
          </span>
        </button>
        <button
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 text-ink transition-colors hover:bg-gold-500/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          aria-label="User menu"
        >
          <User className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
