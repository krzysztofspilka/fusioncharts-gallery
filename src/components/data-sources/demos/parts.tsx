import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { CheckIcon } from "@/components/Icon";
import { CONTROL } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { cn } from "@/lib/cn";
import { loadTheme, type FusionChartInstance } from "@/lib/fusion";
import { NOVA_THEME, type ChartMode } from "@/lib/skins";

/** The parts the data source demos share: the card, its chart box, its controls and the small text under them. */

/** The box a demo's chart fills. A time-series chart gets a taller one, for the navigator under its plot, and fullscreen makes both grow. */
export const CHART_BOX = "h-[300px] w-full sm:h-[360px] in-data-full:h-[max(360px,60dvh)]!";
export const TIME_CHART_BOX = "h-[380px] w-full sm:h-[420px] in-data-full:h-[max(420px,65dvh)]!";

/** What stands in a chart's box until the chart can draw. */
export function ChartWaiting() {
  return <div className="h-full w-full animate-pulse rounded-lg bg-surface2" aria-hidden="true" />;
}

/** A text or number box, with the border of the site's other controls. */
export const FIELD = "rounded-lg border border-control-line bg-control text-ink transition placeholder:text-dim hover:border-muted";

/** The parts of a FusionCharts instance the demos use beyond what the site's own type names. */
export type DemoChart = FusionChartInstance & {
  setChartAttribute?: (attrs: Record<string, string>) => void;
  getChartAttribute?: (name: string) => unknown;
  stopUpdate?: () => void;
  restartUpdate?: () => void;
};

/** A demo, edge to edge in the preview of its page's card. */
export function DemoCard({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden bg-surface">{children}</div>;
}

/**
 * Says once, in small text, that the numbers are made up. `of` says where the sample is, on a page whose chart draws
 * the reader's own data: "Sample data in the two files to download".
 */
export function SampleNote({ of, children }: { of?: string; children?: ReactNode }) {
  return (
    <p className="text-xs leading-5 text-dim">
      Sample data{of ? ` ${of}` : ""}
      {children ? ". " : ""}
      {children}
    </p>
  );
}

/** Short readouts under a demo's controls, such as the last answer from an address. */
export function Facts({ items }: { items: { label: string; value: ReactNode; code?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm leading-6">
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-muted">{item.label}</dt>
          <dd className={cn("min-w-0 break-words text-ink", item.code && "font-mono text-[13px]")}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A switch drawn as one of the site's control buttons: tinted, with a check, while it is on. */
export function SwitchButton({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cn(CONTROL, on && "border-brand2 bg-control-selected")}>
      <span className={cn("grid size-4 place-items-center rounded border", on ? "border-brand bg-brand text-white" : "border-control-line")} aria-hidden="true">
        {on && <CheckIcon size={12} strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

/** A labelled slider with its value beside it. */
export function RangeField({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  /** Small text after the label, such as a region's id. */
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-ink">
          {label}
          {hint && <span className="ml-2 font-mono text-xs text-dim">{hint}</span>}
        </label>
        <output htmlFor={id} className="font-mono text-sm tabular-nums text-ink">
          {value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="block h-8 w-full cursor-pointer rounded accent-[var(--brand)] pointer-coarse:h-10"
      />
    </div>
  );
}

/**
 * The theme to draw a demo's chart in: the one picked on the card, once the matching chart theme has loaded. Null until the first
 * one has. FusionCharts finds a JSON chart's theme by itself, but not one named inside an XML string or a fetched file.
 */
export function useChartMode(): ChartMode | null {
  const { mode } = useChartTheme();
  const [ready, setReady] = useState<ChartMode | null>(null);
  useEffect(() => {
    let on = true;
    // A theme that fails to load leaves the chart its default look rather than no chart.
    const done = () => on && setReady(mode);
    loadTheme(NOVA_THEME[mode]).then(done, done);
    return () => {
      on = false;
    };
  }, [mode]);
  return ready;
}

const onVisibility = (listener: () => void) => {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
};

/** False while the browser tab is hidden. */
export function usePageVisible(): boolean {
  return useSyncExternalStore(onVisibility, () => document.visibilityState !== "hidden", () => true);
}

/** The time as a real-time chart's label shows it, in the reader's own time zone: 10:42:05. */
export const clockLabel = (date: Date): string => date.toLocaleTimeString("en-GB", { hour12: false });
