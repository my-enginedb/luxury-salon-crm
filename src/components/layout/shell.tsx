"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { BranchProvider } from "@/components/providers/branch-provider";
import { WindowManagerProvider } from "@/components/workspace/window-manager-provider";
import { WindowRenderer } from "@/components/workspace/window-renderer";
import { WorkspaceTaskbar } from "@/components/workspace/workspace-taskbar";
import AppointmentsPage from "@/components/appointments/appointments-page";

function AppointmentsLoading() {
  return (
    <div className="animate-pulse px-4 py-3">
      <div className="mb-4 flex items-center justify-between">
        <div className="h-7 w-40 rounded bg-muted" />
        <div className="h-8 w-32 rounded bg-muted" />
      </div>
      <div className="grid grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-[60vh] rounded-xl border border-border bg-card" />
        ))}
      </div>
    </div>
  );
}

const BARE_ROUTES = ["/login"];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (BARE_ROUTES.some((r) => pathname === r || pathname?.startsWith(`${r}/`))) {
    return <>{children}</>;
  }

  return (
    <BranchProvider>
      <WindowManagerProvider>
        <div className="min-h-screen">
          <TopBar />
          <main className="px-4 py-3">
            <Suspense fallback={<AppointmentsLoading />}>
              <AppointmentsPage />
            </Suspense>
          </main>
          <WindowRenderer />
          <WorkspaceTaskbar />
        </div>
      </WindowManagerProvider>
    </BranchProvider>
  );
}
