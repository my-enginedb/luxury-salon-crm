"use client";

import { Calendar, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWindowManager } from "./window-manager-provider";

export function WorkspaceTaskbar() {
  const { windows, focusWindow, closeWindow } = useWindowManager();

  if (windows.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[9999] flex h-10 items-center gap-1 border-t border-border bg-sidebar px-2">
      {/* Permanent home indicator */}
      <div className="flex items-center gap-1.5 rounded-md bg-gold-500/20 px-2.5 py-1 text-xs font-medium text-gold-500 shrink-0">
        <Calendar className="h-3 w-3" />
        Appointments
      </div>

      <div className="mx-1 h-5 w-px bg-border" />

      {/* Open windows */}
      <div className="flex items-center gap-1 overflow-x-auto">
        {windows.map((w) => (
          <button
            key={w.id}
            onClick={() => focusWindow(w.id)}
            className={cn(
              "group flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors shrink-0",
              w.minimized
                ? "bg-sidebar-accent/50 text-sidebar-foreground/40"
                : "bg-sidebar-accent text-sidebar-foreground"
            )}
          >
            <span className="truncate max-w-[120px]">{w.title}</span>
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation();
                closeWindow(w.id);
              }}
              className="ml-0.5 rounded p-0.5 opacity-0 group-hover:opacity-100 hover:bg-destructive/20 transition-opacity"
              aria-label={`Close ${w.title}`}
            >
              <X className="h-2.5 w-2.5" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
