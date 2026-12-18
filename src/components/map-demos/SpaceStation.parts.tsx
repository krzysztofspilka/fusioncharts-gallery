"use client";

import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { StatusIcon, useChartsReady, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { ALT_SCHEMA, CITY_COLOR, CRAFT_COLOR, GROUND_COLOR, NIGHT, PART_COLOR, PART_WORD, SUN } from "./SpaceStation.charts";
import type { CraftId, PartKind } from "./SpaceStation.orbit";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";
export const SELECT =
  "h-9 min-w-0 max-w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

/* ---------------------------------------------------------------- small readouts */

export function Reading({ label, value, unit, note, className }: { label: string; value: ReactNode; unit?: string; note?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-0.5 truncate text-lg font-light tabular-nums leading-tight tracking-tight text-ink">
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </dd>
      {note && <dd className="mt-0.5 truncate text-xs text-muted">{note}</dd>}
    </div>
  );
}

/** Sunlight or shadow, as an icon and a word. */
export function SunIcon({ sunlit, className }: { sunlit: boolean; className?: string }) {
  return sunlit ? (
    <svg
      viewBox="0 0 16 16"
      className={cn("size-3.5 shrink-0 text-[#965a00] [[data-theme=dark]_&]:text-[#ffd166]", className)}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="3" stroke="none" />
      <path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M3.5 12.5l1.1-1.1M11.4 4.6l1.1-1.1" fill="none" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" className={cn("size-3.5 shrink-0 text-muted", className)} fill="currentColor" aria-hidden="true">
      <path d="M10.6 2.4a5.8 5.8 0 1 0 3 9.6 5 5 0 0 1-3-9.6Z" />
    </svg>
  );
}

/* ---------------------------------------------------------------- who can see it now */

export interface Watcher {
  id: string;
  name: string;
  detail: string;
  status: Status;
  word: string;
  kind: "city" | "ground";
}

export function WatcherList({ rows, empty, onPick }: { rows: Watcher[]; empty: string; onPick: (id: string) => void }) {
  if (!rows.length)
    return (
      <p className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">
        <StatusIcon status="offline" /> {empty}
      </p>
    );
  return (
    <ul className="grid gap-1">
      {rows.map((r) => {
        const inner = (
          <>
            <StatusIcon status={r.status} className="mt-0.5" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-tight text-ink">{r.name}</span>
              <span className="mt-0.5 block truncate text-[11px] leading-tight text-muted">
                {r.word}, {r.detail}
              </span>
            </span>
          </>
        );
        return (
          <li key={r.id}>
            {r.kind === "city" ? (
              <button type="button" onClick={() => onPick(r.id)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-surface2">
                {inner}
              </button>
            ) : (
              <div className="flex items-start gap-2 px-2 py-1.5">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- legend */

function Key({ children, label }: { children: ReactNode; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {children}
      {label}
    </li>
  );
}

function LineKey({ color, dashed, alpha = 1, width = 2 }: { color: string; dashed?: boolean; alpha?: number; width?: number }) {
  return (
    <svg width="22" height="8" viewBox="0 0 22 8" className="shrink-0" aria-hidden="true">
      <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeOpacity={alpha} strokeWidth={width} strokeDasharray={dashed ? "5 4" : undefined} strokeLinecap="round" />
    </svg>
  );
}

export function MapLegend({ craft, mode }: { craft: CraftId; mode: ChartMode }) {
  const color = CRAFT_COLOR[craft][mode];
  const city = CITY_COLOR[mode];
  const night = NIGHT[mode];
  const ground = GROUND_COLOR[mode];
  return (
    <div className="mt-3 flex flex-wrap items-start gap-x-8 gap-y-3 text-xs text-muted">
      <div className="min-w-0">
        <p className={LABEL}>Orbit</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
          <Key label="Last orbit">
            <LineKey color={color} />
          </Key>
          <Key label="Next orbit">
            <LineKey color={color} dashed />
          </Key>
          <Key label="Can see it">
            <span className="size-3 rounded-full border" style={{ borderColor: color, backgroundColor: `${color}26` }} aria-hidden="true" />
          </Key>
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Cities</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
          <Key label="Visible pass now">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: city.visible, boxShadow: `0 0 0 3px ${city.visible}55` }} aria-hidden="true" />
          </Key>
          <Key label="Above the horizon">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: city.up }} aria-hidden="true" />
          </Key>
          <Key label="Tracking station">
            <svg width="11" height="10" viewBox="0 0 11 10" aria-hidden="true">
              <path d="M5.5 0.5 10.5 9.5H0.5Z" fill={ground.idle} />
            </svg>
          </Key>
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Sun</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
          <Key label="Overhead">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: SUN, boxShadow: `0 0 0 3px ${SUN}38` }} aria-hidden="true" />
          </Key>
          <Key label="Night side">
            <span className="flex h-2.5 w-7 overflow-hidden rounded-sm border border-line" aria-hidden="true">
              {night.alpha.map((a, i) => (
                <span key={i} className="flex-1" style={{ backgroundColor: night.color, opacity: Math.min(1, (a / 100) * (i + 1) * 1.6) }} />
              ))}
            </span>
          </Key>
        </ul>
      </div>
    </div>
  );
}

export function PassLegend({ mode }: { mode: ChartMode }) {
  const kinds: PartKind[] = ["visible", "day", "shadow"];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {kinds.map((k) => (
        <Key key={k} label={PART_WORD[k]}>
          <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: PART_COLOR[k][mode] }} aria-hidden="true" />
        </Key>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------- altitude history (FusionTime) */

const TIME_PACKS: Pack[] = ["timeseries"];


/**
 * FusionTime needs a DataTable, which is built asynchronously, so this chart keeps its own
 * instance: it mounts once per theme and layout and swaps in a fresh table whenever `refresh` changes.
 */
export const AltitudeChart = memo(function AltitudeChart({
  rows,
  build,
  version,
  refresh,
  label,
  className,
}: {
  rows: (string | number)[][];
  build: (table: unknown) => object;
  version: string;
  refresh: string;
  label: string;
  className: string;
}) {
  const [first, setFirst] = useState<{ key: string; ds: object } | null>(null);
  const chart = useRef<FusionChartInstance | null>(null);
  const ready = useRef(false);
  const latest = useRef({ rows, build });
  const busy = useRef(false);

  useEffect(() => {
    latest.current = { rows, build };
  });

  useEffect(() => {
    let active = true;
    ready.current = false;
    chart.current = null;
    const { rows: r, build: b } = latest.current;
    makeDataTable(r, ALT_SCHEMA).then((table) => {
      if (active) setFirst({ key: version, ds: b(table) });
    });
    return () => {
      active = false;
    };
  }, [version]);

  // The chart takes at most one fresh table a second.
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (timer.current) return;
    const push = () => {
      timer.current = null;
      const c = chart.current;
      if (!ready.current || !c || c.disposed || busy.current) {
        timer.current = setTimeout(push, 400);
        return;
      }
      busy.current = true;
      last.current = performance.now();
      const { rows: r, build: b } = latest.current;
      makeDataTable(r, ALT_SCHEMA).then((table) => {
        busy.current = false;
        const now = chart.current;
        if (ready.current && now && !now.disposed) now.setJSONData(b(table));
      });
    };
    timer.current = setTimeout(push, Math.max(0, 1000 - (performance.now() - last.current)));
  }, [refresh]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );

  if (!first || first.key !== version) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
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

/* ---------------------------------------------------------------- pass Gantt */

interface Layer {
  id: number;
  key: string;
  source: object;
  drawn: boolean;
  retired: number;
}

const RETIRE_MS = 1200;
const GANTT_PACKS: Pack[] = ["gantt"];

/**
 * The pass Gantt, redrawn from scratch for every change. FusionCharts' Gantt never finishes a
 * `setJSONData`, and with a percentage width it leaves a resize listener behind. So it takes a
 * measured pixel width, and each new frame draws on a hidden layer that replaces the old one
 * once it has finished, so it never flickers. While a layer draws, newer frames wait their turn.
 */
export function GanttFrame({ label, height, frame, build, events }: { label: string; height: number; frame: string; build: (width: number) => object; events?: FusionRenderProps["events"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(GANTT_PACKS);
  const [layers, setLayers] = useState<Layer[]>([]);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setWidth((cur) => (cur === 0 || Math.abs(cur - w) > 2 ? w : cur)), 200);
    });
    ro.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  const key = `${frame}|${width}|${height}`;
  const last = layers[layers.length - 1];
  if (ready && width > 0 && last?.key !== key && (!last || last.drawn)) {
    const id = layers.reduce((m, l) => Math.max(m, l.id), 0) + 1;
    setLayers([...layers, { id, key, source: build(width), drawn: false, retired: 0 }]);
  }

  const done = useCallback((id: number) => {
    const now = performance.now();
    setLayers((ls) => {
      const at = ls.findIndex((l) => l.id === id);
      if (at < 0) return ls;
      return ls.map((l, i) => (i === at ? { ...l, drawn: true } : i < at && !l.retired ? { ...l, retired: now } : l));
    });
    // Old layers stay mounted, hidden, until FusionCharts' own hover timers have run.
    setTimeout(() => setLayers((ls) => ls.filter((l) => !l.retired || performance.now() - l.retired < RETIRE_MS - 50)), RETIRE_MS);
  }, []);

  return (
    <div ref={box} role="group" aria-label={label} className="relative w-full" style={{ height }}>
      {layers.map((l) => {
        const visible = l.drawn && !l.retired;
        return (
          <div key={l.id} className="absolute inset-0" style={{ visibility: visible ? "visible" : "hidden" }} aria-hidden={visible ? undefined : true}>
            <LayerChart width={width} height={height} source={l.source} events={events} onDrawn={() => done(l.id)} />
          </div>
        );
      })}
      {!layers.some((l) => l.drawn) && <div className="absolute inset-0 animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
    </div>
  );
}

const LayerChart = memo(
  function LayerChart({ width, height, source, events, onDrawn }: { width: number; height: number; source: object; events?: FusionRenderProps["events"]; onDrawn: () => void }) {
    const latest = useRef(onDrawn);
    useEffect(() => {
      latest.current = onDrawn;
    });
    return (
      <FusionRender
        packs={GANTT_PACKS}
        type="gantt"
        width={String(width)}
        height={String(height)}
        dataFormat="json"
        dataSource={source}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current();
          });
        }}
      />
    );
  },
  (a, b) => a.width === b.width && a.height === b.height && a.source === b.source,
);
