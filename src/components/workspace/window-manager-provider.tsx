"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";

export type ModuleId =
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
}

interface State {
  windows: WindowState[];
  nextZ: number;
}

type Action =
  | { type: "OPEN"; payload: { id: ModuleId; title: string; icon: string } }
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
    };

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
      const pos = getDefaultPosition(state.windows.length);
      return {
        ...state,
        nextZ: state.nextZ + 1,
        windows: [
          ...state.windows,
          {
            id: action.payload.id,
            title: action.payload.title,
            icon: action.payload.icon,
            minimized: false,
            maximized: false,
            zIndex: state.nextZ,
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
    default:
      return state;
  }
}

interface WindowManagerContextValue {
  windows: WindowState[];
  openWindow: (id: ModuleId, title: string, icon: string) => void;
  closeWindow: (id: ModuleId) => void;
  focusWindow: (id: ModuleId) => void;
  minimizeWindow: (id: ModuleId) => void;
  maximizeWindow: (id: ModuleId) => void;
  restoreWindow: (id: ModuleId) => void;
  moveWindow: (id: ModuleId, x: number, y: number) => void;
  resizeWindow: (id: ModuleId, width: number, height: number) => void;
}

const WindowManagerContext = createContext<WindowManagerContextValue | null>(
  null
);

export function WindowManagerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    windows: [],
    nextZ: 100,
  });

  const openWindow = useCallback(
    (id: ModuleId, title: string, icon: string) =>
      dispatch({ type: "OPEN", payload: { id, title, icon } }),
    []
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

  const value = useMemo(
    () => ({
      windows: state.windows,
      openWindow,
      closeWindow,
      focusWindow,
      minimizeWindow,
      maximizeWindow,
      restoreWindow,
      moveWindow,
      resizeWindow,
    }),
    [
      state.windows,
      openWindow,
      closeWindow,
      focusWindow,
      minimizeWindow,
      maximizeWindow,
      restoreWindow,
      moveWindow,
      resizeWindow,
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
