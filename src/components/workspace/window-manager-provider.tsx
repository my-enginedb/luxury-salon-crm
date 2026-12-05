"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";

export type ModuleId =
  | "dashboard"
  | "client-profile"
  | "clients"
  | "services"
  | "staff"
  | "attendance"
  | "payroll"
  | "performance"
  | "roster"
  | "commission"
  | "pos"
  | "inventory"
  | "reports"
  | "marketing"
  | "settings"
  | "accounting-dashboard"
  | "sales-entries"
  | "purchase-entries"
  | "payments-receipts"
  | "expenses"
  | "cash-bank"
  | "ledgers"
  | "gst-tax"
  | "financial-reports";

export interface WindowState {
  id: ModuleId;
  title: string;
  icon: string;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  meta?: Record<string, string>;
}

interface State {
  windows: WindowState[];
  nextZ: number;
  maxWindows: number; // 0 = unlimited
}

type Action =
  | { type: "OPEN"; payload: { id: ModuleId; title: string; icon: string; meta?: Record<string, string> } }
  | { type: "CLOSE"; payload: ModuleId }
  | { type: "FOCUS"; payload: ModuleId }
  | { type: "MINIMIZE"; payload: ModuleId }
  | { type: "MAXIMIZE"; payload: ModuleId }
  | { type: "RESTORE"; payload: ModuleId }
  | {
      type: "MOVE";
      payload: { id: ModuleId; x: number; y: number };
    }
  | {
      type: "RESIZE";
      payload: { id: ModuleId; width: number; height: number };
    }
  | { type: "SET_MAX_WINDOWS"; payload: number };

function getDefaultPosition(existingCount: number) {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const width = Math.min(900, vw - 40);
  const height = Math.min(600, vh - 120);
  const offset = existingCount * 24;
  return {
    x: Math.max(10, (vw - width) / 2 + offset),
    y: Math.max(10, 20 + offset),
    width,
    height,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "OPEN": {
      const existing = state.windows.find((w) => w.id === action.payload.id);
      if (existing) {
        return reducer(
          {
            ...state,
            windows: state.windows.map((w) =>
              w.id === action.payload.id ? { ...w, minimized: false } : w
            ),
          },
          { type: "FOCUS", payload: action.payload.id }
        );
      }
      let currentWindows = state.windows;
      if (state.maxWindows > 0 && currentWindows.length >= state.maxWindows) {
        const sorted = [...currentWindows].sort((a, b) => a.zIndex - b.zIndex);
        const toClose = sorted.slice(0, currentWindows.length - state.maxWindows + 1);
        currentWindows = currentWindows.filter(
          (w) => !toClose.some((c) => c.id === w.id)
        );
      }
      const pos = getDefaultPosition(currentWindows.length);
      return {
        ...state,
        nextZ: state.nextZ + 1,
        windows: [
          ...currentWindows,
          {
            id: action.payload.id,
            title: action.payload.title,
            icon: action.payload.icon,
            minimized: false,
            maximized: false,
            zIndex: state.nextZ,
            meta: action.payload.meta,
            ...pos,
          },
        ],
      };
    }
    case "CLOSE":
      return {
        ...state,
        windows: state.windows.filter((w) => w.id !== action.payload),
      };
    case "FOCUS":
      return {
        ...state,
        nextZ: state.nextZ + 1,
        windows: state.windows.map((w) =>
          w.id === action.payload
            ? { ...w, zIndex: state.nextZ, minimized: false }
            : w
        ),
      };
    case "MINIMIZE":
      return {
        ...state,
        windows: state.windows.map((w) =>
          w.id === action.payload ? { ...w, minimized: true } : w
        ),
      };
    case "MAXIMIZE":
      return {
        ...state,
        nextZ: state.nextZ + 1,
        windows: state.windows.map((w) =>
          w.id === action.payload
            ? { ...w, maximized: true, minimized: false, zIndex: state.nextZ }
            : w
        ),
      };
    case "RESTORE":
      return {
        ...state,
        nextZ: state.nextZ + 1,
        windows: state.windows.map((w) =>
          w.id === action.payload
            ? { ...w, maximized: false, minimized: false, zIndex: state.nextZ }
            : w
        ),
      };
    case "MOVE":
      return {
        ...state,
        windows: state.windows.map((w) =>
          w.id === action.payload.id
            ? { ...w, x: action.payload.x, y: action.payload.y }
            : w
        ),
      };
    case "RESIZE":
      return {
        ...state,
        windows: state.windows.map((w) =>
          w.id === action.payload.id
            ? {
                ...w,
                width: action.payload.width,
                height: action.payload.height,
              }
            : w
        ),
      };
    case "SET_MAX_WINDOWS": {
      const max = action.payload;
      let trimmed = state.windows;
      if (max > 0 && trimmed.length > max) {
        const sorted = [...trimmed].sort((a, b) => a.zIndex - b.zIndex);
        trimmed = sorted.slice(sorted.length - max);
      }
      return { ...state, maxWindows: max, windows: trimmed };
    }
    default:
      return state;
  }
}

interface WindowManagerContextValue {
  windows: WindowState[];
  maxWindows: number;
  openWindow: (id: ModuleId, title: string, icon: string, meta?: Record<string, string>) => void;
  getWindowMeta: (id: ModuleId) => Record<string, string> | undefined;
  closeWindow: (id: ModuleId) => void;
  focusWindow: (id: ModuleId) => void;
  minimizeWindow: (id: ModuleId) => void;
  maximizeWindow: (id: ModuleId) => void;
  restoreWindow: (id: ModuleId) => void;
  moveWindow: (id: ModuleId, x: number, y: number) => void;
  resizeWindow: (id: ModuleId, width: number, height: number) => void;
  setMaxWindows: (max: number) => void;
}

const WindowManagerContext = createContext<WindowManagerContextValue | null>(
  null
);

function readMaxWindows(): number {
  if (typeof window === "undefined") return 0;
  const stored = localStorage.getItem("salon_max_windows");
  if (stored === null) return 0;
  const n = Number(stored);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function WindowManagerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    windows: [],
    nextZ: 100,
    maxWindows: 0,
  });

  useEffect(() => {
    const saved = readMaxWindows();
    if (saved !== state.maxWindows) {
      dispatch({ type: "SET_MAX_WINDOWS", payload: saved });
    }
  }, []);

  const openWindow = useCallback(
    (id: ModuleId, title: string, icon: string, meta?: Record<string, string>) =>
      dispatch({ type: "OPEN", payload: { id, title, icon, meta } }),
    []
  );
  const getWindowMeta = useCallback(
    (id: ModuleId) => state.windows.find((w) => w.id === id)?.meta,
    [state.windows],
  );
  const closeWindow = useCallback(
    (id: ModuleId) => dispatch({ type: "CLOSE", payload: id }),
    []
  );
  const focusWindow = useCallback(
    (id: ModuleId) => dispatch({ type: "FOCUS", payload: id }),
    []
  );
  const minimizeWindow = useCallback(
    (id: ModuleId) => dispatch({ type: "MINIMIZE", payload: id }),
    []
  );
  const maximizeWindow = useCallback(
    (id: ModuleId) => dispatch({ type: "MAXIMIZE", payload: id }),
    []
  );
  const restoreWindow = useCallback(
    (id: ModuleId) => dispatch({ type: "RESTORE", payload: id }),
    []
  );
  const moveWindow = useCallback(
    (id: ModuleId, x: number, y: number) =>
      dispatch({ type: "MOVE", payload: { id, x, y } }),
    []
  );
  const resizeWindow = useCallback(
    (id: ModuleId, width: number, height: number) =>
      dispatch({ type: "RESIZE", payload: { id, width, height } }),
    []
  );
  const setMaxWindows = useCallback((max: number) => {
    localStorage.setItem("salon_max_windows", String(max));
    dispatch({ type: "SET_MAX_WINDOWS", payload: max });
  }, []);

  const value = useMemo(
    () => ({
      windows: state.windows,
      maxWindows: state.maxWindows,
      openWindow,
      getWindowMeta,
      closeWindow,
      focusWindow,
      minimizeWindow,
      maximizeWindow,
      restoreWindow,
      moveWindow,
      resizeWindow,
      setMaxWindows,
    }),
    [
      state.windows,
      state.maxWindows,
      openWindow,
      getWindowMeta,
      closeWindow,
      focusWindow,
      minimizeWindow,
      maximizeWindow,
      restoreWindow,
      moveWindow,
      resizeWindow,
      setMaxWindows,
    ]
  );

  return (
    <WindowManagerContext.Provider value={value}>
      {children}
    </WindowManagerContext.Provider>
  );
}

export function useWindowManager() {
  const ctx = useContext(WindowManagerContext);
  if (!ctx) throw new Error("useWindowManager outside provider");
  return ctx;
}
