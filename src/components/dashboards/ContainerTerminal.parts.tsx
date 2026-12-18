"use client";

import { memo, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusBadge, StatusIcon, statusText, useChartsReady, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { BASE_H, BASE_W, MAP_ALIAS, MAP_TYPE, PORT, project, type MapWindow } from "@/components/dashboards/ContainerTerminal.geo";
import {
  blockName,
  canMove,
  fmtTemp,
  quayText,
  REEFER_DEV,
  SECTIONS,
  span,
  when,
  YARD_ROWS,
  type Call,
  type Crane,
  type Level,
  type ReberthTest,
  type Sim,
} from "@/components/dashboards/ContainerTerminal.sim";
import { SERIES, type VesselMark } from "@/components/dashboards/ContainerTerminal.charts";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";
export const SELECT =
  "h-9 max-w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

export const toStatus = (l: Level): Status => l;

/* ---------- Keys and readings ---------- */

export function KeyList({ children, label = "Chart key", className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <ul className={cn("mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

export function Key({ color, label, kind = "box", dashed, alpha = 1 }: { color: string; label: string; kind?: "box" | "line" | "dot" | "tri" | "star" | "diamond"; dashed?: boolean; alpha?: number }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {kind === "line" ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : kind === "dot" ? (
        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color, opacity: alpha }} aria-hidden="true" />
      ) : kind === "tri" ? (
        <svg width="10" height="10" viewBox="0 0 10 10" className="shrink-0" aria-hidden="true">
          <path d="M5 1 9 9H1Z" fill={color} />
        </svg>
      ) : kind === "diamond" ? (
        <svg width="10" height="10" viewBox="0 0 10 10" className="shrink-0" aria-hidden="true">
          <path d="M5 0.5 9.5 5 5 9.5 0.5 5Z" fill={color} />
        </svg>
      ) : kind === "star" ? (
        <svg width="11" height="11" viewBox="0 0 10 10" className="shrink-0" aria-hidden="true">
          <path d="M5 0.6 6.3 3.6 9.5 3.8 7 5.9 7.8 9.2 5 7.4 2.2 9.2 3 5.9 0.5 3.8 3.7 3.6Z" fill={color} />
        </svg>
      ) : (
        <span className="h-2 w-3 shrink-0 rounded-sm" style={{ backgroundColor: color, opacity: alpha }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function Reading({ label, value, unit, status, note, color }: { label: string; value: string; unit?: string; status?: Level | null; note?: ReactNode; color?: string }) {
  const st = status && status !== "normal" ? toStatus(status) : null;
  return (
    <div className="min-w-0">
      <dt className={cn(LABEL, "flex items-center gap-1.5")}>
        {color && <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
        {label}
      </dt>
      <dd className={cn("mt-0.5 flex items-center gap-1 text-lg font-light tabular-nums leading-tight tracking-tight", st ? statusText(st) : "text-ink")}>
        {st && <StatusIcon status={st} className="size-3.5" />}
        {value}
        {unit && <span className="ml-0.5 text-xs text-dim">{unit}</span>}
      </dd>
      {note && <dd className="mt-0.5 truncate text-[11px] text-dim">{note}</dd>}
    </div>
  );
}

/* ---------- Gantt frame ---------- */

interface Layer {
  id: number;
  key: string;
  source: object;
  drawn: boolean;
  retired: number;
}

const RETIRE_MS = 1200;

/**
 * The berth plan, redrawn from scratch for every update. FusionCharts' Gantt never finishes a
 * `setJSONData`, and with a percentage width it leaves a resize listener behind. So it takes a
 * measured pixel width, and each new frame draws on a hidden layer that replaces the old one
 * once it has finished, so it never flickers.
 */
export function GanttFrame({
  packs,
  label,
  height,
  frame,
  build,
  events,
  boxRef,
  onWidth,
}: {
  packs: Pack[];
  label: string;
  height: number;
  frame: string;
  build: (width: number) => object;
  events: FusionRenderProps["events"];
  boxRef?: RefObject<HTMLDivElement | null>;
  /** Told the measured width, so the page can choose how many days fit. */
  onWidth?: (width: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(packs);
  const [layers, setLayers] = useState<Layer[]>([]);
  const report = useRef(onWidth);
  useEffect(() => {
    report.current = onWidth;
  });

  useEffect(() => {
    const el = box.current;
    if (boxRef) boxRef.current = el;
    if (!el || typeof ResizeObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setWidth((cur) => (cur === 0 || Math.abs(cur - w) > 2 ? w : cur));
        report.current?.(w);
      }, 200);
    });
    ro.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      ro.disconnect();
    };
  }, [boxRef]);

  const key = `${frame}|${width}|${height}`;
  const last = layers[layers.length - 1];
  // One layer draws at a time: a chart disposed mid-draw throws, so newer frames wait their turn.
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
            <LayerChart packs={packs} width={width} height={height} source={l.source} events={events} onDrawn={() => done(l.id)} />
          </div>
        );
      })}
      {!layers.some((l) => l.drawn) && <div className="absolute inset-0 animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
    </div>
  );
}

const LayerChart = memo(
  function LayerChart({ packs, width, height, source, events, onDrawn }: { packs: Pack[]; width: number; height: number; source: object; events: FusionRenderProps["events"]; onDrawn: () => void }) {
    const latest = useRef(onDrawn);
    useEffect(() => {
      latest.current = onDrawn;
    });
    return (
      <FusionRender
        packs={packs}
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
  (a, b) => a.source === b.source && a.width === b.width && a.height === b.height,
);

/* ---------- Approaching vessels map ---------- */

const MAP_PACKS: Pack[] = ["maps"];

export type MapInstance = FusionChartInstance & {
  addMarker?: (item: Record<string, string>) => void;
  removeMarker?: (id: string) => void;
  updateMarker?: (id: string, item: Record<string, string>) => void;
};

/**
 * The FusionMaps Europe map, drawn larger than its box and cropped to the sea approaches.
 * It takes pixel sizes, so it never draws a first frame at 0 × 0, and it stays mounted.
 * Sea lanes and names sit on layers in the map's own units, so they line up with the markers.
 */
export function CropMap({
  win,
  label,
  build,
  onReady,
  events,
  overlay,
  labels,
}: {
  win: MapWindow;
  label: string;
  build: () => object;
  onReady: (chart: MapInstance) => void;
  events: FusionRenderProps["events"];
  overlay: ReactNode;
  labels: (scale: number) => ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(MAP_PACKS, MAP_ALIAS);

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
    <div ref={box} role="group" aria-label={label} className="relative w-full overflow-hidden rounded-xl bg-surface2/40" style={{ height: height || 300 }}>
      {ready && scale > 0 && (
        <div className="absolute" style={{ left: -win.x0 * scale, top: -win.y0 * scale, width: BASE_W * scale, height: BASE_H * scale }}>
          <MapInner width={Math.round(BASE_W * scale)} height={Math.round(BASE_H * scale)} build={build} onReady={onReady} events={events} />
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${BASE_W} ${BASE_H}`} aria-hidden="true">
            {overlay}
          </svg>
          {labels(scale)}
        </div>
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
        map={MAP_ALIAS}
        type={MAP_TYPE}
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

/** Dashed lanes from each inbound vessel to the anchorage. */
export function Lanes({ marks, mode, selected }: { marks: VesselMark[]; mode: ChartMode; selected: string | null }) {
  return (
    <>
      {marks.map((v) => {
        const pts = v.path;
        if (!pts || pts.length < 2) return null;
        const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
        const on = v.call.id === selected;
        return <path key={v.call.id} d={d} fill="none" stroke={on ? SERIES.violet[mode] : SERIES.blue[mode]} strokeOpacity={on ? 0.95 : 0.45} strokeWidth={on ? 0.9 : 0.55} strokeDasharray="1.6 1.4" />;
      })}
    </>
  );
}

/** The terminal's name and the selected vessel's name, as HTML over the map. */
export function MapLabels({ scale, marks, selected }: { scale: number; marks: VesselMark[]; selected: string | null }) {
  const port = project(PORT.lat, PORT.lon);
  const sel = marks.find((m) => m.call.id === selected);
  const sp = sel ? project(sel.lat, sel.lon) : null;
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <span className="absolute whitespace-nowrap rounded bg-surface/80 px-1 font-mono text-[10px] leading-4 text-ink" style={{ left: port.x * scale + 10, top: port.y * scale - 8 }}>
        Westmaas
      </span>
      {sel && sp && (
        <span className="absolute whitespace-nowrap rounded bg-surface/85 px-1 text-[11px] font-medium leading-4 text-ink" style={{ left: sp.x * scale + 9, top: sp.y * scale - 20 }}>
          {sel.call.vessel}
        </span>
      )}
    </div>
  );
}

/* ---------- Vessel detail: crane split and bay plan ---------- */

/**
 * Bay plan progress. The vessel's bays are split into one stretch per planned crane gang.
 * Each stretch fills bay by bay, and the crane working it is named above it.
 */
export function BayPlan({ call, cranes, mode }: { call: Call; cranes: { i: number; q: Crane }[]; mode: ChartMode }) {
  const f = call.done / call.moves;
  const gangs = Math.max(1, call.planCranes);
  const edges = Array.from({ length: gangs + 1 }, (_, g) => Math.round((g * call.bays) / gangs));
  const bays = Array.from({ length: call.bays }, (_, b) => {
    const g = edges.findIndex((e, k) => k < gangs && b >= e && b < edges[k + 1]);
    const size = edges[g + 1] - edges[g];
    return Math.min(1, Math.max(0, f * size - (b - edges[g])));
  });
  const sorted = [...cranes].sort((a, b) => a.q.pos - b.q.pos);
  const who = (g: number) => sorted.filter((_, k) => Math.min(gangs - 1, Math.floor((k * gangs) / Math.max(1, sorted.length))) === g);
  const teal = SERIES.teal[mode];
  const cols = { gridTemplateColumns: `repeat(${call.bays}, minmax(0, 1fr))` };
  return (
    <div role="img" aria-label={`Bay plan of ${call.vessel}, ${call.bays} bays, ${Math.round(f * 100)}% of moves done`}>
      <div className="grid gap-x-[3px]" style={cols} aria-hidden="true">
        {Array.from({ length: gangs }, (_, g) => {
          const crew = who(g);
          const range = `${String(edges[g] * 2 + 1).padStart(2, "0")}–${String((edges[g + 1] - 1) * 2 + 1).padStart(2, "0")}`;
          return (
            <div key={g} className="mb-1.5 min-w-0 border-t-2 pt-1" style={{ gridColumn: `${edges[g] + 1} / ${edges[g + 1] + 1}`, borderColor: crew.length ? teal : "var(--border-strong)" }}>
              <p className="flex items-baseline justify-between gap-1 px-0.5 text-[11px] leading-4">
                <span className={cn("truncate font-mono", crew.length ? "text-ink" : "text-dim")}>{crew.length ? crew.map((c) => c.q.id).join(" ") : "No crane"}</span>
                <span className="hidden shrink-0 font-mono tabular-nums text-dim sm:inline">{range}</span>
              </p>
            </div>
          );
        })}
        {bays.map((p, b) => (
          <div key={b} className="relative h-8 overflow-hidden rounded-[3px] bg-surface2" title={`Bay ${String(b * 2 + 1).padStart(2, "0")}, ${Math.round(p * 100)}% done`}>
            <span className="absolute inset-x-0 bottom-0" style={{ height: `${p * 100}%`, backgroundColor: teal, opacity: p >= 1 ? 0.85 : 0.6 }} />
          </div>
        ))}
        {bays.map((_, b) => (
          <span key={`n${b}`} className={cn("mt-1 text-center font-mono text-[10px] leading-3 text-dim", b % 4 !== 0 && b !== call.bays - 1 && "invisible lg:visible")}>
            {String(b * 2 + 1).padStart(2, "0")}
          </span>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[11px] text-dim">
        <span>Bow</span>
        <span>Bay numbers, stern to the right</span>
      </p>
    </div>
  );
}

const CRANE_WORD: Record<Crane["state"], string> = { working: "Working", idle: "Idle", moving: "Moving", paused: "Paused", fault: "Fault" };
export function CraneSplit({ call, cranes, rates }: { call: Call; cranes: { i: number; q: Crane }[]; rates: number[] }) {
  if (!cranes.length)
    return (
      <p className="rounded-lg border border-dashed border-line px-3 py-3 text-xs text-muted">
        No cranes yet. {call.planCranes} are planned and assigned when it berths.
      </p>
    );
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2" aria-label={`Cranes working ${call.vessel}`}>
      {cranes.map(({ i, q }) => {
        const lvl: Level = q.state === "paused" || q.state === "fault" ? "critical" : q.state === "working" && rates[i] < 22 ? "watch" : "normal";
        return (
          <li key={i} className="min-w-0 rounded-lg border border-line bg-surface2/40 px-3 py-2">
            <p className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink">{q.id}</span>
              <span className={cn("inline-flex shrink-0 items-center gap-1 text-[11px]", lvl === "normal" ? "text-dim" : statusText(toStatus(lvl)))}>
                {lvl !== "normal" && <StatusIcon status={toStatus(lvl)} className="size-3" />}
                {CRANE_WORD[q.state]}
              </span>
            </p>
            <p className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-lg font-light tabular-nums leading-tight text-ink">
                {call.byCrane[i].toLocaleString("en-US")}
                <span className="ml-1 text-[11px] text-dim">moves</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-dim">{Math.round(rates[i])}/h</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Re-berth test ---------- */

export function ReberthBar({
  s,
  call,
  test,
  onShift,
  onApply,
  onClear,
  disabled,
}: {
  s: Sim;
  call: Call;
  test: ReberthTest | null;
  onShift: (dt: number, dsec: number) => void;
  onApply: () => void;
  onClear: () => void;
  disabled: boolean;
}) {
  const movable = canMove(call) && !disabled;
  const status: Status = !test ? "normal" : test.blocked ? "watch" : test.ok ? "normal" : "critical";
  return (
    <div className="rounded-xl border border-line bg-surface2/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink">Test a re-berth</p>
        <p className="text-xs text-dim">{movable ? "Drag the vessel in the plan, or use these buttons" : disabled ? "Not available in replay" : "Only vessels not yet alongside can move"}</p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={`Move ${call.vessel} in the plan`}>
        <button type="button" className={CONTROL} disabled={!movable} onClick={() => onShift(-60, 0)}>
          1 h earlier
        </button>
        <button type="button" className={CONTROL} disabled={!movable} onClick={() => onShift(60, 0)}>
          1 h later
        </button>
        <button type="button" className={CONTROL} disabled={!movable} onClick={() => onShift(0, -1)}>
          100 m toward 0 m
        </button>
        <button type="button" className={CONTROL} disabled={!movable} onClick={() => onShift(0, 1)}>
          100 m toward {SECTIONS * 100} m
        </button>
      </div>
      {test && (
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between" aria-live="polite">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
              <StatusBadge status={status} label={test.blocked ? "Not possible" : test.ok ? "Clear" : "Clashes"} />
              {quayText(test.sec, test.len)}, {when(test.from, s.t)} to {when(test.to, s.t)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {test.blocked
                ? test.blocked
                : test.ok
                  ? test.cleared.length
                    ? `Clears the clash with ${test.cleared[0]}${test.cleared.length > 1 ? " and more" : ""}`
                    : "No other vessel needs this quay then"
                  : `Overlaps ${test.clashes[0].vessel} for ${span(test.clashes[0].minutes)}${test.clashes.length > 1 ? `, and ${test.clashes.length - 1} more` : ""}`}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" className={cn(CONTROL, test.ok && !test.blocked && "border-brand bg-brand text-white hover:border-brand")} disabled={!!test.blocked || disabled} onClick={onApply}>
              Apply re-berth
            </button>
            <button type="button" className={CONTROL} onClick={onClear}>
              Clear test
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Yard block detail ---------- */

export function BlockDetail({
  index,
  util,
  grid,
  reefers,
  onReefer,
  selectedReefer,
}: {
  index: number;
  util: number;
  grid: number[][];
  reefers: { id: string; setpoint: number; temp: number; dev: number; kind: "ok" | "temp" | "power" }[];
  onReefer: (id: string) => void;
  selectedReefer: string | null;
}) {
  const row = Math.floor(index / 10);
  const kind = YARD_ROWS[row].kind;
  const level: Level = util > 92 ? "critical" : util > 85 ? "watch" : "normal";
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink">Block {blockName(index)}</p>
          <p className={LABEL}>{kind} stacks</p>
        </div>
        <StatusBadge status={toStatus(level)} label={`${util.toFixed(1)}% full`} />
      </div>
      <p className={cn(LABEL, "mt-3")}>Stack height by bay and row</p>
      <div className="mt-1.5 grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${grid.length}, minmax(0, 1fr))` }} role="img" aria-label={`Stack heights in block ${blockName(index)}, 12 bays by 6 rows, up to 5 high`}>
        {grid.map((bay, b) => (
          <div key={b} className="grid gap-[2px]">
            {bay.map((h, k) => (
              <span key={k} className="flex h-4 items-center justify-center rounded-[2px] font-mono text-[9px] tabular-nums" style={{ backgroundColor: `color-mix(in oklab, var(--brand-2) ${h * 16}%, var(--surface-2))`, color: h >= 4 ? "#ffffff" : "var(--text-dim)" }}>
                {h || ""}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-dim">Numbers are boxes high, up to 5</p>
      {kind === "Reefer" ? (
        <>
          <p className={cn(LABEL, "mt-3")}>Reefers in this block</p>
          <ul className="mt-1.5 space-y-1" aria-label={`Reefers in block ${blockName(index)}`}>
            {reefers.map((r) => {
              const lvl: Level = r.kind !== "ok" && r.dev > REEFER_DEV ? "watch" : "normal";
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onReefer(r.id)}
                    aria-pressed={selectedReefer === r.id}
                    className={cn("flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs transition", selectedReefer === r.id ? "border-brand/60 bg-brand/5" : "border-line hover:border-line-strong")}
                  >
                    <span className="font-mono text-ink">{r.id}</span>
                    <span className="text-dim">Set {fmtTemp(r.setpoint)}</span>
                    <span className={cn("ml-auto inline-flex items-center gap-1 tabular-nums", lvl === "watch" ? statusText("watch") : "text-muted")}>
                      {lvl === "watch" && <StatusIcon status="watch" className="size-3" />}
                      {r.kind === "power" ? "No power" : `${r.dev >= 0 ? "+" : "−"}${Math.abs(r.dev).toFixed(1)} °C`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-xs text-muted">No reefer plugs in this block. Reefers stand in row R.</p>
      )}
    </div>
  );
}
