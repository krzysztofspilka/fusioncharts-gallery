"use client";

/**
 * Theme state, read from the DOM via useSyncExternalStore. An inline script in
 * the document head sets <html data-theme> before first paint (no flash); this
 * store reads that attribute as its source of truth, so there's no effect-driven
 * setState and no hydration mismatch. Charts read `mode` to pick their skin.
 */
import { useCallback, useSyncExternalStore } from "react";
import type { ChartMode } from "@/lib/skins";

export const THEME_STORAGE_KEY = "fc-theme";

/** Inline script that sets the theme attribute before first paint. */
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
    /* storage unavailable — attribute still applied for this session */
  }
  listeners.forEach((listener) => listener());
}

export function useTheme(): { mode: ChartMode; toggle: () => void } {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggle = useCallback(() => setTheme(mode === "dark" ? "light" : "dark"), [mode]);
  return { mode, toggle };
}
