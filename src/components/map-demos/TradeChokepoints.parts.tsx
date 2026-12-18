"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, Sparkline, StatusBadge, TimeSeriesChart, useChartsReady, useLive, type MapScale, type Status } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CHOKE, CROP_TOP, MAP_H, MAP_W, NODE, WORLD_ALIAS, type ChokeId } from "./TradeChokepoints.geo";
import { LANES, type Routing } from "./TradeChokepoints.sim";
import {
  BLOCKED,
  LANE,
  RAMPS,
  REROUTE,
  chokeRadius,
  laneWidth,
  timeSchema,
  timeSource,
  type Layer,
  type TimeMark,
} from "./TradeChokepoints.charts";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

/* The world map: FusionMaps with a pixel height, kept mounted and fed through `setJSONData`. */

export const MapChart = memo(
  function MapChart({ label, width, height, build, onReady, events }: { label: string; width: number; height: number; build: () => object; onReady: (chart: FusionChartInstance) => void; events: FusionRenderProps["events"] }) {
    const ready = useChartsReady(MAP_PACKS, WORLD_ALIAS);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ width, height }} aria-hidden="true" />;
    return <MountedMap label={label} width={width} height={height} build={build} onReady={onReady} events={events} />;
  },
  (a, b) => a.width === b.width && a.height === b.height && a.label === b.label,
);

function MountedMap({ label, width, height, build, onReady, events }: { label: string; width: number; height: number; build: () => object; onReady: (chart: FusionChartInstance) => void; events: FusionRenderProps["events"] }) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="group" aria-label={label} style={{ width, height }}>
      <FusionRender
        packs={MAP_PACKS}
        map={WORLD_ALIAS}
        type={`maps/${WORLD_ALIAS}`}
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
            latest.current(chart);
          });
        }}
      />
    </div>
  );
}

/** Chart size and offset that fill the box width and crop the Arctic. */
export function mapFrame(boxW: number): { chartW: number; chartH: number; boxH: number; top: number } {
  const k = boxW / MAP_W;
  return { chartW: boxW, chartH: Math.round(MAP_H * k), boxH: Math.round((MAP_H - CROP_TOP) * k), top: Math.round(CROP_TOP * k) };
}

/*
 * Ships on the move: an SVG overlay in the chart's own pixels, so dots glide along the lanes. The glide is SMIL,
 * which repaints every frame wherever the page is, so the timeline is paused while the map is off screen.
 */

export const ShipLayer = memo(function ShipLayer({ route, scale, width, mode }: { route: Routing; scale: MapScale; width: number; mode: ChartMode }) {
  const svg = useRef<SVGSVGElement>(null);
  const live = useLive();
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    if (live) el.unpauseAnimations();
    else el.pauseAnimations();
  }, [live]);
  const speed = Math.max(24, width / 26);
  const r = Math.max(1.3, Math.min(2.2, width / 600));
  const dots: ReactNode[] = [];
  route.lanes.forEach((lr, i) => {
    if (lr.status === "blocked") return;
    const pts = lr.path.map((id) => [NODE[id].x * scale.s + scale.tx, NODE[id].y * scale.s + scale.ty, NODE[id].lon] as const);
    let d = "";
    let len = 0;
    pts.forEach(([x, y, lon], k) => {
      const prev = pts[k - 1];
      const jump = !prev || Math.abs(prev[2] - lon) > 180;
      d += `${jump ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
      if (!jump) len += Math.hypot(x - prev[0], y - prev[1]);
    });
    const dur = Math.min(90, Math.max(8, len / speed));
    const n = Math.max(1, Math.min(4, Math.round(LANES[i].ships / 22)));
    const color = lr.status === "rerouted" ? REROUTE[mode] : mode === "dark" ? "#e3e8ff" : LANE.light;
    for (let k = 0; k < n; k++) {
      const back = k % 2 === 1;
      dots.push(
        <circle key={`${i}-${k}`} r={r} fill={color} fillOpacity={0.95}>
          <animateMotion dur={`${dur.toFixed(1)}s`} begin={`${(-(k / n) * dur).toFixed(1)}s`} repeatCount="indefinite" path={d} keyPoints={back ? "1;0" : "0;1"} keyTimes="0;1" calcMode="linear" />
        </circle>,
      );
    }
  });
  return (
    <svg ref={svg} className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden" aria-hidden="true">
      {dots}
    </svg>
  );
});

/* Map key, drawn in HTML: FusionCharts gradient legends misbehave in narrow boxes. */

export function MapKey({ layer, mode, width, what }: { layer: Layer; mode: ChartMode; width: number; what: string }) {
  const ramp = RAMPS[layer];
  const stops = ramp.map((r, i) => `${r[mode]} ${(i / (ramp.length - 1)) * 100}%`).join(", ");
  const sizes = [40, 120, 240];
  return (
    <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3 text-xs text-muted">
      <div className="min-w-0">
        <p className={LABEL}>{what}</p>
        <div className="mt-1.5 h-2.5 w-56 max-w-full rounded-full" style={{ backgroundImage: `linear-gradient(to right, ${stops})` }} aria-hidden="true" />
        <div className="mt-1 flex w-56 max-w-full justify-between font-mono text-[11px] tabular-nums text-dim">
          {ramp.map((r) => (
            <span key={r.value}>{r.value === 60 ? "60%+" : `${r.value}`}</span>
          ))}
        </div>
      </div>
      <div>
        <p className={LABEL}>Ships a day at a chokepoint</p>
        <div className="mt-1.5 flex items-end gap-3">
          {sizes.map((n) => {
            const rr = chokeRadius(n, width);
            return (
              <span key={n} className="inline-flex items-center gap-1.5">
                <svg width={rr * 2 + 2} height={rr * 2 + 2} aria-hidden="true">
                  <circle cx={rr + 1} cy={rr + 1} r={rr} fill="none" stroke="currentColor" strokeOpacity={0.7} />
                </svg>
                <span className="font-mono text-[11px] tabular-nums text-dim">{n}</span>
              </span>
            );
          })}
        </div>
      </div>
      <ul className="flex flex-col gap-1">
        <LineKey color={LANE[mode]} width={laneWidth(120, width)} label="Lane on its normal route" />
        <LineKey color={REROUTE[mode]} width={laneWidth(120, width)} label="Rerouted lane" />
        <LineKey color={BLOCKED[mode]} width={1.4} dashed label="No sea route" />
      </ul>
    </div>
  );
}

function LineKey({ color, width, label, dashed }: { color: string; width: number; label: string; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-2">
      <svg width="24" height="8" viewBox="0 0 24 8" aria-hidden="true">
        <line x1="1" y1="4" x2="23" y2="4" stroke={color} strokeWidth={Math.min(5, width)} strokeLinecap="round" strokeDasharray={dashed ? "4 3" : undefined} />
      </svg>
      {label}
    </li>
  );
}

export function SeriesKey({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
      {items.map((it) => (
        <li key={it.label} className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: it.color }} aria-hidden="true" />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted", className)}>{children}</span>;
}

/* The chokepoint list: select one, close or reopen any. */

export interface ChokeRow {
  id: ChokeId;
  status: Status;
  word: string;
  ships: number;
  ratio: number;
  closed: boolean;
  lanes: number;
  spark: number[];
}

const change = (ratio: number) => {
  const p = Math.round((ratio - 1) * 100);
  return p === 0 ? "Normal" : `${p > 0 ? "+" : "−"}${Math.abs(p)}% on normal`;
};

export function ChokeGrid({ rows, selected, onSelect, onToggle }: { rows: ChokeRow[]; selected: ChokeId; onSelect: (id: ChokeId) => void; onToggle: (id: ChokeId) => void }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Chokepoints">
      {rows.map((r) => {
        const sel = r.id === selected;
        const ch = CHOKE[r.id];
        return (
          <li key={r.id} className={cn("flex min-w-0 flex-col rounded-xl border px-3 py-2.5 transition-colors", sel ? "border-brand/60 bg-brand/5" : "border-line bg-surface2/40")}>
            <div className="flex items-start gap-2">
              <button type="button" onClick={() => onSelect(r.id)} aria-pressed={sel} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm font-medium text-ink">{ch.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <StatusBadge status={r.status} label={r.word} />
                  <span className="text-xs tabular-nums text-muted">
                    {Math.round(r.ships)} {Math.round(r.ships) === 1 ? "ship" : "ships"} a day
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onToggle(r.id)}
                aria-pressed={r.closed}
                aria-label={r.closed ? `Reopen ${ch.name}` : `Close ${ch.name}`}
                className={cn(CONTROL, "h-8 shrink-0 px-2.5", r.closed && "border-[#e5384c]/60 [[data-theme=dark]_&]:border-[#ff5d6c]/60")}
              >
                {r.closed ? "Reopen" : "Close"}
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Sparkline values={r.spark} status={r.status === "normal" ? undefined : r.status} className="h-6 min-w-0 flex-1" />
              <span className="shrink-0 text-right text-[11px] tabular-nums text-dim">
                {change(r.ratio)}
                <span className="block">{r.lanes} lanes</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* Daily transits: FusionTime needs a DataTable, built asynchronously, so it keeps its own instance. */

export function TimeChart({
  series,
  names,
  marks,
  window,
  mode,
  narrow,
  busy,
  label,
  className,
  iso,
  dataKey,
}: {
  series: Float32Array[];
  names: string[];
  marks: TimeMark[];
  window: { from: string; to: string } | null;
  mode: ChartMode;
  narrow: boolean;
  /** While time is playing, redraw at most twice a second: FusionTime redraws are heavy. */
  busy: boolean;
  label: string;
  className: string;
  iso: (day: number) => string;
  /** Changes whenever the data or the marks change. */
  dataKey: string;
}) {
  const build = () => {
    const len = series[0]?.length ?? 0;
    const rows: (string | number)[][] = new Array(len);
    for (let d = 0; d < len; d++) rows[d] = [iso(d), ...series.map((arr) => Math.round(arr[d] * 10) / 10)];
    return makeDataTable(rows, timeSchema(names)).then((table) => timeSource(table, names, marks, window, mode, narrow, iso));
  };
  return <TimeSeriesChart label={label} className={className} mountKey={`${mode}-${narrow}`} dataKey={dataKey} throttle={busy ? 550 : 0} build={build} />;
}
