import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, MAP_REDRAW_GAP, scaleKey, scaleOf, useChartsReady, usePusher, type MapInstance, type MapScale } from "@/components/dashboards/kit";
import type { FusionRenderProps } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import type { Source } from "@/lib/real-data/types";

/* Shared parts of the Route, Icon and Drill-down map examples. */

const MAP_PACKS = ["maps" as const];

interface MapChartProps {
  alias: string;
  label: string;
  width: number | "100%";
  height: number;
  build: () => object;
  onReady: (chart: MapInstance) => void;
  events?: FusionRenderProps["events"];
}

/** A FusionMaps chart that draws once and then takes new frames through its feed. A new alias mounts a new map. */
export const MapChart = memo(
  function MapChart(props: MapChartProps) {
    const ready = useChartsReady(MAP_PACKS, props.alias);
    if (!ready) return <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />;
    return <MountedMap key={props.alias} {...props} />;
  },
  (a, b) => a.alias === b.alias && a.width === b.width && a.height === b.height && a.label === b.label,
);

function MountedMap({ alias, label, width, height, build, onReady, events }: MapChartProps) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="group" aria-label={label} style={{ width, height }}>
      <FusionRender
        packs={MAP_PACKS}
        map={alias}
        type={`maps/${alias}`}
        width={String(width)}
        height={String(height)}
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            setTimeout(() => latest.current(chart as MapInstance), 0);
          });
        }}
      />
    </div>
  );
}

/**
 * A map's feed: frames go in one at a time, at most one redraw every `MAP_REDRAW_GAP`, and wait while the pointer rests
 * on the map so its tooltip stays open. `scale` is the map's pixel scale once drawn, for overlays placed by latitude.
 */
export function useMapFeed() {
  const pusher = usePusher({ minGap: MAP_REDRAW_GAP, holdFor: 2500 });
  const chart = useRef<MapInstance | null>(null);
  const [scale, setScale] = useState<MapScale | null>(null);
  const read = useCallback(() => {
    const c = chart.current;
    if (!c || c.disposed) return;
    const next = scaleOf(c);
    setScale((cur) => (scaleKey(cur) === scaleKey(next) ? cur : next));
  }, []);
  const attach = useCallback(
    (c: MapInstance) => {
      if (chart.current !== c) {
        chart.current = c;
        c.addEventListener?.("renderComplete", () => setTimeout(() => chart.current === c && read(), 0));
        c.addEventListener?.("resized", () => setTimeout(() => chart.current === c && read(), 0));
      }
      pusher.attach(c);
      read();
    },
    [pusher, read],
  );
  const hold = useCallback((on: boolean) => pusher.hold(on), [pusher]);
  return { pusher, scale, attach, hold };
}

/** The id a FusionMaps event names: markers give `id`, entities `id` or `originalId`. */
export function eventId(args: unknown): string {
  const a = args as { id?: string; originalId?: string } | undefined;
  return String(a?.originalId ?? a?.id ?? "");
}

/** The position of a clicked bar or slice in its series, from a FusionCharts `dataplotClick`. */
export function plotIndex(args: unknown): number {
  const a = args as { index?: number; dataIndex?: number } | undefined;
  return Number(a?.index ?? a?.dataIndex);
}

/** A legend entry: a swatch drawn by `mark`, then its label. */
export function LegendItem({ mark, children }: { mark: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-2 text-xs text-muted">
      <span className="inline-flex shrink-0 items-center" aria-hidden="true">
        {mark}
      </span>
      {children}
    </li>
  );
}

/** A line swatch for a legend: solid or dashed. */
export function LineMark({ color, dashed = false }: { color: string; dashed?: boolean }) {
  return (
    <svg width="22" height="8" viewBox="0 0 22 8">
      <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={dashed ? "4 3" : undefined} />
    </svg>
  );
}

/** Where the facts come from, collapsed until opened, at the end of the example. */
export function Sources({ sources, note, className }: { sources: readonly Source[]; note?: string; className?: string }) {
  return (
    <details className={cn("group rounded-xl border border-line bg-surface px-4 py-3", className)}>
      <summary className="cursor-pointer select-none text-sm font-semibold text-ink marker:text-dim">Sources</summary>
      {note && <p className="mt-2 text-xs leading-5 text-muted">{note}</p>}
      <ul className="mt-2 space-y-1.5">
        {sources.map((s) => (
          <li key={s.url} className="text-xs leading-5">
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand underline decoration-brand/40 underline-offset-2 hover:decoration-brand">
              {s.name}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** A label and its value, for detail panels. */
export function Fact({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface2 px-3 py-2">
      <dt className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-dim">{label}</dt>
      <dd className="mt-0.5 truncate text-base tabular-nums text-ink">
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </dd>
    </div>
  );
}

/** The Reset button every example has, beside its other controls. */
export function ResetButton({ onReset, className }: { onReset: () => void; className?: string }) {
  return (
    <button type="button" onClick={onReset} className={cn(CONTROL, className)}>
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4" />
        <path d="M2.5 2.5v3h3" />
      </svg>
      Reset
    </button>
  );
}
