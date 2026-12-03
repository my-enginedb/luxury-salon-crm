"use client";

import { useEffect, useState } from "react";
import type { ClockFormat } from "@/lib/preferences";

const pad = (n: number) => n.toString().padStart(2, "0");

function formatTime(d: Date, fmt: ClockFormat): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  const h12 = h % 12 || 12;
  const ampm = h >= 12 ? "PM" : "AM";

  switch (fmt) {
    case "digital":
      return `${pad(h)}:${pad(m)}:${pad(s)}`;
    case "elegant": {
      const day = d.toLocaleDateString("en-IN", { weekday: "short" });
      const date = d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      return `${day}, ${date} · ${h12}:${pad(m)} ${ampm}`;
    }
    case "minimal":
      return `${pad(h)}:${pad(m)}`;
    default:
      return `${h12}:${pad(m)} ${ampm}`;
  }
}

const styles: Record<ClockFormat, string> = {
  standard: "text-[11px] font-medium text-sidebar-foreground/70 tabular-nums",
  digital:
    "text-[11px] font-mono tracking-widest text-gold-500 tabular-nums",
  elegant:
    "text-[10px] font-medium text-gold-400 tracking-wide",
  minimal:
    "text-[11px] font-mono text-sidebar-foreground/50 tabular-nums",
};

export function DigitalClock({ format = "standard" }: { format?: ClockFormat }) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    const tick = () => setDisplay(formatTime(new Date(), format));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [format]);

  if (!display) return null;

  return <span className={styles[format]}>{display}</span>;
}
