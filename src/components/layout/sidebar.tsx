"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/providers/sidebar-provider";
import {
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
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const SOON = new Set(["/inventory", "/marketing"]);

const navItems = [
  { label: "Appointments", href: "/", icon: Calendar },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Services", href: "/services", icon: Scissors },
  { label: "Staff & Roster", href: "/staff", icon: UserCog },
  { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { label: "POS & Billing", href: "/pos", icon: CreditCard },
  { label: "Inventory", href: "/inventory", icon: Package },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Marketing", href: "/marketing", icon: Megaphone },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebar();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200",
        collapsed ? "w-[60px]" : "w-[200px]"
      )}
      aria-label="Main navigation"
    >
      {/* Logo */}
      <div className="flex flex-col items-center gap-1 border-b border-sidebar-border px-2 py-5">
        <div className="flex h-10 w-10 items-center justify-center">
          <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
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
        </div>
        {!collapsed && (
          <>
            <span className="text-lg font-bold tracking-wide text-sidebar-foreground">
              Luxury Salon
            </span>
            <span className="text-xs text-gold-700">Salon CRM</span>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-4" aria-label="Sidebar">
        <ul className="space-y-1" role="list">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const isSoon = SOON.has(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
                    collapsed && "justify-center px-0",
                    isActive
                      ? "bg-gold-500 text-sidebar"
                      : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="h-4.5 w-4.5 shrink-0" />
                  {!collapsed && item.label}
                  {!collapsed && isSoon && (
                    <span className="ml-auto rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none text-amber-400">
                      Soon
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-sidebar-border p-2">
        <button
          onClick={toggle}
          className="flex w-full items-center justify-center rounded-lg p-2 text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4.5 w-4.5" />
          ) : (
            <PanelLeftClose className="h-4.5 w-4.5" />
          )}
        </button>
      </div>
    </aside>
  );
}
