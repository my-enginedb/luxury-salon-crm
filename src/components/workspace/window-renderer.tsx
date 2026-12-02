"use client";

import { useWindowManager } from "./window-manager-provider";
import { PopupWindow } from "./popup-window";
import { ModuleContent } from "./module-registry";

export function WindowRenderer() {
  const { windows } = useWindowManager();

  if (windows.length === 0) return null;

  return (
    <>
      {windows.map((w) => (
        <PopupWindow key={w.id} id={w.id}>
          <ModuleContent moduleId={w.id} />
        </PopupWindow>
      ))}
    </>
  );
}
