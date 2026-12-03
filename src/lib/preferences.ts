"use client";

import { useState, useCallback } from "react";

export type ClockFormat = "standard" | "digital" | "elegant" | "minimal";

export function usePreference<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  });
  const set = useCallback(
    (v: T) => {
      setValue(v);
      localStorage.setItem(key, JSON.stringify(v));
    },
    [key],
  );
  return [value, set];
}

export const PREF = {
  CLOCK_FORMAT: "salon_clock_format",
  MAX_WINDOWS: "salon_max_windows",
  DEFAULT_DURATION: "salon_default_duration",
  WORKING_HOURS_START: "salon_wh_start",
  WORKING_HOURS_END: "salon_wh_end",
  SLOT_INTERVAL: "salon_slot_interval",
  DEFAULT_PAYMENT: "salon_default_payment",
  AUTO_PRINT: "salon_auto_print",
  SHOW_TAX: "salon_show_tax",
  DISCOUNT_TYPE: "salon_discount_type",
  COMPACT_MODE: "salon_compact_mode",
  DATE_FORMAT: "salon_date_format",
  LOW_STOCK_THRESHOLD: "salon_low_stock_threshold",
  APPOINTMENT_BUFFER: "salon_appt_buffer",
  INVOICE_FOOTER: "salon_invoice_footer",
} as const;
