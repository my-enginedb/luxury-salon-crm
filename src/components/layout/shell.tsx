"use client";

import { useSidebar } from "@/components/providers/sidebar-provider";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";

export function Shell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();

  return (
    <>
      <Sidebar />
      <div
        className="min-h-screen transition-[margin-left] duration-200"
        style={{ marginLeft: collapsed ? 60 : 200 }}
      >
        <TopBar />
        <main className="p-6">{children}</main>
      </div>
    </>
  );
}
