import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  CONTROL,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  StatusBadge,
  StatusBar,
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
  BUDGET_MWH,
  clock,
  compass,
  createSim,
  CTV_HS,
  curve,
  DAY,
  describe,
  frameAt,
  frontRow,
  GBX_WARN,
  HOUR,
  indexOf,
  MIN,
  ROW_NAMES,
  SCENARIO_S,
  SPEED,
  stamp,
  startScenario,
  STATE_LABEL,
  STATE_ORDER,
  STATE_STATUS,
  stopScenario,
  TICK_MS,
  TURBINES,
  VESSELS,
  type Farm,
  type Sim,
} from "@/components/dashboards/OffshoreWind.sim";
import {
  curveSource,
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
import { Compass, FixedChart, Key, Reading, ReplayBar, Sources } from "@/components/dashboards/OffshoreWind.parts";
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
  stageOf,
  stormsAt,
  thin,
} from "@/components/dashboards/OffshoreWind.view";

const CHARTS: Pack[] = ["charts"];
const GANTT: Pack[] = ["gantt"];
/** Job phases in the order their key reads. Only the phases on the chart are listed. */
const PHASES = ["planned", "working", "done", "risk", "waiting", "cancelled"] as const;

interface Slot {
  chart: FusionChartInstance;
  key: string;
  busy: number;
}

type Source = { dataset?: { data?: { id?: string }[] }[] };

const OUTPUT_WORDS: Record<TimeRange, string> = {
  live: "Last 3 hours",
  "1h": "Last hour",
  "24h": "Last 24 hours and 6 ahead",
  replay: "3 hours to the replay time",
};

const MET_WORDS: Record<TimeRange, string> = {
  live: "12 hours back and 12 ahead",
  "1h": "12 hours back and 12 ahead",
  "24h": "24 hours back and 12 ahead",
  replay: "To the replay time and after",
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
    () => createSim(),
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

  const avgWake = useMemo(() => {
    const rows = new Array(ROW_NAMES.length).fill(0);
    if (!windowSamples.length) return rows;
    for (const x of windowSamples) x.rows.forEach((v, r) => (rows[r] += v));
    return rows.map((v) => v / windowSamples.length);
  }, [windowSamples]);
  const front = frontRow(view.wx.dir);
  const wakeLabel = range === "1h" ? "Last hour" : range === "24h" ? "Last 24 h" : "Last 3 h";

  // The map follows every model minute. The rest redraw less often: the meter's data is half-hourly.
  const keys = {
    map: `${tv}|${focus}`,
    curve: `${Math.floor(tv / (2 * MIN))}|${focus}`,
    output: `${range}|${Math.floor(tv / (2 * MIN))}`,
    energy: String(Math.round(view.day.mwh)),
    wake: `${range}|${Math.floor(tv / (5 * MIN))}`,
    met: `${range}|${Math.floor(tv / (5 * MIN))}`,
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
    put("wake", keys.wake, () => wakeSource(view.rows, avgWake, wakeLabel, front, mode));
    put("met", keys.met, makeMet);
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
    setSim(startScenario());
    scenario.play();
  };
  const stop = () => {
    scenario.stop();
    setSim(stopScenario());
  };
  const toggleReplay = () =>
    setReplay((p) => {
      if (p.playing) return { ...p, playing: false };
      const restart = sim.farm.t - p.at < 10 * MIN;
      return { at: restart ? sim.farm.t - 6 * HOUR : p.at, playing: true };
    });

  /* Words and numbers on screen ---------------------------------------------------------------- */

  const head = headlineOf(view);
  const stage = stageOf(view.m);
  const rail = useMemo(() => railOf(view, sim, 10), [view, sim]);
  const selectAlert = (id: string) => {
    const hit = rail.find((r) => r.id === id);
    if (hit && hit.turbine >= 0) setPicked(hit.turbine);
  };
  const running = view.turbines.filter((x) => x.p > 0.05).length;
  const could = view.exp + view.curt * 0.97;
  const fcGap = view.fc > 50 ? (100 * (view.exp - view.fc)) / view.fc : 0;
  const outputStatus: Status = view.fc - could > 200 && could < view.fc * 0.4 ? "critical" : view.fc - could > 200 && could < view.fc * 0.7 ? "watch" : "normal";
  const availability = cur?.availability ?? 100;
  const availStatus: Status = availability < 90 ? "critical" : availability < 95 ? "watch" : "normal";
  const windStatus: Status = view.wx.wind > 25 ? "critical" : view.wx.wind > 22 ? "watch" : "normal";
  const energyRatio = budgetNow > 0 ? view.day.mwh / budgetNow : 1;
  const energyStatus: Status = energyRatio < 0.7 ? "watch" : "normal";
  const below = belowCurve(view);
  const counts = STATE_ORDER.map((st) => ({ st, n: view.turbines.filter((x) => x.st === st).length }));
  const gw = ganttWindow(tv);
  const rows = useMemo(() => ganttRows(tv, storms, gw.from, gw.to), [tv, storms, gw.from, gw.to]);
  const windows = useMemo(() => accessWindows(tv, storms, gw.from, gw.to), [tv, storms, gw.from, gw.to]);
  const access = accessNote(tv, view.wx.hs);
  const phases = PHASES.filter((p) => rows.some((r) => r.phase === p));
  const ganttFrame = `${version}|${Math.floor(tv / (15 * MIN))}|${rows.map((r) => `${r.job.id}${r.phase}`).join(",")}|${windows.length}`;
  const sl = (pick: (x: (typeof spark)[number]) => number) => spark.map(pick);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar label="Farm status" status={head.status} title={head.title} detail={stage && !replaying ? `Storm replay: ${stage}` : head.detail} meta={replaying ? `Replay ${stamp(tv)}` : stamp(tv)}>
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_S} onPlay={play} onStop={stop} label="Replay the storm" />
      </StatusBar>
      {replaying && <ReplayBar cursor={tv} from={sim.frames[0]?.t ?? sim.farm.t - DAY} to={sim.farm.t} playing={replay.playing} onToggle={toggleReplay} onSeek={(at) => setReplay({ at, playing: false })} />}

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="Farm output"
          value={fmtInt(view.exp)}
          unit="MW"
          delta={{ text: `${sign(fcGap, 0)}%`, direction: fcGap > 0.5 ? "up" : fcGap < -0.5 ? "down" : "flat", good: fcGap >= 0 }}
          spark={sl((x) => x.exp)}
          status={outputStatus}
          note="vs forecast"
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
          label="Availability"
          value={availability.toFixed(1)}
          unit="%"
          delta={change(first?.availability ?? availability, availability, 1, " pt", true)}
          spark={sl((x) => x.availability)}
          status={availStatus}
        />
        <KpiTile
          label="Energy today"
          value={(view.day.mwh / 1000).toFixed(2)}
          unit="GWh"
          delta={{ text: `${sign((energyRatio - 1) * 100, 0)}%`, direction: energyRatio > 1.005 ? "up" : energyRatio < 0.995 ? "down" : "flat", good: energyRatio >= 1 }}
          spark={sl((x) => x.mwh)}
          status={energyStatus}
          note="vs budget"
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-12"
          title="Farm layout"
          simulated
          aside={
            <p className="text-sm tabular-nums text-muted">
              <span className="text-ink">{running}</span> of {TURBINES.length} generating
            </p>
          }
        >
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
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
                <Compass dir={view.wx.dir} />
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted" aria-label="Turbine states">
                {counts
                  .filter(({ n }) => n > 0)
                  .map(({ st, n }) => (
                    <Key key={st} color={stateColor(st, mode)} shape={STATE_SHAPE[st]} hollow={STATE_SHAPE[st].hollow} label={STATE_LABEL[st]} value={String(n)} />
                  ))}
                <li>Bigger markers make more power</li>
              </ul>
            </div>
            <TurbineCard view={view} index={focus} picked={picked !== null} rows={rows} onPick={setPicked} />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Output against forecast"
          subtitle={OUTPUT_WORDS[range]}
        >
          <LiveChart
            packs={CHARTS}
            type="mscombi2d"
            label="Line chart of the farm's real metered output against a forecast from the day-ahead weather forecast and the farm's capacity"
            className="h-[260px] w-full sm:h-[290px]"
            version={`${version}-${range}`}
            build={() => build("output", keys.output, makeOutput)}
            onChart={drop("output")}
            onReady={ready("output")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={SERIES.output[mode]} label="Output" />
            <Key color={SERIES.could[mode]} line label="Without limits" />
            <Key color={SERIES.forecast[mode]} line dashed label="Forecast" />
            <Key color={view.order ? toneHex("warn", mode) : SERIES.limit[mode]} line dashed label={`Limit ${fmtInt(view.limit)} MW`} />
          </ul>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Alerts" simulated bodyClassName="relative xl:min-h-[300px]">
          <div className="max-h-[440px] overflow-y-auto pr-1 xl:absolute xl:inset-0 xl:max-h-none" tabIndex={0} role="region" aria-label="Alert list">
            <AlertRail alerts={rail} onSelect={selectAlert} />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Metocean"
          subtitle={MET_WORDS[range]}
          aside={<StatusBadge status={access.open ? "normal" : "watch"} label={`Crew transfer ${access.text.charAt(0).toLowerCase()}${access.text.slice(1)}`} />}
        >
          <LiveChart
            packs={CHARTS}
            type="mscombidy2d"
            label="Chart of the real wind speed and gusts at the farm against wave height, with the previous day's wind forecast after the now line, the cut-out wind and the crew transfer wave limit marked"
            className="h-[260px] w-full"
            version={`${version}-${range}`}
            build={() => build("met", keys.met, makeMet)}
            onChart={drop("met")}
            onReady={ready("met")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={SERIES.wind[mode]} line label="Wind" />
            <Key color={SERIES.gust[mode]} line label="Gusts" />
            <Key color={SERIES.hs[mode]} label="Waves" />
            <Key color={toneHex("bad", mode)} line dashed label="Cut-out" />
            <Key color={toneHex("warn", mode)} line dashed label={`Transfer limit ${CTV_HS} m`} />
          </ul>
        </Panel>

        <Panel className="xl:col-span-4" title="Power curve" simulated value={String(below)} unit="below curve" tone={below > 2 ? "warn" : null}>
          <LiveChart
            packs={CHARTS}
            type="scatter"
            interactive
            label="Scatter chart of each turbine's output against the wind at its rotor, over the reference power curve. Select a point for that turbine"
            className="h-[260px] w-full"
            version={version}
            build={() => build("curve", keys.curve, () => curveSource(view, mode, focus, narrow))}
            onChart={drop("curve")}
            onReady={ready("curve")}
            events={curveEvents}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={SERIES.ink[mode]} line dashed label="Reference curve" />
            <Key color={toneHex("bad", mode)} line dashed label="Cut-out" />
          </ul>
        </Panel>

        <Panel className="xl:col-span-4" title="Wake losses by row" simulated value={view.wake.toFixed(1)} unit="% now">
          <LiveChart
            packs={CHARTS}
            type="mscolumn2d"
            label="Column chart of the share of power each row loses to the wakes of the rows upwind, now and on average"
            className="h-[240px] w-full"
            version={version}
            build={() => build("wake", keys.wake, () => wakeSource(view.rows, avgWake, wakeLabel, front, mode))}
            onChart={drop("wake")}
            onReady={ready("wake")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={SERIES.now[mode]} label="Now" />
            <Key color={SERIES.avg[mode]} label={wakeLabel} />
          </ul>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-8" title="Maintenance and vessels" simulated>
          <FixedChart
            packs={GANTT}
            type="gantt"
            label={`Gantt chart of ${rows.length} turbine jobs for the crew transfer vessels, with the windows when the sea allows a transfer`}
            height={ganttHeight(rows.length, narrow)}
            frame={ganttFrame}
            build={(width) => ganttSource(rows, windows, gw.from, gw.to, tv, mode, narrow, true, width)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Gantt key">
            <Key color={statusHex("normal", mode)} label={`Sea under ${CTV_HS} m`} />
            {phases.map((p) => (
              <Key key={p} color={phaseColor(p, mode)} label={PHASE_LABEL[p]} />
            ))}
          </ul>
        </Panel>
      </div>
      <Sources />
    </div>
  );
}

/* The selected turbine ------------------------------------------------------------------------ */

function TurbineCard({ view, index, picked, rows, onPick }: { view: Farm; index: number; picked: boolean; rows: GanttRow[]; onPick: (i: number | null) => void }) {
  const x = view.turbines[index];
  const spec = TURBINES[index];
  const st = STATE_STATUS[x.st];
  const expected = curve(x.v);
  const gap = expected > 0.5 && (x.st === "run" || x.st === "idle") ? (100 * (x.p - expected)) / expected : null;
  const alarms = view.alarms.filter((a) => a.turbine === index && !(a.kind === "wind"));
  const job = rows.find((r) => r.job.turbine === index && r.phase !== "done" && r.phase !== "cancelled");
  return (
    <aside className="flex min-w-0 flex-col gap-4 rounded-xl border border-line p-4" aria-label={`Turbine ${spec.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select className={cn(CONTROL, "min-w-0")} value={index} onChange={(e) => onPick(Number(e.target.value))} aria-label="Turbine" title="Pick a turbine">
          {TURBINES.map((t, i) => (
            <option key={t.id} value={i}>
              {t.id}, {STATE_LABEL[view.turbines[i].st].toLowerCase()}
            </option>
          ))}
        </select>
        {picked ? (
          <button type="button" onClick={() => onPick(null)} className={CONTROL} title="Show the turbine with the newest alarm">
            Follow alarms
          </button>
        ) : (
          st !== "normal" && <StatusBadge status={st} label={STATE_LABEL[x.st]} />
        )}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3">
        <Reading label="Output" value={x.p.toFixed(1)} unit="MW" />
        <Reading label="Wind" value={x.v.toFixed(1)} unit="m/s" />
        <Reading label="Gearbox" value={x.gbx.toFixed(0)} unit="°C" status={x.gbx > GBX_WARN ? "watch" : undefined} />
        <Reading label="Vs curve" value={gap === null ? "–" : `${sign(gap, 0)}`} unit={gap === null ? undefined : "%"} status={gap !== null && gap < -8 ? "watch" : undefined} />
      </div>
      <div className="space-y-1.5 border-t border-line pt-3 text-sm text-muted">
        {alarms.map((a) => (
          <p key={a.key}>
            <StatusBadge status={a.status} label={describe(a, view).title.replace(`${spec.id} `, "")} className="whitespace-normal" />
          </p>
        ))}
        <p>
          {job ? (
            <>
              <span className="text-ink">{VESSELS[job.job.vessel]}</span> {job.job.task.toLowerCase()} from {clock(job.job.start)}
            </>
          ) : (
            "No crew visit planned"
          )}
        </p>
      </div>
    </aside>
  );
}
