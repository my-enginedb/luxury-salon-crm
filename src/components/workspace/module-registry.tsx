"use client";

import dynamic from "next/dynamic";
import { Suspense, type ComponentType } from "react";
import type { ModuleId } from "./window-manager-provider";

const Loader = () => (
  <div className="flex items-center justify-center h-full">
    <div className="h-6 w-6 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />
  </div>
);

const modules: Record<string, ComponentType> = {
  clients: dynamic(() => import("@/app/clients/page"), { loading: Loader }),
  services: dynamic(() => import("@/app/services/page"), { loading: Loader }),
  staff: dynamic(() => import("@/app/staff/page"), { loading: Loader }),
  attendance: dynamic(() => import("@/app/attendance/page"), { loading: Loader }),
  pos: dynamic(() => import("@/app/pos/page"), { loading: Loader }),
  inventory: dynamic(() => import("@/app/inventory/page"), { loading: Loader }),
  reports: dynamic(() => import("@/app/reports/page"), { loading: Loader }),
  marketing: dynamic(() => import("@/app/marketing/page"), { loading: Loader }),
  settings: dynamic(() => import("@/app/settings/page"), { loading: Loader }),
};

export function ModuleContent({ moduleId }: { moduleId: ModuleId }) {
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
