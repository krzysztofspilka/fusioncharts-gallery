"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusBadge, StatusDot, StatusIcon, statusText, useChartsReady, type MapInstance, type Status, type Tone } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { STREAM_SCHEMA, streamSource, type StreamOptions } from "@/components/dashboards/EcommerceOps.charts";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";
const SELECT =
  "h-9 min-w-0 max-w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

// ---------------------------------------------------------------- small pieces

export function Key({ color, label, line, dashed, status }: { color?: string; label: string; line?: boolean; dashed?: boolean; status?: Status }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {status ? (
        <StatusIcon status={status} className="size-3" />
      ) : line ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : (
        <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function Pick({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <label className="inline-flex min-w-0 items-center gap-2">
      <span className={LABEL}>{label}</span>
      <select className={SELECT} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StatusLine({ status, title, children }: { status: Status; title: string; children?: ReactNode }) {
  const tone: Tone = status === "critical" ? "bad" : status === "watch" ? "warn" : "ok";
  return (
    <div className="flex min-w-0 items-start gap-3">
      <StatusDot tone={tone} pulse={status !== "normal"} className="mt-2.5 size-2.5" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold tracking-tight text-ink" aria-live="polite">
          <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em]", statusText(status))}>
            <StatusIcon status={status} />
            {status === "normal" ? "Normal" : status === "watch" ? "Watch" : "Critical"}
          </span>
          <span className="min-w-0">{title}</span>
        </p>
        {children}
      </div>
    </div>
  );
}

/** A labelled reading for panel headers. */
export function Reading({ label, value, unit, status }: { label: string; value: string; unit?: string; status?: Status }) {
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 text-lg font-light tabular-nums leading-tight tracking-tight", status && status !== "normal" ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/**
 * A provider's success rate as a bullet bar from 80 to 100%: red under 90, amber to the 95% SLA, green above,
 * with the SLA as the target line. HTML, because five charts this small would be mostly watermark.
 */
export function SlaBullet({ value, colors, label }: { value: number; colors: { bad: string; warn: string; ok: string; ink: string }; label: string }) {
  const at = (v: number) => `${Math.max(0, Math.min(100, ((v - 80) / 20) * 100))}%`;
  return (
    <div role="img" aria-label={label} className="flex items-center gap-2">
      <div className="relative h-5 min-w-0 flex-1 overflow-hidden rounded-sm">
        <span className="absolute inset-y-0 left-0" style={{ width: at(90), background: `${colors.bad}66` }} />
        <span className="absolute inset-y-0" style={{ left: at(90), width: "25%", background: `${colors.warn}66` }} />
        <span className="absolute inset-y-0 right-0" style={{ left: at(95), background: `${colors.ok}4d` }} />
        <span className="absolute inset-y-[6px] left-0 rounded-r-sm" style={{ width: at(value), background: colors.ink }} />
        <span className="absolute inset-y-[2px] w-0.5 -translate-x-1/2 rounded-full" style={{ left: at(95), background: colors.ink }} />
      </div>
      <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums text-ink">{value.toFixed(1)}%</span>
    </div>
  );
}

/** Thin horizontal bar for small lists. HTML, because a chart this small is all watermark. */
export function Bar({ value, max, color, className }: { value: number; max: number; color: string; className?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className={cn("block h-1.5 w-full overflow-hidden rounded-full bg-surface2", className)} aria-hidden="true">
      <span className="block h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
    </span>
  );
}

export function ReplayBar({
  min,
  max,
  value,
  playing,
  label,
  onChange,
  onToggle,
}: {
  min: number;
  max: number;
  value: number;
  playing: boolean;
  label: string;
  onChange: (v: number) => void;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface2/50 p-3 sm:flex-row sm:items-center sm:gap-4">
      <button type="button" onClick={onToggle} aria-pressed={playing} className={cn(CONTROL, "shrink-0")}>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
          {playing ? (
            <>
              <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
            </>
          ) : (
            <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
          )}
        </svg>
        {playing ? "Pause replay" : "Play replay"}
      </button>
      <input
        type="range"
        min={min}
        max={max}
        step={60}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Replay time"
        aria-valuetext={label}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-brand"
      />
      <span className="shrink-0 font-mono text-xs tabular-nums text-ink">{label}</span>
    </div>
  );
}

// ---------------------------------------------------------------- world map with order pings

const MAP_PACKS: Pack[] = ["maps"];
const MAP_W = 715;
const MAP_H = 405;
/** The part of the world map with storefronts, in its own units. */
const MAP_WIN = { x0: 62, y0: 72, w: 640, h: 296 };

export interface Ping {
  id: string;
  x: number;
  y: number;
  /** Seconds per ping; busier storefronts ping faster. */
  period: number;
  size: number;
}

/**
 * The FusionMaps world map drawn larger than its box and cropped to the storefronts. It takes
 * pixel sizes so it never draws at 0 × 0, and stays mounted: theme and data changes restyle it
 * in place. Order pings sit on an HTML layer in the map's own units.
 */
export function OrderMap({ label, build, onReady, events, pings }: { label: string; build: () => object; onReady: (c: MapInstance) => void; events: FusionRenderProps["events"]; pings: Ping[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(MAP_PACKS, "world");
  const win = MAP_WIN;

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = width > 0 ? width / win.w : 0;
  const height = scale ? Math.round(win.h * scale) : 0;
  return (
    <div ref={box} role="group" aria-label={label} className="relative w-full overflow-hidden rounded-xl" style={{ height: height || 240 }}>
      {ready && scale > 0 ? (
        <div className="absolute" style={{ left: -win.x0 * scale, top: -win.y0 * scale, width: MAP_W * scale, height: MAP_H * scale }}>
          <MapInner width={Math.round(MAP_W * scale)} height={Math.round(MAP_H * scale)} build={build} onReady={onReady} events={events} />
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {pings.map((p) => (
              <span
                key={p.id}
                className="absolute rounded-full border-2 border-[#0f9e8e] [[data-theme=dark]_&]:border-[#28d9c5]"
                style={{
                  left: `${(p.x / MAP_W) * 100}%`,
                  top: `${(p.y / MAP_H) * 100}%`,
                  width: p.size,
                  height: p.size,
                  marginLeft: -p.size / 2,
                  marginTop: -p.size / 2,
                  animation: `ping ${p.period.toFixed(2)}s cubic-bezier(0, 0, 0.2, 1) infinite`,
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-surface2" />
      )}
    </div>
  );
}

const MapInner = memo(function MapInner({ width, height, build, onReady, events }: { width: number; height: number; build: () => object; onReady: (c: MapInstance) => void; events: FusionRenderProps["events"] }) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div style={{ width, height }}>
      <FusionRender
        packs={MAP_PACKS}
        map="world"
        type="maps/world"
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
            latest.current(chart as MapInstance);
          });
        }}
      />
    </div>
  );
});

// ---------------------------------------------------------------- sales stream (FusionTime)

const TIME_PACKS: Pack[] = ["timeseries"];

/**
 * FusionTime needs a DataTable, which is built asynchronously, so this chart manages its own
 * instance: it mounts once per theme or layout and swaps in a fresh table whenever `refresh` changes.
 */
export const StreamChart = memo(function StreamChart({
  rows,
  options,
  mount,
  refresh,
  label,
  className,
}: {
  rows: (string | number | null)[][];
  options: StreamOptions;
  mount: string;
  refresh: string;
  label: string;
  className: string;
}) {
  const [first, setFirst] = useState<{ key: string; ds: object } | null>(null);
  const chart = useRef<FusionChartInstance | null>(null);
  const ready = useRef(false);
  const latest = useRef({ rows, options });
  const busy = useRef(false);

  useEffect(() => {
    latest.current = { rows, options };
  });

  useEffect(() => {
    let active = true;
    ready.current = false;
    chart.current = null;
    const { rows: r, options: o } = latest.current;
    makeDataTable(r, STREAM_SCHEMA).then((table) => {
      if (active) setFirst({ key: mount, ds: streamSource(table, o) });
    });
    return () => {
      active = false;
    };
  }, [mount]);

  useEffect(() => {
    if (!ready.current || !chart.current || busy.current) return;
    let active = true;
    busy.current = true;
    const { rows: r, options: o } = latest.current;
    makeDataTable(r, STREAM_SCHEMA).then((table) => {
      busy.current = false;
      if (active && ready.current && chart.current) chart.current.setJSONData(streamSource(table, o));
    });
    return () => {
      active = false;
      busy.current = false;
    };
  }, [refresh]);

  if (!first || first.key !== mount) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
  return (
    <div role="img" aria-label={label} className={className}>
      <FusionRender
        key={first.key}
        packs={TIME_PACKS}
        type="timeseries"
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={first.ds}
        onRender={(c) => {
          chart.current = c;
          c.addEventListener?.("renderComplete", () => {
            ready.current = true;
          });
        }}
      />
    </div>
  );
});

// ---------------------------------------------------------------- SKU detail

export interface SkuView {
  name: string;
  code: string;
  brand: string;
  status: Status;
  statusLabel: string;
  stock: number;
  cover: string;
  sold: string;
  revenue: string;
  warehouses: { name: string; units: number }[];
}

export function SkuDetail({ sku, color, onClear }: { sku: SkuView | null; color: string; onClear: () => void }) {
  if (!sku)
    return (
      <p className="rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted">Click a bubble to see that SKU&apos;s stock in each warehouse</p>
    );
  const max = Math.max(1, ...sku.warehouses.map((w) => w.units));
  return (
    <div className="rounded-xl border border-line bg-surface2/50 p-3" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{sku.name}</p>
          <p className={LABEL}>
            {sku.brand} <span className="ml-1">{sku.code}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={sku.status} label={sku.statusLabel} />
          <button type="button" onClick={onClear} className="rounded-md px-1.5 py-0.5 text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
            Clear
          </button>
        </div>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-dim">Units left</dt>
          <dd className="tabular-nums text-ink">{Math.round(sku.stock).toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt className="text-dim">Cover</dt>
          <dd className="tabular-nums text-ink">{sku.cover}</dd>
        </div>
        <div>
          <dt className="text-dim">Sold through</dt>
          <dd className="tabular-nums text-ink">{sku.sold}</dd>
        </div>
        <div>
          <dt className="text-dim">Revenue today</dt>
          <dd className="tabular-nums text-ink">{sku.revenue}</dd>
        </div>
      </dl>
      <ul className="mt-3 grid grid-cols-1 gap-x-5 gap-y-1.5 text-xs sm:grid-cols-2" aria-label="Stock by warehouse">
        {sku.warehouses.map((w) => (
          <li key={w.name} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2">
            <span className="truncate text-muted">{w.name}</span>
            <Bar value={w.units} max={max} color={color} />
            <span className="text-right tabular-nums text-ink">{Math.round(w.units).toLocaleString("en-US")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
