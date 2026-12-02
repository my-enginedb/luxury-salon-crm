"use client";

import { TopBar } from "@/components/layout/top-bar";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="px-4 py-3">{children}</main>
    </div>
  );
}
