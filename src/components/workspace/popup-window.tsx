"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Maximize2, Minimize2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWindowManager, type ModuleId } from "./window-manager-provider";

const MIN_WIDTH = 400;
const MIN_HEIGHT = 300;
const TITLEBAR_H = 36;

interface PopupWindowProps {
  id: ModuleId;
  children: ReactNode;
}

export function PopupWindow({ id, children }: PopupWindowProps) {
  const {
    windows,
    focusWindow,
    closeWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    moveWindow,
    resizeWindow,
  } = useWindowManager();

  const win = windows.find((w) => w.id === id);
  const dragRef = useRef<{ startX: number; startY: number; winX: number; winY: number } | null>(null);
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    winW: number;
    winH: number;
    winX: number;
    winY: number;
    edge: string;
  } | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      e.preventDefault();
      focusWindow(id);
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        winX: win?.x ?? 0,
        winY: win?.y ?? 0,
      };
      setIsDragging(true);
    },
    [focusWindow, id, win?.x, win?.y]
  );

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, edge: string) => {
      e.preventDefault();
      e.stopPropagation();
      focusWindow(id);
      resizeRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        winW: win?.width ?? MIN_WIDTH,
        winH: win?.height ?? MIN_HEIGHT,
        winX: win?.x ?? 0,
        winY: win?.y ?? 0,
        edge,
      };
      setIsResizing(true);
    },
    [focusWindow, id, win?.width, win?.height, win?.x, win?.y]
  );

  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && dragRef.current) {
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        moveWindow(id, dragRef.current.winX + dx, Math.max(0, dragRef.current.winY + dy));
      }
      if (isResizing && resizeRef.current) {
        const r = resizeRef.current;
        const dx = e.clientX - r.startX;
        const dy = e.clientY - r.startY;
        let newW = r.winW;
        let newH = r.winH;
        let newX = r.winX;
        let newY = r.winY;

        if (r.edge.includes("r")) newW = Math.max(MIN_WIDTH, r.winW + dx);
        if (r.edge.includes("b")) newH = Math.max(MIN_HEIGHT, r.winH + dy);
        if (r.edge.includes("l")) {
          const proposed = r.winW - dx;
          if (proposed >= MIN_WIDTH) {
            newW = proposed;
            newX = r.winX + dx;
          }
        }
        if (r.edge.includes("t")) {
          const proposed = r.winH - dy;
          if (proposed >= MIN_HEIGHT) {
            newH = proposed;
            newY = Math.max(0, r.winY + dy);
          }
        }
        moveWindow(id, newX, newY);
        resizeWindow(id, newW, newH);
      }
    };

    const handleMouseUp = () => {
      dragRef.current = null;
      resizeRef.current = null;
      setIsDragging(false);
      setIsResizing(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, isResizing, id, moveWindow, resizeWindow]);

  if (!win || win.minimized) return null;

  const style = win.maximized
    ? { top: 48, left: 0, width: "100vw", height: "calc(100vh - 48px - 40px)", zIndex: win.zIndex }
    : {
        top: win.y + 48,
        left: win.x,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
      };

  return (
    <div
      ref={windowRef}
      className={cn(
        "fixed flex flex-col rounded-lg border border-border bg-background shadow-2xl overflow-hidden",
        win.maximized && "rounded-none border-0",
        (isDragging || isResizing) && "select-none"
      )}
      style={style}
      onMouseDown={() => focusWindow(id)}
    >
      {/* Title bar */}
      <div
        className="flex h-9 shrink-0 items-center gap-2 border-b border-border bg-muted/50 px-3 cursor-move"
        onMouseDown={handleMouseDown}
        onDoubleClick={() => (win.maximized ? restoreWindow(id) : maximizeWindow(id))}
      >
        <span className="text-xs font-semibold text-foreground truncate flex-1">
          {win.title}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => minimizeWindow(id)}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-muted transition-colors"
            aria-label="Minimize"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            onClick={() => (win.maximized ? restoreWindow(id) : maximizeWindow(id))}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-muted transition-colors"
            aria-label={win.maximized ? "Restore" : "Maximize"}
          >
            {win.maximized ? (
              <Minimize2 className="h-3 w-3" />
            ) : (
              <Maximize2 className="h-3 w-3" />
            )}
          </button>
          <button
            onClick={() => closeWindow(id)}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-destructive/90 hover:text-destructive-foreground transition-colors"
            aria-label="Close"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto min-h-0 p-4">
        {children}
      </div>

      {/* Resize handles (only when not maximized) */}
      {!win.maximized && (
        <>
          <div className="absolute top-0 left-0 w-2 h-full cursor-w-resize" onMouseDown={(e) => handleResizeStart(e, "l")} />
          <div className="absolute top-0 right-0 w-2 h-full cursor-e-resize" onMouseDown={(e) => handleResizeStart(e, "r")} />
          <div className="absolute top-0 left-0 h-2 w-full cursor-n-resize" onMouseDown={(e) => handleResizeStart(e, "t")} />
          <div className="absolute bottom-0 left-0 h-2 w-full cursor-s-resize" onMouseDown={(e) => handleResizeStart(e, "b")} />
          <div className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize" onMouseDown={(e) => handleResizeStart(e, "tl")} />
          <div className="absolute top-0 right-0 w-4 h-4 cursor-ne-resize" onMouseDown={(e) => handleResizeStart(e, "tr")} />
          <div className="absolute bottom-0 left-0 w-4 h-4 cursor-sw-resize" onMouseDown={(e) => handleResizeStart(e, "bl")} />
          <div className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize" onMouseDown={(e) => handleResizeStart(e, "br")} />
        </>
      )}
    </div>
  );
}
