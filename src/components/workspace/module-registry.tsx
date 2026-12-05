"use client";

import dynamic from "next/dynamic";
import { Suspense, type ComponentType } from "react";
import type { ModuleId } from "./window-manager-provider";
import { useWindowManager } from "./window-manager-provider";

const Loader = () => (
  <div className="flex items-center justify-center h-full">
    <div className="h-6 w-6 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />
  </div>
);

const ClientProfilePage = dynamic(() => import("@/app/client-profile/page"), { loading: Loader });

const modules: Record<string, ComponentType> = {
  dashboard: dynamic(() => import("@/app/dashboard/page"), { loading: Loader }),
  clients: dynamic(() => import("@/app/clients/page"), { loading: Loader }),
  services: dynamic(() => import("@/app/services/page"), { loading: Loader }),
  staff: dynamic(() => import("@/app/staff/page"), { loading: Loader }),
  attendance: dynamic(() => import("@/app/attendance/page"), { loading: Loader }),
  pos: dynamic(() => import("@/app/pos/page"), { loading: Loader }),
  inventory: dynamic(() => import("@/app/inventory/page"), { loading: Loader }),
  reports: dynamic(() => import("@/app/reports/page"), { loading: Loader }),
  marketing: dynamic(() => import("@/app/marketing/page"), { loading: Loader }),
  settings: dynamic(() => import("@/app/settings/page"), { loading: Loader }),
  payroll: dynamic(() => import("@/app/payroll/page"), { loading: Loader }),
  performance: dynamic(() => import("@/app/performance/page"), { loading: Loader }),
  roster: dynamic(() => import("@/app/roster/page"), { loading: Loader }),
  commission: dynamic(() => import("@/app/commission/page"), { loading: Loader }),
  "accounting-dashboard": dynamic(() => import("@/app/accounting-dashboard/page"), { loading: Loader }),
  "sales-entries": dynamic(() => import("@/app/sales-entries/page"), { loading: Loader }),
  "purchase-entries": dynamic(() => import("@/app/purchase-entries/page"), { loading: Loader }),
  "payments-receipts": dynamic(() => import("@/app/payments-receipts/page"), { loading: Loader }),
  expenses: dynamic(() => import("@/app/expenses/page"), { loading: Loader }),
  "cash-bank": dynamic(() => import("@/app/cash-bank/page"), { loading: Loader }),
  ledgers: dynamic(() => import("@/app/ledgers/page"), { loading: Loader }),
  "gst-tax": dynamic(() => import("@/app/gst-tax/page"), { loading: Loader }),
  "financial-reports": dynamic(() => import("@/app/financial-reports/page"), { loading: Loader }),
};

export function ModuleContent({ moduleId }: { moduleId: ModuleId }) {
  const { getWindowMeta } = useWindowManager();

  if (moduleId === "client-profile") {
    const meta = getWindowMeta("client-profile");
    return (
      <Suspense fallback={<Loader />}>
        <ClientProfilePage clientId={meta?.clientId} />
      </Suspense>
    );
  }

  const Mod = modules[moduleId];

  if (!Mod) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
        <p className="text-sm">Module coming soon</p>
      </div>
    );
  }

  return (
    <Suspense fallback={<Loader />}>
      <Mod />
    </Suspense>
  );
}
