"use client";

import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LiveChart, type LiveChartProps } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { cn } from "@/lib/cn";

const PACKS: Pack[] = ["charts", "widgets"];

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/** Follows `value`, but changes at most once every `ms`. Keeps chart redraws calm while a slider is dragged. */
export function useThrottled<T>(value: T, ms: number): T {
  const [shown, setShown] = useState(value);
  const last = useRef(0);
  useEffect(() => {
    const wait = Math.max(0, last.current + ms - performance.now());
    const timer = window.setTimeout(() => {
      last.current = performance.now();
      setShown(value);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return shown;
}

type ChartProps = Pick<LiveChartProps, "type" | "label" | "className" | "events"> & {
  source: object;
  /** Pushes a new source to the mounted chart. Defaults to `setJSONData`. */
  push?: (chart: FusionChartInstance, next: object, prev: object) => void;
};

/**
 * A LiveChart that receives new data sources through its instance instead of re-rendering.
 * Pushes start only after the first draw, since FusionCharts can throw when fed before it.
 * Give it a `key` that changes with the theme or layout so it rebuilds from scratch.
 */
export const Chart = memo(function Chart({ source, push, type, label, className, events }: ChartProps) {
  const [initial] = useState(source);
  const instance = useRef<FusionChartInstance | null>(null);
  const latest = useRef(source);
  const drawn = useRef(initial);
  const pusher = useRef(push);

  useEffect(() => {
    pusher.current = push;
    latest.current = source;
    const chart = instance.current;
    if (!chart || drawn.current === source) return;
    (pusher.current ?? setJSON)(chart, source, drawn.current);
    drawn.current = source;
  }, [source, push]);

  const onReady = useCallback((chart: FusionChartInstance) => {
    instance.current = chart;
    if (drawn.current !== latest.current) {
      chart.setJSONData(latest.current);
      drawn.current = latest.current;
    }
  }, []);

  const build = useCallback(() => initial, [initial]);

  return <LiveChart packs={PACKS} type={type} label={label} className={className} build={build} onReady={onReady} events={events} />;
});

function setJSON(chart: FusionChartInstance, next: object) {
  chart.setJSONData(next);
}

/** Moves gauge needles with feedData, and redraws only when the number of needles changes. */
export function pushGauge(chart: FusionChartInstance, next: object, prev: object) {
  const dials = (src: object) => (src as { dials: { dial: { value: string }[] } }).dials.dial;
  const a = dials(next);
  if (a.length !== dials(prev).length) chart.setJSONData(next);
  else chart.feedData(`&value=${a.map((d) => d.value).join("|")}`);
}

export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] text-muted">
          {label}
        </label>
        <span className="text-[13px] font-medium tabular-nums text-ink">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-5 w-full cursor-pointer accent-[#6d4bff]"
      />
    </div>
  );
}

export function Group({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      <legend className={cn(LABEL, "mb-2.5")}>{title}</legend>
      {children}
    </fieldset>
  );
}

export function Key({ color, label, kind = "box", alpha = 1 }: { color: string; label: string; kind?: "box" | "line" | "dash"; alpha?: number }) {
  return (
    <li className="flex items-center gap-1.5">
      {kind === "box" ? (
        <span className="inline-block h-2.5 w-3.5 rounded-[3px]" style={{ backgroundColor: color, opacity: alpha }} aria-hidden="true" />
      ) : (
        <span className="inline-block w-4 border-t-2" style={{ borderColor: color, borderTopStyle: kind === "dash" ? "dashed" : "solid" }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function Legend({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted", className)}>{children}</ul>;
}

/** A small label and value pair for stat rows under charts. */
export function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0 bg-surface px-3 py-2">
      <dt className={cn(LABEL, "truncate")}>{label}</dt>
      <dd className={cn("mt-0.5 truncate text-sm font-medium tabular-nums", tone ?? "text-ink")}>{value}</dd>
    </div>
  );
}

export function Stats({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("grid gap-px overflow-hidden rounded-xl border border-line bg-line", className)}>{children}</dl>;
}

/** Shown in a panel header while that panel's runs are catching up with the inputs. */
export function Updating({ on }: { on: boolean }) {
  if (!on) return null;
  return <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-dim">Updating</span>;
}

export function Placeholder({ className, text }: { className: string; text: string }) {
  return (
    <div className={cn("grid place-items-center rounded-xl bg-surface2 text-xs text-dim", className)}>
      <span className="animate-pulse">{text}</span>
    </div>
  );
}
