import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  AlertRail,
  CONTROL,
  alive,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBadge,
  StatusBar,
  StatusIcon,
  statusText,
  TimeControl,
  TimeSeriesChart,
  useNarrow,
  useTick,
  type Alert,
  type Delta,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import {
  activateSurge,
  bedLabel,
  bedsOfUnit,
  campusKpis,
  clockOf,
  createHospital,
  dateOf,
  DAY,
  dayClock,
  durationText,
  edCounts,
  endScenario,
  ewsByGroup,
  funnel,
  HOSPITAL,
  incoming,
  journeys,
  LIVE_MS,
  LIVE_START,
  longestWait,
  minuteOfDay,
  orUtilization,
  pacuBays,
  pacuHolds,
  roomHolds,
  SCEN_LEN,
  SCEN_MS,
  SEASON_LEN,
  seasonLoad,
  seasonWeek,
  SERVICE_LABEL,
  shortDate,
  siteKpis,
  SITES,
  staffedCount,
  staffing,
  standDownSurge,
  startScenario,
  step,
  SYSTEM,
  systemKpis,
  TOTAL_BEDS,
  UNITS,
  unitStats,
  type Hospital,
  type Kpis,
} from "@/components/dashboards/HospitalCapacity.sim";
import {
  arrivalsSource,
  C,
  edBoxSource,
  edFeed,
  edPoints,
  edStreamSource,
  ewsSource,
  flowLinks,
  FORECAST_SCHEMA,
  forecastRows,
  forecastSource,
  FUNNEL_COLORS,
  FUNNEL_STAGES,
  funnelSource,
  gaugeSource,
  HEAT_STOPS,
  heatRows,
  heatSource,
  mapSource,
  orGanttSource,
  sankeySource,
  seasonSource,
  transferSource,
  turnSource,
  type ViewMode,
} from "@/components/dashboards/HospitalCapacity.charts";
import { BedGrid, HeatLegend, Key, LABEL, MapChart, PixelChart, Reading, ReplayBar, SeasonBar, SiteCard, StaffBullet, SurgePrompt } from "@/components/dashboards/HospitalCapacity.parts";
import { SEASON_STATE, SEASON_WEEKS } from "@/components/dashboards/HospitalCapacity.real";

const SEED = 20261217;
const SCENARIO_SEED = 20261221;
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];
const GANTT: Pack[] = ["gantt"];
const REPLAY_MS = 600;
/** The real season moves on a week every 15 s. Each week rebuilds the hospital at that week's load. */
const SEASON_MS = 15_000;
/** The on-screen area that gates each chart's updates, where it differs from the chart's own name. */
const WATCH: Record<string, string> = { map: "incoming", gauge: "or", sankey: "flow" };
/** The replay opens on the week before Christmas 2025, as the flu wave takes off. */
const START_WEEK = Math.max(0, SEASON_WEEKS.indexOf("2025-12-20"));

type Charts = Record<string, FusionChartInstance | undefined>;

/** False once FusionCharts has disposed an instance: dispose strips its methods. */
interface Live {
  sim: Hospital;
  /** Snapshots every 10 simulated minutes over the last day, for Replay. States share structure, so this is cheap. */
  frames: Hospital[];
}

/** A fresh hospital on the Thursday of real season week `week`, at that week's load. One seed for every week, so the weeks differ by their data. */
function initLive(week: number): Live {
  const frames: Hospital[] = [];
  const sim = createHospital(SEED, seasonLoad(week), LIVE_START, (f) => frames.push(f));
  return { sim, frames: frames.filter((f) => f.t >= sim.t - DAY) };
}

function stepLive(l: Live): Live {
  const sim = step(l.sim);
  if (Math.floor(sim.t / 10) === Math.floor(l.sim.t / 10)) return { sim, frames: l.frames };
  const frames = l.frames.filter((f) => f.t >= sim.t - DAY);
  frames.push(sim);
  return { sim, frames };
}

function scenarioLive(week: number): Live {
  const frames: Hospital[] = [];
  const sim = startScenario(SCENARIO_SEED, seasonLoad(week), (f) => frames.push(f));
  return { sim, frames: [...frames.filter((f) => f.t >= sim.t - DAY), sim] };
}

const KPI_DEFS: { label: string; short: string; unit?: string; digits: number; upGood: boolean | null; pts?: boolean }[] = [
  { label: "Hospital occupancy", short: "Occupancy", unit: "%", digits: 1, upGood: false, pts: true },
  { label: "ED patients waiting", short: "ED waiting", digits: 0, upGood: false },
  { label: "ED boarders", short: "ED boarders", digits: 0, upGood: false },
  { label: "Ambulances in 30 min", short: "Ambulances", digits: 0, upGood: null },
  { label: "Discharges due today", short: "Discharges", digits: 0, upGood: true },
  { label: "Discharges before noon", short: "Before noon", unit: "%", digits: 0, upGood: true, pts: true },
  { label: "Beds awaiting cleaning", short: "Beds to clean", digits: 0, upGood: false },
  { label: "Transfer requests pending", short: "Transfers", digits: 0, upGood: false },
];

/** The header tiles, by index into KPI_DEFS. ED waiting, discharges before noon and transfers have their own panels. */
const KPI_SHOWN = [0, 2, 3, 4, 6];

/** Status of a header number. `scale` widens the count thresholds for the six-hospital system view. */
function kpiStatus(i: number, v: number, h: Hospital, wait6: boolean, scale = 1): Status {
  switch (i) {
    case 0:
      return v >= 100 ? "critical" : v >= 95 ? "watch" : "normal";
    case 1:
      return v >= 30 * scale ? "critical" : v >= 15 * scale ? "watch" : "normal";
    case 2:
      return wait6 ? "critical" : v > 15 * scale ? "watch" : "normal";
    case 3:
      return v >= 9 * scale ? "critical" : v >= 5 * scale ? "watch" : "normal";
    case 5:
      return minuteOfDay(h.t) >= 12 * 60 && v < 15 ? "watch" : "normal";
    case 6:
      return v > 60 * scale ? "critical" : v > 40 * scale ? "watch" : "normal";
    case 7:
      return v >= 6 * scale ? "watch" : "normal";
    default:
      return "normal";
  }
}

const unitStatus = (occ: number): Status => (occ >= 100 ? "critical" : occ >= 95 ? "watch" : "normal");

const fmt = (v: number, digits: number) => v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

function headlineOf(h: Hospital, wait6: boolean): { status: Status; title: string; detail: string } {
  const peak = h.forecast.peak;
  const at = Math.floor(h.forecast.peakAt / DAY) === Math.floor(h.t / DAY) ? dayClock(h.forecast.peakAt).slice(4) : dayClock(h.forecast.peakAt);
  const ed = edCounts(h);
  const fc = h.flags.fc;
  if (fc === "critical") return { status: "critical", title: `Forecast ${peak.toFixed(0)}% at ${at}`, detail: h.surge.active ? "Surge plan running" : "Above staffed beds, surge plan recommended" };
  if (wait6) {
    const lw = longestWait(h);
    return { status: "critical", title: "Patient waiting over 6 h for a bed", detail: `Longest wait ${durationText(lw.minutes)}` };
  }
  if (ed.board > 15) return { status: "watch", title: `${ed.board} ED boarders`, detail: "Admitted patients waiting in the ED for a bed" };
  if (fc === "watch") return { status: "watch", title: `Forecast ${peak.toFixed(0)}% at ${at}`, detail: "Occupancy expected above 95% in the next 12 h" };
  return { status: "normal", title: "Beds flowing normally", detail: `Forecast peak ${peak.toFixed(0)}% in the next 12 h` };
}

/** Spark values and the change against an hour ago (or a day ago in the 24 h view). */
function trendOf(h: Hospital, range: TimeRange, pick: (k: Kpis, sk: Kpis) => number): { spark: number[]; then: number | null } {
  if (range === "24h") {
    const list = h.five.filter((x) => x.t > h.t - DAY);
    const spark = list.filter((_, i) => i % 6 === 0).map((x) => pick(x.k, x.sk));
    return { spark, then: list.length ? pick(list[0].k, list[0].sk) : null };
  }
  const list = h.recent.filter((x) => x.t > h.t - 60);
  const old = h.recent.find((x) => x.t >= h.t - 60);
  return { spark: list.map((x) => pick(x.k, x.sk)), then: old ? pick(old.k, old.sk) : null };
}

function deltaOf(now: number, then: number | null, def: (typeof KPI_DEFS)[number]): Delta | undefined {
  if (then === null) return undefined;
  const d = now - then;
  const shown = Math.abs(d) < (def.digits ? 0.05 : 0.5) ? 0 : d;
  const text = `${shown > 0 ? "+" : shown < 0 ? "−" : ""}${fmt(Math.abs(shown), def.digits)}${def.pts ? " pts" : ""}`;
  return { text, direction: shown > 0 ? "up" : shown < 0 ? "down" : "flat", good: def.upGood === null ? undefined : shown > 0 ? def.upGood : !def.upGood };
}

/* The forecast chart: FusionTime needs a DataTable, built asynchronously, so it manages its own instance. */

function ForecastChart({ hospital, mode, narrow, label, hidden }: { hospital: Hospital; mode: ChartMode; narrow: boolean; label: string; hidden: boolean }) {
  return (
    <TimeSeriesChart
      label={label}
      className="h-[260px] w-full sm:h-[300px] xl:h-[440px]"
      mountKey={`${mode}-${narrow}`}
      dataKey={hidden ? "hidden" : `${hospital.load.week}|${hospital.forecast.t}|${Math.floor(hospital.t / 30)}`}
      build={() => makeDataTable(forecastRows(hospital), FORECAST_SCHEMA).then((table) => forecastSource(table, hospital, mode, narrow))}
    />
  );
}

export default function HospitalCapacity() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [viewMode, setViewMode] = useState<ViewMode>("campus");
  const [unit, setUnit] = useState(1);
  const [site, setSite] = useState(1);
  const [path, setPath] = useState<string | null>(null);
  const [live, setLive] = useState<Live>(() => initLive(START_WEEK));
  const [replay, setReplay] = useState({ index: 0, playing: true });
  const [season, setSeason] = useState({ week: START_WEEK, playing: true });
  // Bumped when the scenario or a new season week restarts the clock, so streaming charts start fresh.
  const [epoch, setEpoch] = useState(0);

  const replaying = range === "replay";
  const scenarioOn = live.sim.scenario !== null;
  useTick(() => setLive(stepLive), live.sim.scenario ? SCEN_MS : LIVE_MS, !replaying);
  useTick(
    () => setReplay((r) => (r.index >= live.frames.length - 1 ? { ...r, playing: false } : { ...r, index: r.index + 1 })),
    REPLAY_MS,
    replaying && replay.playing,
  );
  // The season holds still while the 24 h replay or the surge scenario runs.
  useTick(() => setSeason((x) => ({ ...x, week: (x.week + 1) % SEASON_LEN })), SEASON_MS, season.playing && !replaying && !scenarioOn);
  // Rebuild the hospital once the chosen week settles, so dragging the season scrubber stays smooth.
  const liveWeek = live.sim.load.week;
  useEffect(() => {
    if (liveWeek === season.week) return;
    const id = setTimeout(() => {
      setLive(initLive(season.week));
      setEpoch((e) => e + 1);
    }, 120);
    return () => clearTimeout(id);
  }, [liveWeek, season.week]);

  // Charts off screen take no updates, so an idle page only redraws what the reader can see.
  const root = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) =>
        setOnScreen((prev) => {
          const next = { ...prev };
          for (const e of entries) next[(e.target as HTMLElement).dataset.watch ?? ""] = e.isIntersecting;
          return next;
        }),
      { rootMargin: "160px 0px" },
    );
    el.querySelectorAll("[data-watch]").forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, []);
  const seen = (name: string) => onScreen[name] === true;

  const sim = live.sim;
  const view = replaying ? (live.frames[Math.min(replay.index, live.frames.length - 1)] ?? sim) : sim;

  const charts = useRef<Charts>({});
  const pushed = useRef<Record<string, string>>({});
  const busy = useRef<Record<string, number>>({});
  const latest = useRef(view);
  const version = `${mode}-${narrow}`;
  // Each season week rebuilds the hospital and restarts its clock, so cadence keys carry the week.
  const wk = view.load.week;
  // Gantt charts are redrawn from scratch on their cadence: setJSONData on a Gantt never settles.
  const every = (live: number, scenario: number) => Math.floor(view.t / (replaying ? 30 : view.scenario ? scenario : live));
  const arrivalsVersion = seen("incoming") ? `${version}|${wk}|${every(3, 12)}` : `${version}|hidden`;
  const edVersion = seen("ed") ? `${version}-${range}-${epoch}${range === "live" ? "" : `|${range === "24h" ? every(30, 30) : every(2, 8)}`}` : `${version}|hidden`;
  const orVersion = seen("or") ? `${version}|${wk}|${every(5, 20)}` : `${version}|hidden`;

  const drop = useCallback((name: string) => {
    charts.current[name] = undefined;
  }, []);
  const keep = useCallback((name: string, chart: FusionChartInstance, key = "") => {
    charts.current[name] = chart;
    pushed.current[name] = key;
    busy.current[name] = 0;
    // A chart is busy from an update until it has drawn. Updating a busy chart makes FusionCharts
    // retry on a timer, which throws if the chart is disposed in the meantime.
    chart.addEventListener?.("renderComplete", () => {
      if (charts.current[name] === chart) busy.current[name] = 0;
    });
  }, []);

  /* Derived numbers for the screen */
  const units = useMemo(() => unitStats(view), [view]);
  const campus = useMemo(() => campusKpis(view), [view]);
  const system = useMemo(() => systemKpis(view, campus), [view, campus]);
  const sites = useMemo(() => siteKpis(view), [view]);
  const lw = longestWait(view);
  const wait6 = lw.minutes > 360;
  const kpis = viewMode === "campus" ? campus : system;
  const head = headlineOf(view, wait6);
  const funnelValues = funnel(view);
  const staff = staffing(view);
  const ews = ewsByGroup(view);
  const flows = useMemo(() => flowLinks(journeys(view)), [view]);
  const selectedLink = flows.find((l) => `${l.from}|${l.to}` === path) ?? null;
  const pathPatients = useMemo(() => (selectedLink ? journeys(view).filter(selectedLink.match).sort((a, b) => (b.left ?? b.adm) - (a.left ?? a.adm)) : []), [selectedLink, view]);
  const util = orUtilization(view);
  const holds = roomHolds(view);
  const recovery = pacuHolds(view);
  const arrivals = incoming(view);
  const ambulances = arrivals.filter((a) => a.kind === "amb");
  const fcStatus = view.flags.fc;
  const peakAt = Math.floor(view.forecast.peakAt / DAY) === Math.floor(view.t / DAY) ? dayClock(view.forecast.peakAt).slice(4) : dayClock(view.forecast.peakAt);
  const progress = sim.scenario ? Math.min(1, (sim.t - sim.scenario.start) / SCEN_LEN) : 0;
  const unitBeds = bedsOfUnit(view, unit).map((bed, i) => {
    const idx = UNITS[unit].first + i;
    const alert = view.ews.find((e) => e.bed === idx);
    return { bed, label: bedLabel(idx), alert: alert ? (view.ews.some((e) => e.bed === idx && e.kind === "sep") ? "sep" : "det") : null } as const;
  });
  const edNow = edCounts(view);

  const heatKey = `${mode}|${narrow}|${viewMode}|${range}|${viewMode === "campus" ? unit : site}|${wk}|${Math.floor(view.t / (replaying ? 30 : view.scenario || range !== "1h" ? 10 : 5))}`;
  const mapKey = `${mode}|${narrow}|${viewMode}|${wk}|${Math.floor(view.t / (view.scenario ? 4 : 2))}`;
  const fiveKey = (s: Hospital) => `${version}|${s.load.week}|${Math.floor(s.t / 5)}`;
  const xferKey = (s: Hospital) => `${version}|${s.load.week}|${Math.floor(s.t / 15)}`;
  const seasonKey = `${version}|${season.week}`;
  const state = seasonWeek(season.week);

  // Push fresh data into each chart instance on its own cadence. React never diffs chart data.
  useEffect(() => {
    latest.current = view;
    const c = charts.current;
    const now = performance.now();
    const put = (name: string, key: string, run: (chart: FusionChartInstance) => void, redraws = true) => {
      const chart = c[name];
      if (!seen(WATCH[name] ?? name) || !alive(chart) || pushed.current[name] === key) return;
      if (redraws && now - (busy.current[name] || 0) < 3000) return;
      run(chart);
      pushed.current[name] = key;
      if (redraws) busy.current[name] = now;
    };
    put("heat", heatKey, (ch) => ch.setJSONData(heatSource(view, range, viewMode, mode, narrow, viewMode === "campus" ? unit : site)));
    put("map", mapKey, (ch) => ch.setJSONData(mapSource(view, viewMode, mode, narrow)));
    put("funnel", `${version}|${funnelValues.join(",")}`, (ch) => ch.setJSONData(funnelSource(funnelValues, mode)));
    put("sankey", `${fiveKey(view)}|${path}`, (ch) => ch.setJSONData(sankeySource(flows, mode, narrow, path)));
    put("gauge", `${version}|${util.toFixed(0)}`, (ch) => typeof ch.feedData === "function" && ch.feedData(`&value=${util.toFixed(1)}`), false);
    put("edbox", fiveKey(view), (ch) => ch.setJSONData(edBoxSource(view, mode, narrow)));
    put("turn", fiveKey(view), (ch) => ch.setJSONData(turnSource(view, mode, narrow)));
    put("ews", `${version}|${ews.map((x) => x.join("-")).join(",")}`, (ch) => ch.setJSONData(ewsSource(ews, mode, narrow)));
    put("xfer", xferKey(view), (ch) => ch.setJSONData(transferSource(view, mode, narrow)));
    put("season", seasonKey, (ch) => ch.setJSONData(seasonSource(season.week, mode, narrow)));

    // The ED chart streams one column a tick while live. History windows redraw it from scratch through its version:
    // a real-time chart updated before its first full draw retries on a timer and throws once disposed.
    const ed = c.ed;
    if (seen("ed") && alive(ed) && typeof ed.feedData === "function") {
      if (range === "live") {
        const fed = Number(pushed.current.ed || 0);
        const fresh = view.recent.filter((x) => x.t > fed).slice(-30);
        if (fresh.length && fed > 0) {
          for (const x of fresh) ed.feedData(edFeed({ label: dayClock(x.t).slice(4), wait: x.k[1], treat: x.treat, board: x.k[2] }, Math.floor(x.t / 10) !== Math.floor((x.t - 1) / 10) || minuteOfDay(x.t) % 10 === 0));
        }
        pushed.current.ed = String(view.t);
      }
    }
  });

  const heatEvents = useMemo(
    () => ({
      dataplotClick: (event: { data?: unknown }, args?: unknown) => {
        const d = (args ?? event.data) as { rowId?: string; rowid?: string } | undefined;
        const id = String(d?.rowId ?? d?.rowid ?? "");
        const n = Number(id.replace(/\D/g, ""));
        if (!id.startsWith("r") && !id.startsWith("R")) return;
        if (Number.isNaN(n)) return;
        if (viewMode === "campus") setUnit(n);
        else if (n === 0) setViewMode("campus");
        else setSite(n);
      },
    }),
    [viewMode],
  );

  const sankeyEvents = useMemo(
    () => ({
      linkClick: (event: { data?: unknown }, args?: unknown) => {
        const d = (args ?? event.data) as { from?: string; to?: string } | undefined;
        const from = d?.from;
        const to = d?.to;
        if (from && to) setPath((p) => (p === `${from}|${to}` ? null : `${from}|${to}`));
      },
    }),
    [],
  );

  const chooseRange = (r: TimeRange) => {
    if (r === "replay") setReplay({ index: 0, playing: true });
    setRange(r);
  };
  const play = () => {
    setLive(scenarioLive(live.sim.load.week));
    setEpoch((e) => e + 1);
    setRange("live");
    setViewMode("campus");
    setPath(null);
  };
  const stop = () => setLive((l) => ({ ...l, sim: endScenario(l.sim) }));
  const openSurge = () => setLive((l) => ({ ...l, sim: activateSurge(l.sim, "user") }));
  const closeSurge = () => setLive((l) => ({ ...l, sim: standDownSurge(l.sim) }));

  const alerts: Alert[] = view.events.slice(0, 12).map((e) => ({ id: String(e.id), status: e.status, time: dayClock(e.t), title: e.title, detail: e.detail }));
  const selectAlert = (id: string) => {
    const e = view.events.find((x) => String(x.id) === id);
    if (e?.unit !== null && e?.unit !== undefined) {
      setViewMode("campus");
      setUnit(e.unit);
    }
  };

  const unitStatusNow = unitStatus(units[unit].occ);
  const siteStatusNow = unitStatus(sites[site - 1]?.occ ?? 0);
  const rows = heatRows(viewMode, narrow);
  const busiest = units
    .map((u, i) => ({ i, occ: u.occ }))
    .sort((a, b) => b.occ - a.occ)
    .slice(0, 3);
  const fullUnits = units.filter((u) => u.occ >= 100).length;
  const staffedNow = staffedCount(view);

  return (
    <div ref={root} className="@container flex flex-col gap-4 sm:gap-5">
      {/* The replayed date sits with the controls on a wide dashboard, and leads the detail line where they would wrap. */}
      <StatusBar
        status={head.status}
        title={head.title}
        detail={
          <>
            <span className="@[63rem]:hidden">{dateOf(view.t, view.load.base).slice(5)}. </span>
            {head.detail}
          </>
        }
        meta={<span className="hidden @[63rem]:inline">{`${dateOf(view.t, view.load.base)} ${clockOf(view.t)}`}</span>}
        label="Hospital status"
      >
        <Segmented
          label="View"
          options={[
            { value: "campus", label: "Campus" },
            { value: "system", label: "System" },
          ]}
          value={viewMode}
          onChange={(v) => setViewMode(v)}
        />
        <TimeControl value={range} onChange={chooseRange} />
        <ScenarioButton playing={scenarioOn} progress={progress} onPlay={play} onStop={stop} label="Play surge" />
      </StatusBar>

      {replaying && (
        <ReplayBar
          index={Math.min(replay.index, live.frames.length - 1)}
          count={live.frames.length}
          playing={replay.playing}
          time={dayClock(view.t)}
          onToggle={() => setReplay((r) => ({ index: r.index >= live.frames.length - 1 ? 0 : r.index, playing: !r.playing }))}
          onSeek={(index) => setReplay({ index, playing: false })}
        />
      )}

      {(fcStatus === "critical" || view.surge.active) && (
        <SurgePrompt
          active={view.surge.active}
          since={dayClock(view.surge.since)}
          by={view.surge.by}
          peak={view.forecast.peak}
          peakAt={peakAt}
          scenario={scenarioOn}
          onOpen={openSurge}
          onStandDown={closeSurge}
          disabled={replaying}
        />
      )}

      <KpiGrid count={5} oneRow>
        {KPI_SHOWN.map((i) => {
          const def = KPI_DEFS[i];
          const value = kpis[i];
          const trend = trendOf(view, range, (k, sk) => (viewMode === "campus" ? k[i] : sk[i]));
          const status = viewMode === "campus" ? kpiStatus(i, value, view, wait6) : kpiStatus(i, value, view, false, 2);
          const campusView = viewMode === "campus";
          const note = i === 2 && campusView && lw.minutes > 0 ? `Longest ${durationText(lw.minutes)}` : i === 3 ? "Next 30 min" : i === 4 && campusView ? `${view.day.left} left` : undefined;
          return <KpiTile key={def.label} label={def.short} value={fmt(value, def.digits)} unit={def.unit} delta={deltaOf(value, trend.then, def)} spark={trend.spark} status={status} note={note} />;
        })}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title={viewMode === "campus" ? "Bed census by unit" : "Bed census by hospital"}
          subtitle="Scaled to real occupancy"
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {viewMode === "campus" && fullUnits > 0 && <StatusBadge status="critical" label={`${fullUnits} units full`} />}
              <span className="text-xs text-muted">Click a row to see its beds</span>
            </div>
          }
        >
          <div data-watch="heat">
            <LiveChart
              packs={POWER}
              type="heatmap"
              interactive
              label={`Heat map of the share of staffed beds full for each ${viewMode === "campus" ? "unit" : "hospital"} by hour. Click a row to open it`}
              className="h-[620px] w-full sm:h-[660px]"
              build={() => heatSource(latest.current, range, viewMode, mode, narrow, viewMode === "campus" ? unit : site)}
              onChart={() => drop("heat")}
              onReady={(chart) => keep("heat", chart, heatKey)}
              events={heatEvents}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <HeatLegend stops={HEAT_STOPS[mode]} />
            {viewMode === "campus" && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Fullest units now">
                <span className="text-xs text-muted">Fullest now</span>
                {busiest.map((b) => (
                  <button key={b.i} type="button" aria-pressed={unit === b.i} className={cn(CONTROL, unit === b.i && "border-brand2 bg-control-selected")} onClick={() => setUnit(b.i)}>
                    {UNITS[b.i].name}
                    <span className="tabular-nums text-muted">{b.occ.toFixed(0)}%</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Panel>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:col-span-4 xl:flex xl:flex-col">
          <Panel
            title={viewMode === "campus" ? "Unit beds" : "Hospital detail"}
            subtitle={viewMode === "campus" ? "Every bed, updated every 30 s" : "Updated every 30 s"}
            aside={
              <label className="flex items-center gap-2 text-xs text-muted">
                <span className="sr-only">{viewMode === "campus" ? "Choose a unit" : "Choose a hospital"}</span>
                <select
                  className={cn(CONTROL, "max-w-[11rem]")}
                  value={viewMode === "campus" ? unit : site}
                  onChange={(e) => (viewMode === "campus" ? setUnit(Number(e.target.value)) : Number(e.target.value) === 0 ? setViewMode("campus") : setSite(Number(e.target.value)))}
                >
                  {rows.map((r, i) => (
                    <option key={r.id} value={i}>
                      {viewMode === "campus" ? UNITS[i].name : i === 0 ? HOSPITAL : SITES[i - 1].name}
                    </option>
                  ))}
                </select>
              </label>
            }
          >
            {viewMode === "campus" ? (
              <BedGrid unit={unit} stat={units[unit]} beds={unitBeds} now={view.t} status={unitStatusNow} />
            ) : (
              <SiteCard name={SITES[site - 1].name} beds={SITES[site - 1].beds} kpi={sites[site - 1]} status={siteStatusNow} />
            )}
          </Panel>
          <Panel title="Alerts" subtitle="Newest first" className="min-h-0 flex-1" bodyClassName="min-h-0">
            <div className="max-h-[320px] overflow-y-auto overscroll-contain pr-1 xl:max-h-[300px]" tabIndex={0} role="region" aria-label="Alert list">
              <AlertRail alerts={alerts} onSelect={selectAlert} empty="No alerts in this window" />
            </div>
          </Panel>
        </div>

        <Panel
          className="xl:col-span-12"
          title="Respiratory season"
          subtitle={`Real data, CDC NHSN, ${SEASON_STATE}, 2025–26`}
          aside={
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Reading label="Admissions" value={state.resp.toLocaleString("en-US")} note={`Flu ${state.flu.toLocaleString("en-US")}`} />
              <Reading label="Beds occupied" value={state.occ.toFixed(1)} unit="%" note={`ICU ${state.icu.toFixed(1)}%`} />
              <Reading label="ED visits" value={state.ed.toFixed(1)} unit="%" note="Real data, CDC NSSP" />
            </div>
          }
        >
          <div data-watch="season">
            <LiveChart
              packs={CHARTS}
              type="stackedcolumn2dlinedy"
              label={`Stacked columns of weekly COVID-19, flu and RSV hospital admissions in ${SEASON_STATE} from October 2025 to May 2026, with inpatient and ICU occupancy as lines. Week to ${shortDate(state.end)}: ${state.resp.toLocaleString("en-US")} admissions, ${state.occ.toFixed(1)}% of beds occupied`}
              className="h-[240px] w-full sm:h-[280px]"
              version={version}
              build={() => seasonSource(season.week, mode, narrow)}
              onChart={() => drop("season")}
              onReady={(chart) => keep("season", chart, seasonKey)}
            />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.flu[mode]} label="Flu" />
            <Key color={C.covid[mode]} label="COVID-19" />
            <Key color={C.rsv[mode]} label="RSV" />
            <Key color={C.stateOcc[mode]} label="Inpatient beds occupied" shape="line" />
            <Key color={C.stateIcu[mode]} label="ICU beds occupied" shape="line" />
          </ul>
          <SeasonBar
            week={season.week}
            count={SEASON_LEN}
            playing={season.playing && !scenarioOn && !replaying}
            label={`Week to ${shortDate(state.end)}`}
            onToggle={() => setSeason((x) => ({ ...x, playing: !x.playing }))}
            onSeek={(week) => setSeason({ week, playing: false })}
            disabled={scenarioOn || replaying}
          />
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Occupancy forecast"
          subtitle="Next 72 h against staffed beds, re-run every 15 min"
          aside={<StatusBadge status={fcStatus} label={`Peak ${view.forecast.peak.toFixed(0)}% at ${peakAt}`} />}
        >
          <div data-watch="forecast">
            <ForecastChart
              hidden={!seen("forecast")}
              hospital={view}
              mode={mode}
              narrow={narrow}
              label={`Line chart of patients in the hospital over the last day and forecast for the next 72 hours with an 80% range, against ${staffedNow} staffed beds. Peak ${view.forecast.peak.toFixed(0)}% at ${peakAt}`}
            />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.census[mode]} label="Census" shape="line" />
            <Key color={C.forecast[mode]} label="Forecast" shape="dash" />
            <Key color={C.forecast[mode]} label="80% range" />
            <Key color={C.staffed[mode]} label="Staffed beds" shape="dash" />
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Discharge pipeline" subtitle="Today, updated every minute">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <div data-watch="funnel">
              <LiveChart
                packs={WIDGETS}
                type="funnel"
                label={`Funnel of today's discharges: ${funnelValues[0]} expected, ${funnelValues[1]} with an order written, ${funnelValues[2]} ready to leave, ${funnelValues[3]} left`}
                className="h-[220px] w-full sm:h-[250px]"
                version={version}
                build={() => funnelSource(funnel(latest.current), mode)}
                onChart={() => drop("funnel")}
                onReady={(chart) => keep("funnel", chart, `${version}|${funnel(latest.current).join(",")}`)}
              />
            </div>
            <div className="flex flex-col justify-center gap-4">
              <ol className="flex flex-col gap-2 text-sm" aria-label="Discharge stages">
                {FUNNEL_STAGES.map((stage, i) => (
                  <li key={stage} className="flex items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: FUNNEL_COLORS[mode][i] }} aria-hidden="true" />
                    <span className="text-muted">{stage}</span>
                    <span className="ml-auto text-base tabular-nums text-ink">{funnelValues[i]}</span>
                    <span className="w-10 text-right text-xs tabular-nums text-dim">{funnelValues[0] ? Math.round((funnelValues[i] / funnelValues[0]) * 100) : 0}%</span>
                  </li>
                ))}
              </ol>
              <div className="grid grid-cols-3 gap-3 border-t border-line pt-3">
                <Reading label="Before noon" value={view.day.exp ? ((view.day.noon / view.day.exp) * 100).toFixed(0) : "0"} unit="%" note="Target 30%" status={kpiStatus(5, campus[5], view, false)} />
                <Reading label="Still to go" value={String(Math.max(0, funnelValues[0] - funnelValues[3]))} />
                <Reading label="Pulled in" value={String(view.day.pulled)} note="From tomorrow" />
              </div>
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Incoming patients"
          subtitle="Ambulances and accepted transfers, every 30 s"
          aside={
            <div className="flex gap-5">
              <Reading label="Ambulances" value={String(ambulances.length)} note={`${campus[3]} in 30 min`} />
              <Reading label="Transfers" value={String(arrivals.length - ambulances.length)} note="On the way or booked" />
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-3" data-watch="incoming">
            <div>
              <MapChart
                label={viewMode === "campus" ? `Map of the region with ${ambulances.length} ambulances and ${arrivals.length - ambulances.length} transfers heading to ${HOSPITAL}` : `Map of the region with the ${SITES.length + 1} hospitals of ${SYSTEM}, coloured by how full they are`}
                height={narrow ? 220 : 320}
                build={() => mapSource(latest.current, viewMode, mode, narrow)}
                onReady={(chart) => keep("map", chart, mapKey)}
              />
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Map key">
                <Key color={C.home[mode]} label={HOSPITAL} shape="ring" />
                {viewMode === "campus" ? (
                  <>
                    <Key color={C.amb[mode]} label="Ambulance" shape="triangle" />
                    <Key color={C.hold[mode]} label="Ambulance, ESI 1 or 2" shape="triangle" />
                    <Key color={C.xfer[mode]} label="Transfer" shape="diamond" />
                  </>
                ) : (
                  <>
                    <Key color={C.accepted[mode]} label="Under 95% full" />
                    <Key color={C.late[mode]} label="95% or more" />
                    <Key color={C.hold[mode]} label="Full" />
                  </>
                )}
              </ul>
            </div>
            <PixelChart
              packs={GANTT}
              type="gantt"
              label={`Gantt chart of the next ${Math.min(arrivals.length, narrow ? 6 : 9)} arrivals from departure to expected arrival time`}
              height={narrow ? 260 : 300}
              version={arrivalsVersion}
              build={(width) => arrivalsSource(view, mode, narrow, width)}
            />
          </div>
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="ED status"
          subtitle={range === "24h" ? "Last 24 h by the hour" : range === "live" ? "Every 30 s, last 30 min" : "Last hour"}
          aside={
            <div className="flex gap-4">
              <Reading label="Waiting" value={String(edNow.wait)} status={kpiStatus(1, edNow.wait, view, false)} />
              <Reading label="Treating" value={String(edNow.treat)} />
              <Reading label="Boarding" value={String(edNow.board)} status={kpiStatus(2, edNow.board, view, wait6)} />
            </div>
          }
        >
          <div data-watch="ed">
            <LiveChart
              packs={WIDGETS}
              type="realtimestackedcolumn"
              label="Stacked column chart of ED patients waiting, in treatment and boarding over time"
              className="h-[210px] w-full"
              version={edVersion}
              build={() => edStreamSource(edPoints(view, range), range, mode, narrow)}
              onChart={() => drop("ed")}
              onReady={(chart) => keep("ed", chart, String(latest.current.t))}
            />
          </div>
          <ul className="mb-3 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.wait[mode]} label="Waiting" />
            <Key color={C.treat[mode]} label="In treatment" />
            <Key color={C.board[mode]} label="Boarding" />
          </ul>
          <p className={LABEL}>Length of stay, last 40 patients per group</p>
          <div data-watch="edbox">
            <LiveChart
              packs={POWER}
              type="boxandwhisker2d"
              label="Box and whisker chart of hours spent in the ED by acuity group and for admitted patients"
              className="mt-1 h-[200px] w-full xl:h-[400px]"
              version={version}
              build={() => edBoxSource(latest.current, mode, narrow)}
              onChart={() => drop("edbox")}
              onReady={(chart) => keep("edbox", chart, fiveKey(latest.current))}
            />
          </div>
        </Panel>

        <Panel
          className="xl:col-span-8"
          title="Operating rooms"
          subtitle="Scheduled against actual, every minute"
          aside={
            <div className="flex flex-wrap gap-5">
              <Reading label="Recovery holds" value={String(recovery)} status={recovery >= 8 ? "watch" : "normal"} note={`${pacuBays(view)} bays staffed`} />
              <Reading label="Rooms holding" value={String(holds)} status={holds >= 2 ? "watch" : "normal"} />
              <Reading label="Cancelled" value={String(view.day.cancelled)} />
            </div>
          }
        >
          {/* The gauge sits above the Gantt so the hours keep the full panel width. */}
          <div className="flex flex-col gap-4" data-watch="or">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Reading label="Utilization today" value={util.toFixed(0)} unit="%" status={util < 70 ? "watch" : "normal"} note="Target 80% or more" />
              <LiveChart
                packs={WIDGETS}
                type="angulargauge"
                label={`Gauge of operating room utilization today, ${util.toFixed(0)}%`}
                className="h-[150px] w-[15rem] shrink-0"
                version={version}
                build={() => gaugeSource(orUtilization(latest.current), mode)}
                onChart={() => drop("gauge")}
                onReady={(chart) => keep("gauge", chart, `${version}|${orUtilization(latest.current).toFixed(0)}`)}
              />
              <ul className="flex flex-col gap-1 text-xs text-muted" aria-label="Chart key">
                <Key color={C.sched[mode]} label="Scheduled" />
                <Key color={C.actual[mode]} label="Operated, on time" />
                <Key color={C.late[mode]} label="Started late" />
                <Key color={C.hold[mode]} label="Held for a recovery bay" />
              </ul>
            </div>
            <PixelChart
              packs={GANTT}
              type="gantt"
              label={`Gantt chart of today's cases in 35 operating rooms, scheduled against actual. ${holds} rooms are holding a patient for a recovery bay`}
              height={narrow ? 600 : 640}
              version={orVersion}
              build={(width) => orGanttSource(view, mode, narrow, true, width)}
            />
          </div>
        </Panel>

        <Panel className="xl:col-span-4" title="Staffing" subtitle="Patients per nurse against target, every 15 min">
          <ul className="flex flex-col gap-3 xl:gap-4">
            {staff.map((g) => {
              const st: Status = g.ratio > g.target * 1.15 ? "critical" : g.ratio > g.target ? "watch" : "normal";
              return (
                <li key={g.label} className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-2 xl:grid-cols-1 xl:gap-1">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink">{g.label}</p>
                    <p className={cn("flex items-center gap-1 text-[11px]", st === "normal" ? "text-muted" : statusText(st))}>
                      <StatusIcon status={st} className="size-3" />
                      {g.nurses} nurses, target {g.target}
                    </p>
                  </div>
                  <StaffBullet ratio={g.ratio} target={g.target} bar={C.census[mode]} ink={C.ink[mode]} mode={mode} label={`${g.label}: ${g.ratio.toFixed(1)} patients per nurse against a target of ${g.target}`} />
                </li>
              );
            })}
          </ul>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.census[mode]} label="Patients per nurse" />
            <Key color={C.ink[mode]} label="Target" shape="line" />
          </ul>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Patient flow"
          subtitle="Admitted or discharged in the last 24 h, every 5 min"
          aside={
            <label className="flex items-center gap-2 text-xs text-muted">
              <span className="sr-only">Choose a path</span>
              <select className={cn(CONTROL, "max-w-[14rem]")} value={path ?? ""} onChange={(e) => setPath(e.target.value || null)}>
                <option value="">Click a band or pick a path</option>
                {flows
                  .slice()
                  .sort((a, b) => b.value - a.value)
                  .slice(0, 20)
                  .map((l) => (
                    <option key={`${l.from}|${l.to}`} value={`${l.from}|${l.to}`}>
                      {l.from} to {l.to}, {l.value}
                    </option>
                  ))}
              </select>
            </label>
          }
        >
          <div data-watch="flow">
            <LiveChart
              packs={POWER}
              type="sankey"
              interactive
              label="Sankey diagram of patients from where they came in, through their admitting service and level of care, to where they went. Click a band to list its patients"
              className="h-[340px] w-full sm:h-[380px]"
              version={version}
              build={() => sankeySource(flowLinks(journeys(latest.current)), mode, narrow, path)}
              onChart={() => drop("sankey")}
              onReady={(chart) => keep("sankey", chart, `${fiveKey(latest.current)}|${path}`)}
              events={sankeyEvents}
            />
          </div>
          {selectedLink ? (
            <div className="mt-3 rounded-xl border border-line bg-surface2/40 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-ink">
                  {selectedLink.from} to {selectedLink.to}
                </p>
                <button type="button" className={CONTROL} onClick={() => setPath(null)}>
                  Clear
                </button>
              </div>
              <p className="text-xs text-muted">{pathPatients.length} patients, by bed number</p>
              <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                {pathPatients.slice(0, 10).map((j, k) => (
                  <li key={`${j.bed}-${j.adm}-${k}`} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                    <span className="font-mono text-ink">{j.bed}</span>
                    <span className="truncate text-muted">
                      {j.left !== null ? `Left ${dayClock(j.left)}` : `In since ${dayClock(j.adm)}`}, {SERVICE_LABEL[j.svc]}
                    </span>
                  </li>
                ))}
              </ul>
              {pathPatients.length > 10 && <p className="mt-1 text-xs text-dim">{pathPatients.length - 10} more on this path</p>}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">Bed numbers only, no names</p>
          )}
        </Panel>

        <Panel className="xl:col-span-5" title="Bed turnaround" subtitle="Discharge to bed ready, last 30 beds per group, every 5 min">
          <div data-watch="turn">
            <LiveChart
              packs={POWER}
              type="boxandwhisker2d"
              label="Box and whisker chart of minutes from discharge to a clean bed for each unit group"
              className="h-[300px] w-full sm:h-[340px]"
              version={version}
              build={() => turnSource(latest.current, mode, narrow)}
              onChart={() => drop("turn")}
              onReady={(chart) => keep("turn", chart, fiveKey(latest.current))}
            />
          </div>
        </Panel>

        <Panel className="xl:col-span-6" title="Deterioration and sepsis alerts" subtitle="Active early-warning alerts, every minute" value={String(view.ews.length)} unit="active">
          <div data-watch="ews">
            <LiveChart
              packs={CHARTS}
              type="mscolumn2d"
              label="Column chart of active deterioration and sepsis alerts for each unit group"
              className="h-[260px] w-full"
              version={version}
              build={() => ewsSource(ewsByGroup(latest.current), mode, narrow)}
              onChart={() => drop("ews")}
              onReady={(chart) => keep("ews", chart, `${version}|${ewsByGroup(latest.current).map((x) => x.join("-")).join(",")}`)}
            />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.det[mode]} label="Deterioration" />
            <Key color={C.sep[mode]} label="Sepsis screen" />
          </ul>
        </Panel>

        <Panel className="xl:col-span-6" title="Transfers" subtitle="Requests by reason, last 24 h, every 15 min" value={String(campus[7])} unit="pending">
          <div data-watch="xfer">
            <LiveChart
              packs={CHARTS}
              type="stackedcolumn2d"
              label="Stacked column chart of transfer requests by reason, accepted against declined"
              className="h-[260px] w-full"
              version={version}
              build={() => transferSource(latest.current, mode, narrow)}
              onChart={() => drop("xfer")}
              onReady={(chart) => keep("xfer", chart, xferKey(latest.current))}
            />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.accepted[mode]} label="Accepted" />
            <Key color={C.declinedBed[mode]} label="Declined, no bed" />
            <Key color={C.declinedOther[mode]} label="Declined, other" />
          </ul>
        </Panel>
      </div>

      <p className="text-xs text-dim">
        Sources: CDC NHSN and CDC NSSP, public domain. {viewMode === "campus" ? `${HOSPITAL}, ${TOTAL_BEDS.toLocaleString("en-US")} beds,` : `${SYSTEM}, ${SITES.length + 1} hospitals,`} is
        simulated at each week&rsquo;s real load{replaying ? ", in replay" : ", where 1 s is 1 min"}.
      </p>
    </div>
  );
}
