"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { TimeSeriesChart, useChartsReady } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CIRCLE, circleRadius, FIRST, RAMP, timeRows, TIME_SCHEMA, timeSource, VARIANT_LINK } from "@/components/map-demos/Outbreak.charts";
import { VARIANT, type Series, type Timeline } from "@/components/map-demos/Outbreak.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

/* The map: FusionMaps with a pixel height, kept mounted and fed through `setJSONData`. */

export const MapChart = memo(
  function MapChart({ alias, label, height, build, onReady, events }: { alias: string; label: string; height: number; build: () => object; onReady: (chart: FusionChartInstance) => void; events?: FusionRenderProps["events"] }) {
    const ready = useChartsReady(MAP_PACKS, alias);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
    return <MountedMap alias={alias} label={label} height={height} build={build} onReady={onReady} events={events} />;
  },
  (a, b) => a.alias === b.alias && a.height === b.height && a.label === b.label,
);

function MountedMap({ alias, label, height, build, onReady, events }: { alias: string; label: string; height: number; build: () => object; onReady: (chart: FusionChartInstance) => void; events?: FusionRenderProps["events"] }) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="group" aria-label={label} style={{ height }}>
      <FusionRender
        packs={MAP_PACKS}
        map={alias}
        type={`maps/${alias}`}
        width="100%"
        height={height}
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current(chart);
          });
        }}
      />
    </div>
  );
}

/* Map key, drawn in HTML: FusionCharts gradient legends misbehave in narrow boxes. */

export function MapKey({ mode, width, drill }: { mode: ChartMode; width: number; drill: boolean }) {
  const stops = RAMP.map((r, i) => `${r[mode]} ${(i / (RAMP.length - 1)) * 100}%`).join(", ");
  const sizes = [1e5, 1e6, 1e7];
  return (
    <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3 text-xs text-muted">
      <div className="min-w-0">
        <p className={LABEL}>New cases per 100,000, 7-day average</p>
        <div className="mt-1.5 h-2.5 w-56 max-w-full rounded-full" style={{ backgroundImage: `linear-gradient(to right, ${stops})` }} aria-hidden="true" />
        <div className="mt-1 flex w-56 max-w-full justify-between font-mono text-[11px] tabular-nums text-dim">
          {RAMP.map((r) => (
            <span key={r.value}>{r.value === 100 ? "100+" : r.value}</span>
          ))}
        </div>
      </div>
      {!drill && (
        <>
          <div>
            <p className={LABEL}>Total cases</p>
            <div className="mt-1.5 flex items-end gap-3">
              {sizes.map((n) => {
                const r = circleRadius(n, width);
                return (
                  <span key={n} className="inline-flex items-center gap-1.5">
                    <svg width={r * 2 + 2} height={r * 2 + 2} aria-hidden="true">
                      <circle cx={r + 1} cy={r + 1} r={r} fill={CIRCLE[mode]} fillOpacity={0.38} stroke={CIRCLE[mode]} strokeOpacity={0.9} />
                    </svg>
                    <span className="font-mono text-[11px] tabular-nums text-dim">{n >= 1e6 ? `${n / 1e6}M` : `${n / 1e3}K`}</span>
                  </span>
                );
              })}
            </div>
          </div>
          <ul className="flex flex-col gap-1">
            <LinkKey color={FIRST[mode]} label="First case, linked to travel" />
            <LinkKey color={VARIANT_LINK[mode]} label={`First ${VARIANT} case`} />
          </ul>
        </>
      )}
    </div>
  );
}

function LinkKey({ color, label }: { color: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-2">
      <svg width="22" height="8" viewBox="0 0 22 8" aria-hidden="true">
        <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeOpacity="0.25" strokeWidth="6" strokeLinecap="round" />
        <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {label}
    </li>
  );
}

export function ChartKey({ items }: { items: { label: string; color: string; kind: "bar" | "line" | "marker" }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
      {items.map((it) => (
        <li key={it.label} className="inline-flex items-center gap-1.5">
          {it.kind === "bar" ? (
            <span className="h-3 w-2 rounded-sm opacity-60" style={{ backgroundColor: it.color }} aria-hidden="true" />
          ) : it.kind === "line" ? (
            <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: it.color }} aria-hidden="true" />
          ) : (
            <span className="h-3 w-1.5 rounded-sm opacity-40" style={{ backgroundColor: it.color }} aria-hidden="true" />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/* First cases, newest first. */

export interface LogItem {
  key: string;
  day: number;
  date: string;
  place: string;
  detail: string;
  kind: "first" | "variant";
}

export function FirstCases({ items, mode, empty }: { items: LogItem[]; mode: ChartMode; empty: string }) {
  if (items.length === 0) return <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">{empty}</p>;
  return (
    <ol className="space-y-1.5" aria-label="First cases, newest first">
      {items.map((it) => (
        <li key={it.key} className="flex items-start gap-2.5 rounded-lg bg-surface2/60 px-3 py-2">
          <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ backgroundColor: it.kind === "variant" ? VARIANT_LINK[mode] : FIRST[mode] }} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate text-sm font-medium text-ink">{it.place}</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-dim">{it.date}</span>
            </span>
            <span className="block text-xs leading-5 text-muted">
              {it.kind === "variant" && <span className="mr-1.5 rounded border border-line-strong px-1 py-px text-[10px] font-medium uppercase tracking-wide text-ink">{VARIANT}</span>}
              {it.detail}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/* Daily cases: FusionTime needs a DataTable, built asynchronously, so it keeps its own instance. */

export function TimeChart({
  series,
  tl,
  day,
  mode,
  narrow,
  playing,
  label,
  className,
}: {
  series: Series;
  tl: Timeline;
  day: number;
  mode: ChartMode;
  narrow: boolean;
  playing: boolean;
  label: string;
  className: string;
}) {
  // While the time-lapse plays, redraw at most a couple of times a second: FusionTime redraws are heavy.
  return (
    <TimeSeriesChart
      label={label}
      className={className}
      mountKey={`${mode}-${narrow}`}
      dataKey={`${series.name}|${tl.variant}|${day}`}
      throttle={playing ? 450 : 0}
      build={() => makeDataTable(timeRows(series, day), TIME_SCHEMA).then((table) => timeSource(table, tl, day, mode, narrow))}
    />
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted", className)}>{children}</span>;
}
