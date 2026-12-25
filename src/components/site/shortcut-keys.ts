import { useSyncExternalStore } from "react";

/*
 * What the keyboard shortcuts and the command menu share: whether the single-key shortcuts are on, and how the command
 * menu asks for the shortcuts sheet. A reader who types by voice, or whose keys are pressed by accident, can turn the
 * single keys off; the sheet then opens from the command menu, which needs a modifier key.
 */

/** The event the command menu sends to open the shortcuts sheet. */
export const SHOW_SHORTCUTS = "fc:show-shortcuts";

const STORAGE_KEY = "fc-single-keys";

// On unless the reader turned them off. The choice is kept for every page, and in memory where storage is blocked.
let current: boolean | null = null;
const listeners = new Set<() => void>();

function stored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

/** True while keys pressed on their own, such as `t` and `/`, act as shortcuts. */
export function singleKeysOn(): boolean {
  return (current ??= stored());
}

function setSingleKeys(on: boolean): void {
  current = on;
  try {
    if (on) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "off");
  } catch {
    // Kept in memory for this page only.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether the single-key shortcuts are on, and the switch that turns them on and off. */
export function useSingleKeys(): [boolean, (on: boolean) => void] {
  return [useSyncExternalStore(subscribe, singleKeysOn, () => true), setSingleKeys];
}
