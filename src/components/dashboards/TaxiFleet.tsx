import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  CONTROL,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBar,
  StatusIcon,
  statusText,
  TimeControl,
  useNarrow,
  useScenario,
  useSimulation,
  useTick,
  type Alert,
  type Delta,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import {
  ACCOUNT_COUNT,
  ACCOUNTS,
  ARENA,
  BAYS,
  CAR_STEP,
  carsOf,
  CITY,
  clock,
  clockS,
  createSim,
  currentQuarter,
  DAY_LABEL,
  dayName,
  dayStartOf,
  DISTRICTS,
  DRIVERS,
  etaByDistrict,
  EV_COUNT,
  evOf,
  FLEET,
  FOCUS,
  forecastAhead,
  HOUR,
  kpisOf,
  LIVE_SPEED,
  LIVE_START,
  MIN,
  mixOf,
  nearestFree,
  onTimeOf,
  posOf,
  predictEta,
  queueOf,
  reposition,
  SAFETY_KINDS,
  safetyGrid,
  SCENARIO,
  SCENARIO_SECONDS,
  SCENARIO_SPEED,
  shiftOf,
  SHOWN_ACCOUNTS,
  SLA,
  step,
  TICK_MS,
  UTIL_TARGET,
  VIP,
  weekdayOf,
  withSpeed,
  ZONES,
  zoneDay,
  zoneName,
  type Kpis,
  type SafetyKind,
  type Sim,
  type Snap,
} from "@/components/dashboards/TaxiFleet.sim";
import {
  airportSource,
  C,
  CAR_KEYS,
  CAR_LABELS,
  DEMAND_SCHEMA,
  demandRows,
  demandSource,
  etaSource,
  evSource,
  gaugeSource,
  heatSource,
  mapSource,
  mixFeed,
  mixSource,
  qualitySource,
  ZONE_STEPS,
  zoneStep,
  type MapSize,
  type MapView,
  type MixPoint,
} from "@/components/dashboards/TaxiFleet.charts";
import { BaysBar, Key, LABEL, MapLegend, Reading, ReplayBar, SafetyKey, ShiftCard, SlaBullet, ZoneCard } from "@/components/dashboards/TaxiFleet.parts";

const SEED = 11;
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];
const TIME: Pack[] = ["timeseries"];
const REPLAY_MS = 800;
const MIX_WINDOW = 60;

/** The chart in each panel, by panel title. Charts off screen skip their updates and catch up on return. */
const PANEL_CHARTS: Record<string, string> = {
  Utilization: "gauge",
  "Driver state mix": "mix",
  "EV fleet": "ev",
  "Trips against a usual Saturday": "demand",
  "Pickup ETA by district": "eta",
  "Driver quality": "quality",
  "Safety telematics": "heat",
  "JFK taxi rank": "airport",
};

type Charts = Record<string, FusionChartInstance | undefined>;

const SOURCES = [
  { name: "NYC TLC trip records", url: "https://data.cityofnewyork.us/Transportation/2025-Yellow-Taxi-Trip-Data/irx2-vgm4" },
  { name: "TLC monthly reports", url: "https://www.nyc.gov/site/tlc/about/aggregated-reports.page" },
];

/* KPI tiles --------------------------------------------------------------------------------- */

interface KpiDef {
  key: keyof Kpis;
  label: string;
  unit?: string;
  value: (v: number) => string;
  delta: (d: number) => string;
  /** Whether a rise is good news, or null when it is neither. */
  upGood: boolean | null;
  status: (v: number, sim: Sim) => Status;
}

const signed = (n: number, digits = 0) => {
  const r = Number(n.toFixed(digits));
  if (r === 0) return digits ? (0).toFixed(digits) : "0";
  return `${r > 0 ? "+" : "−"}${Math.abs(r).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};
const money = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${fmtInt(n / 1000)}k`);

/** Five tiles, most checked first. Utilization, rating and safety have their own panels below. */
const KPIS: KpiDef[] = [
  { key: "eta", label: "Pickup ETA", unit: "min", value: (v) => v.toFixed(1), delta: (d) => `${signed(d, 1)} min`, upGood: false, status: (v) => (v > 10 ? "critical" : v > 7 ? "watch" : "normal") },
  { key: "unfulfilled", label: "Unfulfilled", unit: "%", value: (v) => v.toFixed(1), delta: (d) => `${signed(d, 1)} pts`, upGood: false, status: (v) => (v > 15 ? "critical" : v > 5 ? "watch" : "normal") },
  { key: "reqMin", label: "Trips / min", value: (v) => fmtInt(v), delta: (d) => signed(d), upGood: null, status: () => "normal" },
  { key: "online", label: "Drivers online", value: (v) => fmtInt(v), delta: (d) => signed(d), upGood: true, status: () => "normal" },
  { key: "revenue", label: "Fares today", value: (v) => money(v), delta: (d) => `${d >= 0 ? "+" : "−"}${money(Math.abs(d))}`, upGood: true, status: () => "normal" },
];

const RANGE_WORD: Record<TimeRange, string> = { live: "vs 15 min ago", "1h": "vs 1 h ago", "24h": "vs midnight", replay: "vs 15 min before" };

function deltaOf(def: KpiDef, now: number, then: number | undefined): Delta | undefined {
  if (then === undefined) return undefined;
  const d = now - then;
  const text = def.delta(d);
  const flat = /^[−+]?0(\.0+)?( |$)/.test(text.replace("+", ""));
  const direction = flat ? "flat" : d > 0 ? "up" : "down";
  return { text, direction, good: def.upGood === null || flat ? undefined : (d > 0) === def.upGood };
}

/* Map views ---------------------------------------------------------------------------------- */

function average(rows: { ratio: Float32Array }[]): Float32Array {
  const out = new Float32Array(ZONES.length);
  if (!rows.length) return out;
  for (const r of rows) for (let z = 0; z < out.length; z++) out[z] += r.ratio[z];
  for (let z = 0; z < out.length; z++) out[z] /= rows.length;
  return out;
}

function liveView(sim: Sim): MapView {
  const pin = sim.pin ? posOf(sim, sim.pin.car) : null;
  return {
    ratio: sim.ratio,
    queue: sim.queue,
    free: sim.free,
    cars: carsOf(sim),
    pin: pin && sim.pin ? { ...pin, label: `${DRIVERS[sim.pin.car].car}${sim.pin.safe ? ", safe" : ""}` } : null,
    note: "Demand ÷ free cars",
  };
}

/* The demand chart: FusionTime needs a DataTable, built before the chart mounts ------------------ */

const DemandChart = memo(function DemandChart({
  version,
  rows,
  build,
  className,
  onChart,
  onReady,
}: {
  version: string;
  rows: () => (string | number | null)[][];
  build: (table: unknown) => object;
  className: string;
  onChart: () => void;
  onReady: (chart: FusionChartInstance) => void;
}) {
  const [built, setBuilt] = useState<{ version: string; table: unknown } | null>(null);
  const latest = useRef({ rows, build });
  useEffect(() => {
    latest.current = { rows, build };
  });
  useEffect(() => {
    let live = true;
    makeDataTable(latest.current.rows(), DEMAND_SCHEMA).then((table) => {
      if (live) setBuilt({ version, table });
    });
    return () => {
      live = false;
    };
  }, [version]);
  if (!built) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
  return (
    <LiveChart
      packs={TIME}
      type="timeseries"
      label="Column chart of real trips every 15 minutes, with a usual Saturday as a dashed line"
      className={className}
      version={built.version}
      build={() => latest.current.build(built.table)}
      onChart={onChart}
      onReady={onReady}
    />
  );
});

/** The zone picker's options never change, so they are built once. */
const ZONE_OPTIONS = DISTRICTS.map((d, di) => (
  <optgroup key={d.code} label={d.name}>
    {ZONES.filter((z) => z.district === di).map((z) => (
      <option key={z.i} value={z.i}>
        {zoneName(z.i)}
      </option>
    ))}
  </optgroup>
));

/* The component ------------------------------------------------------------------------------ */

export default function TaxiFleet() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [epoch, setEpoch] = useState(0);
  const scenario = useScenario(SCENARIO_SECONDS);
  // During the scenario the model chases the story clock, so a slow frame never leaves it behind.
  const target = scenario.playing ? SCENARIO.start + (scenario.elapsed + 1) * SCENARIO_SPEED : null;
  const [sim, setSim] = useSimulation(
    () => createSim(SEED, LIVE_START),
    (s) => (target === null || !s.scripted ? step(s) : step(withSpeed(s, Math.min(4 * SCENARIO_SPEED, Math.max(1, target - s.t))))),
    TICK_MS,
    range !== "replay",
  );
  const [zone, setZone] = useState(FOCUS);
  const [driver, setDriver] = useState<number | null>(null);
  const [kind, setKind] = useState<SafetyKind>(0);
  const [moveN, setMoveN] = useState(60);
  const [replay, setReplay] = useState({ cursor: 0, playing: false });
  const [size, setSize] = useState<MapSize | null>(null);
  const rows = sim.top;
  const charts = useRef<Charts>({});
  const marks = useRef<Record<string, { key: string; at: number }>>({});
  const fed = useRef<{ mix: number; mixVersion: string }>({ mix: -Infinity, mixVersion: "" });
  const view = useRef({ sim, range, mode, narrow, zone, driver, kind, size, rows, replay });
  const mapBox = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useRef<Record<string, boolean>>({});

  // Track which panels are on screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const name = PANEL_CHARTS[e.target.getAttribute("aria-label") ?? ""];
        if (name) onScreen.current[name] = e.isIntersecting;
      }
    });
    el.querySelectorAll("section[aria-label]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  const version = `${mode}-${narrow}`;
  // A new day of the replay starts the time charts afresh.
  const timeVersion = `${version}-${range}-${epoch}-${sim.loop}`;

  const drop = useCallback((name: string) => {
    charts.current[name] = undefined;
  }, []);
  const keep = useCallback((name: string, chart: FusionChartInstance) => {
    charts.current[name] = chart;
  }, []);

  // The map has a measured pixel size: its hexagon radius depends on it.
  useEffect(() => {
    const el = mapBox.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const next = { w: Math.round(r.width), h: Math.round(r.height) };
      setSize((s) => (s && s.w === next.w && s.h === next.h ? s : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Scenario */
  const play = () => {
    setRange("live");
    setReplay({ cursor: 0, playing: false });
    setSim(withSpeed(createSim(SEED, SCENARIO.start, true), SCENARIO_SPEED));
    setEpoch((e) => e + 1);
    setZone(ARENA);
    setDriver(null);
    scenario.play();
  };
  const stop = () => {
    scenario.stop();
    setSim((s) => createSim(SEED, Math.floor(s.t)));
    setEpoch((e) => e + 1);
  };
  // When the story ends, the model carries on at normal speed.
  useTick(
    () => {
      setSim((s) => withSpeed(s, LIVE_SPEED));
      scenario.stop();
    },
    250,
    scenario.done,
  );

  /* Replay: recorded minutes only */
  const recorded = useMemo(() => sim.minutes.filter((m) => m.cars), [sim.minutes]);
  const replayFrom = recorded.length ? recorded[Math.max(0, recorded.length - 60)].t : sim.t;
  const replayTo = recorded.length ? recorded[recorded.length - 1].t : sim.t;
  const replaySnap: Snap | null = range === "replay" ? (recorded.find((m) => m.t >= replay.cursor) ?? recorded[recorded.length - 1] ?? null) : null;
  useTick(
    () =>
      setReplay((r) => {
        const next = r.cursor + MIN;
        return next > replayTo ? { cursor: replayTo, playing: false } : { ...r, cursor: next };
      }),
    REPLAY_MS,
    range === "replay" && replay.playing,
  );
  const changeRange = (r: TimeRange) => {
    if (scenario.playing && r !== "live") return;
    if (r === "replay") setReplay({ cursor: replayFrom, playing: true });
    setRange(r);
  };

  /* What every panel reads */
  const k = replaySnap ? replaySnap.k : kpisOf(sim);
  const dayStart = dayStartOf(sim.t);
  const kSeries = useMemo(() => {
    if (range === "24h") {
      const quarters = sim.quarters.filter((q) => q.t >= dayStart);
      return (quarters.length ? quarters : sim.quarters.slice(-1)).map((q) => ({ t: q.t + 15 * MIN, k: q.k }));
    }
    const minutes = range === "replay" ? sim.minutes.filter((m) => m.t <= replay.cursor) : sim.minutes;
    return minutes.slice(range === "1h" ? -60 : -30).map((m) => ({ t: m.t, k: m.k }));
  }, [range, sim.minutes, sim.quarters, replay.cursor, dayStart]);
  const refT = range === "24h" ? dayStart : range === "1h" ? sim.t - HOUR : (replaySnap ? replaySnap.t : sim.t) - 15 * MIN;
  const ref = (range === "24h" ? sim.quarters.map((q) => ({ t: q.t + 15 * MIN, k: q.k })) : sim.minutes).find((m) => m.t >= refT - 30);

  const mapView: MapView = useMemo(() => {
    if (replaySnap) return { ratio: replaySnap.ratio, queue: null, free: null, cars: replaySnap.cars, pin: null, note: `At ${clock(replaySnap.t)}` };
    if (range === "1h") return { ratio: average(sim.minutes.slice(-60)), queue: null, free: null, cars: null, pin: null, note: "Hour average" };
    if (range === "24h") return { ratio: average(today(sim)), queue: null, free: null, cars: null, pin: null, note: "Average since midnight" };
    return liveView(sim);
  }, [replaySnap, range, sim]);

  const zoneCounts = useMemo(() => {
    let watch = 0;
    let critical = 0;
    for (let z = 0; z < ZONES.length; z++) {
      const st = ZONE_STEPS[zoneStep(mapView.ratio[z])].status;
      if (st === "watch") watch += 1;
      if (st === "critical") critical += 1;
    }
    return { watch, critical };
  }, [mapView]);

  const busiest = useMemo(
    () =>
      Array.from({ length: ZONES.length }, (_, z) => ({ zone: z, ratio: mapView.ratio[z], status: ZONE_STEPS[zoneStep(mapView.ratio[z])].status }))
        .sort((a, b) => b.ratio - a.ratio)
        .slice(0, 6),
    [mapView],
  );
  const mix = mixOf(sim);
  const ev = evOf(sim);
  const etaLists = etaByDistrict(sim);
  const shift = driver !== null ? shiftOf(sim, driver) : null;
  const zq = queueOf(sim, zone, 5);
  const near = nearestFree(sim, zone, 4);
  const etaNow = predictEta(sim, zone, 0);
  const etaAfter = predictEta(sim, zone, moveN);
  const nowCell = weekdayOf(sim.t) * 24 + Math.floor((((sim.t % 86400) + 86400) % 86400) / HOUR);
  const accountsMeeting = useMemo(() => {
    let n = 0;
    for (let a = 0; a < ACCOUNT_COUNT; a++) if (onTimeOf(sim, a) >= SLA) n += 1;
    return n;
  }, [sim]);

  // Every render: keep the latest state where chart callbacks can read it.
  useEffect(() => {
    view.current = { sim, range, mode, narrow, zone, driver, kind, size, rows, replay };
  });

  /* Feeding the charts. Each one updates on its own cadence, never faster than its floor in real time. */
  useEffect(() => {
    const c = charts.current;
    const now = performance.now();
    const due = (name: string, key: string, minMs: number, force = false) => {
      if (onScreen.current[name] === false) return false;
      const m = marks.current[name];
      if (m && m.key === key) return false;
      if (!force && m && now - m.at < minMs) return false;
      marks.current[name] = { key, at: now };
      return true;
    };
    const liveRun = range !== "replay";

    // Hero map: every 2 s of sim time, at most every 1.9 s, straight away on any view change.
    const map = c.map;
    if (map && size) {
      const viewKey = `${range}|${zone}|${mode}|${narrow}|${size.w}x${size.h}|${epoch}|${sim.loop}`;
      const timeKey = range === "live" ? String(Math.floor(sim.t / 2)) : range === "replay" ? String(replaySnap?.t ?? "") : String(Math.floor(sim.t / MIN));
      const prev = marks.current.mapView?.key;
      const viewChanged = prev !== viewKey;
      // FusionCharts resizes the chart with its box; the hexagons are redrawn to the measured size.
      if (viewChanged) marks.current.mapView = { key: viewKey, at: now };
      if (due("map", `${viewKey}|${timeKey}`, range === "replay" ? REPLAY_MS - 50 : 1900, viewChanged)) map.setJSONData(mapSource(mapView, zone, size, mode, narrow));
    }

    if (!liveRun) return;

    // Driver state mix: a stream of 30-second samples live, minutes for 1 h, quarters for 24 h.
    const mixChart = c.mix;
    if (mixChart && fed.current.mixVersion === timeVersion && onScreen.current.mix !== false) {
      const points = mixPointsAfter(sim, range, fed.current.mix);
      for (const p of points) mixChart.feedData(mixFeed(p.point));
      if (points.length) fed.current.mix = points[points.length - 1].t;
    }

    // The clock runs 30 times faster than real time, so each chart has a floor in real seconds.
    if (c.gauge && due("gauge", String(Math.floor(sim.t / 10)), 1900)) c.gauge.feedData(`&value=${sim.util.toFixed(1)}`);

    const minute = String(Math.floor(sim.t / MIN));
    if (c.eta && due("eta", `${minute}|${version}`, 6000)) c.eta.setJSONData(etaSource(etaLists, mode, narrow, true));
    if (c.ev && due("ev", `${minute}|${version}`, 6000)) c.ev.setJSONData(evSource(ev.bins, mode, narrow));
    if (c.airport && due("airport", `${minute}|${version}`, 6000)) c.airport.setJSONData(airportSource(today(sim).slice(-24), currentQuarter(sim), mode, narrow));
    if (c.demand && due("demand", `${minute}|${timeVersion}`, 10000)) {
      const chart = c.demand;
      const s = sim;
      makeDataTable(demandRowsOf(s), DEMAND_SCHEMA).then((table) => {
        if (charts.current.demand !== chart) return;
        chart.setJSONData(demandSource(table, demandWindow(s, view.current.range), view.current.mode, view.current.narrow));
      });
    }
    // Driver quality every five sim minutes, or when the selection changes.
    const five = String(Math.floor(sim.t / 300));
    if (c.quality && due("quality", `${five}|${epoch}|${driver}|${version}|${rows.length ? rows[0].car : ""}`, 15000, marks.current.qualitySel?.key !== String(driver))) {
      marks.current.qualitySel = { key: String(driver), at: now };
      c.quality.setJSONData(qualitySource(rows, driver, mode, narrow));
    }
    // Safety heat map every 15 sim minutes, restyled in place on a theme or metric change.
    if (c.heat && due("heat", `${Math.floor(sim.t / 900)}|${kind}|${version}`, 30000, marks.current.heatStyle?.key !== `${kind}|${version}`)) {
      marks.current.heatStyle = { key: `${kind}|${version}`, at: now };
      c.heat.setJSONData(heatSource(safetyGrid(sim, kind), kind, nowCell, mode, narrow));
    }
  });

  /* Interactions */
  const pickZone = useCallback((z: number) => setZone(z), []);
  const mapEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (event, args) => {
        const d = (args ?? event.data) as { datasetIndex?: number; dataIndex?: number } | undefined;
        if (!d || typeof d.dataIndex !== "number") return;
        const v = view.current;
        if (d.datasetIndex === 0) return pickZone(d.dataIndex);
        if (d.datasetIndex === 1) {
          // Status icons sit on Watch and Critical zones, in zone order.
          const flagged = ZONES.filter((z) => ZONE_STEPS[zoneStep(currentRatio(v)[z.i])].status !== "normal");
          const hit = flagged[d.dataIndex];
          if (hit) pickZone(hit.i);
          return;
        }
        const cars = v.range === "live" ? carsOf(v.sim) : null;
        // Dataset 2 holds the district names; cars follow in map state order.
        if (!cars || typeof d.datasetIndex !== "number" || d.datasetIndex < 3 || d.datasetIndex > 6) return;
        const st = d.datasetIndex - 3;
        let n = -1;
        for (let k2 = 0; k2 < cars.length; k2 += 4) {
          if (cars[k2 + 2] !== st) continue;
          n += 1;
          if (n === d.dataIndex) {
            const car = cars[k2 + 3];
            setDriver(car);
            const p = posOf(v.sim, car);
            let best = 0;
            let bd = Infinity;
            for (const z of ZONES) {
              const dd = (z.x - p.x) ** 2 + (z.y - p.y) ** 2;
              if (dd < bd) {
                bd = dd;
                best = z.i;
              }
            }
            pickZone(best);
            return;
          }
        }
      },
    }),
    [pickZone],
  );
  const qualityEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (event, args) => {
        const d = (args ?? event.data) as { dataIndex?: number } | undefined;
        const row = typeof d?.dataIndex === "number" ? view.current.rows[d.dataIndex] : undefined;
        if (row) setDriver(row.car);
      },
    }),
    [],
  );

  const send = () => setSim((s) => reposition(s, zone, moveN));
  const onAlert = (id: string) => {
    const n = sim.notes.find((x) => x.id === id);
    if (!n) return;
    if (n.zone !== undefined) setZone(n.zone);
    if (n.car !== undefined) setDriver(n.car);
  };

  /* Header status */
  const status = headerStatus(sim, zoneCounts, range, replaySnap, busiest[0]);
  const alerts: Alert[] = sim.notes
    .filter((n) => !replaySnap || n.t <= replaySnap.t + MIN)
    .slice(0, 14)
    .map((n) => ({ id: n.id, status: n.status, time: clock(n.t), title: n.title, detail: n.detail }));

  const zoneStatus = ZONE_STEPS[zoneStep(sim.ratio[zone])].status;
  const movedNote =
    sim.moved && sim.moved.zone === zone
      ? `${fmtInt(sim.moved.n)} cars sent at ${clock(sim.moved.t)}. ${sim.incoming[zone]} cars are on their way now`
      : null;
  const shownCounts = mapView.cars ? countCars(mapView.cars) : null;

  return (
    <div ref={root} className="flex flex-col gap-4 sm:gap-5">
      <StatusBar label="Fleet status" status={status.status} title={status.title} detail={status.detail} meta={status.meta}>
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_SECONDS} onPlay={play} onStop={stop} label="Play concert surge" />
      </StatusBar>
      {range === "replay" && (
        <ReplayBar
          cursor={replaySnap?.t ?? replay.cursor}
          from={replayFrom}
          to={replayTo}
          playing={replay.playing}
          onToggle={() => setReplay((r) => (r.playing ? { ...r, playing: false } : { cursor: r.cursor >= replayTo ? replayFrom : r.cursor, playing: true }))}
          onSeek={(t) => setReplay({ cursor: t, playing: false })}
        />
      )}

      <KpiGrid count={5} oneRow>
        {KPIS.map((def) => {
          const v = k[def.key];
          const st = def.status(v, sim);
          return (
            <KpiTile
              key={def.key}
              label={def.label}
              value={def.value(v)}
              unit={def.unit}
              delta={deltaOf(def, v, ref?.k[def.key])}
              spark={[...kSeries.map((p) => p.k[def.key]), v]}
              status={st}
              note={<span className="hidden @[60rem]:inline">{RANGE_WORD[range]}</span>}
            />
          );
        })}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title={`${CITY} supply and demand`}
          subtitle={range === "live" ? `Real trips, ${DAY_LABEL}` : range === "replay" ? "Recorded minutes, live feed paused" : range === "1h" ? "Average over the last hour" : "Average since midnight"}
          aside={
            <div className="flex flex-wrap gap-5">
              <Reading label="Critical zones" value={String(zoneCounts.critical)} status={zoneCounts.critical ? "critical" : undefined} />
              <Reading label="Watch zones" value={String(zoneCounts.watch)} status={zoneCounts.watch ? "watch" : undefined} />
              <Reading label="Free cars" value={fmtInt(replaySnap ? replaySnap.mix[0] : mix[0])} />
            </div>
          }
        >
          <div className="flex min-w-0 flex-col gap-4">
            {/* The cartogram is about as tall as it is wide, so on a wide panel the key sits beside it. */}
            <div className="@container min-w-0">
              <div className="flex min-w-0 flex-col gap-3 @[36rem]:flex-row @[36rem]:items-end @[36rem]:gap-5">
                <div ref={mapBox} className="h-[340px] w-full min-w-0 sm:h-[400px] xl:h-[440px] @[36rem]:flex-1">
                  {size && (
                    <LiveChart
                      packs={CHARTS}
                      type="scatter"
                      interactive
                      label={`Hexagon map of ${CITY}'s ${ZONES.length} busiest taxi zones coloured by real demand against free cars, with simulated car marks by state. Click a zone for its queue and nearest cars`}
                      className="h-full w-full"
                      build={() => {
                        const v = view.current;
                        return mapSource(mapView, v.zone, size, v.mode, v.narrow);
                      }}
                      onChart={() => drop("map")}
                      onReady={(chart) => keep("map", chart)}
                      events={mapEvents}
                    />
                  )}
                </div>
                <div className="flex min-w-0 shrink-0 flex-col gap-3 @[36rem]:w-52 @[36rem]:pb-2">
                  <MapLegend mode={mode} showCars={!!mapView.cars} counts={shownCounts} />
                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    <span>Zone</span>
                    <select value={zone} onChange={(e) => setZone(Number(e.target.value))} className={cn(CONTROL, "w-full min-w-0 max-w-[16rem]")}>
                      {ZONE_OPTIONS}
                    </select>
                  </label>
                </div>
              </div>
            </div>
            <div className="w-full shrink-0 border-t border-line pt-4">
              <ZoneCard
                name={zoneName(zone)}
                district={DISTRICTS[ZONES[zone].district].name}
                ratio={sim.ratio[zone]}
                status={zoneStatus}
                queue={zq}
                near={near}
                free={sim.free[zone]}
                incoming={sim.incoming[zone]}
                moveN={moveN}
                onMoveN={setMoveN}
                etaNow={etaNow}
                etaAfter={etaAfter}
                onSend={send}
                sendable={range !== "replay"}
                moved={movedNote}
                liveNote={range === "live" ? null : "Live now, whatever the time range"}
                real={zoneDay(zone, sim.t)}
              />
            </div>
          </div>
        </Panel>

        {/* Alerts and utilization share the column beside the map, so it has no empty space. */}
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:col-span-4 xl:flex xl:flex-col">
        <Panel className="xl:flex-1" title="Alerts" subtitle={replaySnap ? `Up to ${clock(replaySnap.t)}` : "Newest first"}>
          <div className="max-h-[440px] overflow-y-auto pr-1 xl:max-h-[320px]" tabIndex={0} role="region" aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={onAlert} empty="All zones balanced" />
          </div>
          <div className="mt-4 border-t border-line pt-3 xl:mt-auto">
            <h4 className={LABEL}>{range === "live" || range === "replay" ? "Busiest zones" : range === "1h" ? "Busiest zones, hour average" : "Busiest zones since midnight"}</h4>
            <ol className="mt-2 flex flex-col gap-1">
              {busiest.map((b) => (
                <li key={b.zone}>
                  <button
                    type="button"
                    onClick={() => setZone(b.zone)}
                    aria-pressed={zone === b.zone}
                    className={cn("flex min-h-8 w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-surface2", zone === b.zone && "bg-surface2 text-ink")}
                  >
                    <span className="min-w-0 truncate text-ink">{zoneName(b.zone)}</span>
                    <span className={cn("inline-flex shrink-0 items-center gap-1 font-mono tabular-nums", b.status === "normal" ? "text-muted" : statusText(b.status))}>
                      {b.status !== "normal" && <StatusIcon status={b.status} className="size-3" />}
                      {b.ratio >= 9.95 ? "10+" : b.ratio.toFixed(1)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </Panel>
        <Panel title="Utilization" subtitle="Simulated, time on trip ÷ online">
          <LiveChart
            packs={WIDGETS}
            type="angulargauge"
            label={`Gauge of fleet utilization, ${sim.util.toFixed(0)}% against a ${UTIL_TARGET}% target`}
            className="h-[210px] w-full"
            version={version}
            build={() => gaugeSource(view.current.sim.util, mode)}
            onChart={() => drop("gauge")}
            onReady={(chart) => keep("gauge", chart)}
          />
          <p className="mt-2 text-xs text-muted">
            Target {UTIL_TARGET}%. Below 35% drivers sit idle, above 72% riders wait
          </p>
        </Panel>
        </div>

        <Panel
          className="xl:col-span-7"
          title="Driver state mix"
          subtitle={range === "live" ? "Simulated cars by state" : range === "1h" ? "Simulated, each minute" : range === "24h" ? "Simulated, each 15 min" : "Paused during replay"}
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedarea"
            label="Live stacked area chart of cars by state"
            className="h-[230px] w-full"
            version={timeVersion}
            build={() => {
              const pts = mixPointsFor(view.current.sim, view.current.range);
              fed.current = { mix: pts.length ? pts[pts.length - 1].t : -Infinity, mixVersion: timeVersion };
              return mixSource(
                pts.map((p) => p.point),
                range === "24h" ? 96 : range === "1h" ? 60 : MIX_WINDOW,
                mode,
                narrow,
              );
            }}
            onChart={() => drop("mix")}
            onReady={(chart) => keep("mix", chart)}
          />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Cars by state now">
            {CAR_KEYS.map((key, i) => (
              <Key key={key} color={C[key][mode]} label={CAR_LABELS[i]} value={fmtInt(mix[i])} />
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="EV fleet" subtitle={`Simulated, ${fmtInt(ev.online)} of ${fmtInt(EV_COUNT)} EVs online`}>
          <div className="flex min-w-0 gap-3">
            <LiveChart
              packs={CHARTS}
              type="column2d"
              label="Column chart of online EVs by battery charge in 10% steps"
              className="h-[220px] min-w-0 flex-1"
              version={version}
              build={() => evSource(evOf(view.current.sim).bins, mode, narrow)}
              onChart={() => drop("ev")}
              onReady={(chart) => keep("ev", chart)}
            />
            <div className="flex w-[84px] shrink-0 flex-col items-center gap-2 pt-2" role="img" aria-label={`Charger bays in use, ${ev.bays} of ${BAYS}`}>
              <BaysBar used={ev.bays} total={BAYS} color={C.ev[mode]} />
              <p className="text-center text-[11px] leading-4 text-muted">
                <span className="font-mono text-sm text-ink">{ev.bays}</span> of {BAYS} bays in use
              </p>
            </div>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.ev[mode]} label="EVs by charge" />
            <Key color={C.evLow[mode]} label="Under 20%, due to charge" value={fmtInt(ev.low)} />
          </ul>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Trips against a usual Saturday"
          subtitle={range === "1h" ? "Real trips every 15 min, last hour and next" : "Real trips every 15 min since midnight"}
          aside={
            <div className="flex gap-5">
              <Reading color={C.demand[mode]} shape="square" label="This 15 min so far" value={fmtInt(currentQuarter(sim).requests)} />
              <Reading color={C.forecast[mode]} shape="dash" label="Usual Saturday" value={fmtInt(forecastAhead(sim, 1)[0].forecast)} />
            </div>
          }
        >
          <DemandChart
            version={timeVersion}
            rows={() => demandRowsOf(view.current.sim)}
            build={(table) => demandSource(table, demandWindow(view.current.sim, view.current.range), mode, narrow)}
            className="h-[260px] w-full"
            onChart={() => drop("demand")}
            onReady={(chart) => keep("demand", chart)}
          />
        </Panel>

        <Panel className="xl:col-span-5" title="Pickup ETA by district" subtitle="Simulated dispatch, last 10 min">
          <LiveChart
            packs={POWER}
            type="boxandwhisker2d"
            label="Box and whisker chart of pickup times by district over the last 10 minutes"
            className="h-[260px] w-full"
            version={version}
            build={() => etaSource(etaByDistrict(view.current.sim), mode, narrow, true)}
            onChart={() => drop("eta")}
            onReady={(chart) => keep("eta", chart)}
          />
        </Panel>

        <Panel className="xl:col-span-7" title="Driver quality" subtitle="Simulated, 40 busiest drivers online">
          <div className="@container">
            <div className="flex min-w-0 flex-col gap-4 @[40rem]:flex-row">
              <div className="min-w-0 flex-1">
                <LiveChart
                  packs={CHARTS}
                  type="bubble"
                  interactive
                  label="Bubble chart of the 40 busiest drivers by acceptance rate and rating, sized by trips and coloured by safety score. Click a bubble for the shift card"
                  className="h-[300px] w-full"
                  version={`${version}-${epoch}`}
                  build={() => qualitySource(view.current.rows, view.current.driver, mode, narrow)}
                  onChart={() => drop("quality")}
                  onReady={(chart) => keep("quality", chart)}
                  events={qualityEvents}
                />
                <div className="mt-3 flex flex-col gap-2">
                  <SafetyKey mode={mode} />
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <span className="shrink-0">Driver</span>
                    <select value={driver ?? ""} onChange={(e) => setDriver(e.target.value === "" ? null : Number(e.target.value))} className={cn(CONTROL, "w-full min-w-0 max-w-[18rem]")}>
                      <option value="">Click a bubble or pick a driver</option>
                      {rows.map((r) => (
                        <option key={r.car} value={r.car}>
                          {DRIVERS[r.car].name}, {DRIVERS[r.car].car}, {r.trips} trips
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              <div className="w-full shrink-0 @[40rem]:w-[260px]">
                {shift ? (
                  <ShiftCard shift={shift} onClose={() => setDriver(null)} />
                ) : (
                  <div className="hidden h-full min-h-[120px] place-items-center rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted @[40rem]:grid">Click a driver for the shift card</div>
                )}
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-5" title="Corporate accounts" subtitle={`Simulated, on time against a ${SLA}% contract`} aside={<p className="text-xs text-muted">{fmtInt(accountsMeeting)} of {ACCOUNT_COUNT} at or above</p>}>
          <ul className="flex flex-col gap-1">
            {Array.from({ length: SHOWN_ACCOUNTS }, (_, a) => {
              const pct = onTimeOf(sim, a);
              const st: Status = pct < SLA ? "watch" : "normal";
              return (
                <li key={a} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-3 py-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink">
                      {ACCOUNTS[a]}
                      {a === VIP && <span className="ml-1.5 rounded bg-surface2 px-1 py-px text-[10px] text-muted">VIP</span>}
                    </p>
                    <p className={cn("flex items-center gap-1 text-[11px] tabular-nums", st === "normal" ? "text-muted" : statusText(st))}>
                      <StatusIcon status={st} className="size-3" />
                      {(Math.floor(pct * 10) / 10).toFixed(1)}%{st === "watch" ? ", Watch" : ""}
                    </p>
                  </div>
                  <SlaBullet value={pct} sla={SLA} mode={mode} label={`${ACCOUNTS[a]}: ${pct.toFixed(1)}% of pickups on time today against a ${SLA}% contract`} />
                </li>
              );
            })}
          </ul>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.ink[mode]} label="On time today" />
            <Key color={C.ink[mode]} label={`Contract ${SLA}%`} shape="line" />
          </ul>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Safety telematics"
          subtitle="Simulated, per 100 km by weekday and hour"
          aside={<Segmented label="Safety event" options={SAFETY_KINDS.map((label, i) => ({ value: String(i), label }))} value={String(kind)} onChange={(v) => setKind(Number(v) as SafetyKind)} />}
        >
          <div className="-mx-1 overflow-x-auto px-1" tabIndex={0} role="region" aria-label="Safety heat map, scrolls sideways on small screens">
            <LiveChart
              packs={POWER}
              type="heatmap"
              label={`Heat map of ${SAFETY_KINDS[kind].toLowerCase()} events per 100 km by weekday and hour. The current hour is outlined`}
              className="h-[250px] w-full min-w-[560px]"
              build={() => heatSource(safetyGrid(view.current.sim, view.current.kind), view.current.kind, nowCell, mode, narrow)}
              onChart={() => drop("heat")}
              onReady={(chart) => keep("heat", chart)}
            />
          </div>
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="JFK taxi rank"
          subtitle="Real pickups, simulated rank, last 6 hours"
          aside={
            <div className="flex gap-5">
              <Reading color={C.waiting[mode]} label="Taxis waiting" value={fmtInt(currentQuarter(sim).waiting)} />
              <Reading color={C.pax[mode]} label="Pickups this 15 min" value={fmtInt(currentQuarter(sim).pax)} />
            </div>
          }
        >
          <LiveChart
            packs={POWER}
            type="multiaxisline"
            label="Line chart on two axes of taxis waiting at the JFK rank and real JFK pickups every 15 minutes"
            className="h-[260px] w-full"
            version={version}
            build={() => airportSource(today(view.current.sim).slice(-24), currentQuarter(view.current.sim), mode, narrow)}
            onChart={() => drop("airport")}
            onReady={(chart) => keep("airport", chart)}
          />
        </Panel>
      </div>
      <p className="text-xs text-dim">
        Real yellow-taxi trips from Saturday {DAY_LABEL}, the busiest day of 2025, replayed {LIVE_SPEED} times faster. The {fmtInt(FLEET)} cabs and
        their drivers are simulated. Sources:{" "}
        <a href={SOURCES[0].url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-ink">
          {SOURCES[0].name}
        </a>{" "}
        and{" "}
        <a href={SOURCES[1].url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-ink">
          {SOURCES[1].name}
        </a>
        .
      </p>
    </div>
  );
}

/* Helpers ------------------------------------------------------------------------------------ */

function currentRatio(v: { sim: Sim; range: TimeRange }): ArrayLike<number> {
  if (v.range === "1h") return average(v.sim.minutes.slice(-60));
  if (v.range === "24h") return average(today(v.sim));
  return v.sim.ratio;
}

/** Quarter hours of the replayed day so far: the data holds one day, so the 24 h view starts at midnight. */
function today(sim: Sim) {
  const start = dayStartOf(sim.t);
  const out = sim.quarters.filter((q) => q.t >= start);
  return out.length ? out : sim.quarters.slice(-1);
}

function countCars(cars: Float32Array): number[] {
  const out = [0, 0, 0, 0];
  for (let i = 2; i < cars.length; i += 4) out[cars[i]] += CAR_STEP;
  return out;
}

function mixPointsFor(sim: Sim, range: TimeRange): { t: number; point: MixPoint }[] {
  if (range === "24h") return today(sim).map((q) => ({ t: q.t, point: { label: clock(q.t + 15 * MIN), mix: q.mix } }));
  if (range === "1h") return sim.minutes.slice(-60).map((m) => ({ t: m.t, point: { label: clock(m.t), mix: m.mix } }));
  return sim.stream.slice(-MIX_WINDOW).map((s) => ({ t: s.t, point: { label: clockS(s.t), mix: s.mix } }));
}

function mixPointsAfter(sim: Sim, range: TimeRange, after: number) {
  return mixPointsFor(sim, range).filter((p) => p.t > after);
}

/** The demand chart holds the replayed day only, from midnight to two hours ahead. */
function demandRowsOf(sim: Sim) {
  const end = dayStartOf(sim.t) + 24 * HOUR;
  return demandRows(sim.quarters, currentQuarter(sim), forecastAhead(sim, 9).filter((f) => f.t < end), dayStartOf(sim.t));
}

function demandWindow(sim: Sim, range: TimeRange) {
  const start = dayStartOf(sim.t);
  const to = Math.min(start + 24 * HOUR, sim.t + 2 * HOUR);
  if (range === "1h") return { from: Math.max(start, sim.t - HOUR), to: Math.min(start + 24 * HOUR, sim.t + HOUR) };
  return { from: start, to };
}

function headerStatus(
  sim: Sim,
  counts: { watch: number; critical: number },
  range: TimeRange,
  snap: Snap | null,
  top: { zone: number; ratio: number } | undefined,
): { status: Status; title: string; detail: string; meta: string } {
  // Minutes only: at replay speed the seconds blur.
  const meta = snap ? `Replay ${clock(snap.t)}` : `${dayName(sim.t)} ${clock(sim.t)}`;
  const detail = snap ? "Recorded minutes, the live feed is paused" : top ? `Busiest: ${zoneName(top.zone)}, ${top.ratio >= 9.95 ? "over 10" : top.ratio.toFixed(1)} demand ÷ free cars` : "";
  if (!snap && range === "live" && sim.pin && !sim.pin.safe) {
    const d = DRIVERS[sim.pin.car];
    return { status: "critical", title: `${sim.pin.kind === "crash" ? "Crash detected" : "Panic button"}, ${d.car}`, detail: `Calling ${d.name} now`, meta };
  }
  const scope = range === "1h" ? ", last hour" : range === "24h" ? ", since midnight" : "";
  if (counts.critical > 0) return { status: "critical", title: `${counts.critical} ${counts.critical === 1 ? "zone" : "zones"} short of cars${scope}`, detail, meta };
  if (counts.watch > 0) return { status: "watch", title: `${counts.watch} ${counts.watch === 1 ? "zone" : "zones"} running tight${scope}`, detail, meta };
  return { status: "normal", title: `All ${ZONES.length} zones balanced${scope}`, detail, meta };
}

