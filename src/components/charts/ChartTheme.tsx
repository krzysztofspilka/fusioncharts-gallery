import { useSyncExternalStore } from "react";
import type { ChartMode } from "@/lib/skins";
import { useSiteTheme } from "@/components/theme";
import { ChevronDownIcon, MoonIcon, SunIcon } from "@/components/Icon";

/** The theme a chart example is drawn in: Nova Dark or Nova Light, or Auto, which follows the site's theme. */
export type ChartTheme = ChartMode | "auto";

const STORAGE_KEY = "fc-chart-theme";

const CHOICES: { value: ChartTheme; label: string }[] = [
  { value: "dark", label: "Nova Dark" },
  { value: "light", label: "Nova Light" },
  { value: "auto", label: "Auto" },
];

// Nova Dark is the default on either site theme. The choice is kept for every chart page, and in memory where storage
// is blocked.
let current: ChartTheme | null = null;
const listeners = new Set<() => void>();

function stored(): ChartTheme {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "auto" ? value : "dark";
  } catch {
    return "dark";
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab's choice applies here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    current = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function choose(next: ChartTheme) {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Kept in memory for this page only.
  }
  listeners.forEach((listener) => listener());
}

/** The chart theme the user chose, the mode it draws charts in now (the site's own under Auto) and the site's mode. */
export function useChartTheme(): { choice: ChartTheme; mode: ChartMode; site: ChartMode; choose: (next: ChartTheme) => void } {
  const { mode: site } = useSiteTheme();
  const choice = useSyncExternalStore(subscribe, () => (current ??= stored()), () => "dark" as const);
  return { choice, mode: choice === "auto" ? site : choice, site, choose };
}

/** The chart theme menu in a chart card's toolbar: a native select, drawn like the toolbar's buttons. */
export function ChartThemePicker({ choice, mode, onChange }: { choice: ChartTheme; mode: ChartMode; onChange: (next: ChartTheme) => void }) {
  const Glyph = mode === "light" ? SunIcon : MoonIcon;
  return (
    <div className="relative shrink-0 text-muted transition hover:text-ink">
      <Glyph size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
      <select
        aria-label="Chart theme"
        title="Chart theme"
        value={choice}
        onChange={(e) => onChange(e.target.value as ChartTheme)}
        className="h-8 cursor-pointer appearance-none rounded-lg border border-control-line bg-control pl-8 pr-7 text-xs font-medium text-ink transition hover:border-muted hover:bg-control-hover"
      >
        {CHOICES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
    </div>
  );
}
