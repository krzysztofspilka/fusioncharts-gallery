import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { ChartMode } from "@/lib/skins";

/** What the reader picked for the demos and docs. Auto, the default, follows the device. The website is always light. */
export type SiteThemeChoice = ChartMode | "auto";

const THEME_STORAGE_KEY = "fc-theme";
const LIGHT = "(prefers-color-scheme: light)";

export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('${LIGHT}').matches?'light':'dark';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

type Listener = () => void;
const listeners = new Set<Listener>();
/** Kept in memory as well, for browsers that block storage. */
let picked: SiteThemeChoice | null = null;

function getChoice(): SiteThemeChoice {
  if (picked) return picked;
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    picked = value === "light" || value === "dark" ? value : "auto";
  } catch {
    picked = "auto";
  }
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

/** The reader's own choice, for the menu that sets it. */
export function useThemeChoice(): { choice: SiteThemeChoice; choose: (next: SiteThemeChoice) => void } {
  const choice = useSyncExternalStore(subscribe, getChoice, () => "auto" as const);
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
