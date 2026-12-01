"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Calendar,
  Users,
  Scissors,
  UserCog,
  CreditCard,
  Package,
  BarChart3,
  Megaphone,
  Settings,
} from "lucide-react";

const navItems = [
  { label: "Appointments", href: "/", icon: Calendar },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Services", href: "/services", icon: Scissors },
  { label: "Staff & Roster", href: "/staff", icon: UserCog },
  { label: "POS & Billing", href: "/pos", icon: CreditCard },
  { label: "Inventory", href: "/inventory", icon: Package },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Marketing", href: "/marketing", icon: Megaphone },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-[200px] flex-col bg-[#1a1a1a] text-[#e5e0d5]">
      {/* Logo */}
      <div className="flex flex-col items-center gap-1 border-b border-[#333] px-4 py-5">
        <div className="flex h-10 w-10 items-center justify-center">
          <svg viewBox="0 0 40 40" className="h-10 w-10">
            <path
              d="M20 4 C12 4 6 10 10 18 C12 22 16 24 20 28 C24 24 28 22 30 18 C34 10 28 4 20 4Z"
              fill="#c8a45c"
              opacity="0.9"
            />
            <path
              d="M20 8 C14 8 10 12 13 18 C14 20 17 22 20 25 C23 22 26 20 27 18 C30 12 26 8 20 8Z"
              fill="#1a1a1a"
            />
            <path
              d="M20 12 C16 12 14 14 16 18 C17 19 18 20 20 22 C22 20 23 19 24 18 C26 14 24 12 20 12Z"
              fill="#c8a45c"
            />
          </svg>
        </div>
        <span className="text-lg font-bold tracking-wide text-white">Luxury Salon</span>
        <span className="text-xs text-[#c8a45c]">Salon CRM</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[#c8a45c] text-[#1a1a1a]"
                      : "text-[#999] hover:bg-[#2a2a2a] hover:text-white"
                  )}
                >
                  <item.icon className="h-4.5 w-4.5" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom decorative image placeholder */}
      <div className="relative h-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a] via-[#1a1a1a]/80 to-transparent" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(135deg, #c8a45c20 25%, transparent 25%, transparent 50%, #c8a45c20 50%, #c8a45c20 75%, transparent 75%)",
            backgroundSize: "20px 20px",
          }}
        />
      </div>
    </aside>
  );
}
