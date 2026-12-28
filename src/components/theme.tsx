import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { ChartMode } from "@/lib/skins";

/** What the reader picked for the demos and docs. Auto follows the device. The demos start with it, and the docs with light. The website is always light. */
export type SiteThemeChoice = ChartMode | "auto";

const THEME_STORAGE_KEY = "fc-theme";
const LIGHT = "(prefers-color-scheme: light)";

/** Sets the theme before the first paint. A page whose `<html>` names a `data-theme-start` begins with that until the reader picks one. */
export const themeInitScript = `(function(){var d=document.documentElement.dataset,t=null;try{t=localStorage.getItem('${THEME_STORAGE_KEY}');}catch(e){}if(t!=='light'&&t!=='dark'&&t!=='auto')t=d.themeStart||'auto';d.theme=t==='auto'?(window.matchMedia('${LIGHT}').matches?'light':'dark'):t;})();`;

type Listener = () => void;
const listeners = new Set<Listener>();
/** Kept in memory as well, for browsers that block storage. */
let picked: SiteThemeChoice | null = null;

function getChoice(): SiteThemeChoice {
  if (picked) return picked;
  let value: string | null = null;
  try {
    value = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // Storage is blocked, so the page starts as it does on a first visit.
  }
  picked = value === "light" || value === "dark" || value === "auto" ? value : document.documentElement.dataset.themeStart === "light" ? "light" : "auto";
  return picked;
}

/** The website's pages carry `data-fixed`: they stay light whatever the reader picked for the demos. */
function apply(): void {
  if ("fixed" in document.documentElement.dataset) return;
  const choice = getChoice();
  document.documentElement.dataset.theme = choice === "auto" ? (window.matchMedia(LIGHT).matches ? "light" : "dark") : choice;
  listeners.forEach((listener) => listener());
}

const onDevice = () => {
  if (getChoice() === "auto") apply();
};
/** Another tab's choice applies here too. */
const onStorage = (e: StorageEvent) => {
  if (e.key !== THEME_STORAGE_KEY) return;
  picked = null;
  apply();
};

function subscribe(listener: Listener): () => void {
  if (!listeners.size) {
    window.matchMedia(LIGHT).addEventListener("change", onDevice);
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.matchMedia(LIGHT).removeEventListener("change", onDevice);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): ChartMode {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getServerSnapshot(): ChartMode {
  return "dark";
}

function setTheme(next: SiteThemeChoice): void {
  picked = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Kept in memory for this page only.
  }
  apply();
}

/** The site's own theme, whatever a `ThemeScope` around the caller says. */
export function useSiteTheme(): { mode: ChartMode; toggle: () => void } {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggle = useCallback(() => setTheme(mode === "dark" ? "light" : "dark"), [mode]);
  return { mode, toggle };
}

/** The reader's own choice, for the menu that sets it. `start` is what the page begins with. */
export function useThemeChoice(start: SiteThemeChoice): { choice: SiteThemeChoice; choose: (next: SiteThemeChoice) => void } {
  const choice = useSyncExternalStore(subscribe, getChoice, () => start);
  return { choice, choose: setTheme };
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
