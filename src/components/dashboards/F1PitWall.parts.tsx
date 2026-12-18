"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { CONTROL, StatusBadge, StatusIcon, statusText, TONE_DOT, type Status } from "@/components/dashboards/kit";
import { COMPOUNDS, DRIVERS, type Compound, type PitStop } from "@/components/dashboards/F1PitWall.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const TIME_PACKS: Pack[] = ["timeseries"];

/** One legend entry: a line, a dashed line, a swatch or a star. */
export function Key({ color, label, kind = "line" }: { color: string; label: string; kind?: "line" | "dash" | "swatch" | "faint" | "star" | "band" }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {kind === "line" && <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
      {kind === "dash" && <span className="w-4 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden="true" />}
      {kind === "swatch" && <span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />}
      {kind === "faint" && <span className="size-2.5 rounded-sm border" style={{ borderColor: color, backgroundColor: `${color}44` }} aria-hidden="true" />}
      {kind === "band" && <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: `${color}33` }} aria-hidden="true" />}
      {kind === "star" && (
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          <path d="M6 .8 7.5 4.3l3.7.3-2.8 2.4.9 3.7L6 8.7 2.7 10.7l.9-3.7L.8 4.6l3.7-.3Z" fill={color} />
        </svg>
      )}
      {label}
    </li>
  );
}

export function KeyList({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul aria-label={label} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted", className)}>
      {children}
    </ul>
  );
}

export function Reading({ label, value, unit, note, status }: { label: string; value: string; unit?: string; note?: string; status?: Status }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className={cn("mt-0.5 text-lg font-light tabular-nums tracking-tight", status && status !== "normal" ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </dd>
      {note && <dd className="truncate text-xs text-muted">{note}</dd>}
    </div>
  );
}

export function CompoundChip({ c, color }: { c: Compound; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-grid size-4 place-items-center rounded-full border-2 text-[8px] font-bold leading-none text-ink" style={{ borderColor: color }} aria-hidden="true">
        {c}
      </span>
      {COMPOUNDS[c].name}
    </span>
  );
}

/** The stop a visitor picked from the race trace or the list under it. */
export function PitDetail({ stop, onClose }: { stop: PitStop; onClose: () => void }) {
  const moved = stop.after === null ? null : stop.before - stop.after;
  const status: Status = moved === null ? "offline" : moved < 0 ? "watch" : "normal";
  const change = moved === null ? "Still on the out-lap" : moved === 0 ? `Held P${stop.after}` : moved > 0 ? `Gained ${moved}, P${stop.before} to P${stop.after}` : `Lost ${-moved}, P${stop.before} to P${stop.after}`;
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface2/60 p-3" role="region" aria-label={`Pit stop details for ${DRIVERS[stop.car].name}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink">
          {DRIVERS[stop.car].name}, lap {stop.lap}
        </p>
        <button type="button" onClick={onClose} className="rounded-md px-1.5 text-xs text-muted transition hover:text-ink" aria-label="Close pit stop details">
          Close
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Reading label="Stationary" value={stop.still.toFixed(1)} unit="s" status={stop.still > 4 ? "watch" : undefined} />
        <Reading label="Pit loss" value={stop.loss.toFixed(1)} unit="s" note={stop.under === "sc" ? "Under safety car" : stop.under === "vsc" ? "Under VSC" : "Green flag"} />
        <Reading label="Tyres" value={COMPOUNDS[stop.to].name} note={`From ${COMPOUNDS[stop.from].name.toLowerCase()}`} />
        <div className="min-w-0">
          <dt className={LABEL}>Positions</dt>
          <dd className="mt-1">
            <StatusBadge status={status} label={change} />
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function PitChips({ stops, picked, onPick, colorOf }: { stops: PitStop[]; picked: string | null; onPick: (id: string) => void; colorOf: (car: number) => string }) {
  if (stops.length === 0) return <p className="text-xs text-muted">No stops yet for the watched cars</p>;
  return (
    <ul aria-label="Pit stops of the watched cars" className="flex flex-wrap gap-1.5">
      {stops.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onPick(s.id)}
            aria-pressed={picked === s.id}
            className={cn("inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs transition", picked === s.id ? "border-brand bg-brand/10 text-ink" : "border-line text-muted hover:text-ink")}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: colorOf(s.car) }} aria-hidden="true" />
            {DRIVERS[s.car].code} lap {s.lap}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ReplayBar({ lap, max, playing, onLap, onToggle }: { lap: number; max: number; playing: boolean; onLap: (lap: number) => void; onToggle: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface2/50 px-3 py-2">
      <button type="button" onClick={onToggle} aria-pressed={playing} className={CONTROL}>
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
        {playing ? "Pause replay" : "Play laps"}
      </button>
      <label className="flex min-w-[200px] flex-1 items-center gap-3 text-xs text-muted">
        <span className="shrink-0">Lap</span>
        <input
          type="range"
          min={1}
          max={Math.max(1, max)}
          value={Math.min(lap, Math.max(1, max))}
          onChange={(e) => onLap(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-brand"
          aria-label="Replay lap"
        />
        <span className="w-16 shrink-0 text-right font-mono tabular-nums text-ink">
          {lap} of {max}
        </span>
      </label>
    </div>
  );
}

export function RejoinLabel({ pos, car, gap, status, word }: { pos: number; car: number; gap: number; status: Status; word: string }) {
  const side = gap < 0 ? "ahead" : "behind";
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="min-w-0 truncate text-ink">
        <span className="font-mono tabular-nums text-muted">P{pos}</span> {DRIVERS[car].short}
        <span className="text-muted">
          , {Math.abs(gap) >= 10 ? "over 10" : Math.abs(gap).toFixed(1)} s {side}
        </span>
      </span>
      <span className={cn("inline-flex shrink-0 items-center gap-1 font-medium", statusText(status))}>
        <StatusIcon status={status} className="size-3" />
        {word}
      </span>
    </div>
  );
}

const STATUS_TONE = { normal: "ok", watch: "warn", critical: "bad", offline: "info" } as const;

/**
 * A bullet graph of the projected gap after a stop: red under 1 s, amber to 2.5 s, green beyond,
 * with the 1 s DRS line as the target. HTML, because a chart this small would be mostly watermark.
 */
export function GapBullet({ gap, max }: { gap: number; max: number }) {
  const v = Math.min(max, Math.abs(gap));
  const at = (x: number) => `${(x / max) * 100}%`;
  return (
    <div aria-hidden="true" className="mt-1">
      <div className="relative h-3 overflow-hidden rounded-sm">
        <span className="absolute inset-y-0 left-0 bg-[#e5384c]/45 [[data-theme=dark]_&]:bg-[#ff5d6c]/55" style={{ width: at(1) }} />
        <span className="absolute inset-y-0 bg-[#e08e0b]/40 [[data-theme=dark]_&]:bg-[#f5a623]/50" style={{ left: at(1), width: at(1.5) }} />
        <span className="absolute inset-y-0 right-0 bg-[#1fae6a]/28 [[data-theme=dark]_&]:bg-[#3dd68c]/35" style={{ left: at(2.5) }} />
        <span className="absolute inset-y-[3px] left-0 rounded-r-sm bg-ink/90" style={{ width: at(v) }} />
        <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: at(1) }} />
      </div>
      <div className="relative mt-0.5 h-3 font-mono text-[10px] text-dim">
        {[0, 2, 4, 6, 8, 10].filter((t) => t <= max).map((t) => (
          <span key={t} className={cn("absolute", t === 0 ? "left-0" : t === max ? "right-0" : "-translate-x-1/2")} style={t === 0 || t === max ? undefined : { left: at(t) }}>
            {t} s
          </span>
        ))}
      </div>
    </div>
  );
}

/** Battery charge as a vertical bar, coloured by its status. */
export function BatteryBar({ soc, status, label }: { soc: number; status: Status; label: string }) {
  const pct = Math.max(0, Math.min(100, soc));
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="flex h-full min-h-[180px] items-stretch gap-1.5">
      <div className="relative w-8 overflow-hidden rounded-md border border-line bg-surface2">
        <div className={cn("absolute inset-x-0 bottom-0 transition-[height] duration-700", TONE_DOT[STATUS_TONE[status]])} style={{ height: `${pct}%` }} />
      </div>
      <div className="flex flex-col justify-between py-0.5 font-mono text-[10px] text-dim" aria-hidden="true">
        <span>100%</span>
        <span>50%</span>
        <span>0%</span>
      </div>
    </div>
  );
}

/**
 * A chart drawn at the pixel size of its box instead of 100%. FusionCharts' Gantt keeps listening for
 * window resizes after it is disposed when it is sized in percent, which throws on the next resize.
 * Sized in pixels it never registers that listener; a ResizeObserver passes new sizes in instead.
 * It is redrawn from scratch whenever `version` changes, so pass a key that changes with the data.
 */
export function PixelChart({
  packs,
  type,
  label,
  className,
  version,
  build,
  onChart,
  onReady,
}: {
  packs: Pack[];
  type: string;
  label: string;
  className: string;
  version: string;
  build: () => object;
  onChart?: (chart: FusionChartInstance) => void;
  onReady?: (chart: FusionChartInstance) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      const h = Math.floor(entry.contentRect.height);
      if (w > 0 && h > 0) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} role="img" aria-label={label} className={className}>
      {size ? (
        <PixelMounted key={version} packs={packs} type={type} w={size.w} h={size.h} build={build} onChart={onChart} onReady={onReady} />
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />
      )}
    </div>
  );
}

function PixelMounted({
  packs,
  type,
  w,
  h,
  build,
  onChart,
  onReady,
}: {
  packs: Pack[];
  type: string;
  w: number;
  h: number;
  build: () => object;
  onChart?: (chart: FusionChartInstance) => void;
  onReady?: (chart: FusionChartInstance) => void;
}) {
  // Built once per mount from the props of the render that mounted it, so a new key always draws fresh data.
  const [dataSource] = useState(build);
  return (
    <FusionRender
      packs={packs}
      type={type}
      width={String(w)}
      height={String(h)}
      dataFormat="json"
      dataSource={dataSource}
      onRender={(chart) => {
        onChart?.(chart);
        let drawn = false;
        chart.addEventListener?.("renderComplete", () => {
          if (drawn) return;
          drawn = true;
          onReady?.(chart);
        });
      }}
    />
  );
}

type TimeEvents = Record<string, (event: { sender: FusionChartInstance; data?: unknown }) => void>;

/**
 * The race trace. FusionTime needs a DataTable, which is built asynchronously, so this wrapper
 * mounts the chart once per `version` and then swaps its data in place whenever `dataKey` changes.
 */
export const RaceTrace = memo(RaceTraceChart, (a, b) => a.version === b.version && a.dataKey === b.dataKey && a.label === b.label && a.className === b.className);

function RaceTraceChart({
  version,
  dataKey,
  build,
  label,
  className,
  onMarker,
  onSelection,
}: {
  version: string;
  dataKey: string;
  build: () => Promise<object>;
  label: string;
  className: string;
  onMarker: (start: number, label: string) => void;
  onSelection: (from: number, to: number) => void;
}) {
  const [initial, setInitial] = useState<{ version: string; ds: object } | null>(null);
  const chart = useRef<(FusionChartInstance) | null>(null);
  const ready = useRef(false);
  /** When data was last set. FusionTime reports its own window as a selection right after, which is not the visitor's doing. */
  const setAt = useRef(0);
  const applied = useRef("");
  const latest = useRef({ build, dataKey, onMarker, onSelection });
  useEffect(() => {
    latest.current = { build, dataKey, onMarker, onSelection };
  });

  useEffect(() => {
    let active = true;
    chart.current = null;
    ready.current = false;
    const key = latest.current.dataKey;
    latest.current.build().then((ds) => {
      if (!active) return;
      applied.current = key;
      setInitial({ version, ds });
    });
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    const c = chart.current;
    if (!ready.current || !c || c.disposed || applied.current === dataKey) return;
    let active = true;
    latest.current.build().then((ds) => {
      const now = chart.current;
      if (!active || !now || now.disposed) return;
      setAt.current = performance.now();
      now.setJSONData(ds);
      applied.current = dataKey;
    });
    return () => {
      active = false;
    };
  }, [dataKey]);

  const events = useMemo<TimeEvents>(
    () => ({
      timeMarkerClick: (e) => {
        const d = e.data as { start?: number; label?: string } | undefined;
        if (d && typeof d.start === "number") latest.current.onMarker(d.start, d.label ?? "");
      },
      selectionChange: (e) => {
        if (performance.now() - setAt.current < 1500) return;
        const d = e.data as { start?: number; end?: number } | undefined;
        if (d && typeof d.start === "number" && typeof d.end === "number") latest.current.onSelection(d.start, d.end);
      },
    }),
    [],
  );

  return (
    <div role="group" aria-label={label} className={className}>
      {initial && initial.version === version ? (
        <FusionRender
          key={version}
          packs={TIME_PACKS}
          type="timeseries"
          width="100%"
          height="100%"
          dataFormat="json"
          dataSource={initial.ds}
          events={events}
          fallback={<div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
          onRender={(c) => {
            setAt.current = performance.now();
            chart.current = c;
            c.addEventListener?.("renderComplete", () => {
              ready.current = true;
            });
          }}
        />
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />
      )}
    </div>
  );
}
