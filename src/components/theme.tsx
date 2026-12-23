import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { ChartMode } from "@/lib/skins";

const THEME_STORAGE_KEY = "fc-theme";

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

function setTheme(next: ChartMode): void {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
  }
  listeners.forEach((listener) => listener());
}

/** The site's own theme, whatever a `ThemeScope` around the caller says. */
export function useSiteTheme(): { mode: ChartMode; toggle: () => void } {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggle = useCallback(() => setTheme(mode === "dark" ? "light" : "dark"), [mode]);
  return { mode, toggle };
}

const Scoped = createContext<ChartMode | null>(null);

/**
 * Draws everything inside in `mode`, whatever the site's theme, as a chart card's preview does in the chart theme the
 * reader picked. The element around it sets `data-theme={mode}`, so the colours follow as well.
 */
export function ThemeScope({ mode, children }: { mode: ChartMode; children: ReactNode }) {
  return <Scoped.Provider value={mode}>{children}</Scoped.Provider>;
}

/** The theme to draw in: the nearest `ThemeScope`'s, else the site's. `toggle` always switches the site's. */
export function useTheme(): { mode: ChartMode; toggle: () => void } {
  const site = useSiteTheme();
  const scoped = useContext(Scoped);
  return scoped ? { mode: scoped, toggle: site.toggle } : site;
}
