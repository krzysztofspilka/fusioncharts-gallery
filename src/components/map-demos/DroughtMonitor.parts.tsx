"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { alive, LiveChart, MAP_REDRAW_GAP, StatusIcon, TONE_TEXT, useChartsReady } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  blankSource,
  CAT_COLOR,
  CHANGE_COLOR,
  countySource,
  cylinderSource,
  LOW,
  levelTone,
  nationalSource,
  reservoirRadius,
  SEVERE_RAMP,
  WATER,
  type Frame,
  type View,
} from "./DroughtMonitor.charts";
import { fallbackCounties, readCounties, STATE_BY_CODE, US_ALIAS, type CountyShape, type StateFrame } from "./DroughtMonitor.geo";
import { CAT_CODE, CAT_NAME, dateText, LOW_LEVEL, WEEKS, YEAR_START, type CountyModel } from "./DroughtMonitor.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];
const WIDGETS: Pack[] = ["widgets"];

type Instance = FusionChartInstance & {
  apiInstance?: {
    config?: { baseScaleFactor?: number };
    getDatasets?: () => { getName?: () => string; components?: { data?: Record<string, { config?: object }> | { config?: object }[] } }[];
  };
};

/* The hero map ------------------------------------------------------------------------------------ */

export interface Counties {
  cm: CountyModel;
  frame: StateFrame;
}

interface MapProps {
  view: View;
  frame: Frame;
  counties: Record<string, Counties>;
  height: number;
  labelFor: (view: View) => string;
  onDrill: (code: string) => void;
  onCounty: (code: string, id: string) => void;
  onReservoir: (id: string) => void;
  onShapes: (code: string, read: { shapes: CountyShape[]; box: [number, number, number, number] }) => void;
  /** Called once the national map has drawn. */
  onFirstDraw: () => void;
}

/**
 * The national map stays mounted, hidden while a state is open, so the way back is instant. Each
 * state map opened stays mounted and hidden too: disposing a map logs errors from FusionCharts'
 * roll-out timer, and a remounted state map draws its labels at NaN.
 */
export const DroughtMap = memo(function DroughtMap(props: MapProps) {
  const usReady = useChartsReady(MAP_PACKS, US_ALIAS);
  const drilled = props.view !== "US";
  const [opened, setOpened] = useState<string[]>([]);
  if (drilled && !opened.includes(props.view)) setOpened([...opened, props.view]);
  return (
    <div className="dm-map relative" style={{ height: props.height }}>
      {/* The week stamp is an annotation drawn above the map: let the pointer through to it. */}
      <style>{`.dm-map g[class$="-dm-stamp"]{pointer-events:none}.dm-map path{cursor:pointer}`}</style>
      <div className={cn("h-full", drilled && "invisible")} aria-hidden={drilled || undefined}>
        {usReady ? <MountedMap {...props} view="US" active={!drilled} /> : <Skeleton height={props.height} />}
      </div>
      {opened.map((code) => (
        <div key={code} className={cn("absolute inset-0", props.view !== code && "invisible")} aria-hidden={props.view !== code || undefined}>
          <StateMap {...props} view={code} active={props.view === code} />
          {props.view === code && !props.counties[code] && <p className="absolute left-3 top-3 text-xs text-muted">Loading counties</p>}
        </div>
      ))}
    </div>
  );
});

function Skeleton({ height }: { height: number }) {
  return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
}

function StateMap(props: MapProps & { active: boolean }) {
  const ready = useChartsReady(MAP_PACKS, STATE_BY_CODE[props.view].alias);
  return ready ? <MountedMap {...props} /> : <Skeleton height={props.height} />;
}

/** How long a redraw waits while the pointer rests on the map: a redraw closes an open tooltip. */
const HOVER_HOLD_MS = 5000;

function entityConfigs(chart: Instance): { configs: object[]; scale: number } | null {
  try {
    const api = chart.apiInstance;
    const sets = api?.getDatasets?.() ?? [];
    const ents = sets.find((d) => d?.getName?.() === "entities");
    const data = ents?.components?.data;
    if (!data) return null;
    const list = Array.isArray(data) ? data : Object.values(data);
    const configs = list.map((d) => d?.config).filter((c): c is object => !!c);
    const scale = Number(api?.config?.baseScaleFactor) || 1;
    return configs.length ? { configs, scale } : null;
  } catch {
    return null;
  }
}

/**
 * True when the map's entities carry no values: FusionCharts retries the chart's first data every 100 ms
 * until the chart is ready, and a late retry can land after a frame was drawn, putting the blank map back.
 */
function lostFrame(chart: Instance): boolean {
  try {
    const sets = chart.apiInstance?.getDatasets?.() ?? [];
    const data = sets.find((d) => d?.getName?.() === "entities")?.components?.data;
    if (!data) return false;
    const first = (Array.isArray(data) ? data[0] : Object.values(data)[0])?.config as { cleanValue?: number | null } | undefined;
    return !!first && (first.cleanValue === null || first.cleanValue === undefined);
  } catch {
    return false;
  }
}

type Latest = {
  view: View;
  frame: Frame;
  counties: Record<string, Counties>;
  active: boolean;
  onDrill: (code: string) => void;
  onCounty: (code: string, id: string) => void;
  onReservoir: (id: string) => void;
  onShapes: MapProps["onShapes"];
  onFirstDraw: () => void;
};

interface Drawn {
  week: number;
  rest: string;
  pushedAt: number;
  busySince: number;
  hoverSince: number;
  read: boolean;
  height: number;
}

/** The map's events and its redraw logic. Built once per map, outside render. */
function createMapApi(first: Latest, height: number) {
  const chartRef: { current: Instance | null } = { current: null };
  const latest: { current: Latest } = { current: first };
  const drawn: { current: Drawn } = { current: { week: -1, rest: "", pushedAt: 0, busySince: 0, hoverSince: 0, read: false, height } };
  let retry: ReturnType<typeof setTimeout> | null = null;
  /** Tries again later: the page may not render again for a while when paused. */
  const later = (ms: number) => {
    if (retry) clearTimeout(retry);
    retry = setTimeout(() => {
      retry = null;
      sync();
    }, ms);
  };
  const sync = () => {
    const chart = chartRef.current;
    const s = latest.current;
    if (!chart || chart.disposed || !chart.hasRendered?.()) return;
    const d = drawn.current;
    // A state map's counties are read once, from its first draw.
    if (s.view !== "US" && !d.read) {
      const ent = entityConfigs(chart);
      const read = ent ? readCounties(ent.configs, ent.scale) : null;
      const list = chart.getEntityList?.() ?? [];
      // Entities can still be empty straight after the first draw: look again shortly.
      if (!read && !list.length) {
        later(200);
        return;
      }
      d.read = true;
      s.onShapes(s.view, read ?? fallbackCounties(list));
      return;
    }
    if (!s.active) return;
    const now = performance.now();
    if (d.busySince && now - d.busySince < 2000) {
      later(2010 - (now - d.busySince));
      return;
    }
    const f = s.frame;
    const c = s.view === "US" ? null : s.counties[s.view];
    if (s.view !== "US" && !c) return;
    if (d.rest && lostFrame(chart)) {
      d.rest = "";
      d.pushedAt = 0;
    }
    const rest = `${s.view}|${f.mode}|${f.window}|${f.theme}|${f.narrow}|${Math.round(f.width / 40)}|${f.selectedReservoir}|${f.selectedCounty}`;
    if (rest === d.rest && f.w === d.week) return;
    const reading = d.hoverSince && now - d.hoverSince < HOVER_HOLD_MS;
    if (reading && d.rest) {
      later(HOVER_HOLD_MS + 10 - (now - d.hoverSince));
      return;
    }
    // Full redraws are at least 800 ms apart: a new week waits, and weeks in between are skipped. A map
    // that lost its frame to a late retry is drawn again at once.
    if (d.rest && now - d.pushedAt < MAP_REDRAW_GAP) {
      later(MAP_REDRAW_GAP + 10 - (now - d.pushedAt));
      return;
    }
    d.rest = rest;
    d.week = f.w;
    d.pushedAt = now;
    d.busySince = now;
    chart.setJSONData(s.view === "US" ? nationalSource(f) : countySource(f, STATE_BY_CODE[s.view], c!.cm, c!.frame));
  };
  // FusionCharts finishes some drawing jobs after renderComplete; redrawing straight away logs NaN label positions.
  const drawnNow = () => {
    drawn.current.busySince = performance.now() - 1880;
    setTimeout(sync, 130);
    if (latest.current.view === "US") latest.current.onFirstDraw();
  };
  const over = () => {
    drawn.current.hoverSince = performance.now();
  };
  const out = () => {
    drawn.current.hoverSince = 0;
    setTimeout(sync, 0);
  };
  const events = {
    renderComplete: drawnNow,
    drawComplete: drawnNow,
    resized: () => setTimeout(sync, 0),
    entityRollOver: over,
    entityRollOut: out,
    markerRollOver: over,
    markerRollOut: out,
    entityClick: (_e: unknown, args?: unknown) => {
      const a = args as { id?: string; originalId?: string } | undefined;
      const id = String(a?.originalId ?? a?.id ?? "");
      const s = latest.current;
      if (s.view === "US") {
        const code = id.toUpperCase();
        if (STATE_BY_CODE[code]?.drill) s.onDrill(code);
      } else s.onCounty(s.view, id);
    },
    markerClick: (_e: unknown, args?: unknown) => {
      const id = String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
      if (id.startsWith("r-")) latest.current.onReservoir(id.slice(2));
    },
  };
  const onRender = (chart: FusionChartInstance) => {
    chartRef.current = chart as Instance;
  };
  /** Takes the latest props after each render, then redraws if the frame changed. */
  const update = (next: Latest, h: number) => {
    latest.current = next;
    // A new height re-renders the chart component, which puts back its first data: draw the frame again.
    if (drawn.current.height !== h) {
      drawn.current.height = h;
      drawn.current.rest = "";
    }
    sync();
  };
  return { events, onRender, update };
}

function MountedMap({ view, frame, counties, height, labelFor, onDrill, onCounty, onReservoir, onShapes, onFirstDraw, active }: MapProps & { active: boolean }) {
  const st = view === "US" ? null : STATE_BY_CODE[view];
  const alias = st ? st.alias : US_ALIAS;
  // The first draw has no markers or annotations: on a first draw their labels land at NaN. The full frame follows it.
  const [dataSource] = useState(() => {
    if (view !== "US") return blankSource(frame.theme, frame.narrow);
    const { markers, annotations, ...src } = nationalSource(frame) as { markers?: unknown; annotations?: unknown };
    void markers;
    void annotations;
    return src;
  });
  const [api] = useState(() => createMapApi({ view, frame, counties, active, onDrill, onCounty, onReservoir, onShapes, onFirstDraw }, height));

  // Every render (the clock ticks several times a second while playing): redraw if the frame changed.
  useEffect(() => {
    api.update({ view, frame, counties, active, onDrill, onCounty, onReservoir, onShapes, onFirstDraw }, height);
  });

  // The chart element is only rebuilt for a new height. On any other re-render react-fusioncharts compares its
  // first data with the chart's own copy, which FusionMaps has changed, and puts the blank first draw back.
  const chart = useMemo(
    () => <FusionRender packs={MAP_PACKS} map={alias} type={`maps/${alias}`} width="100%" height={height} dataFormat="json" dataSource={dataSource} events={api.events} onRender={api.onRender} />,
    [alias, height, dataSource, api],
  );

  return (
    <div role="group" aria-label={labelFor(view)} className="relative overflow-hidden rounded-xl" style={{ height }}>
      {chart}
    </div>
  );
}

/* Legend ------------------------------------------------------------------------------------------- */

function Swatch({ color }: { color: string }) {
  return <span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
}

const COUNTY_CHANGE = ["3+ better", "2 better", "1 better", "No change", "1 worse", "2 worse", "3+ worse"];
const STATE_CHANGE = ["40%+ better", "15–40% better", "3–15% better", "Little change", "3–15% worse", "15–40% worse", "40%+ worse"];

export function MapLegend({ theme, view, mode, width }: { theme: ChartMode; view: View; mode: "current" | "change"; width: number }) {
  const national = view === "US";
  let key: ReactNode;
  if (mode === "change") {
    const labels = national ? STATE_CHANGE : COUNTY_CHANGE;
    key = (
      <div className="min-w-0">
        <p className={LABEL}>{national ? "Net share of each state's area that changed" : "Categories moved, county by county"}</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5">
          {labels.map((label, i) => (
            <li key={label} className="inline-flex items-center gap-1.5">
              <Swatch color={CHANGE_COLOR[i][theme]} />
              {label}
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (national) {
    // Stops are spaced evenly so their labels stay readable; the map's own ramp is linear between them.
    const at = (i: number) => (i / (SEVERE_RAMP.length - 1)) * 100;
    const stops = SEVERE_RAMP.map((r, i) => `${r.c[theme]} ${at(i)}%`).join(", ");
    key = (
      <div className="min-w-0">
        <p className={LABEL}>Share of area in severe drought or worse</p>
        <div className="mt-1.5 h-2.5 w-64 max-w-full rounded-full" style={{ backgroundImage: `linear-gradient(to right, ${stops})` }} aria-hidden="true" />
        <div className="relative mt-1 h-4 w-64 max-w-full font-mono text-[11px] tabular-nums text-dim">
          {SEVERE_RAMP.map((r, i) => (
            <span key={r.value} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${at(i)}%` }}>
              {r.value === 80 ? "80%+" : `${r.value}%`}
            </span>
          ))}
        </div>
      </div>
    );
  } else {
    key = (
      <div className="min-w-0">
        <p className={LABEL}>Drought category</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5">
          {CAT_COLOR.map((c, i) => (
            <li key={i} className="inline-flex items-center gap-1.5">
              <Swatch color={c[theme]} />
              {i === 0 ? "None" : `${CAT_CODE[i]} ${CAT_NAME[i]}`}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const sizes = [1, 5, 25];
  return (
    <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3 text-xs text-muted">
      {key}
      <div>
        <p className={LABEL}>Reservoirs, sized by capacity</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {sizes.map((n) => {
            const r = reservoirRadius(n, width);
            return (
              <span key={n} className="inline-flex items-center gap-1.5">
                <svg width={r * 2 + 4} height={r * 2 + 4} aria-hidden="true">
                  <circle cx={r + 2} cy={r + 2} r={r} fill={WATER[theme]} fillOpacity={0.5} stroke={WATER[theme]} strokeWidth="1.4" />
                </svg>
                <span className="font-mono text-[11px] tabular-nums text-dim">{n}M acre-ft</span>
              </span>
            );
          })}
          <span className="inline-flex items-center gap-1.5">
            <svg width="14" height="14" aria-hidden="true">
              <circle cx="7" cy="7" r="5.5" fill={WATER[theme]} fillOpacity={0.5} stroke={LOW[theme]} strokeWidth="2.2" />
            </svg>
            Below {LOW_LEVEL}% full
          </span>
        </div>
      </div>
    </div>
  );
}

/* Selected county ----------------------------------------------------------------------------------- */

export function CountyCard({ name, cm, i, w, theme, onClose }: { name: string; cm: CountyModel; i: number; w: number; theme: ChartMode; onClose: () => void }) {
  const now = cm.cat[i * WEEKS + w];
  let run = 0;
  for (let t = w; t >= 0 && cm.cat[i * WEEKS + t] >= 2; t--) run++;
  let worst = 0;
  for (let t = YEAR_START; t <= w; t++) worst = Math.max(worst, cm.cat[i * WEEKS + t]);
  const cells = [];
  for (let t = YEAR_START; t < WEEKS; t++) {
    const c = cm.cat[i * WEEKS + t];
    cells.push(<span key={t} className={cn("h-4 min-w-0 flex-1 rounded-[2px]", t > w && "opacity-25")} style={{ backgroundColor: CAT_COLOR[c][theme] }} title={`${dateText(t)}: ${c === 0 ? "No drought" : CAT_CODE[c]}`} />);
  }
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface2/50 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{name}</p>
          <p className="text-xs text-muted">
            {now === 0 ? "No drought" : `${CAT_CODE[now]} ${CAT_NAME[now]}`} on {dateText(w)}. {run ? `In drought for ${run} ${run === 1 ? "week" : "weeks"}` : "Not in drought"}. Worst this year {worst === 0 ? "none" : CAT_CODE[worst]}
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-xs text-muted transition hover:bg-surface2 hover:text-ink">
          Close
        </button>
      </div>
      <div className="mt-2 flex gap-px" role="img" aria-label={`${name}: drought category for each week of the year`}>
        {cells}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[11px] text-dim">
        <span>{dateText(YEAR_START, false)}</span>
        <span>{dateText(WEEKS - 1, false)}</span>
      </div>
    </div>
  );
}

/* Reservoir gauges ---------------------------------------------------------------------------------- */

export interface GaugeSlot {
  id: string;
  name: string;
  states: string;
  pct: number;
  change: number;
  selected: boolean;
}

export function ReservoirGauges({ slots, theme, onSelect }: { slots: GaugeSlot[]; theme: ChartMode; onSelect: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {slots.map((s, i) => (
        <li key={i}>
          <Gauge slot={s} theme={theme} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}

function Gauge({ slot, theme, onSelect }: { slot: GaugeSlot; theme: ChartMode; onSelect: (id: string) => void }) {
  const chart = useRef<Instance | null>(null);
  const latest = useRef(slot.pct);
  const tone = levelTone(slot.pct);
  const shown = useRef({ tone: "", pct: -1 });
  useEffect(() => {
    latest.current = slot.pct;
    const c = chart.current;
    if (!alive(c)) return;
    const pct = Math.round(slot.pct * 2) / 2;
    if (shown.current.tone !== tone) {
      shown.current = { tone, pct };
      c.setJSONData(cylinderSource(slot.pct, theme));
    } else if (shown.current.pct !== pct) {
      shown.current.pct = pct;
      c.feedData(`&value=${slot.pct.toFixed(1)}`);
    }
  });
  const low = tone === "low";
  return (
    <button
      type="button"
      onClick={() => onSelect(slot.id)}
      aria-pressed={slot.selected}
      className={cn("flex w-full flex-col rounded-xl border bg-surface2/40 p-2.5 text-left transition hover:border-line-strong", slot.selected ? "border-brand/70" : "border-line")}
    >
      <span className="truncate text-xs font-medium text-ink">{slot.name}</span>
      <span className="font-mono text-[11px] text-dim">{slot.states}</span>
      <span className="mt-1 flex items-baseline gap-1.5">
        <span className={cn("text-xl font-light tabular-nums", low ? TONE_TEXT.bad : "text-ink")}>
          {Math.round(slot.pct)}%
        </span>
        <span className="text-[11px] tabular-nums text-muted">
          {slot.change >= 0 ? "+" : "−"}
          {Math.abs(Math.round(slot.change))} in 4 wk
        </span>
      </span>
      <LiveChart
        packs={WIDGETS}
        type="cylinder"
        label={`Cylinder gauge: ${slot.name} is ${Math.round(slot.pct)}% full`}
        className="mx-auto h-[118px] w-full max-w-[110px]"
        version={theme}
        build={() => cylinderSource(latest.current, theme)}
        onChart={() => {
          chart.current = null;
        }}
        onReady={(c) => {
          chart.current = c as Instance;
          shown.current = { tone: levelTone(latest.current), pct: Math.round(latest.current * 2) / 2 };
        }}
      />
      <span className={cn("mt-1 inline-flex min-h-4 items-center gap-1 text-[11px]", low ? TONE_TEXT.bad : tone === "watch" ? TONE_TEXT.warn : "text-muted")}>
        {low ? (
          <>
            <StatusIcon status="critical" className="size-3" />
            Below {LOW_LEVEL}%
          </>
        ) : tone === "watch" ? (
          <>
            <StatusIcon status="watch" className="size-3" />
            Under 55%
          </>
        ) : (
          "Normal range"
        )}
      </span>
    </button>
  );
}

/* Small keys ---------------------------------------------------------------------------------------- */

export function CategoryKey({ theme }: { theme: ChartMode }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {[1, 2, 3, 4, 5].map((c) => (
        <li key={c} className="inline-flex items-center gap-1.5">
          <Swatch color={CAT_COLOR[c][theme]} />
          {CAT_CODE[c]} {CAT_NAME[c]}
        </li>
      ))}
    </ul>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted", className)}>{children}</span>;
}
