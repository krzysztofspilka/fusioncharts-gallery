"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import {
  AlertRail,
  CONTROL,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  scaleOf,
  Segmented,
  StatusBadge,
  TransportBar,
  useNarrow,
  useReducedMotion,
  useSimulation,
  type Alert,
  type MapScale,
  type Speed,
  type Status,
} from "@/components/dashboards/kit";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import {
  AIRPORT_INDEX,
  AIRPORTS,
  airspaceAt,
  COUNTRIES,
  COUNTRY_BY_ID,
  DRILL_COUNTRY,
  DRILL_NAMES,
  EUROPE_WINDOW,
  EUROPE_WINDOW_NARROW,
  project,
  regionAt,
  REGIONS,
  type MapId,
} from "./AirTraffic.geo";
import {
  airborneCount,
  airportNow,
  airspaceCounts,
  causesAt,
  clock,
  countryDelay,
  cumShare,
  DAY,
  diverted,
  flightsToday,
  holding,
  hourlySeries,
  MINUTES_PER_TICK,
  movementsBetween,
  munichImpact,
  MUNICH,
  planesAt,
  regulationsAt,
  routesNow,
  SAMPLE,
  SCENARIO_FROM,
  SCENARIO_SECONDS,
  SCENARIO_TO,
  STACKS,
  stackCounts,
  START_T,
  stormCells,
  stormIntensity,
  TICK_MS,
  TOTAL_LAST_YEAR,
  type Plane,
} from "./AirTraffic.sim";
import {
  airportSource,
  cellPaths,
  CELL_SLOTS,
  fmt,
  SEA,
  hourlySource,
  mapSource,
  paretoSource,
  type Layer,
  type MapInput,
} from "./AirTraffic.charts";
import {
  frameFor,
  MapChart,
  MapLegend,
  PlaneLayer,
  RippleLayer,
  RouteList,
  SELECT,
  StackLayer,
  Stat,
  type MapInstance,
} from "./AirTraffic.parts";

const CHART_PACKS: Pack[] = ["charts"];
const DRILLS = Object.keys(DRILL_NAMES) as Exclude<MapId, "europe">[];
const TOP = AIRPORTS.map((_, i) => i).filter((i) => AIRPORTS[i].top);
const QUICK = ["MUC", "FRA", "LHR", "CDG", "AMS", "IST"].map((c) => AIRPORT_INDEX.get(c)!);

interface Model {
  t: number;
  /** Time before the last tick, for the airport pulses. */
  prev: number;
  storm: boolean;
  speed: Speed;
  /** Seconds into the scenario, or null when it is not running. */
  scenario: number | null;
  /** False right after a jump in time, so planes move there at once instead of gliding. */
  glide: boolean;
  tick: number;
}

const init = (): Model => ({ t: START_T, prev: START_T, storm: false, speed: 1, scenario: null, glide: false, tick: 0 });

function step(m: Model): Model {
  if (m.scenario !== null) {
    const elapsed = m.scenario + TICK_MS / 1000;
    const done = elapsed >= SCENARIO_SECONDS;
    const t = done ? SCENARIO_TO : SCENARIO_FROM + (SCENARIO_TO - SCENARIO_FROM) * (elapsed / SCENARIO_SECONDS);
    return { ...m, prev: m.t, t, scenario: done ? null : elapsed, speed: done ? 1 : m.speed, glide: true, tick: m.tick + 1 };
  }
  const t = m.t + MINUTES_PER_TICK[m.speed];
  // A new day starts clear: the storm belongs to the day it happened.
  if (t >= DAY) return { ...m, t: t - DAY, prev: t - DAY, storm: false, glide: false, tick: m.tick + 1 };
  return { ...m, prev: m.t, t, glide: true, tick: m.tick + 1 };
}


/** A linked chart's instance, set once it has drawn and cleared when it is rebuilt. */
function useChart(version: string) {
  const ref = useRef<FusionChartInstance | null>(null);
  const ready = useCallback((chart: FusionChartInstance) => {
    ref.current = chart;
  }, []);
  useEffect(() => {
    ref.current = null;
  }, [version]);
  const get = useCallback(() => (ref.current && !ref.current.disposed ? ref.current : null), []);
  return [get, ready] as const;
}

function statusOf(level: number, watch: number, critical: number): Status {
  return level >= critical ? "critical" : level >= watch ? "watch" : "normal";
}

/** Rough extent of each country map: centre latitude, longitude and half-size in degrees. */
const EXTENT: Record<Exclude<MapId, "europe">, [number, number, number]> = {
  germany: [51.2, 10.4, 5.2],
  france: [46.6, 2.4, 6.2],
  uk: [54.4, -3.2, 5.6],
  spain: [40.0, -3.4, 6.2],
  italy: [42.0, 12.6, 6.4],
};

/** Planes over or near one country, for its own map. The map box clips the rest. */
function planesIn(view: Exclude<MapId, "europe">, planes: Plane[]): Plane[] {
  const [lat, lon, r] = EXTENT[view];
  return planes.filter((p) => Math.abs(p.lat - lat) < r && Math.abs(p.lon - lon) < r * 1.4);
}

export default function AirTraffic() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [m, setM] = useSimulation(init, step, TICK_MS, playing);
  const [view, setView] = useState<MapId>("europe");
  const [layer, setLayer] = useState<Layer>("flights");
  const [selected, setSelected] = useState<number | null>(null);

  const { t, storm } = m;

  /* Model at this moment. */
  const planes = useMemo(() => planesAt(t, storm), [t, storm]);
  const cells = useMemo(() => stormCells(t, storm), [t, storm]);
  const stacks = stackCounts(t, storm);
  const holdNow = holding(t, storm);
  const causes = useMemo(() => causesAt(t, storm), [t, storm]);
  const delayTotal = causes.reduce((s, c) => s + c.minutes, 0);
  const leader = causes.reduce((a, b) => (b.minutes > a.minutes ? b : a)).cause;
  const flights = flightsToday(t, storm);
  const regulations = regulationsAt(t, storm);
  const mucNow = airportNow(MUNICH, t, storm);
  const mucArr = Math.round(Math.min(mucNow.rate / 2, mucNow.cap / 2));
  const intensity = stormIntensity(t, storm);

  const spark = useMemo(() => {
    const air: number[] = [];
    const delay: number[] = [];
    for (let k = 11; k >= 0; k--) {
      const tau = Math.max(0, t - k * 10);
      air.push(airborneCount(tau, storm) * SAMPLE + holding(tau, storm));
      delay.push(causesAt(tau, storm).reduce((s, c) => s + c.minutes, 0));
    }
    return { air, delay };
  }, [t, storm]);

  /* What the current map shows. */
  const drill = view === "europe" ? null : view;
  const viewAirports = useMemo(() => (drill ? AIRPORTS.map((_, i) => i).filter((i) => AIRPORTS[i].country === DRILL_COUNTRY[drill]) : TOP), [drill]);
  const airportsNow = useMemo(() => viewAirports.map((i) => airportNow(i, t, storm)), [viewAirports, t, storm]);
  const routes = useMemo(() => {
    const on = new Set(viewAirports.map((i) => AIRPORTS[i].code));
    return routesNow(t, storm, (r) => on.has(r.a) && on.has(r.b));
  }, [viewAirports, t, storm]);
  const viewPlanes = useMemo(() => (drill ? planesIn(drill, planes) : planes), [drill, planes]);

  const { values, tips } = useMemo(() => {
    const values = new Map<string, number>();
    const tips = new Map<string, string>();
    if (!drill) {
      const counts = airspaceCounts(planes, t, storm);
      for (const c of COUNTRIES) {
        const n = counts.get(c.id) ?? 0;
        const d = countryDelay(c.id, t, storm);
        values.set(c.id, layer === "flights" ? n : d);
        const lines = [`<b>${c.name}</b>`, `${fmt(n)} flights in its airspace now`, `En-route delay ${fmt(d)} min in the last hour`];
        if (c.drill) lines.push("Click for regional airports");
        tips.set(c.id, lines.join("{br}"));
      }
    } else {
      const counts = new Map<string, number>();
      const countryId = DRILL_COUNTRY[drill];
      for (const p of viewPlanes) {
        if (airspaceAt(project("europe", p.lat, p.lon)) !== countryId) continue;
        const r = regionAt(drill, project(drill, p.lat, p.lon));
        if (r) counts.set(r, (counts.get(r) ?? 0) + SAMPLE);
      }
      if (drill === "germany" && holdNow) counts.set("002", (counts.get("002") ?? 0) + holdNow);
      const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
      const base = countryDelay(countryId, t, false);
      const extra = countryDelay(countryId, t, storm) - base;
      for (const [id, name] of REGIONS[drill]) {
        const n = counts.get(id) ?? 0;
        const stormShare = drill === "germany" ? (id === "002" ? 0.62 : id === "001" ? 0.3 : 0.08 / 14) : 0;
        const d = Math.round(base * (n / total) + extra * stormShare);
        values.set(id, layer === "flights" ? n : d);
        tips.set(id, [`<b>${name}</b>`, `${fmt(n)} flights overhead now`, `En-route delay ${fmt(d)} min in the last hour`].join("{br}"));
      }
    }
    return { values, tips };
  }, [drill, planes, viewPlanes, t, storm, layer, holdNow]);

  const labels = useMemo(() => {
    const ranked = [...airportsNow].sort((a, b) => b.rate - a.rate);
    const n = narrow ? 5 : drill ? 10 : 12;
    const set = new Set(ranked.slice(0, n).map((a) => AIRPORTS[a.index].code));
    if (!drill && storm) set.add("MUC");
    return set;
  }, [airportsNow, narrow, drill, storm]);

  /* Map box size. */
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let first = true;
    // Measure at once, then settle resizes so the map is not redrawn on every frame of a window drag.
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setBoxW((cur) => (cur === 0 || Math.abs(cur - w) > 2 ? w : cur)), first ? 0 : 150);
      first = false;
    });
    ro.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      ro.disconnect();
    };
  }, []);
  const win = narrow ? EUROPE_WINDOW_NARROW : EUROPE_WINDOW;
  const europeFrame = boxW ? frameFor("europe", win, boxW, 820, 0) : null;
  const drillFrame = boxW && drill && europeFrame ? frameFor(drill, win, boxW, 820, europeFrame.height) : null;

  /* FusionMaps instances, their scale, and what each last drew. */
  const charts = useRef<Partial<Record<MapId, MapInstance>>>({});
  const drawn = useRef<Partial<Record<MapId, string>>>({});
  const busy = useRef<Partial<Record<MapId, boolean>>>({});
  const sentPaths = useRef<Partial<Record<MapId, string[]>>>({});
  const hoverAt = useRef(0);
  const [scales, setScales] = useState<Partial<Record<MapId, MapScale>>>({});
  const actions = useRef({ drillTo: (id: string) => void id, pick: (code: string) => void code });

  const inputFor = useCallback(
    (map: MapId): MapInput => ({ map, layer, mode, narrow, values, tips, airports: airportsNow, routes, selected, cells, scale: scales[map] ?? null, labels }),
    [layer, mode, narrow, values, tips, airportsNow, routes, selected, cells, scales, labels],
  );
  // One stable set of FusionCharts event handlers per map. They only touch refs and state setters.
  const events = useMemo(() => {
    const make = (map: MapId): FusionRenderProps["events"] => {
      const read = (chart: MapInstance) => {
        const next = scaleOf(chart);
        if (!next) return;
        setScales((prev) => {
          const cur = prev[map];
          return cur && Math.abs(cur.s - next.s) < 1e-3 && Math.abs(cur.tx - next.tx) < 0.5 && Math.abs(cur.ty - next.ty) < 0.5 ? prev : { ...prev, [map]: next };
        });
      };
      const hover = () => {
        hoverAt.current = performance.now();
      };
      const leave = () => {
        hoverAt.current = 0;
      };
      return {
        renderComplete: (e) => {
          const chart = e.sender as MapInstance;
          charts.current[map] = chart;
          busy.current[map] = false;
          read(chart);
        },
        drawComplete: (e) => read(e.sender as MapInstance),
        resized: (e) => {
          read(e.sender as MapInstance);
          drawn.current[map] = "";
        },
        entityClick: (_e, args) => {
          if (map === "europe") actions.current.drillTo(String((args as { id?: string } | undefined)?.id ?? ""));
        },
        markerClick: (_e, args) => actions.current.pick(String((args as { id?: string } | undefined)?.id ?? "")),
        entityRollOver: hover,
        entityRollOut: leave,
        markerRollOver: hover,
        markerRollOut: leave,
        connectorRollOver: hover,
        connectorRollOut: leave,
      };
    };
    return Object.fromEntries((["europe", ...DRILLS] as MapId[]).map((id) => [id, make(id)])) as Record<MapId, FusionRenderProps["events"]>;
  }, []);

  const keyOf = (input: MapInput) => {
    const v = [...input.values.entries()].map(([id, n]) => `${id}${Math.round(n / 10)}`).join(",");
    const a = input.airports.map((x) => `${Math.round(x.rate / 2)}${x.status[0]}`).join(",");
    const r = input.routes.map((x) => `${x.perHour.toFixed(1)}${x.delay >= 30 ? "c" : x.delay >= 15 ? "w" : "n"}`).join(",");
    const s = input.scale ? `${input.scale.s.toFixed(3)}:${input.scale.tx.toFixed(0)}:${input.scale.ty.toFixed(0)}` : "-";
    return [input.map, input.layer, input.mode, input.narrow, input.selected, [...input.labels].join(""), s, v, a, r].join("|");
  };

  // Restyle the visible map when what it shows has changed. While the reader hovers an item, wait (up to 6 s)
  // so the tooltip stays put; the storm cells still move through the annotation API.
  useEffect(() => {
    const id: MapId = drill ?? "europe";
    const chart = charts.current[id];
    if (!chart || chart.disposed || busy.current[id]) return;
    const input = inputFor(id);
    const key = keyOf(input);
    const hovering = hoverAt.current > 0 && performance.now() - hoverAt.current < 6000;
    if (key !== drawn.current[id] && !hovering) {
      drawn.current[id] = key;
      busy.current[id] = true;
      const source = mapSource(input);
      sentPaths.current[id] = source.annotations.groups[0].items.map((i) => i.path);
      chart.setJSONData(source);
      return;
    }
    const paths = cellPaths(id, cells, scales[id] ?? null);
    const all = [...paths.outer, ...paths.core];
    const sent = sentPaths.current[id];
    if (!sent || !chart.annotations?.update) return;
    all.forEach((p, i) => {
      if (sent[i] === p) return;
      chart.annotations!.update!(i < CELL_SLOTS ? `wxo${i}` : `wxc${i - CELL_SLOTS}`, { path: p });
      sent[i] = p;
    });
  });

  // The first frame of each map. Later frames go through setJSONData in the effect above.
  const buildEurope = () => mapSource(inputFor("europe"));
  const buildDrill = drill ? () => mapSource(inputFor(drill)) : null;

  // Forget a country map's instance once it is gone.
  useEffect(() => {
    const c = charts.current;
    const d = drawn.current;
    const b = busy.current;
    const p = sentPaths.current;
    return () => {
      if (!drill) return;
      delete c[drill];
      delete d[drill];
      delete b[drill];
      delete p[drill];
    };
  }, [drill]);

  useEffect(() => {
    actions.current.drillTo = (id: string) => {
      const c = COUNTRY_BY_ID.get(id.padStart(3, "0"));
      if (c?.drill) setView(c.drill);
    };
    actions.current.pick = (code: string) => {
      const i = AIRPORT_INDEX.get(code.toUpperCase());
      if (i !== undefined) setSelected((cur) => (cur === i ? null : i));
    };
  }, []);

  /* Linked charts. */
  const chartVersion = `${mode}-${narrow}`;
  const [lineChart, lineReady] = useChart(chartVersion);
  const [paretoChart, paretoReady] = useChart(chartVersion);
  const [airportChart, airportReady] = useChart(`${chartVersion}-${selected}`);
  const hour = Math.floor(t / 60);
  const hourly = useMemo(() => hourlySeries(t, storm), [hour, storm]); // eslint-disable-line react-hooks/exhaustive-deps
  const causeKey = causes.map((c) => Math.round(c.minutes / 100)).join(",");

  useEffect(() => {
    lineChart()?.setJSONData(hourlySource(hourly.today, hourly.lastYear, mode, narrow));
  }, [hourly, lineChart, mode, narrow]);
  useEffect(() => {
    paretoChart()?.setJSONData(paretoSource(causes, mode, narrow));
  }, [causeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const airportKey = `${selected}-${hour}-${storm}-${Math.round(t / 10)}`;
  useEffect(() => {
    if (selected !== null) airportChart()?.setJSONData(airportSource(selected, t, storm, mode, narrow));
  }, [airportKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Controls. */
  const scenarioOn = m.scenario !== null;
  const runScenario = () => {
    setM((s) => ({ ...s, t: SCENARIO_FROM, prev: SCENARIO_FROM, storm: true, scenario: 0, glide: false }));
    setPlaying(true);
    setSelected(MUNICH);
  };
  const stopScenario = () => setM((s) => ({ ...s, scenario: null, storm: false, glide: false }));
  const scrub = (v: number) => setM((s) => ({ ...s, t: v, prev: v, scenario: null, glide: false }));

  /* Headline. */
  const headline: { status: Status; text: string } =
    intensity > 0.05
      ? { status: "critical", text: holdNow ? `Thunderstorms over southern Germany. ${holdNow} aircraft holding for Munich` : "Thunderstorms over southern Germany" }
      : storm && t >= SCENARIO_FROM && t < SCENARIO_FROM + 10
        ? { status: "watch", text: "Storms forecast over southern Germany from 15:00" }
        : { status: "normal", text: "Network running normally" };

  const lyNow = TOTAL_LAST_YEAR * cumShare(t);
  const vsLy = lyNow > 0 ? ((flights - lyNow) / lyNow) * 100 : 0;
  const airborne = planes.length * SAMPLE + holdNow;
  const avgDelay = flights > 0 ? delayTotal / flights : 0;

  const alerts: Alert[] = regulations.map((r) => ({ id: r.id, status: r.status, time: clock(r.from), title: r.title, detail: r.detail }));

  const pulses = useMemo(() => {
    if (!m.glide || reduced) return [] as [number, number][];
    const shown = new Set(viewAirports);
    return [...movementsBetween(m.prev, m.t, storm).entries()].filter(([i]) => shown.has(i));
  }, [m.glide, m.prev, m.t, storm, viewAirports, reduced]);

  const planeSize = narrow ? 6 : europeFrame && europeFrame.chartW < 900 ? 10 : 12;
  const glide = m.glide && !reduced ? TICK_MS : 0;
  const mapName = drill ? DRILL_NAMES[drill] : "Europe";
  const sel = selected === null ? null : airportNow(selected, t, storm);
  const selAirport = selected === null ? null : AIRPORTS[selected];

  const overlay = (map: MapId, sc: MapScale | undefined, ps: Plane[]) =>
    sc && (
      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden" aria-hidden="true">
        <RippleLayer map={map} pulses={pulses} scale={sc} mode={mode} tick={m.tick} />
        <PlaneLayer map={map} planes={ps} scale={sc} mode={mode} glide={glide} size={map === "europe" ? planeSize : planeSize + 2} />
        {(map === "europe" || map === "germany") && <StackLayer map={map} stacks={STACKS} counts={stacks} scale={sc} mode={mode} radius={map === "europe" ? (narrow ? 7 : 12) : 22} size={map === "europe" ? Math.round(planeSize * 0.85) : planeSize + 2} />}
      </svg>
    );

  const mapLabel = [
    `Map of ${mapName}`,
    `${fmt(viewPlanes.length)} sampled aircraft`,
    `${viewAirports.length} airports sized by movements an hour`,
    "Lines show the busiest routes",
    ...(cells.length ? ["Thunderstorm cells over southern Germany"] : []),
  ].join(". ");

  return (
    <div className="space-y-4">
      <Panel
        title={`Air traffic over ${mapName}`}
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Country colour"
              options={[
                { value: "flights", label: "Flights" },
                { value: "delay", label: "Delay" },
              ]}
              value={layer}
              onChange={setLayer}
            />
            <label className="sr-only" htmlFor="air-map">
              Map
            </label>
            <select id="air-map" className={SELECT} value={view} onChange={(e) => setView(e.target.value as MapId)}>
              <option value="europe">Europe</option>
              {DRILLS.map((d) => (
                <option key={d} value={d}>
                  {DRILL_NAMES[d]}
                </option>
              ))}
            </select>
            {drill && (
              <button type="button" className={CONTROL} onClick={() => setView("europe")}>
                Back to Europe
              </button>
            )}
          </div>
        }
      >
        <div ref={box} role="group" aria-label={mapLabel} className="relative w-full overflow-hidden rounded-xl" style={{ height: europeFrame?.height ?? 420, backgroundColor: SEA[mode] }}>
          {europeFrame && (
            <div className={cn("absolute", drill && "invisible")} aria-hidden={drill ? true : undefined} style={{ left: europeFrame.left, top: europeFrame.top, width: europeFrame.chartW, height: europeFrame.chartH }}>
              <MapChart map="europe" width={europeFrame.chartW} height={europeFrame.chartH} build={buildEurope} events={events.europe} />
              {!drill && overlay("europe", scales.europe, planes)}
            </div>
          )}
          {drill && drillFrame && buildDrill && (
            <div key={drill} className="absolute" style={{ left: 0, top: 0, width: drillFrame.chartW, height: drillFrame.chartH }}>
              <MapChart map={drill} width={drillFrame.chartW} height={drillFrame.chartH} build={buildDrill} events={events[drill]} />
              {overlay(drill, scales[drill], viewPlanes)}
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={headline.status} label={headline.status === "normal" ? "Normal" : headline.status === "watch" ? "Watch" : "Critical"} />
          <p className="text-sm text-ink">{headline.text}</p>
        </div>
        <p className="mt-2 text-xs text-muted">{drill ? "Regional airports and domestic routes. Pick Europe to go back" : "Click a country to see its regional airports. Click an airport for its hourly traffic"}</p>
        <div className="mt-4 border-t border-line pt-4">
          <MapLegend layer={layer} mode={mode} storm={storm} />
        </div>
      </Panel>

      <TransportBar
        playing={playing}
        onPlayPause={() => setPlaying((p) => !p)}
        speed={m.speed}
        onSpeed={(speed) => setM((s) => ({ ...s, speed }))}
        position={Math.floor(t) % DAY}
        max={DAY - 1}
        onScrub={scrub}
        stamp={clock(t)}
        scenario={{ playing: scenarioOn, progress: (m.scenario ?? 0) / SCENARIO_SECONDS, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: stopScenario, label: "Run scenario" }}
      />

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile label="Flights today" value={fmt(flights)} delta={{ text: `${vsLy >= 0 ? "+" : ""}${vsLy.toFixed(1)}% on last year`, direction: vsLy >= 0 ? "up" : "down", good: vsLy >= 0 }} />
        <KpiTile label="In the air now" value={fmt(airborne)} spark={spark.air} note={`${fmt(planes.length)} drawn`} />
        <KpiTile label="Delay today" value={fmt(delayTotal)} unit="min" spark={spark.delay} status={statusOf(intensity, 0.05, 0.4)} />
        <KpiTile label="Average delay" value={avgDelay.toFixed(1)} unit="min a flight" status={statusOf(avgDelay, 2, 3)} />
        <KpiTile label="Munich arrivals" value={String(mucArr)} unit="an hour" status={statusOf(munichImpact(t, storm), 0.15, 0.5)} note={`Capacity ${Math.round(mucNow.cap / 2)}`} />
        <KpiTile label="Holding for Munich" value={String(holdNow)} unit="aircraft" status={statusOf(holdNow, 1, 8)} note={diverted(t, storm) ? `${diverted(t, storm)} diverted` : undefined} />
      </KpiGrid>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title={selAirport ? `${selAirport.city} (${selAirport.code})` : "Airport"}
          aside={
            selAirport ? (
              <button type="button" className={CONTROL} onClick={() => setSelected(null)}>
                Close
              </button>
            ) : undefined
          }
        >
          {selAirport && sel ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={sel.status} label={sel.status === "critical" ? "Heavy delays" : sel.status === "watch" ? "Delays building" : "On time"} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Movements" value={fmt(sel.rate)} unit="an hour" />
                <Stat label="Capacity" value={fmt(sel.cap)} unit="an hour" />
                <Stat label="Delay" value={String(Math.round(sel.delay))} unit="min" />
              </div>
              <LiveChart
                packs={CHART_PACKS}
                type="mscombi2d"
                label={`Arrivals and departures at ${selAirport.city} for each hour today, with capacity`}
                className="h-[220px] w-full"
                version={`${chartVersion}-${selected}`}
                build={() => airportSource(selected!, t, storm, mode, narrow)}
                onReady={airportReady}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted">Click an airport on the map, or pick one here</p>
              <div className="flex flex-wrap gap-2">
                {QUICK.map((i) => (
                  <button key={i} type="button" className={CONTROL} onClick={() => setSelected(i)}>
                    {AIRPORTS[i].city}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Panel>
        <Panel title="Flow measures in force" subtitle={`${regulations.length} active`}>
          <div className="max-h-[440px] overflow-y-auto pr-1" tabIndex={0} role="region" aria-label="Flow measures, newest first">
            <AlertRail alerts={alerts} empty="No flow measures in force" />
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title="Network flights an hour" subtitle="Today and the same day last year" className="lg:col-span-6">
          <LiveChart
            packs={CHART_PACKS}
            type="msline"
            label="Network flights for each hour of today, against the same day last year"
            className="h-[260px] w-full"
            version={chartVersion}
            build={() => hourlySource(hourly.today, hourly.lastYear, mode, narrow)}
            onReady={lineReady}
          />
        </Panel>
        <Panel title="Delay by cause" subtitle="Minutes today, largest first" className="lg:col-span-6">
          <LiveChart
            packs={CHART_PACKS}
            type="pareto2d"
            label="Delay minutes today by cause, sorted from largest, with the cumulative share"
            className="h-[260px] w-full"
            version={chartVersion}
            build={() => paretoSource(causes, mode, narrow)}
            onReady={paretoReady}
          />
          <p className="mt-2 text-xs text-muted">Largest cause now: {leader}</p>
        </Panel>
        <Panel title="Busiest routes" subtitle={`${mapName}, flights an hour`} className="lg:col-span-12">
          <RouteList routes={routes} />
        </Panel>
      </div>
    </div>
  );
}
