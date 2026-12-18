"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  AlertRail,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Sparkline,
  StatusBadge,
  statusHex,
  TimeControl,
  toneHex,
  useNarrow,
  useScenario,
  useSimulation,
  useTick,
  type Delta,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import {
  advance,
  alarmsByTurbine,
  BUDGET_MWH,
  CABLE_KM,
  CABLE_MAX,
  CATEGORIES,
  clock,
  compass,
  COUNT,
  createSim,
  CTV_HS,
  curve,
  DAY,
  describe,
  EXPORT_LIMIT,
  frameAt,
  frontRow,
  GBX_WARN,
  HOUR,
  indexOf,
  INSTALLED,
  MIN,
  knownOrders,
  RATED,
  ROW_NAMES,
  SCENARIO_S,
  SPEED,
  startScenario,
  STATE_LABEL,
  STATE_ORDER,
  STATE_STATUS,
  stopScenario,
  SUBSTATION,
  TICK_MS,
  TURBINES,
  VESSELS,
  type Farm,
  type Sim,
} from "@/components/dashboards/OffshoreWind.sim";
import {
  alarmsSource,
  CATEGORY_COLOR,
  curveSource,
  exportGauge,
  ganttHeight,
  ganttSource,
  mapSource,
  metSource,
  outputSource,
  PHASE_LABEL,
  phaseColor,
  SERIES,
  STATE_SHAPE,
  stateColor,
  wakeSource,
  type GanttRow,
} from "@/components/dashboards/OffshoreWind.charts";
import { Compass, EnergyBar, FixedChart, Key, LABEL, Reading, ReplayBar, SELECT } from "@/components/dashboards/OffshoreWind.parts";
import {
  accessNote,
  accessWindows,
  focusTurbine,
  ganttRows,
  ganttWindow,
  headlineOf,
  metPoints,
  outputPoints,
  railOf,
  samplesIn,
  SPAN,
  SPAN_WORD,
  stageOf,
  stormsAt,
  thin,
  worstOf,
} from "@/components/dashboards/OffshoreWind.view";

const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];
const GANTT: Pack[] = ["gantt"];

interface Slot {
  chart: FusionChartInstance;
  key: string;
  busy: number;
}

type Source = { dataset?: { data?: { id?: string }[] }[] };

const OUTPUT_WORDS: Record<TimeRange, string> = {
  live: "Every minute, last 3 hours",
  "1h": "Every minute, last hour",
  "24h": "10-minute averages, last 24 hours and the next 6",
  replay: "Every minute, the 3 hours up to the replay time",
};

const MET_WORDS: Record<TimeRange, string> = {
  live: "Measured for 12 hours, forecast for 12",
  "1h": "Measured for 12 hours, forecast for 12",
  "24h": "Measured for 24 hours, forecast for 12",
  replay: "Measured to the replay time, forecast after it",
};

function sign(v: number, digits: number): string {
  const r = Number(v.toFixed(digits));
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(digits)}`;
}

function change(first: number, last: number, digits: number, unit: string, upIsGood?: boolean): Delta {
  const d = Number((last - first).toFixed(digits));
  return { text: `${sign(d, digits)}${unit}`, direction: d > 0 ? "up" : d < 0 ? "down" : "flat", good: upIsGood === undefined ? undefined : d > 0 ? upIsGood : !upIsGood };
}

const belowCurve = (f: Farm) => f.turbines.filter((x) => x.st === "run" && x.v > 4.5 && x.v < 12.5 && x.p < curve(x.v) * 0.92).length;

export default function OffshoreWind() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [picked, setPicked] = useState<number | null>(null);
  const [replay, setReplay] = useState({ at: 0, playing: false });
  const scenario = useScenario(SCENARIO_S);
  const target = useRef<number | null>(null);
  const [sim, setSim] = useSimulation(
    () => createSim(Date.now()),
    (s) => advance(s, target.current),
    TICK_MS,
  );

  useEffect(() => {
    target.current = scenario.playing || scenario.done ? scenario.elapsed * SPEED : null;
  });

  const replaying = range === "replay";
  const view = replaying ? frameAt(sim, replay.at) : sim.farm;
  const tv = view.t;
  const storms = useMemo(() => stormsAt(sim.storms, tv), [sim.storms, tv]);
  const span = SPAN[range];
  const word = SPAN_WORD[range];
  const windowSamples = useMemo(() => samplesIn(sim, tv - span, tv), [sim, tv, span]);
  const spark = useMemo(() => thin(windowSamples, 60), [windowSamples]);
  const cur = windowSamples[windowSamples.length - 1];
  const first = windowSamples[0] ?? cur;
  const focus = picked ?? focusTurbine(view);
  const version = `${mode}-${narrow ? "n" : "w"}`;

  /* Charts ------------------------------------------------------------------------------------ */

  const slots = useRef<Record<string, Slot | undefined>>({});
  const built = useRef<Record<string, string>>({});
  const ids = useRef<Record<string, (string | null)[][]>>({});

  const remember = (name: string, src: object) => {
    ids.current[name] = ((src as Source).dataset ?? []).map((ds) => (ds.data ?? []).map((d) => d.id ?? null));
    return src;
  };
  const build = (name: string, key: string, make: () => object) => {
    built.current[name] = key;
    return remember(name, make());
  };
  const drop = useCallback(
    (name: string) => () => {
      slots.current[name] = undefined;
    },
    [],
  );
  const ready = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      const slot: Slot = { chart, key: built.current[name] ?? "", busy: 0 };
      slots.current[name] = slot;
      // A chart is busy from an update until it has drawn again. Pushing to a busy chart makes FusionCharts retry on a timer.
      chart.addEventListener?.("renderComplete", () => {
        if (slots.current[name] === slot) slot.busy = 0;
      });
    },
    [],
  );

  const alarmFrom = range === "1h" ? tv - HOUR : tv - DAY;
  const top = useMemo(() => alarmsByTurbine(sim, alarmFrom, tv, narrow ? 6 : 8), [sim, alarmFrom, tv, narrow]);
  const logSize = sim.log.length;
  const avgWake = useMemo(() => {
    const rows = new Array(ROW_NAMES.length).fill(0);
    if (!windowSamples.length) return rows;
    for (const x of windowSamples) x.rows.forEach((v, r) => (rows[r] += v));
    return rows.map((v) => v / windowSamples.length);
  }, [windowSamples]);
  const front = frontRow(view.wx.dir);
  const wakeLabel = range === "1h" ? "Last hour" : range === "24h" ? "Last 24 h" : "Last 3 h";

  const keys = {
    map: `${tv}|${focus}`,
    curve: `${tv}|${focus}`,
    output: `${range}|${tv}`,
    energy: String(Math.round(view.day.mwh)),
    wake: `${range}|${tv}`,
    met: `${range}|${Math.floor(tv / (5 * MIN))}`,
    alarms: `${range}|${Math.floor(tv / (5 * MIN))}|${logSize}|${narrow}`,
  };
  const budgetNow = (BUDGET_MWH * (((tv % DAY) + MIN) / DAY));
  const makeOutput = () => {
    const o = outputPoints(sim, tv, range, storms, narrow);
    return outputSource(o.points, tv, o.labelEvery, mode);
  };
  const makeMet = () => {
    const o = metPoints(sim, tv, range, storms, narrow);
    return metSource(o.points, tv, o.labelEvery, mode);
  };

  // A new version remounts a chart, and React disposes the old one before effects run. Forget it here, before
  // the push below, so nothing is sent to a disposed chart. The new one registers itself once it has drawn.
  useEffect(() => {
    slots.current = {};
  }, [version]);
  useEffect(() => {
    slots.current.output = undefined;
    slots.current.met = undefined;
  }, [range]);

  // Runs after every render. Each chart is redrawn only when its own key moves, and never while it is still drawing.
  useEffect(() => {
    const s = slots.current;
    const now = performance.now();
    const put = (name: string, key: string, make: () => object) => {
      const slot = s[name];
      if (!slot || slot.key === key || slot.chart.disposed) return;
      if (slot.busy && now - slot.busy < 3000) return;
      slot.chart.setChartData(remember(name, make()), "json");
      slot.key = key;
      slot.busy = now;
    };
    put("map", keys.map, () => mapSource(view, mode, focus, narrow));
    put("curve", keys.curve, () => curveSource(view, mode, focus, narrow));
    put("output", keys.output, makeOutput);
    put("wake", keys.wake, () => wakeSource(view.rows, avgWake, wakeLabel, view.wake, front, mode));
    put("met", keys.met, makeMet);
    put("alarms", keys.alarms, () => alarmsSource(top, mode));
    const g = s.gauge;
    if (g) {
      const [limitKey, tKey] = g.key.split("|");
      if (limitKey !== String(view.limit)) {
        if (!(g.busy && now - g.busy < 3000)) {
          g.chart.setChartData(exportGauge(view.exp, view.limit, mode), "json");
          g.key = `${view.limit}|${tv}`;
          g.busy = now;
        }
      } else if (tKey !== String(tv)) {
        g.chart.feedData(`&value=${Math.min(1200, view.exp).toFixed(0)}`);
        g.key = `${view.limit}|${tv}`;
      }
    }
  });

  const clickEvents = useCallback(
    (name: string): FusionRenderProps["events"] => ({
      dataplotClick: (_e, args) => {
        const a = args as { id?: string; datasetIndex?: number; dataIndex?: number; index?: number } | undefined;
        let id = a?.id;
        if (!id && a && typeof a.datasetIndex === "number") id = ids.current[name]?.[a.datasetIndex]?.[a.dataIndex ?? a.index ?? -1] ?? undefined;
        const i = id ? indexOf(id) : -1;
        if (i >= 0) setPicked(i);
      },
    }),
    [],
  );
  const mapEvents = useMemo(() => clickEvents("map"), [clickEvents]);
  const curveEvents = useMemo(() => clickEvents("curve"), [clickEvents]);
  const alarmEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { categoryLabel?: string } | undefined;
        const i = a?.categoryLabel ? indexOf(a.categoryLabel) : -1;
        if (i >= 0) setPicked(i);
      },
    }),
    [],
  );

  /* Controls ----------------------------------------------------------------------------------- */

  const simRef = useRef<Sim>(sim);
  useEffect(() => {
    simRef.current = sim;
  });
  useTick(
    () =>
      setReplay((p) => {
        const end = simRef.current.farm.t;
        const at = Math.min(end, p.at + 10 * MIN);
        return { at, playing: at < end };
      }),
    250,
    replaying && replay.playing,
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") setReplay({ at: sim.farm.t - 6 * HOUR, playing: true });
    setRange(r);
  };
  const play = () => {
    setRange("live");
    setPicked(null);
    setSim((s) => startScenario(s));
    scenario.play();
  };
  const stop = () => {
    scenario.stop();
    setSim((s) => stopScenario(s));
  };
  const toggleReplay = () =>
    setReplay((p) => {
      if (p.playing) return { ...p, playing: false };
      const restart = sim.farm.t - p.at < 10 * MIN;
      return { at: restart ? sim.farm.t - 6 * HOUR : p.at, playing: true };
    });

  /* Words and numbers on screen ---------------------------------------------------------------- */

  const head = headlineOf(view, storms);
  const stage = stageOf(view.m);
  const rail = useMemo(() => railOf(view, sim, storms, 10), [view, sim, storms]);
  const selectAlert = (id: string) => {
    const hit = rail.find((r) => r.id === id);
    if (hit && hit.turbine >= 0) setPicked(hit.turbine);
  };
  const running = view.turbines.filter((x) => x.p > 0.05).length;
  const stopped = COUNT - running;
  const could = view.exp + view.curt * 0.97;
  const fcGap = view.fc > 50 ? (100 * (view.exp - view.fc)) / view.fc : 0;
  const outputStatus: Status = view.fc - could > 200 && could < view.fc * 0.4 ? "critical" : view.fc - could > 200 && could < view.fc * 0.7 ? "watch" : "normal";
  const availability = cur?.availability ?? 100;
  const availStatus: Status = availability < 90 ? "critical" : availability < 95 ? "watch" : "normal";
  const windStatus: Status = view.wx.wind > 25 ? "critical" : view.wx.wind > 22 ? "watch" : "normal";
  const runStatus: Status = stopped > 40 ? "critical" : stopped > 8 ? "watch" : "normal";
  const curtStatus: Status = view.order ? "watch" : "normal";
  const energyRatio = budgetNow > 0 ? view.day.mwh / budgetNow : 1;
  const energyStatus: Status = energyRatio < 0.7 ? "watch" : "normal";
  const activeAlarms = view.alarms.filter((a) => !(a.kind === "wind" && a.turbine >= 0));
  const critical = activeAlarms.filter((a) => a.status === "critical").length;
  // Turbines that run a little below their curve are listed, but they do not raise the farm's alarm state.
  const alarmStatus = worstOf(activeAlarms.filter((a) => a.kind !== "perf").map((a) => a.status));
  const speed = view.m !== null && scenario.playing ? Math.round(SPEED * 60) : 60;
  const below = belowCurve(view);
  const counts = STATE_ORDER.map((st) => ({ st, n: view.turbines.filter((x) => x.st === st).length }));
  const gw = ganttWindow(tv);
  const rows = useMemo(() => ganttRows(tv, storms, gw.from, gw.to), [tv, storms, gw.from, gw.to]);
  const windows = useMemo(() => accessWindows(tv, storms, gw.from, gw.to), [tv, storms, gw.from, gw.to]);
  const access = accessNote(tv, view.wx.hs, storms);
  const ganttFrame = `${version}|${Math.floor(tv / (15 * MIN))}|${rows.map((r) => `${r.job.id}${r.phase}`).join(",")}|${windows.length}`;
  const orders = knownOrders(tv, storms).filter((o) => o.to > tv - 12 * HOUR && o.from < tv + 12 * HOUR).slice(-4);
  const sl = (pick: (x: (typeof spark)[number]) => number) => spark.map(pick);

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Farm status" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <StatusBadge status={head.status} className="mt-1" />
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {head.title}
              </p>
              <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
              <p className={cn(LABEL, "mt-1.5")}>
                Simulated clock {clock(tv)}
                {replaying ? ", replaying" : `, ${speed} times real time`}. Tile changes cover the last {word}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            {stage && !replaying && (
              <p className="flex min-w-0 flex-col">
                <span className={LABEL}>Storm scenario</span>
                <span className="text-sm font-medium text-ink">{stage}</span>
              </p>
            )}
            <TimeControl value={range} onChange={changeRange} />
            <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_S} onPlay={play} onStop={stop} label="Play storm scenario" />
          </div>
        </div>
        {replaying && <ReplayBar cursor={tv} from={sim.frames[0]?.t ?? sim.farm.t - DAY} to={sim.farm.t} playing={replay.playing} onToggle={toggleReplay} onSeek={(at) => setReplay({ at, playing: false })} />}
      </section>

      <KpiGrid count={8}>
        <KpiTile
          label="Farm output"
          value={fmtInt(view.exp)}
          unit="MW"
          delta={{ text: `${sign(fcGap, 0)}%`, direction: fcGap > 0.5 ? "up" : fcGap < -0.5 ? "down" : "flat", good: fcGap >= 0 }}
          spark={sl((x) => x.exp)}
          status={outputStatus}
          note={`vs ${fmtInt(view.fc)} forecast`}
        />
        <KpiTile
          label="Availability"
          value={availability.toFixed(1)}
          unit="%"
          delta={change(first?.availability ?? availability, availability, 1, " pt", true)}
          spark={sl((x) => x.availability)}
          status={availStatus}
          note="Today"
        />
        <KpiTile
          label="Capacity factor"
          value={(cur?.cf ?? 0).toFixed(1)}
          unit="%"
          delta={change(first?.cf ?? 0, cur?.cf ?? 0, 1, " pt", true)}
          spark={sl((x) => x.cf)}
          note="Today so far"
        />
        <KpiTile
          label="Hub-height wind"
          value={view.wx.wind.toFixed(1)}
          unit="m/s"
          delta={change(first?.wind ?? view.wx.wind, view.wx.wind, 1, "")}
          spark={sl((x) => x.wind)}
          status={windStatus}
          note={`From ${compass(view.wx.dir)}`}
        />
        <KpiTile
          label="Turbines running"
          value={String(running)}
          unit={`of ${COUNT}`}
          delta={change(first?.run ?? running, running, 0, "", true)}
          spark={sl((x) => x.run)}
          status={runStatus}
          note={`${stopped} stopped`}
        />
        <KpiTile
          label="Curtailment"
          value={fmtInt(view.curt)}
          unit="MW"
          delta={change(first?.curt ?? 0, view.curt, 0, "", false)}
          spark={sl((x) => x.curt)}
          status={curtStatus}
          note={view.order ? `Grid order ${view.order.mw} MW` : view.curt > 1 ? "At export limit" : "None ordered"}
        />
        <KpiTile
          label="Energy today"
          value={(view.day.mwh / 1000).toFixed(2)}
          unit="GWh"
          delta={{ text: `${sign((energyRatio - 1) * 100, 0)}%`, direction: energyRatio > 1.005 ? "up" : energyRatio < 0.995 ? "down" : "flat", good: energyRatio >= 1 }}
          spark={sl((x) => x.mwh)}
          status={energyStatus}
          note={`vs ${(budgetNow / 1000).toFixed(2)} budget`}
        />
        <KpiTile
          label="Active alarms"
          value={String(activeAlarms.length)}
          delta={change(first?.alarms ?? activeAlarms.length, activeAlarms.length, 0, "", false)}
          spark={sl((x) => x.alarms)}
          status={alarmStatus}
          note={critical ? `${critical} critical` : "None critical"}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Panel
          className="md:col-span-2 lg:col-span-12"
          title="Farm layout"
          subtitle={`${COUNT} turbines by state and output, every minute`}
          aside={
            <p className="text-right text-sm tabular-nums text-muted">
              <span className="text-ink">{running}</span> generating, <span className="text-ink">{fmtInt(view.gen)}</span> MW
            </p>
          }
        >
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0">
              <div className="relative">
                <LiveChart
                  packs={CHARTS}
                  type="scatter"
                  interactive
                  label="Map of the wind farm. Each turbine is a marker shaped and coloured by its state and sized by its output. Select one for its detail"
                  className="h-[280px] w-full sm:h-[380px]"
                  version={version}
                  build={() => build("map", keys.map, () => mapSource(view, mode, focus, narrow))}
                  onChart={drop("map")}
                  onReady={ready("map")}
                  events={mapEvents}
                />
                <Compass dir={view.wx.dir} wind={view.wx.wind} gust={view.wx.gust} />
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted" aria-label="Turbine states">
                {counts.map(({ st, n }) => (
                  <Key key={st} color={stateColor(st, mode)} shape={STATE_SHAPE[st]} hollow={STATE_SHAPE[st].hollow} label={STATE_LABEL[st]} value={String(n)} />
                ))}
                <Key color={SERIES.ink[mode]} shape={{ sides: 6, angle: 90 }} label="Offshore substation" />
                <Key color={SERIES.cable[mode]} line dashed label={`Export cable, ${CABLE_KM} km to ${SUBSTATION}`} />
              </ul>
              <p className="mt-1.5 text-xs text-dim">Bigger markers make more power. Select a turbine on the map for its detail</p>
            </div>
            <TurbineCard sim={sim} view={view} index={focus} picked={picked !== null} rows={rows} onPick={setPicked} />
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Alerts" subtitle="Active first, then cleared" bodyClassName="relative lg:min-h-[420px]">
          <div className="max-h-[520px] overflow-y-auto pr-1 lg:absolute lg:inset-0 lg:max-h-none" tabIndex={0} role="region" aria-label="Alert list">
            <AlertRail alerts={rail} onSelect={selectAlert} />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="Output against forecast"
          subtitle={OUTPUT_WORDS[range]}
          aside={
            <div className="flex gap-4 sm:gap-5">
              <Reading label="Output" value={fmtInt(view.exp)} unit="MW" color={SERIES.output[mode]} />
              <Reading label="Forecast" value={fmtInt(view.fc)} unit="MW" color={SERIES.forecast[mode]} />
              <Reading label="Limit" value={fmtInt(view.limit)} unit="MW" color={view.order ? toneHex("warn", mode) : SERIES.limit[mode]} status={view.order ? "watch" : undefined} />
            </div>
          }
        >
          <LiveChart
            packs={CHARTS}
            type="mscombi2d"
            label="Line chart of farm export against the forecast, what the farm could make without limits, and the export limit"
            className="h-[260px] w-full sm:h-[290px]"
            version={`${version}-${range}`}
            build={() => build("output", keys.output, makeOutput)}
            onChart={drop("output")}
            onReady={ready("output")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={SERIES.output[mode]} label="Output at the onshore substation" />
            <Key color={SERIES.could[mode]} line label="Could make without limits" />
            <Key color={SERIES.forecast[mode]} line dashed label="Forecast" />
            <Key color={SERIES.limit[mode]} line dashed label={`Connection ${EXPORT_LIMIT} MW`} />
            <Key color={toneHex("warn", mode)} line dashed label="Grid operator limit" />
          </ul>
          <div className="mt-4 grid items-center gap-3 border-t border-line pt-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <Reading label="Energy today" value={fmtInt(view.day.mwh)} unit="MWh" />
            <div className="min-w-0">
              <EnergyBar
                label={`Energy exported today, ${fmtInt(view.day.mwh)} MWh, against the budget by now of ${fmtInt(budgetNow)} MWh`}
                mwh={view.day.mwh}
                target={budgetNow}
                budget={BUDGET_MWH}
                color={SERIES.output[mode]}
                ink={SERIES.ink[mode]}
                track={SERIES.surface2[mode]}
                over={SERIES.planned[mode]}
              />
              <p className="mt-1.5 text-xs text-dim">
                The marker is the budget by now, {fmtInt(budgetNow)} MWh. The day budget is {fmtInt(BUDGET_MWH)} MWh
              </p>
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Power curve" subtitle="Each turbine's output against its wind" value={String(below)} unit="below curve" tone={below > 2 ? "warn" : null}>
          <LiveChart
            packs={CHARTS}
            type="scatter"
            interactive
            label="Scatter chart of each turbine's output against the wind at its rotor, over the reference power curve. Select a point for that turbine"
            className="h-[270px] w-full sm:h-[300px]"
            version={version}
            build={() => build("curve", keys.curve, () => curveSource(view, mode, focus, narrow))}
            onChart={drop("curve")}
            onReady={ready("curve")}
            events={curveEvents}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={SERIES.ink[mode]} line dashed label="Reference curve" />
            <Key color={toneHex("bad", mode)} line dashed label="Cut-out 25 m/s" />
            <Key color={stateColor("run", mode)} shape={STATE_SHAPE.run} label="Generating" />
          </ul>
          <p className="mt-2 text-xs text-dim">Points well under the curve point to a fault worth a visit. Curtailed turbines sit flat below it on purpose</p>
        </Panel>

        <GridPanel view={view} tv={tv} orders={orders} mode={mode} version={version} build={build} drop={drop} ready={ready} />

        <Panel className="lg:col-span-4" title="Wake losses by row" subtitle="Power lost to turbines upwind" value={view.wake.toFixed(1)} unit="% now">
          <LiveChart
            packs={CHARTS}
            type="mscolumn2d"
            label="Column chart of the share of power each row loses to the wakes of the rows upwind, now and on average"
            className="h-[240px] w-full"
            version={version}
            build={() => build("wake", keys.wake, () => wakeSource(view.rows, avgWake, wakeLabel, view.wake, front, mode))}
            onChart={drop("wake")}
            onReady={ready("wake")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={SERIES.now[mode]} label="Now" />
            <Key color={SERIES.avg[mode]} label={wakeLabel} />
            <Key color={SERIES.ink[mode]} line dashed label="Farm average now" />
          </ul>
          <p className="mt-2 text-xs text-dim">
            Row {ROW_NAMES[front]} takes the wind first, marked ▸. Wakes cost most below rated wind and vanish once every turbine is at full power
          </p>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-12" title="Metocean" subtitle={MET_WORDS[range]}>
          <div className="mb-2 grid grid-cols-3 gap-3 sm:grid-cols-5">
            <Reading label="Wind" value={view.wx.wind.toFixed(1)} unit="m/s" color={SERIES.wind[mode]} status={windStatus} />
            <Reading label="Gusts" value={view.wx.gust.toFixed(0)} unit="m/s" color={SERIES.gust[mode]} />
            <Reading label="Waves" value={view.wx.hs.toFixed(1)} unit="m" color={SERIES.hs[mode]} status={view.wx.hs > CTV_HS ? "watch" : undefined} />
            <Reading label="Period" value={view.wx.tp.toFixed(1)} unit="s" />
            <Reading label="From" value={`${Math.round(((view.wx.dir % 360) + 360) % 360)}°`} unit={compass(view.wx.dir)} />
          </div>
          <LiveChart
            packs={CHARTS}
            type="mscombidy2d"
            label="Chart of wind speed and gusts against wave height, measured behind the now line and forecast after it, with the cut-out wind and the crew transfer wave limit marked"
            className="h-[230px] w-full"
            version={`${version}-${range}`}
            build={() => build("met", keys.met, makeMet)}
            onChart={drop("met")}
            onReady={ready("met")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={SERIES.wind[mode]} line label="Wind" />
            <Key color={SERIES.gust[mode]} line label="Gusts" />
            <Key color={SERIES.hs[mode]} label="Waves" />
            <Key color={SERIES.wind[mode]} line dashed label="Forecast" />
            <Key color={toneHex("bad", mode)} line dashed label="Cut-out wind" />
            <Key color={toneHex("warn", mode)} line dashed label={`Transfer limit ${CTV_HS} m`} />
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
            <StatusBadge status={access.open ? "normal" : "watch"} label={access.open ? "Crew transfer open" : "Crew transfer closed"} />
            <span className="text-muted">{access.text}</span>
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-8" title="Maintenance and vessels" subtitle="Crew transfer jobs, 6 hours back and 18 ahead">
          <FixedChart
            packs={GANTT}
            type="gantt"
            label={`Gantt chart of ${rows.length} turbine jobs for the crew transfer vessels, with the windows when the sea allows a transfer`}
            height={ganttHeight(rows.length, narrow)}
            frame={ganttFrame}
            build={() => ganttSource(rows, windows, gw.from, gw.to, tv, mode, narrow, true)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Gantt key">
            <Key color={statusHex("normal", mode)} label={`Sea under ${CTV_HS} m`} />
            {(["planned", "working", "done", "risk", "waiting", "cancelled"] as const).map((p) => (
              <Key key={p} color={phaseColor(p, mode)} label={PHASE_LABEL[p]} />
            ))}
          </ul>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Alarms by turbine" subtitle={`Raised in the last ${range === "1h" ? "hour" : "24 hours"}, worst first`}>
          {/* Always mounted: a chart swapped out while the pointer is over it throws from its hover timers. */}
          <div className="relative">
            <LiveChart
              packs={CHARTS}
              type="stackedbar2d"
              interactive
              label="Stacked bar chart of alarms raised on each turbine, split by system. Select a bar for that turbine"
              className="h-[300px] w-full"
              version={version}
              build={() => build("alarms", keys.alarms, () => alarmsSource(top, mode))}
              onChart={drop("alarms")}
              onReady={ready("alarms")}
              events={alarmEvents}
            />
            {!top.length && <p className="absolute inset-0 grid place-items-center rounded-xl bg-surface text-sm text-muted">No turbine alarms in this window</p>}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            {CATEGORIES.map((c) => (
              <Key key={c.id} color={CATEGORY_COLOR[c.id][mode]} label={c.label} />
            ))}
          </ul>
        </Panel>
      </div>
      <p className="text-xs text-dim">
        All names and figures are fictional. {fmtInt(INSTALLED)} MW of 14 MW turbines, with magnitudes taken from large North Sea farms
      </p>
    </div>
  );
}

/* The selected turbine ------------------------------------------------------------------------ */

function TurbineCard({ sim, view, index, picked, rows, onPick }: { sim: Sim; view: Farm; index: number; picked: boolean; rows: GanttRow[]; onPick: (i: number | null) => void }) {
  const x = view.turbines[index];
  const spec = TURBINES[index];
  const st = STATE_STATUS[x.st];
  const hist = useMemo(() => {
    const list = sim.frames.filter((f) => f.t > view.t - 3 * HOUR && f.t <= view.t);
    if (list[list.length - 1] !== view) list.push(view);
    return list;
  }, [sim.frames, view]);
  const expected = curve(x.v);
  const gap = expected > 0.5 && (x.st === "run" || x.st === "idle") ? (100 * (x.p - expected)) / expected : null;
  const alarms = view.alarms.filter((a) => a.turbine === index && !(a.kind === "wind"));
  const job = rows.find((r) => r.job.turbine === index && r.phase !== "done" && r.phase !== "cancelled");
  return (
    <aside className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface2/40 p-3" aria-label={`Turbine ${spec.id}`}>
      <div className="flex items-center justify-between gap-2">
        <label className="flex min-w-0 items-center gap-2">
          <span className={LABEL}>Turbine</span>
          <select className={SELECT} value={index} onChange={(e) => onPick(Number(e.target.value))}>
            {TURBINES.map((t, i) => (
              <option key={t.id} value={i}>
                {t.id}, {STATE_LABEL[view.turbines[i].st].toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        {picked && (
          <button type="button" onClick={() => onPick(null)} className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
            Follow alarms
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-2xl font-light tracking-tight text-ink">{spec.id}</p>
        <StatusBadge status={st} label={STATE_LABEL[x.st]} />
      </div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-2">
        <Reading label="Output" value={x.p.toFixed(1)} unit="MW" />
        <Reading label="Wind" value={x.v.toFixed(1)} unit="m/s" />
        <Reading label="Rotor" value={x.rpm.toFixed(1)} unit="rpm" />
        <Reading label="Pitch" value={x.pitch.toFixed(0)} unit="°" />
        <Reading label="Gearbox" value={x.gbx.toFixed(0)} unit="°C" status={x.gbx > GBX_WARN ? "watch" : undefined} />
        <Reading label="Vs curve" value={gap === null ? "–" : `${sign(gap, 0)}`} unit={gap === null ? undefined : "%"} status={gap !== null && gap < -8 ? "watch" : undefined} />
      </div>
      <div>
        <p className={cn(LABEL, "flex justify-between gap-2")}>
          <span>Output, 3 h</span>
          <span className="tabular-nums">Rated {RATED} MW</span>
        </p>
        <Sparkline values={hist.map((f) => f.turbines[index].p)} status={st === "normal" ? undefined : st} className="h-8" />
      </div>
      <div>
        <p className={cn(LABEL, "flex justify-between gap-2")}>
          <span>Gearbox oil, 3 h</span>
          <span className="tabular-nums">Trips at 85 °C</span>
        </p>
        <Sparkline values={hist.map((f) => f.turbines[index].gbx)} status={x.gbx > GBX_WARN ? "watch" : undefined} className="h-8" />
      </div>
      <div className="border-t border-line pt-2 text-xs">
        {alarms.length ? (
          <ul className="space-y-1">
            {alarms.map((a) => (
              <li key={a.key} className="flex items-start gap-1.5">
                <StatusBadge status={a.status} label={describe(a, view, sim.storms).title.replace(`${spec.id} `, "")} className="whitespace-normal" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No alarms on this turbine</p>
        )}
        <p className="mt-2 text-muted">
          {job ? (
            <>
              <span className="text-ink">{VESSELS[job.job.vessel]}</span> {job.job.task.toLowerCase()} from {clock(job.job.start)}.{" "}
              <span className="text-dim">{PHASE_LABEL[job.phase]}</span>
            </>
          ) : (
            "No crew visit planned"
          )}
        </p>
      </div>
    </aside>
  );
}

/* Grid export --------------------------------------------------------------------------------- */

function GridPanel({
  view,
  tv,
  orders,
  mode,
  version,
  build,
  drop,
  ready,
}: {
  view: Farm;
  tv: number;
  orders: ReturnType<typeof knownOrders>;
  mode: ChartMode;
  version: string;
  build: (name: string, key: string, make: () => object) => object;
  drop: (name: string) => () => void;
  ready: (name: string) => (chart: FusionChartInstance) => void;
}) {
  const headroom = view.limit - view.exp;
  const cableStatus: Status = view.cable > CABLE_MAX - 2 ? "critical" : view.cable > 84 ? "watch" : "normal";
  return (
    <Panel className="lg:col-span-4" title="Grid export" subtitle={`At ${SUBSTATION} substation, every minute`} value={fmtInt(view.exp)} unit="MW" tone={view.order ? "warn" : null}>
      <LiveChart
        packs={WIDGETS}
        type="angulargauge"
        label={`Gauge of export at ${Math.round(view.exp)} MW against a limit of ${view.limit} MW`}
        className="mx-auto h-[170px] w-full max-w-[300px]"
        version={version}
        build={() => build("gauge", `${view.limit}|${tv}`, () => exportGauge(view.exp, view.limit, mode))}
        onChart={drop("gauge")}
        onReady={ready("gauge")}
      />
      <div className="mt-1 grid grid-cols-3 gap-3 border-t border-line pt-3">
        <Reading label="Limit" value={fmtInt(view.limit)} unit="MW" status={view.order ? "watch" : undefined} />
        <Reading label="Headroom" value={fmtInt(Math.max(0, headroom))} unit="MW" />
        <Reading label="Cable" value={view.cable.toFixed(0)} unit="°C" status={cableStatus} />
      </div>
      <p className={cn(LABEL, "mt-3")}>Grid operator orders</p>
      {orders.length ? (
        <ul className="mt-1.5 flex flex-col gap-1.5">
          {orders.map((o) => {
            const state: Status = o.from <= tv && o.to > tv ? "watch" : o.to <= tv ? "normal" : "offline";
            const word = state === "watch" ? "Active" : state === "normal" ? "Done" : "Planned";
            return (
              <li key={o.id} className="flex items-start justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-xs">
                <span className="min-w-0">
                  <span className="block font-medium text-ink">
                    {o.mw} MW from {clock(o.from)} to {clock(o.to)}
                  </span>
                  <span className="block text-dim">{o.reason}</span>
                </span>
                <StatusBadge status={state} label={word} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-1.5 text-xs text-muted">No orders today. The farm may export up to {EXPORT_LIMIT} MW</p>
      )}
    </Panel>
  );
}
