import { useSyncExternalStore } from "react";
import type { ChartMode } from "@/lib/skins";
import { useSiteTheme } from "@/components/theme";
import { ChevronDownIcon, MoonIcon, SunIcon } from "@/components/Icon";

/** The theme a chart example is drawn in: Nova Dark or Nova Light, or Auto, which follows the site's theme. */
export type ChartTheme = ChartMode | "auto";

const STORAGE_KEY = "fc-chart-theme";

const CHOICES: { value: ChartTheme; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "light", label: "Nova Light" },
  { value: "dark", label: "Nova Dark" },
];

// Auto, the default, draws charts in the site's theme. The choice is kept for every chart page, and in memory where storage
// is blocked.
let current: ChartTheme | null = null;
const listeners = new Set<() => void>();

/**
 * The pages are built with every chart area in Nova Dark. For a reader who sees another theme, this script in the
 * page's head sets it on each area as the page is read, so a light chart never loads on a dark box. It touches each
 * area once and leaves it to React after that. It runs after the site theme's own script, which Auto follows.
 */
export const chartThemeInitScript = `(function(){try{var c=localStorage.getItem('${STORAGE_KEY}');if(c!=='light'&&c!=='dark')c='auto';var m=c==='auto'?document.documentElement.dataset.theme:c;if(c==='auto'&&m==='dark')return;var seen=new WeakSet();function paint(){document.querySelectorAll('[data-chart-area],[data-chart-theme]').forEach(function(e){if(seen.has(e))return;seen.add(e);if(e.hasAttribute('data-chart-area')){e.dataset.theme=m;e.style.colorScheme=m;}else{e.dataset.chartTheme=m;var s=e.querySelector('select');if(s)s.value=c;}});}var o=new MutationObserver(paint);o.observe(document.documentElement,{childList:true,subtree:true});document.addEventListener('DOMContentLoaded',function(){paint();o.disconnect();});}catch(e){}})();`;

function stored(): ChartTheme {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "auto";
  } catch {
    return "auto";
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
  const choice = useSyncExternalStore(subscribe, () => (current ??= stored()), () => "auto" as const);
  return { choice, mode: choice === "auto" ? site : choice, site, choose };
}

/**
 * A toolbar too narrow for the names of its buttons shows their pictures alone, each in a square. Fingers get larger
 * buttons, so theirs fold earlier. The names stay for a screen reader and as tooltips.
 */
export const FOLD = {
  button: "pointer-fine:@max-[44rem]:w-9 pointer-fine:@max-[44rem]:px-0! pointer-coarse:@max-[51rem]:w-11 pointer-coarse:@max-[51rem]:px-0!",
  name: "pointer-fine:@max-[44rem]:hidden pointer-coarse:@max-[51rem]:hidden",
};

/** The chart theme menu in a chart card's toolbar: a native select, drawn like the toolbar's buttons. */
export function ChartThemePicker({ choice, mode, onChange }: { choice: ChartTheme; mode: ChartMode; onChange: (next: ChartTheme) => void }) {
  // Over the list, which comes to the front as it is pointed at or pressed.
  const glyph = "pointer-events-none absolute left-3 z-1 top-1/2 -translate-y-1/2 pointer-fine:@max-[44rem]:left-1/2 pointer-fine:@max-[44rem]:-translate-x-1/2 pointer-coarse:@max-[51rem]:left-1/2 pointer-coarse:@max-[51rem]:-translate-x-1/2";
  return (
    <div data-chart-theme={mode} suppressHydrationWarning className="group/theme relative shrink-0 text-muted transition hover:text-ink">
      <SunIcon size={19} className={`${glyph} group-data-[chart-theme=dark]/theme:hidden`} />
      <MoonIcon size={19} className={`${glyph} group-data-[chart-theme=light]/theme:hidden`} />
      <select
        aria-label="Chart theme"
        title="Chart theme"
        suppressHydrationWarning
        value={choice}
        onChange={(e) => onChange(e.target.value as ChartTheme)}
        // In a narrow toolbar only the picture of the theme shows.
        className={`pop-button cursor-pointer appearance-none pl-10 pr-9 pointer-fine:@max-[44rem]:text-transparent pointer-coarse:@max-[51rem]:text-transparent [&>option]:text-ink ${FOLD.button}`}
      >
        {CHOICES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon size={16} className={`pointer-events-none absolute right-3 z-1 top-1/2 -translate-y-1/2 ${FOLD.name}`} />
    </div>
  );
}
