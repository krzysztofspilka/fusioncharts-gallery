"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { ChartMode } from "@/lib/skins";

export const THEME_STORAGE_KEY = "fc-theme";

export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

type Listener = () => void;
const listeners = new Set<Listener>();

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ChartMode {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getServerSnapshot(): ChartMode {
  return "dark";
}

export function setTheme(next: ChartMode): void {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
  }
  listeners.forEach((listener) => listener());
}

export function useTheme(): { mode: ChartMode; toggle: () => void } {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggle = useCallback(() => setTheme(mode === "dark" ? "light" : "dark"), [mode]);
  return { mode, toggle };
}
