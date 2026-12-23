import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  CONTROL,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBadge,
  StatusBar,
  StatusIcon,
  statusHex,
  statusText,
  toneHex,
  TimeControl,
  useNarrow,
  useSimulation,
  useTick,
  type Alert,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import { compassWord, DANGER_WORD, EXPOSED, GUNS_INSTALLED, LIFT_INDEX, LIFTS, liftLabel, RESORT, SECTORS, SENSOR_COUNT, type LiftType } from "@/components/dashboards/SkiResort.data";
import { DEPTH, SEASON_DAYS, STORM } from "@/components/dashboards/SkiResort.real";
import {
  clock,
  createSki,
  DAY,
  dayLabel,
  dayOf,
  headline,
  HOLD_WIND,
  inspectLimit,
  liftStatus,
  monthLabel,
  nearestInspection,
  newSnowOn,
  normalize,
  QUEUE_WATCH,
  SCENARIO_TICKS,
  setStage,
  shortDate,
  startScenario,
  STATE_WORD,
  stepSki,
  TICK_MS,
  WATCH_WIND,
  windStatus,
  type Frame,
  type MinuteRow,
  type SkiState,
  type Stage,
} from "@/components/dashboards/SkiResort.sim";
import {
  driveFeed,
  driveSource,
  ENERGY_COLORS,
  ENERGY_NAMES,
  energyFeed,
  energySource,
  ganttHeight,
  ganttSource,
  heatColor,
  HEAT_BANDS,
  heatSource,
  mapSource,
  ROSE_BANDS,
  roseColor,
  roseSource,
  SEASON_COLORS,
  seasonSource,
  SECTOR_COLORS,
  sectorSource,
  DANGER_COLORS,
  SERIES,
  snowmakingSource,
  stateColor,
  WIND_COLORS,
  windFeed,
  windSource,
  type Bucket,
  type Point,
} from "@/components/dashboards/SkiResort.charts";
import { BulletRow, DangerSteps, GanttChart, HBullet, Key, Keys, LABEL, LiftCard, PisteBackdrop, Reading, ReplayBar, VBar } from "@/components/dashboards/SkiResort.parts";

const SEED = 11;
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];
/** Ticks on the live wind and drive charts. */
const STREAM = 180;
/** Minutes on the live energy chart. */
const ENERGY_WINDOW = 120;

type Live = FusionChartInstance & { hasRendered?: () => boolean; skiReadyAt?: number };
type Filter = LiftType | "all";

/** Quiet time after a chart reports ready before it takes new data, so its first draw can settle. */
const SETTLE_MS = 500;

const usable = (chart: Live | undefined): chart is Live =>
  !!chart &&
  !chart.disposed &&
  typeof chart.setChartData === "function" &&
  (typeof chart.hasRendered !== "function" || chart.hasRendered()) &&
  performance.now() - (chart.skiReadyAt ?? 0) > SETTLE_MS;

const feed = (chart: Live, message: string) => {
  if (typeof chart.feedData === "function") chart.feedData(message);
};

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "gondola", label: "Gondolas" },
  { value: "chair", label: "Chairlifts" },
  { value: "tbar", label: "T-bars" },
];
const TABS = FILTERS.slice(1) as { value: LiftType; label: string }[];

/** Season days grouped by month, for the day picker. */
const MONTH_GROUPS = Array.from({ length: SEASON_DAYS }, (_, d) => d).reduce<{ label: string; days: number[] }[]>((groups, d) => {
  const label = monthLabel(d);
  if (groups[groups.length - 1]?.label !== label) groups.push({ label, days: [] });
  groups[groups.length - 1].days.push(d);
  return groups;
}, []);
const STORM_LABEL = `Play ${shortDate(STORM.day)} storm`;

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const signed = (n: number, digits = 0) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits })}`;
const crosses = (prev: number, t: number, every: number) => Math.floor(t / every) > Math.floor(prev / every);
/** Seconds between time labels on the live charts: wider on phones, and wider at the scenario's faster pace. */
const labelEvery = (scenario: boolean, narrow: boolean) => (scenario ? 1800 : 300) * (narrow ? 2 : 1);
const direction = (d: number, eps: number) => (d > eps ? "up" : d < -eps ? "down" : "flat") as "up" | "down" | "flat";

// ---------------------------------------------------------------- windows of history

/** The last STREAM ticks up to `end`, one point each. */
function framePoints(frames: Frame[], end: number, pick: (fr: Frame) => number[], scenario: boolean, narrow: boolean): Point[] {
  const from = Math.max(0, end - STREAM + 1);
  // One label interval for the whole window, so labels never crowd where the pace changed.
  const every = labelEvery(scenario || frames[end].dt >= 60, narrow);
  const out: Point[] = [];
  for (let i = from; i <= end; i++) {
    const fr = frames[i];
    const prev = frames[i - 1] ?? fr;
    out.push({ t: fr.t, v: pick(fr), show: i > from && crosses(prev.t, fr.t, every) });
  }
  return out;
}

/** Minute rows grouped into buckets of `size` minutes, labelled where they cross `every` seconds. */
function bucketPoints(rows: MinuteRow[], size: number, every: number, pick: (group: MinuteRow[]) => number[]): Point[] {
  const out: Point[] = [];
  let group: MinuteRow[] = [];
  let key = rows.length ? Math.floor(rows[0].t / (size * 60)) : 0;
  const flush = () => {
    if (!group.length) return;
    const t = group[0].t;
    const prev = out.length ? out[out.length - 1].t : t;
    out.push({ t, v: pick(group), show: out.length > 0 && crosses(prev, t, every) });
    group = [];
  };
  for (const r of rows) {
    const k = Math.floor(r.t / (size * 60));
    if (k !== key) {
      flush();
      key = k;
    }
    group.push(r);
  }
  flush();
  return out;
}

const mean = (list: number[]) => list.reduce((a, v) => a + v, 0) / (list.length || 1);
const maxOf = (list: number[]) => list.reduce((a, v) => Math.max(a, v), -Infinity);

function windowRows(rows: MinuteRow[], now: number, range: TimeRange): MinuteRow[] {
  const span = range === "24h" ? DAY : 3600;
  return rows.filter((r) => r.t > now - span && r.t <= now);
}

function windPoints(rows: MinuteRow[], range: TimeRange): Point[] {
  return range === "24h"
    ? bucketPoints(rows, 10, 10800, (g) => EXPOSED.map((i) => maxOf(g.map((r) => r.cross[i]))))
    : bucketPoints(rows, 1, 600, (g) => EXPOSED.map((i) => g[0].cross[i]));
}

function drivePoints(rows: MinuteRow[], range: TimeRange, lift: number): Point[] {
  return range === "24h"
    ? bucketPoints(rows, 10, 10800, (g) => [mean(g.map((r) => r.speed[lift])), mean(g.map((r) => r.power[lift]))])
    : bucketPoints(rows, 1, 600, (g) => [g[0].speed[lift], g[0].power[lift]]);
}

function energyPoints(rows: MinuteRow[], range: TimeRange): Point[] {
  if (range === "24h") return bucketPoints(rows, 10, 10800, (g) => [0, 1, 2, 3].map((k) => mean(g.map((r) => r.mw[k]))));
  return bucketPoints(rows, 1, range === "1h" ? 600 : 1800, (g) => g[0].mw.slice());
}

/** Snowmaking buckets. The panel is a third of a row or less at every width, so labels come every 20 min or 6 h. */
function snowBuckets(rows: MinuteRow[], range: TimeRange): Bucket[] {
  const size = range === "24h" ? 30 : 2;
  const every = range === "24h" ? 21600 : 1200;
  return bucketPoints(rows, size, every, (g) => [mean(g.map((r) => r.guns)), mean(g.map((r) => r.water))]).map((p) => ({
    t: p.t,
    guns: p.v[0],
    water: p.v[1],
    show: p.show,
    label: clock(p.t),
  }));
}

function rowBefore(rows: MinuteRow[], t: number): MinuteRow | undefined {
  for (let i = rows.length - 1; i >= 0; i--) if (rows[i].t <= t) return rows[i];
  return rows[0];
}

function alertTime(t: number, now: number): string {
  return dayOf(t) < dayOf(now) ? `Yesterday ${clock(t)}` : clock(t);
}

// ---------------------------------------------------------------- the dashboard

export default function SkiResort() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [epoch, setEpoch] = useState(0);
  const [ski, setSki] = useSimulation<SkiState>(() => createSki(SEED), stepSki, TICK_MS, range !== "replay");
  const [selected, setSelected] = useState(LIFT_INDEX.G1);
  const [filter, setFilter] = useState<Filter>("all");
  const [tab, setTab] = useState<LiftType>("gondola");
  const [cursor, setCursor] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const [mapSize, setMapSize] = useState({ w: 1000, h: 560 });
  const mapBox = useRef<HTMLDivElement>(null);

  const charts = useRef<Record<string, Live | undefined>>({});
  const fed = useRef<Record<string, string>>({});
  const streamed = useRef({ wind: 0, drive: 0, energy: 0 });

  const replay = range === "replay";
  const frames = ski.frames;
  const last = frames.length - 1;
  const idx = replay ? Math.min(cursor, last) : last;
  const view = frames[idx];
  // A new day rebuilds every chart, whether the visitor picked it or the replay rolled on to it.
  const version = `${mode}-${narrow ? "n" : "w"}-${epoch}-${ski.day}`;
  const streamVersion = `${version}-${range}`;
  const rows = useMemo(() => (replay ? ski.minutes.filter((r) => r.t <= view.t) : ski.minutes), [replay, ski.minutes, view.t]);
  /** The season day on screen, which is yesterday while the replay cursor is in yesterday's history. */
  const today = Math.max(0, ski.day + dayOf(view.t));
  const minuteKey = rows.length ? rows[rows.length - 1].t : 0;

  useTick(
    () =>
      setCursor((c) => {
        if (c >= last) {
          setReplaying(false);
          return last;
        }
        return c + 1;
      }),
    250,
    replay && replaying,
  );

  useEffect(() => {
    const el = mapBox.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(([entry]) => {
      clearTimeout(timer);
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      timer = setTimeout(() => setMapSize((s) => (s.w === w && s.h === h ? s : { w, h })), 150);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  // ---------------------------------------------------------------- chart registry

  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      const live = chart as Live;
      live.skiReadyAt = performance.now();
      charts.current[name] = live;
      delete fed.current[name];
    },
    [],
  );
  const drop = useCallback(
    (name: string) => () => {
      charts.current[name] = undefined;
    },
    [],
  );

  const tabLifts = useMemo(() => LIFTS.map((l, i) => (l.type === tab ? i : -1)).filter((i) => i >= 0), [tab]);
  const inspect = nearestInspection(view.lifts);
  const mapOpts = { mode, narrow, filter, selected, width: mapSize.w, height: mapSize.h };

  useEffect(() => {
    const c = charts.current;
    const f = fed.current;
    const push = (name: string, key: string, run: (chart: FusionChartInstance) => void) => {
      const chart = c[name];
      if (!usable(chart) || f[name] === key) return;
      f[name] = key;
      run(chart);
    };
    const set = (source: object) => (chart: FusionChartInstance) => chart.setChartData(source, "json");
    // The drive chart sits in a narrow column at every width, so it always gets the sparser time labels.
    const stream = (name: "wind" | "drive", make: (p: Point) => string, pick: (fr: Frame) => number[], sparse = narrow) => {
      const chart = c[name];
      if (!usable(chart)) return;
      for (let i = Math.max(1, last - 4); i <= last; i++) {
        const fr = frames[i];
        if (fr.t <= streamed.current[name]) continue;
        feed(chart, make({ t: fr.t, v: pick(fr), show: crosses(frames[i - 1].t, fr.t, labelEvery(!!ski.sc || fr.dt >= 60, sparse)) }));
        streamed.current[name] = fr.t;
      }
    };
    const windPick = (fr: Frame) => EXPOSED.map((i) => fr.lifts[i].cross);
    const drivePick = (fr: Frame) => [fr.lifts[selected].speed, fr.lifts[selected].power];

    // Keys carry the panel's own cadence, so a big chart is only redrawn when its data changes.
    // The map redraws when a lift changes state or the summit wind visibly shifts, and every 10 s for its tooltips.
    const mapLook = `${view.lifts.map((v) => v.state[0]).join("")}|${Math.round(view.U)}|${Math.round(view.dir / 10)}`;
    push("map", `${Math.floor(view.k / 10)}|${mapLook}|${mode}|${narrow}|${filter}|${selected}|${mapSize.w}x${mapSize.h}|${epoch}`, set(mapSource(view, mapOpts)));

    if (range === "live") {
      stream("wind", windFeed, windPick);
      stream("drive", driveFeed, drivePick, true);
    } else if (range === "replay") {
      const sc = frames[idx].scMin !== null;
      push("wind", `r${idx}`, set(windSource(framePoints(frames, idx, windPick, sc, narrow), mode, narrow)));
      push("drive", `r${idx}|${selected}`, set(driveSource(framePoints(frames, idx, drivePick, sc, true), selected, mode, narrow)));
    } else {
      const win = windowRows(rows, view.t, range);
      push("wind", `${range}|${minuteKey}`, set(windSource(windPoints(win, range), mode, narrow)));
      push("drive", `${range}|${minuteKey}|${selected}`, set(driveSource(drivePoints(win, range, selected), selected, mode, narrow)));
    }

    // Energy streams one point a minute in Live and is redrawn from history otherwise.
    if (range === "live") {
      const chart = c.energy;
      if (usable(chart)) {
        for (let i = Math.max(1, rows.length - 4); i < rows.length; i++) {
          const r = rows[i];
          if (r.t <= streamed.current.energy) continue;
          feed(chart, energyFeed({ t: r.t, v: r.mw.slice(), show: crosses(rows[i - 1].t, r.t, 1800) }));
          streamed.current.energy = r.t;
        }
      }
    } else {
      const win = range === "replay" ? rows.slice(-ENERGY_WINDOW) : windowRows(rows, view.t, range);
      push("energy", `${range}|${minuteKey}`, set(energySource(energyPoints(win, range), mode, narrow)));
    }

    const roseRows = range === "24h" ? rows.slice(-1440) : rows.slice(-60);
    push("rose", `${range}|${minuteKey}`, set(roseSource(roseRows, mode, narrow)));
    push("heat", `${view.rev.minute}|${mode}|${narrow}|${selected}|${epoch}`, set(heatSource(view, mode, narrow, selected)));
    push("sectors", `${view.rev.sector}`, set(sectorSource(view.sectors, mode, narrow)));
    const snowRows = range === "24h" ? windowRows(rows, view.t, "24h") : rows.slice(-60);
    push("snowmaking", `${range}|${minuteKey}`, set(snowmakingSource(snowBuckets(snowRows, range), mode, narrow)));
    push("season", `${today}|${mode}`, set(seasonSource(today, mode)));
  });

  // ---------------------------------------------------------------- interactions

  const pickLift = useCallback((i: number) => {
    if (i >= 0 && i < LIFTS.length) setSelected(i);
  }, []);

  const mapEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_event, args) => {
        const a = args as { id?: string; nodeId?: string } | undefined;
        const id = a?.id ?? a?.nodeId ?? "";
        const code = id.split("-")[1];
        if (code && LIFT_INDEX[code] !== undefined) pickLift(LIFT_INDEX[code]);
      },
    }),
    [pickLift],
  );

  const heatEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_event, args) => {
        const a = args as { rowId?: string; rowid?: string } | undefined;
        const id = a?.rowId ?? a?.rowid;
        if (id && LIFT_INDEX[id] !== undefined) pickLift(LIFT_INDEX[id]);
      },
    }),
    [pickLift],
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") {
      const start = frames.findIndex((fr) => fr.scMin !== null);
      setCursor(start >= 0 ? Math.max(0, start - 5) : Math.max(0, last - 120));
      setReplaying(false);
    }
    setRange(r);
  };

  const changeFilter = (next: Filter) => {
    setFilter(next);
    if (next !== "all") {
      setTab(next);
      if (LIFTS[selected].type !== next) setSelected(LIFTS.findIndex((l) => l.type === next));
    }
  };

  const changeDay = useCallback(
    (day: number) => {
      setSki(createSki(SEED, day));
      setEpoch((e) => e + 1);
      setRange("live");
      setReplaying(false);
    },
    [setSki],
  );

  // A click anywhere over a day picks it, not only on its thin column, so the chart is read from its drawn canvas.
  const seasonEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      chartClick: (event, args) => {
        const x = (args as { chartX?: number } | undefined)?.chartX;
        const canvas = (event.sender as { apiInstance?: { config?: { canvasLeft?: number; canvasWidth?: number } } }).apiInstance?.config;
        if (typeof x !== "number" || canvas?.canvasLeft === undefined || !canvas.canvasWidth) return;
        const day = Math.floor(((x - canvas.canvasLeft) / canvas.canvasWidth) * SEASON_DAYS);
        if (day >= 0 && day < SEASON_DAYS) changeDay(day);
      },
    }),
    [changeDay],
  );

  const play = () => {
    setSki(startScenario(SEED));
    setEpoch((e) => e + 1);
    setRange("live");
    setFilter("all");
    setSelected(LIFT_INDEX.G1);
    setTab("gondola");
  };
  const stop = () => setSki((s) => normalize(s));
  const changeStage = (stage: Stage) => setSki((s) => setStage(s, selected, stage));

  const onAlert = useCallback(
    (id: string) => {
      const entry = ski.log.find((e) => e.id === id);
      if (entry?.lift !== undefined) pickLift(entry.lift);
    },
    [ski.log, pickLift],
  );

  // ---------------------------------------------------------------- derived values

  const head = headline(view);
  const hourAgo = rowBefore(rows, view.t - 3600);
  const recent = rows.slice(-120);
  const open = view.lifts.filter((v) => v.state === "full" || v.state === "reduced").length;
  const notRunning = view.lifts.filter((v) => v.state === "hold" || v.state === "stopped").length;
  const closed = view.lifts.filter((v) => v.state === "closed").length;
  const windiest = view.lifts.reduce((best, v, i) => (v.state !== "closed" && v.cross > (best < 0 ? -1 : view.lifts[best].cross) ? i : best), -1);
  const maxCross = windiest >= 0 ? view.lifts[windiest].cross : 0;
  const waitStatus: Status = view.avgWait > 10 ? "critical" : view.avgWait > 6 ? "watch" : "normal";
  const avalStatus: Status = view.aval >= 4 ? "critical" : view.aval >= 3 ? "watch" : "normal";
  const fresh = newSnowOn(today);
  const sel = view.lifts[selected];
  const selDef = LIFTS[selected];
  const totalMw = rows.length ? rows[rows.length - 1].mw.reduce((a, v) => a + v, 0) : 0;
  const lastRow = rows[rows.length - 1];
  const skierTotal = view.sectors.reduce((a, v) => a + v, 0);
  const tabThr = tabLifts.reduce((a, li) => a + view.lifts[li].thr, 0);
  const tabCap = tabLifts.reduce((a, li) => a + LIFTS[li].cap, 0);
  const longest = tabLifts.reduce((best, li) => ((view.lifts[li].wait ?? -1) > (best >= 0 ? (view.lifts[best].wait ?? -1) : -1) ? li : best), -1);

  const alerts: Alert[] = ski.log
    .filter((e) => e.t <= view.t)
    .slice(0, 30)
    .map((e) => ({ id: e.id, status: e.status, time: alertTime(e.t, view.t), title: e.title, detail: e.detail }));

  const windSubtitle = range === "live" ? (ski.sc ? "Last 3 h of storm" : "Every second, last 30 min") : range === "1h" ? "Last hour, every minute" : range === "24h" ? "Last 24 h, highest in each 10 min" : "Replay, 180 ticks to the cursor";

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        label="Resort status"
        status={head.status}
        title={head.title}
        detail={head.detail}
        meta={`${replay ? "Replay " : ""}${shortDate(today)}, ${clock(view.t)}`}
      >
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={!!ski.sc} progress={ski.sc ? ski.sc.k / SCENARIO_TICKS : 0} duration={SCENARIO_TICKS} onPlay={play} onStop={stop} label={STORM_LABEL} />
      </StatusBar>
      {replay && (
        <ReplayBar
          frames={frames}
          cursor={idx}
          playing={replaying}
          onCursor={(i) => {
            setCursor(i);
            setReplaying(false);
          }}
          onToggle={() => {
            if (!replaying && idx >= last) setCursor(Math.max(0, last - 120));
            setReplaying((r) => !r);
          }}
        />
      )}

      <KpiGrid count={5} oneRow>
        <KpiTile
          label="Lifts open"
          value={String(open)}
          unit={`of ${LIFTS.length}`}
          status={notRunning ? "critical" : "normal"}
          note={notRunning ? `${notRunning} stopped or held` : closed ? `${closed} closed` : "All running"}
          spark={recent.map((r) => r.open)}
        />
        <KpiTile
          label="Crosswind"
          value={maxCross.toFixed(1)}
          unit="m/s"
          status={windStatus(maxCross)}
          note={windiest >= 0 ? liftLabel(windiest) : "No lift running"}
          spark={recent.map((r) => r.maxCross)}
        />
        <KpiTile
          label="Queue wait"
          value={view.avgWait.toFixed(1)}
          unit="min"
          status={waitStatus}
          delta={hourAgo ? { text: `${signed(view.avgWait - hourAgo.avgWait, 1)} min`, direction: direction(view.avgWait - hourAgo.avgWait, 0.1), good: view.avgWait <= hourAgo.avgWait } : undefined}
          note="vs 1 h ago"
          spark={recent.map((r) => r.avgWait)}
        />
        <KpiTile
          label="Skiers"
          value={fmt(view.skiers)}
          delta={hourAgo ? { text: signed(view.skiers - hourAgo.skiers), direction: direction(view.skiers - hourAgo.skiers, 20) } : undefined}
          note="vs 1 h ago"
          spark={recent.map((r) => r.skiers)}
        />
        <KpiTile
          label="Snow depth"
          value={view.weather.snow.toFixed(0)}
          unit="cm"
          delta={fresh >= 1 ? { text: `${fresh.toFixed(0)} cm new`, direction: "up" } : undefined}
          note="Real, Fremont Pass"
          spark={DEPTH.slice(Math.max(0, today - 29), today + 1)}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Resort lift map"
          subtitle="Simulated lifts, real wind"
          aside={<Segmented label="Lift type on the map" options={FILTERS} value={filter} onChange={changeFilter} />}
        >
          <div ref={mapBox} className="relative h-[440px] sm:h-[540px]">
            <PisteBackdrop mode={mode} fr={view} narrow={narrow} />
            <LiveChart
              packs={POWER}
              type="dragnode"
              interactive
              label={`Piste map of ${RESORT} with all ${LIFTS.length} lifts drawn between their stations and coloured by state, and wind arrows at the summit stations. Click a lift for its card`}
              className="absolute inset-0 [&_.fc-canvas]:bg-transparent!"
              version="map"
              build={() => mapSource(view, mapOpts)}
              onChart={drop("map")}
              onReady={keep("map")}
              events={mapEvents}
            />
          </div>
          <Keys label="Map key" className="mt-3">
            <Key line color={stateColor("full", mode)} label="Full speed" />
            <Key line color={stateColor("reduced", mode)} label="Reduced" />
            <Key line color={stateColor("hold", mode)} label="Wind hold" />
            <Key line dashed color={stateColor("stopped", mode)} label="Stopped" />
            <Key line dashed color={stateColor("closed", mode)} label="Closed" />
            <Key arrow color={SERIES.wind[mode]} label="Wind at summit stations, longer is stronger" />
            <li>Thick lines are gondolas, thin ones T-bars</li>
          </Keys>
          <p className="mt-1.5 text-xs text-dim">Click a lift badge or station to open its card</p>
          <p className="mt-1 text-xs text-muted sm:hidden">
            North is up. Summit wind {view.U.toFixed(0)} m/s from the {compassWord(view.dir)}
          </p>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-4"
          title="Lift card"
          subtitle={`${selDef.kind}, ${selDef.towers} towers`}
          aside={
            <label className="block">
              <span className="sr-only">Choose a lift</span>
              <select value={selected} onChange={(e) => pickLift(Number(e.target.value))} className={cn(CONTROL, "max-w-[12rem]")}>
                {TABS.map((g) => (
                  <optgroup key={g.value} label={g.label}>
                    {LIFTS.map((l, i) =>
                      l.type === g.value ? (
                        <option key={l.id} value={i}>
                          {l.id} {l.name}
                        </option>
                      ) : null,
                    )}
                  </optgroup>
                ))}
              </select>
            </label>
          }
        >
          <LiftCard i={selected} v={sel} t={view.t} mode={mode} disabled={replay} onStage={changeStage} />
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-5"
          title="Wind per lift"
          subtitle={`Simulated towers, ${windSubtitle.charAt(0).toLowerCase()}${windSubtitle.slice(1)}`}
          aside={<StatusBadge status={windStatus(Math.max(...EXPOSED.map((i) => view.lifts[i].cross)))} label={Math.max(...EXPOSED.map((i) => view.lifts[i].cross)) > WATCH_WIND ? undefined : `Under ${WATCH_WIND} m/s`} />}
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimeline"
            label={`Live line chart of crosswind at the critical tower of six exposed lifts, with the watch zone from ${WATCH_WIND} to ${HOLD_WIND} m/s and the hold zone above ${HOLD_WIND} m/s shaded`}
            className="h-[260px] w-full"
            version={streamVersion}
            build={() => {
              const pick = (fr: Frame) => EXPOSED.map((i) => fr.lifts[i].cross);
              if (range === "live" || range === "replay") {
                streamed.current.wind = frames[idx].t;
                return windSource(framePoints(frames, idx, pick, !!ski.sc || frames[idx].scMin !== null, narrow), mode, narrow, STREAM);
              }
              const pts = windPoints(windowRows(rows, view.t, range), range);
              return windSource(pts, mode, narrow, pts.length);
            }}
            onChart={drop("wind")}
            onReady={keep("wind")}
          />
          <Keys label="Wind chart key" className="mt-2">
            {EXPOSED.map((i, k) => (
              <Key key={i} line color={WIND_COLORS[mode][k]} label={LIFTS[i].id} />
            ))}
            <Key color={statusHex("watch", mode)} label={`Reduce over ${WATCH_WIND}`} />
            <Key color={statusHex("critical", mode)} label={`Hold over ${HOLD_WIND}`} />
          </Keys>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Drive data"
          subtitle={`Simulated ${selDef.id}, ${range === "live" ? "every second" : range === "replay" ? "replay" : range === "1h" ? "last hour" : "last 24 h"}`}
          aside={<StatusBadge status={liftStatus(sel)} label={STATE_WORD[sel.state]} />}
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label={`Live line chart of rope speed and drive power for ${liftLabel(selected)}, power on a second axis`}
            className="h-[214px] w-full"
            version={`${streamVersion}-${selected}`}
            build={() => {
              const pick = (fr: Frame) => [fr.lifts[selected].speed, fr.lifts[selected].power];
              if (range === "live" || range === "replay") {
                streamed.current.drive = frames[idx].t;
                return driveSource(framePoints(frames, idx, pick, !!ski.sc || frames[idx].scMin !== null, true), selected, mode, narrow, STREAM);
              }
              const pts = drivePoints(windowRows(rows, view.t, range), range, selected);
              return driveSource(pts, selected, mode, narrow, pts.length);
            }}
            onChart={drop("drive")}
            onReady={keep("drive")}
          />
          <Keys label="Drive chart key" className="mt-2">
            <Key line color={SERIES.speed[mode]} label="Rope speed" />
            <Key line color={SERIES.power[mode]} label="Drive power" />
          </Keys>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Speed" value={sel.speed.toFixed(1)} unit="m/s" note={`${Math.round((sel.speed / selDef.speed) * 100)}% of design`} />
            <Reading label="Power" value={fmt(sel.power)} unit="kW" />
            <Reading label="Load" value={`${Math.round((sel.thr / selDef.cap) * 100)}`} unit="%" note="Of capacity" />
          </dl>
        </Panel>

        <Panel className="xl:col-span-3" title="Alerts" subtitle="Newest first, click one to open its lift" bodyClassName="min-h-0">
          <div className="max-h-[330px] overflow-y-auto overscroll-contain pr-1">
            <AlertRail alerts={alerts} onSelect={onAlert} empty="No alerts today" />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-7"
          title="Queue waits"
          subtitle="Simulated, longest wait by hour, every minute"
          aside={
            <StatusBadge
              status={view.lifts.some((v) => v.qAlarm) ? "watch" : "normal"}
              label={view.lifts.some((v) => v.qAlarm) ? `${view.lifts.filter((v) => v.qAlarm).length} over ${QUEUE_WATCH} min` : `All under ${QUEUE_WATCH} min`}
            />
          }
        >
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label="Heat map of the longest queue wait at the bottom station of every lift for each hour of today. Click a row to open that lift"
            className="h-[520px] w-full"
            version="heat"
            build={() => heatSource(view, mode, narrow, selected)}
            onChart={drop("heat")}
            onReady={keep("heat")}
            events={heatEvents}
          />
          <Keys label="Queue colours" className="mt-2">
            {HEAT_BANDS.map((b, i) => (
              <Key key={b.label} color={heatColor(mode, i)} label={b.label} />
            ))}
          </Keys>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-5"
          title="Lift throughput"
          subtitle="Simulated skiers per hour against capacity"
          aside={<Segmented label="Lift type in the throughput list" options={TABS} value={tab} onChange={setTab} />}
        >
          <ol className="grid grid-cols-1 gap-x-4 gap-y-0.5" aria-label="Throughput of each lift">
            {tabLifts.map((li, slot) => {
              const v = view.lifts[li];
              const st = liftStatus(v);
              return (
                <BulletRow
                  key={`${tab}-${slot}`}
                  title={liftLabel(li)}
                  meta={v.state === "closed" ? "Closed" : v.state === "hold" || v.state === "stopped" ? STATE_WORD[v.state] : `${fmt(v.thr)} of ${fmt(LIFTS[li].cap)}`}
                  status={st === "normal" ? undefined : st}
                  selected={li === selected}
                  onPick={() => pickLift(li)}
                >
                  <HBullet
                    label={`${liftLabel(li)}: ${fmt(v.thr)} skiers per hour against a design capacity of ${fmt(LIFTS[li].cap)}, with ${fmt(v.demand)} arriving per hour`}
                    value={v.thr}
                    max={LIFTS[li].cap * 1.04}
                    bands={v.avail < LIFTS[li].cap - 1 ? [{ from: v.avail, to: LIFTS[li].cap, color: `${toneHex("warn", mode)}52` }] : []}
                    target={Math.min(LIFTS[li].cap * 1.04, v.demand)}
                    targetColor={SERIES.brand[mode]}
                  />
                </BulletRow>
              );
            })}
          </ol>
          <Keys label="Throughput key" className="mt-2">
            <Key color={mode === "dark" ? "#e8ebf2" : "#14161d"} label="Skiers per hour" />
            <Key line color={SERIES.brand[mode]} label="Skiers arriving per hour" />
            <Key color={statusHex("watch", mode)} label="Capacity lost to reduced speed" />
          </Keys>
          <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-3">
            <Reading label="Uplift now" value={fmt(tabThr)} unit="per h" note={`${TABS.find((t) => t.value === tab)?.label}`} />
            <Reading label="Of design" value={String(Math.round((tabThr / tabCap) * 100))} unit="%" note={`${fmt(tabCap)} per h`} />
            <Reading
              label="Longest queue"
              value={longest >= 0 && view.lifts[longest].wait !== null ? view.lifts[longest].wait!.toFixed(0) : "–"}
              unit="min"
              status={longest >= 0 && view.lifts[longest].qAlarm ? "watch" : undefined}
              note={longest >= 0 ? liftLabel(longest) : "None boarding"}
            />
          </dl>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Snow and weather"
          subtitle="Real data, Fremont Pass, 2025–26"
          aside={
            <label className="flex items-center gap-2 text-xs text-muted">
              Replay day
              <select aria-label="Day of the 2025–26 season" value={ski.day} onChange={(e) => changeDay(Number(e.target.value))} className={cn(CONTROL, "max-w-[10rem]")}>
                {MONTH_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.days.map((d) => (
                      <option key={d} value={d}>
                        {dayLabel(d).slice(0, -5)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          }
        >
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_15rem]">
            <div className="min-w-0">
              <LiveChart
                packs={CHARTS}
                type="mscombi2d"
                interactive
                label="Area chart of daily snow depth at Fremont Pass through the 2025–26 season, with a line at the replayed day. The Climax depth is dashed and its new snow shows as columns. Click a day to replay it"
                className="h-[240px] w-full"
                version={version}
                build={() => seasonSource(today, mode)}
                onChart={drop("season")}
                onReady={keep("season")}
                events={seasonEvents}
              />
              <Keys label="Season chart key" className="mt-2">
                <Key color={SEASON_COLORS.depth[mode]} label="Depth, Fremont Pass" />
                <Key line dashed color={SEASON_COLORS.check[mode]} label="Depth, Climax" />
                <Key color={SEASON_COLORS.fresh[mode]} label="New snow, Climax" />
              </Keys>
              <p className="mt-1.5 text-xs text-dim">Click a day on the chart to replay it</p>
            </div>
            <div className="min-w-0">
              <div className="grid grid-cols-3 items-end gap-2">
                {[
                  {
                    name: "Snow depth",
                    text: `${view.weather.snow.toFixed(0)} cm`,
                    bar: <VBar label={`Snow depth at Fremont Pass, ${view.weather.snow.toFixed(0)} centimetres`} value={view.weather.snow} min={0} max={120} color={SEASON_COLORS.depth[mode]} ticks={[0, 60, 120]} unit="cm" />,
                  },
                  {
                    name: "New snow",
                    text: `${fresh.toFixed(0)} cm`,
                    bar: <VBar label={`New snow at Climax in the 24 hours to 08:00, ${fresh.toFixed(0)} centimetres`} value={fresh} min={0} max={30} color={SEASON_COLORS.fresh[mode]} ticks={[0, 15, 30]} unit="cm" />,
                  },
                  {
                    name: "Summit air",
                    text: `${view.weather.tSummit.toFixed(1)} °C`,
                    bar: (
                      <VBar
                        label={`Summit air temperature, ${view.weather.tSummit.toFixed(1)} degrees`}
                        value={view.weather.tSummit}
                        min={-35}
                        max={15}
                        color={view.weather.tSummit <= -30 ? statusHex("critical", mode) : view.weather.tSummit > 0 ? toneHex("warn", mode) : SERIES.cold[mode]}
                        ticks={[-30, -10, 10]}
                        unit="°C"
                        mark={-30}
                        markColor={toneHex("bad", mode)}
                      />
                    ),
                  },
                ].map((g) => (
                  <div key={g.name} className="min-w-0">
                    {g.bar}
                    <p className="mt-2 text-center text-xs text-muted">
                      {g.name}
                      <span className="block font-mono tabular-nums text-ink">{g.text}</span>
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-line pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={LABEL}>Avalanche danger</p>
                  <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", statusText(avalStatus))}>
                    <StatusIcon status={avalStatus} />
                    Level {view.weather.aval}, {DANGER_WORD[view.weather.aval].toLowerCase()}
                  </span>
                </div>
                <DangerSteps level={view.weather.aval} colors={DANGER_COLORS[mode]} />
                <p className="mt-2 text-xs text-dim">Simulated from the real new snow and wind</p>
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Wind rose" subtitle={range === "24h" ? "Real summit wind, last 24 h" : "Real summit wind, last hour"}>
          <LiveChart
            packs={POWER}
            type="radar"
            label="Radar chart of how often the summit wind blew from each of 16 directions, nested by strength"
            className="h-[300px] w-full"
            version={version}
            build={() => roseSource(range === "24h" ? rows.slice(-1440) : rows.slice(-60), mode, narrow)}
            onChart={drop("rose")}
            onReady={keep("rose")}
          />
          <Keys label="Wind rose key" className="mt-2">
            {ROSE_BANDS.map((b, k) => (
              <Key key={b.label} color={roseColor(mode, k)} label={b.label} />
            ))}
          </Keys>
          {lastRow && (
            <p className="mt-2 text-xs text-dim">
              Now {lastRow.U.toFixed(0)} m/s from the {compassWord(lastRow.dir)}
            </p>
          )}
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Snowmaking"
          subtitle={range === "24h" ? "Simulated on real air, last 24 h" : "Simulated on real air, last hour"}
          aside={<StatusBadge status={view.gunsPaused ? "watch" : "normal"} label={view.gunsPaused ? "Paused, too warm" : "Running to plan"} />}
        >
          <LiveChart
            packs={CHARTS}
            type="mscombidy2d"
            label="Column chart of snow guns running with water flow in cubic metres per hour as a line on a second axis"
            className="h-[230px] w-full"
            version={version}
            build={() => snowmakingSource(snowBuckets(range === "24h" ? windowRows(rows, view.t, "24h") : rows.slice(-60), range), mode, narrow)}
            onChart={drop("snowmaking")}
            onReady={keep("snowmaking")}
          />
          <Keys label="Snowmaking key" className="mt-2">
            <Key color={SERIES.guns[mode]} label="Guns running" />
            <Key line color={SERIES.water[mode]} label="Water flow" />
          </Keys>
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3">
            <Reading label="Guns running" value={fmt(view.guns)} note={`Of ${GUNS_INSTALLED} installed`} />
            <Reading label="Water flow" value={fmt(view.water)} unit="m³/h" />
            <Reading label="Mid-mountain" value={((view.tBase + view.tSummit) / 2).toFixed(1)} unit="°C" note="Needs −2 °C or colder" status={view.gunsPaused ? "watch" : undefined} />
          </dl>
        </Panel>

        <Panel className="xl:col-span-4" title="Skier distribution" subtitle="Simulated, by sector, every 5 min" value={fmt(skierTotal)} unit="skiers">
          <LiveChart
            packs={CHARTS}
            type="doughnut2d"
            label="Doughnut of skiers by sector of the mountain"
            className="h-[230px] w-full"
            version={version}
            build={() => sectorSource(view.sectors, mode, narrow)}
            onChart={drop("sectors")}
            onReady={keep("sectors")}
          />
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs" aria-label="Skiers by sector">
            {SECTORS.map((name, k) => (
              <li key={name} className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-muted">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: SECTOR_COLORS[mode][k] }} aria-hidden="true" />
                  <span className="truncate">{name}</span>
                </span>
                <span className="font-mono tabular-nums text-ink">{fmt(view.sectors[k])}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Energy" subtitle={range === "24h" ? "Simulated, last 24 h" : range === "1h" ? "Simulated, last hour" : "Simulated, last 2 h"} value={totalMw.toFixed(1)} unit="MW now">
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedarea"
            label="Live stacked area chart of power draw in megawatts by lift type and snowmaking, adding up to the resort total"
            className="h-[250px] w-full"
            version={streamVersion}
            build={() => {
              if (range === "live") {
                const win = rows.slice(-ENERGY_WINDOW);
                streamed.current.energy = win.length ? win[win.length - 1].t : 0;
                return energySource(energyPoints(win, range), mode, narrow, ENERGY_WINDOW);
              }
              const win = range === "replay" ? rows.slice(-ENERGY_WINDOW) : windowRows(rows, view.t, range);
              const pts = energyPoints(win, range);
              return energySource(pts, mode, narrow, pts.length);
            }}
            onChart={drop("energy")}
            onReady={keep("energy")}
          />
          <Keys label="Energy key" className="mt-2">
            {ENERGY_NAMES.map((name, k) => (
              <Key key={name} color={ENERGY_COLORS[mode][k]} label={name} />
            ))}
          </Keys>
          <p className="mt-2 text-xs text-dim">
            {selDef.id} draws {fmt(sel.power)} kW now
          </p>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-12" title="Maintenance" subtitle="Simulated inspection hours and planned works">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-5">
              <p className={LABEL}>Six lifts nearest their inspection limit</p>
              <ol className="mt-1.5 flex flex-col gap-0.5" aria-label="Hours since inspection, nearest the limit first">
                {inspect.map((li, slot) => {
                  const hours = view.lifts[li].hours;
                  const limit = inspectLimit(li);
                  const st: Status = hours >= limit ? "critical" : hours >= limit * 0.9 ? "watch" : "normal";
                  return (
                    <BulletRow key={slot} title={liftLabel(li)} meta={`${hours.toFixed(0)} of ${limit} h`} status={st === "normal" ? undefined : st} selected={li === selected} onPick={() => pickLift(li)}>
                      <HBullet
                        label={`${liftLabel(li)}: ${hours.toFixed(0)} operating hours since inspection against a limit of ${limit} hours`}
                        value={hours}
                        max={limit * 1.1}
                        bands={[
                          { from: limit * 0.9, to: limit, color: `${toneHex("warn", mode)}66` },
                          { from: limit, to: limit * 1.1, color: `${toneHex("bad", mode)}57` },
                        ]}
                        target={limit}
                        targetColor={toneHex("bad", mode)}
                      />
                    </BulletRow>
                  );
                })}
              </ol>
              <Keys label="Inspection key" className="mt-2">
                <Key color={mode === "dark" ? "#e8ebf2" : "#14161d"} label="Hours run" />
                <Key color={statusHex("watch", mode)} label="Over 90% of limit" />
                <Key line color={statusHex("critical", mode)} label="Limit" />
              </Keys>
            </div>
            <div className="min-w-0 xl:col-span-7">
              <p className={LABEL}>Planned works, next 7 days</p>
              <div className="mt-1.5">
                <GanttChart
                  label="Gantt chart of planned lift and snowmaking works over the next seven days, with today's line checks after wind holds marked"
                  height={ganttHeight(view.marks, narrow)}
                  version={`${mode}-${narrow}-${view.marks.length}-${Math.floor(view.t / 3600)}-${epoch}-${ski.day}`}
                  build={(width) => ganttSource(view.t, view.marks, mode, narrow, width, ski.day)}
                />
              </div>
              <Keys label="Planned works key" className="mt-2">
                <Key color={mode === "dark" ? "#8a6cff" : "#6d4bff"} label="Planned work" />
                <Key color={statusHex("watch", mode)} label="Line check after a wind hold" />
              </Keys>
            </div>
          </div>
        </Panel>
      </div>
      <p className="text-xs text-dim">
        {RESORT} and its {LIFTS.length} lifts are fictional and simulated, with {SENSOR_COUNT} modelled anemometers. Its weather is real: the 2025–26 winter at
        Fremont Pass, Colorado, replayed at {ski.sc ? "a minute a second during the storm" : "10 seconds a second"}. Snow comes from NRCS SNOTEL and the NWS
        observer at Climax, through NOAA NCEI. Wind and air come from NOAA HRRR through Open-Meteo, under CC BY 4.0.
      </p>
    </div>
  );
}
