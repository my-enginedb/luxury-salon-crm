"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Search,
  Bell,
  User,
  Calendar,
  Users,
  Scissors,
  UserCog,
  ClipboardCheck,
  CreditCard,
  Package,
  BarChart3,
  Megaphone,
  Settings,
} from "lucide-react";

const SOON = new Set(["/marketing"]);

const navItems = [
  { label: "Appointments", href: "/", icon: Calendar },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Services", href: "/services", icon: Scissors },
  { label: "Staff", href: "/staff", icon: UserCog },
  { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { label: "POS", href: "/pos", icon: CreditCard },
  { label: "Inventory", href: "/inventory", icon: Package },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Marketing", href: "/marketing", icon: Megaphone },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function TopBar() {
  const [search, setSearch] = useState("");
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 flex h-12 items-center gap-1 border-b border-border bg-sidebar px-3">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mr-2 shrink-0">
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <path
            d="M20 4 C12 4 6 10 10 18 C12 22 16 24 20 28 C24 24 28 22 30 18 C34 10 28 4 20 4Z"
            className="fill-gold-500"
            opacity="0.9"
          />
          <path
            d="M20 8 C14 8 10 12 13 18 C14 20 17 22 20 25 C23 22 26 20 27 18 C30 12 26 8 20 8Z"
            className="fill-sidebar"
          />
          <path
            d="M20 12 C16 12 14 14 16 18 C17 19 18 20 20 22 C22 20 23 19 24 18 C26 14 24 12 20 12Z"
            className="fill-gold-500"
          />
        </svg>
      </Link>

      {/* Navigation */}
      <nav className="flex items-center gap-0.5 overflow-x-auto" aria-label="Main navigation">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const isSoon = SOON.has(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
                isActive
                  ? "bg-gold-500 text-sidebar"
                  : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-3.5 w-3.5 shrink-0" />
              {item.label}
              {isSoon && (
                <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[8px] font-bold uppercase leading-none text-amber-400">
                  Soon
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      {/* Search + Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search client"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-7 w-40 pl-8 text-xs bg-sidebar-accent border-sidebar-border"
            aria-label="Search clients"
          />
        </div>
        <button
          className="relative flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Notifications, 4 unread"
        >
          <Bell className="h-4 w-4 text-sidebar-foreground/60" />
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white"
          >
            4
          </span>
        </button>
        <button
          className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-500 text-ink transition-colors hover:bg-gold-500/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="User menu"
        >
          <User className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
