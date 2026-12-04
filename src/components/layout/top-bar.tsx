"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Search,
  Bell,
  User,
  LogOut,
  Calendar,
  Users,
  Scissors,
  UserCog,
  ClipboardCheck,
  CreditCard,
  BarChart3,
  Package,
  Settings,
  ChevronDown,
  Wallet,
  Receipt,
  BookOpen,
  FileText,
  DollarSign,
  Landmark,
  PieChart,
  Award,
  CalendarClock,
  TrendingUp,
  Plus,
  UserPlus,
  Megaphone,
} from "lucide-react";
import {
  useWindowManager,
  type ModuleId,
} from "@/components/workspace/window-manager-provider";
import { DigitalClock } from "@/components/layout/digital-clock";
import { usePreference, PREF, type ClockFormat } from "@/lib/preferences";

const NAV_BTN =
  "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500";
const NAV_ACTIVE = "bg-gold-500 text-sidebar";
const NAV_IDLE =
  "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground";

interface DropdownItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const teamItems: DropdownItem[] = [
  { id: "staff", label: "Staff Management", icon: UserCog },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
  { id: "roster", label: "Staff Roster", icon: CalendarClock },
  { id: "performance", label: "Performance", icon: TrendingUp },
  { id: "commission", label: "Commission & Incentives", icon: Award },
];

const accountingItems: DropdownItem[] = [
  { id: "reports", label: "Financial Dashboard", icon: PieChart },
  { id: "expenses", label: "Expenses", icon: Receipt },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "ledgers", label: "Ledgers", icon: BookOpen },
  { id: "gst-tax", label: "GST & Tax Reports", icon: FileText },
];

function NavDropdown({
  label,
  icon: Icon,
  items,
  hasWindow,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: DropdownItem[];
  hasWindow: boolean;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { openWindow } = useWindowManager();
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        btnRef.current?.contains(e.target as Node) ||
        menuRef.current?.contains(e.target as Node)
      )
        return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const toggle = useCallback(() => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left });
    }
    setOpen((v) => !v);
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={toggle}
        className={cn(NAV_BTN, hasWindow ? NAV_ACTIVE : NAV_IDLE)}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {label}
        <ChevronDown
          className={cn(
            "h-3 w-3 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <div
          ref={menuRef}
          className="fixed w-56 rounded-lg border border-border bg-popover py-1 shadow-xl"
          style={{ top: pos.top, left: pos.left, zIndex: 20000 }}
        >
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                openWindow(item.id, item.label, item.id);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-popover-foreground hover:bg-muted transition-colors"
            >
              <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function TopBar() {
  const [search, setSearch] = useState("");
  const pathname = usePathname();
  const { openWindow, windows } = useWindowManager();
  const [clockFormat] = usePreference<ClockFormat>(PREF.CLOCK_FORMAT, "standard");

  const hasTeamWindow = windows.some((w) =>
    (["staff", "attendance", "roster", "performance", "commission"] as ModuleId[]).includes(w.id)
  );
  const hasAccountingWindow = windows.some((w) =>
    (["reports", "expenses", "inventory", "ledgers", "gst-tax"] as ModuleId[]).includes(w.id)
  );

  const navButton = useCallback(
    (id: ModuleId, label: string, Icon: React.ComponentType<{ className?: string }>) => {
      const isOpen = windows.some((w) => w.id === id);
      return (
        <button
          key={id}
          onClick={() => openWindow(id, label, id)}
          className={cn(NAV_BTN, isOpen ? NAV_ACTIVE : NAV_IDLE)}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          {label}
        </button>
      );
    },
    [openWindow, windows]
  );

  return (
    <header className="sticky top-0 z-[10000] flex h-12 items-center gap-1 border-b border-border bg-sidebar px-3">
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
      <nav
        className="flex items-center gap-0.5 overflow-x-auto"
        aria-label="Main navigation"
      >
        {/* Appointments — always home, uses regular link */}
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={cn(
            NAV_BTN,
            pathname === "/" ? NAV_ACTIVE : NAV_IDLE
          )}
        >
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          Appointments
        </Link>

        {/* Clients — opens popup */}
        {navButton("clients", "Clients", Users)}

        {/* Services — opens popup */}
        {navButton("services", "Services", Scissors)}

        {/* Team dropdown */}
        <NavDropdown
          label="Team"
          icon={UserCog}
          items={teamItems}
          hasWindow={hasTeamWindow}
        />

        {/* Accounting dropdown */}
        <NavDropdown
          label="Accounting"
          icon={Wallet}
          items={accountingItems}
          hasWindow={hasAccountingWindow}
        />

        {/* Marketing — opens popup */}
        {navButton("marketing", "Marketing", Megaphone)}

        {/* POS — opens popup */}
        {navButton("pos", "POS / Billing", CreditCard)}

        {/* Settings — opens popup */}
        <button
          onClick={() => openWindow("settings", "Settings & Masters", "settings")}
          className={cn(
            NAV_BTN,
            windows.some((w) => w.id === "settings") ? NAV_ACTIVE : NAV_IDLE
          )}
        >
          <Settings className="h-3.5 w-3.5 shrink-0" />
        </button>
      </nav>

      <div className="flex-1" />

      {/* Digital Clock */}
      <div className="hidden sm:flex items-center mr-3 shrink-0">
        <DigitalClock format={clockFormat} />
      </div>

      {/* Quick actions */}
      <div className="flex items-center gap-1 mr-2 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-1 rounded-md bg-gold-500 px-2 py-1 text-[10px] font-semibold text-sidebar transition-colors hover:bg-gold-500/90"
        >
          <Plus className="h-3 w-3" />
          Walk-in
        </Link>
      </div>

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
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            title="Sign out"
            className="group flex h-7 w-7 items-center justify-center rounded-full bg-gold-500 text-ink transition-colors hover:bg-gold-500/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Sign out"
          >
            <User className="h-4 w-4 group-hover:hidden group-focus-visible:hidden" />
            <LogOut className="hidden h-4 w-4 group-hover:block group-focus-visible:block" />
          </button>
        </form>
      </div>
    </header>
  );
}
