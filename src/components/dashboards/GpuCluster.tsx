import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  type Alert,
  AlertRail,
  type Delta,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  mmss,
  Panel,
  ScenarioButton,
  Segmented,
  type Status,
  StatusBar,
  StatusIcon,
  TimeControl,
  TONE_TEXT,
  type TimeRange,
  toneHex,
  useNarrow,
  useScenario,
  useSimulation,
  useTick,
  useAlone,
} from "@/components/dashboards/kit";
import {
  alertsAt,
  causeCounts,
  CAUSES,
  CDU_ROWS,
  CDU_WATCH,
  CDUS,
  cduStatus,
  checkpointsIn,
  clock,
  CONTRACT_MW,
  coolingAt,
  createSim,
  ctxAt,
  DAY,
  errorsAt,
  ETT_TARGET,
  fabricAt,
  GPUS,
  HALL,
  historyAt,
  HOUR,
  inletStatus,
  JOB_GPUS,
  jobAt,
  kpisAt,
  MIN,
  MODEL,
  nodeName,
  OPERATOR,
  rackDetail,
  rackErrors,
  rackName,
  rackOf,
  racksAt,
  RUN_DAY,
  runEttAt,
  SCENARIO_S,
  SEC,
  type Sim,
  speedAt,
  startScenario,
  stepAt,
  stepSim,
  TICK_MS,
} from "@/components/dashboards/GpuCluster.sim";
import {
  COOL_SPEC,
  coolFeed,
  coolPoints,
  coolSource,
  ettSource,
  FABRIC_BANDS,
  fabricSource,
  HALL_BANDS,
  hallSource,
  JOB_SPEC,
  jobRows,
  jobSource,
  paretoSource,
  POWER_SPEC,
  powerFeed,
  powerPoints,
  powerSource,
  SERIES,
  valueFeed,
  type FabricView,
  type HallInput,
  type HallView,
  type Markers,
  type StreamSpec,
} from "@/components/dashboards/GpuCluster.charts";
import { BandKey, InterruptionList, Key, LABEL, RackDetail, ReplayBar, ReturnBar, TimeChart } from "@/components/dashboards/GpuCluster.parts";

const POWER: Pack[] = ["powercharts"];
const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];

const HALL_VIEWS: { value: HallView; label: string }[] = [
  { value: "power", label: "Power" },
  { value: "temp", label: "Inlet temperature" },
  { value: "errors", label: "Errors" },
];
const FABRIC_VIEWS: { value: FabricView; label: string }[] = [
  { value: "congestion", label: "Congestion" },
  { value: "errors", label: "Link errors" },
];

const SPARK: Record<TimeRange, { span: number; n: number; word: string }> = {
  live: { span: 15 * MIN, n: 60, word: "15 min" },
  "1h": { span: HOUR, n: 60, word: "1 h" },
  "24h": { span: DAY, n: 48, word: "24 h" },
  replay: { span: 15 * MIN, n: 60, word: "15 min" },
};

const STREAM_WORDS: Record<TimeRange, { power: string; cool: string; job: string }> = {
  live: { power: "Every second, last 2 minutes", cool: "Every 5 seconds, last 10 minutes", job: "Every 10 seconds, last 30 minutes" },
  "1h": { power: "10-second averages, last hour", cool: "30-second averages, last hour", job: "Every 10 seconds, last hour" },
  "24h": { power: "5-minute averages, last 24 hours", cool: "5-minute averages, last 24 hours", job: "Every minute, last 24 hours" },
  replay: { power: "10-second averages, replayed", cool: "10-second averages, replayed", job: "Every 10 seconds, replayed" },
};

interface Slot {
  chart: FusionChartInstance;
  fed: number;
  key: string;
}

const sign = (v: number, digits: number, unit = "") => {
  const r = Number(v.toFixed(digits));
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(digits)}${unit}`;
};

function delta(first: number, last: number, digits: number, unit: string, upIsGood: boolean | undefined): Delta {
  const d = Number((last - first).toFixed(digits));
  return { text: sign(d, digits, unit), direction: d > 0 ? "up" : d < 0 ? "down" : "flat", good: upIsGood === undefined ? undefined : d > 0 ? upIsGood : !upIsGood };
}

const bucket = (t: number, size: number) => Math.floor(t / size) * size;

export default function GpuCluster() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const alone = useAlone();
  const compact = true;
  const [range, setRange] = useState<TimeRange>("live");
  const [hallView, setHallView] = useState<HallView>("power");
  const [fabricView, setFabricView] = useState<FabricView>("congestion");
  const [rack, setRack] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [epoch, setEpoch] = useState(0);
  const [replay, setReplay] = useState({ cursor: 0, playing: false });
  const scenario = useScenario(SCENARIO_S);
  const elapsed = useRef<number | null>(null);
  const [sim, setSim] = useSimulation(
    () => createSim(Date.now()),
    (s) => stepSim(s, elapsed.current),
    TICK_MS,
  );

  useEffect(() => {
    elapsed.current = scenario.playing || scenario.done ? scenario.elapsed : null;
  });

  const viewT = range === "replay" ? Math.min(replay.cursor, sim.t) : sim.t;
  const heroT = bucket(viewT, 10 * SEC);
  const minuteT = bucket(viewT, MIN);

  /* Model at the moment on screen ------------------------------------------------------- */

  const racks = useMemo(() => racksAt(sim, heroT), [sim.events, sim.moves, heroT]); // eslint-disable-line react-hooks/exhaustive-deps
  const errors = useMemo(() => errorsAt(sim, heroT), [sim.events, sim.bursts, heroT]); // eslint-disable-line react-hooks/exhaustive-deps
  const rackErr = useMemo(() => rackErrors(errors), [errors]);
  const ctx = ctxAt(sim, viewT);
  const kpis = kpisAt(sim, viewT, racks);
  const alerts = alertsAt(sim, viewT, racks);
  const history = historyAt(sim, viewT);
  const cdus = coolingAt(sim, bucket(viewT, 5 * SEC));
  const fabric = fabricAt(sim, viewT);
  const counts = causeCounts(sim, viewT);
  const job = jobAt(sim, viewT);
  const step = stepAt(sim, viewT);
  const runEtt = runEttAt(sim, viewT);
  const speed = scenario.playing && range !== "replay" ? speedAt(scenario.elapsed) : 1;
  const open = (ctx.phase === "stopped" || ctx.phase === "loading") && ctx.event ? ctx.event : null;

  const focusRack = open && open.node !== null ? rackOf(open.node) : kpis.hot.rack;
  const shownRack = rack ?? focusRack;
  const nodes = rackDetail(sim, shownRack, heroT);

  const started = sim.events.filter((e) => e.start <= viewT && e.start > viewT - DAY).sort((a, b) => a.start - b.start);
  const pickedEvent = started.find((e) => e.id === picked) ?? started[started.length - 1] ?? null;
  const latestCause = (() => {
    const last = started[started.length - 1];
    return last && viewT - last.start < 30 * MIN ? CAUSES.findIndex((c) => c.id === last.cause) : null;
  })();

  /* Sparklines ----------------------------------------------------------------------------- */

  const spark = SPARK[range];
  const sparkEnd = bucket(viewT, spark.span / spark.n);
  const first = useMemo(() => kpisAt(sim, sparkEnd - spark.span), [sim.events, sim.moves, sparkEnd, spark]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Charts --------------------------------------------------------------------------------- */

  const slots = useRef<Record<string, Slot | undefined>>({});
  const built = useRef<Record<string, { at: number; key: string }>>({});
  const view = useRef({ sim, t: viewT, range, hallView, fabricView, shownRack, mode, narrow, compact });
  const streamVersion = `${mode}-${narrow ? "n" : "w"}-${range}-${epoch}`;
  const staticVersion = `${mode}-${narrow ? "n" : "w"}`;

  const markersAt = useCallback((s: Sim, t: number, r: TimeRange): Markers => {
    const w = JOB_SPEC[r].window;
    return {
      checkpoints: r === "24h" ? [] : checkpointsIn(s, t - w, t),
      interruptions: s.events.filter((e) => e.start <= t && e.end > t - w),
      at: t,
    };
  }, []);
  const markers = markersAt(sim, viewT, range);
  const markerKey = `${markers.checkpoints[markers.checkpoints.length - 1] ?? 0}|${markers.interruptions.map((e) => `${e.id}${e.end <= viewT ? "c" : "o"}`).join(",")}`;
  const jobVersion = `${streamVersion}-${markerKey}`;

  const drop = useCallback(
    (name: string) => () => {
      slots.current[name] = undefined;
    },
    [],
  );
  const ready = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      const b = built.current[name];
      slots.current[name] = { chart, fed: b?.at ?? view.current.t, key: b?.key ?? "" };
    },
    [],
  );
  /**
   * Builds a chart from this render's state and remembers the time and key it was built with,
   * so the first feed after it is drawn starts where the build stopped.
   */
  const build = (name: string, key: string, make: () => object) => {
    built.current[name] = { at: viewT, key };
    return make();
  };

  const hallInput = (s: Sim, t: number, r: number): HallInput => {
    const e = rackErrors(errorsAt(s, bucket(t, 10 * SEC)));
    return { racks: racksAt(s, bucket(t, 10 * SEC)), corrected: e.corrected, fatal: e.fatal, selected: r };
  };

  const hallKey = `${heroT}|${hallView}|${shownRack}|${mode}|${narrow}|${sim.events.length}|${sim.moves.length}|${sim.bursts.length}`;
  const fabricKey = `${bucket(viewT, 30 * SEC)}|${fabricView}|${mode}|${narrow}`;
  const ettKey = `${minuteT}|${sim.events.length}|${ctx.phase}`;
  const paretoKey = `${counts.join(",")}|${latestCause}|${compact}`;

  // Runs after every render: each chart is fed or redrawn only when its own key or bucket moves.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    view.current = { sim, t: viewT, range, hallView, fabricView, shownRack, mode, narrow, compact };
    const s = slots.current;
    const T = viewT;
    let rebuild = false;

    const stream = (name: string, spec: { window: number; res: number }, feed: (slot: Slot, from: number, to: number) => number | null) => {
      const slot = s[name];
      if (!slot) return;
      if (T < slot.fed || T - slot.fed > spec.window) {
        if (Math.abs(T - slot.fed) >= spec.res) rebuild = true;
        return;
      }
      const last = feed(slot, slot.fed, T);
      if (last !== null) slot.fed = last;
    };
    stream("power", POWER_SPEC[range], (slot, from, to) => {
      const pts = powerPoints(sim, POWER_SPEC[range], from, to);
      if (!pts.length) return null;
      slot.chart.feedData(powerFeed(pts, POWER_SPEC[range]));
      return pts[pts.length - 1].t;
    });
    stream("cool", COOL_SPEC[range], (slot, from, to) => {
      const pts = coolPoints(sim, COOL_SPEC[range], from, to);
      if (!pts.length) return null;
      slot.chart.feedData(coolFeed(pts, COOL_SPEC[range], narrow));
      return pts[pts.length - 1].t;
    });
    stream("job", JOB_SPEC[range], (slot, from, to) => {
      const rows = jobRows(sim, from, to, JOB_SPEC[range].res);
      if (!rows.length) return null;
      const chart = slot.chart as FusionChartInstance & { setTimeSelection?: (r: { start: number; end: number }) => void };
      (chart.feedData as unknown as (rows: unknown[]) => void)(rows);
      const end = bucket(to, JOB_SPEC[range].res);
      // The day view was opened on a fixed window. Slide it so the newest minute stays in view.
      if (range === "24h") chart.setTimeSelection?.({ start: end - DAY, end });
      return end;
    });
    if (rebuild) setEpoch((e) => e + 1);

    const redraw = (name: string, key: string, make: () => object) => {
      const slot = s[name];
      if (!slot || slot.key === key) return;
      slot.chart.setJSONData(make());
      slot.key = key;
    };
    const value = (name: string, key: string, v: number) => {
      const slot = s[name];
      if (!slot || slot.key === key) return;
      slot.chart.feedData(valueFeed(v));
      slot.key = key;
    };
    redraw("hall", hallKey, () => hallSource(hallView, { racks, corrected: rackErr.corrected, fatal: rackErr.fatal, selected: shownRack }, mode, narrow));
    redraw("fabric", fabricKey, () => fabricSource(fabricView, fabric, mode, narrow));
    value("ett", ettKey, kpis.ett);
    redraw("pareto", paretoKey, () => paretoSource(counts, latestCause, mode, narrow, compact));
  });

  /* Events --------------------------------------------------------------------------------- */

  const hallEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { rowId?: string; columnId?: string } | undefined;
        const row = Number(a?.rowId?.slice(1));
        const col = Number(a?.columnId?.slice(1));
        if (Number.isFinite(row) && Number.isFinite(col)) setRack(row * 16 + col);
      },
    }),
    [],
  );
  const jobEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      timeMarkerClick: (e) => {
        const d = e.data as { start?: number } | undefined;
        const at = d?.start;
        if (typeof at !== "number") return;
        const hit = view.current.sim.events.find((x) => Math.abs(x.start - at) < 1500);
        if (hit) setPicked(hit.id);
      },
    }),
    [],
  );

  /* Controls ------------------------------------------------------------------------------- */

  const simRef = useRef(sim);
  useEffect(() => {
    simRef.current = sim;
  });

  useTick(
    () =>
      setReplay((p) => {
        const end = simRef.current.t;
        const cursor = Math.min(end, p.cursor + 15 * SEC);
        return { cursor, playing: cursor < end };
      }),
    250,
    range === "replay" && replay.playing,
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") setReplay({ cursor: sim.t - HOUR, playing: true });
    setRange(r);
  };
  const play = () => {
    setRange("live");
    setRack(null);
    setPicked(null);
    setSim((s) => startScenario(s.scenario ? stepSim(s, null) : s));
    scenario.play();
  };
  const seek = (t: number) => {
    setReplay({ cursor: t, playing: false });
    setEpoch((e) => e + 1);
  };
  const toggleReplay = () => {
    setReplay((p) => {
      if (p.playing) return { ...p, playing: false };
      const restart = sim.t - p.cursor < 15 * SEC;
      if (restart) setEpoch((e) => e + 1);
      return { cursor: restart ? sim.t - HOUR : p.cursor, playing: true };
    });
  };
  const selectAlert = (id: string) => {
    const a = [...alerts, ...history].find((x) => x.id === id);
    if (!a) return;
    if (a.rack !== undefined) setRack(a.rack);
    if (a.event) setPicked(a.event);
    if (a.id.startsWith("inlet-")) setHallView("temp");
  };

  /* Header --------------------------------------------------------------------------------- */

  const worst: Status = alerts[0]?.status ?? "normal";
  const head = (() => {
    if (open && ctx.phase === "stopped")
      return {
        title: open.node !== null ? `Node ${nodeName(open.node)} failed, flagship job stopped` : "Flagship job stopped",
        detail: viewT < (sim.moves.find((m) => m.node === open.spare && m.state === "job")?.t ?? Infinity) ? "The node is draining. A hot spare is being prepared" : "A hot spare has joined. The job is about to restart",
      };
    if (open && ctx.phase === "loading") return { title: "Flagship job restarting from its last checkpoint", detail: "Model weights and optimizer state are loading from storage" };
    if (ctx.phase === "surge") return { title: "Flagship job back up", detail: "Every GPU restarted at once, so the hall power jumped in two seconds" };
    return {
      title: alerts.length ? `${MODEL} training, ${alerts.length} ${alerts.length === 1 ? "alert" : "alerts"} open` : `${MODEL} training normally`,
      detail: `Step ${fmtInt(step)} at ${job.step ? job.step.toFixed(2) : "–"} s a step`,
    };
  })();

  /* Alerts ---------------------------------------------------------------------------------- */

  const rail: Alert[] = [...alerts, ...history].slice(0, 9).map((a) => ({ id: a.id, status: a.status, time: clock(a.t), title: a.title, detail: a.detail }));

  /* Render --------------------------------------------------------------------------------- */

  const hot = kpis.hot;
  const hotStatus = inletStatus(hot.inlet);
  const facilityStatus: Status = alerts.some((a) => a.id === "facility") ? "watch" : "normal";
  const utilStatus: Status = kpis.util < 50 ? "critical" : kpis.util < 90 ? "watch" : "normal";
  const ettStatus: Status = kpis.ett < ETT_TARGET ? "watch" : "normal";
  const healthyStatus: Status = kpis.healthyGpus < GPUS * 0.99 ? "watch" : "normal";
  const lost24 = ((100 - kpis.ett) / 100) * 24 * 60;
  const words = STREAM_WORDS[range];
  const sinceCkpt = open ? viewT - open.ckpt : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <StatusBar
        label="Cluster status"
        status={worst}
        title={head.title}
        detail={head.detail}
        meta={
          <>
            {clock(viewT)}
            {speed > 1 && ` ×${speed}`}
            {sinceCkpt !== null && <span className={TONE_TEXT.bad}>, {mmss(sinceCkpt / SEC)} since checkpoint</span>}
          </>
        }
      >
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_S} onPlay={play} onStop={scenario.stop} />
      </StatusBar>
      {range === "replay" && <ReplayBar cursor={viewT} from={sim.t - HOUR} to={sim.t} playing={replay.playing} onToggle={toggleReplay} onSeek={seek} />}

      <KpiGrid count={4} oneRow>
        <KpiTile label="GPUs healthy" value={fmtInt(kpis.healthyGpus)} status={healthyStatus} note={`of ${fmtInt(GPUS)}`} />
        <KpiTile label="Utilization" value={kpis.util.toFixed(1)} unit="%" delta={delta(first.util, kpis.util, 1, " pt", true)} status={utilStatus} />
        <KpiTile label="Facility power" value={kpis.facility.toFixed(1)} unit="MW" status={facilityStatus} note={`Limit ${CONTRACT_MW} MW`} />
        <KpiTile label="Hottest inlet" value={hot.inlet.toFixed(1)} unit="°C" status={hotStatus} note={`Rack ${rackName(hot.rack)}`} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-12"
          title="Data hall floor"
          subtitle={`${HALL}, 256 racks in 16 rows, every 10 s`}
          aside={<Segmented label="Hall map view" options={HALL_VIEWS} value={hallView} onChange={setHallView} />}
        >
          <div className={cn("grid gap-5", !alone && "xl:grid-cols-[minmax(0,1fr)_minmax(0,23rem)]")}>
            <div className="min-w-0">
              <LiveChart
                packs={POWER}
                type="heatmap"
                interactive
                label="Heat map of every rack in the hall by row and position. Click a rack to see its nodes and GPUs"
                className="h-[320px] w-full sm:h-[400px] xl:h-[440px]"
                version="hall"
                build={() => build("hall", hallKey, () => hallSource(hallView, hallInput(sim, viewT, shownRack), mode, narrow))}
                onChart={drop("hall")}
                onReady={ready("hall")}
                events={alone ? undefined : hallEvents}
              />
              <BandKey bands={HALL_BANDS[hallView]} mode={mode} label="Hall map colors" extra="! Past alert line" />
            </div>
            {!alone && <RackDetail rack={shownRack} cell={racks[shownRack]} nodes={nodes} onRack={setRack} />}
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Alerts" subtitle="Open first, then recoveries" bodyClassName="relative xl:min-h-[360px]">
          <div className="max-h-[480px] overflow-y-auto pr-1 xl:absolute xl:inset-0 xl:max-h-none" tabIndex={0} aria-label="Alert list">
            <AlertRail alerts={rail} onSelect={selectAlert} empty="No alerts open" />
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-8" title="Training job progress" subtitle={`${MODEL} pretraining on ${fmtInt(JOB_GPUS)} GPUs. ${words.job}`}>
          <TimeChart
            version={jobVersion}
            label="Time series of step time and token throughput for the flagship job, with checkpoint markers and shaded interruptions. Click an interruption for its root cause"
            className="h-[300px] w-full sm:h-[340px]"
            rows={() => {
              const v = { sim, t: viewT, range, mode, narrow };
              const spec = JOB_SPEC[v.range];
              const rows = jobRows(v.sim, v.t - spec.window, v.t, spec.res);
              return { rows, at: bucket(v.t, spec.res) };
            }}
            build={(table) => jobSource(table, markersAt(sim, viewT, range), JOB_SPEC[range].window, mode, narrow)}
            onChart={drop("job")}
            onReady={(chart, at) => {
              slots.current.job = { chart, fed: at, key: "" };
            }}
            events={jobEvents}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
            <Key color={SERIES.step[mode]} label="Step time" line />
            <Key color={SERIES.tokens[mode]} label="Throughput" line />
            {range !== "24h" && <Key color={SERIES.checkpoint[mode]} label="Checkpoint saved" line dashed />}
            <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label="Interruption" />
          </ul>
          <div className="mt-4 border-t border-line pt-4">
            <InterruptionList items={started} picked={pickedEvent} now={viewT} onPick={setPicked} />
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-6" title="Power" subtitle={words.power}>
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label="Live line chart of IT load and facility load in megawatts, with the swing over the last 10 seconds on a second axis and the contracted capacity marked"
            className="h-[260px] w-full sm:h-[290px] xl:h-auto xl:min-h-[290px] xl:flex-1"
            version={streamVersion}
            build={() =>
              build("power", "", () => {
                const v = { sim, t: viewT, range, mode, narrow };
                const spec: StreamSpec = POWER_SPEC[v.range];
                return powerSource(powerPoints(v.sim, spec, v.t - spec.window, v.t), spec, v.mode, v.narrow);
              })
            }
            onChart={drop("power")}
            onReady={ready("power")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
            <Key color={SERIES.it[mode]} label="IT load" line />
            <Key color={SERIES.facility[mode]} label="Facility load" line />
            <Key color={SERIES.swing[mode]} label="Swing over 10 s" line dashed />
          </ul>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-6" title="Cooling" subtitle={`Liquid loop. ${words.cool}`}>
          <div className="grid gap-4">
            <div className="min-w-0">
              <LiveChart
                packs={WIDGETS}
                type="realtimeline"
                label="Live line chart of supply and return water temperature, averaged across the four coolant distribution units"
                className="h-[220px] w-full"
                version={streamVersion}
                build={() =>
                  build("cool", "", () => {
                    const v = { sim, t: viewT, range, mode, narrow };
                    const spec: StreamSpec = COOL_SPEC[v.range];
                    return coolSource(coolPoints(v.sim, spec, v.t - spec.window, v.t), spec, v.mode, v.narrow);
                  })
                }
                onChart={drop("cool")}
                onReady={ready("cool")}
              />
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
                <Key color={SERIES.supply[mode]} label="Supply" line />
                <Key color={SERIES.ret[mode]} label="Return" line />
              </ul>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Coolant distribution units, return water">
              {cdus.map((u, i) => {
                const st = cduStatus(u.ret);
                return (
                  <li key={CDUS[i]} className="flex min-w-0 flex-col items-center rounded-xl border border-line bg-surface2/50 px-1 py-2 text-center" title={`${CDU_ROWS[i]}, ${fmtInt(u.flow)} L/min`}>
                    <span className={LABEL}>{CDUS[i]}</span>
                    <ReturnBar
                      label={`${CDUS[i]} return water at ${u.ret.toFixed(1)} °C against the ${CDU_WATCH} °C watch line`}
                      value={u.ret}
                      watch={CDU_WATCH}
                      color={st === "normal" ? SERIES.ret[mode] : toneHex("warn", mode)}
                      markColor={toneHex("warn", mode)}
                    />
                    <span className={cn("mt-1 inline-flex items-center gap-1 text-sm tabular-nums", st === "normal" ? "text-ink" : "")}>
                      {st !== "normal" && <StatusIcon status={st} />}
                      {u.ret.toFixed(1)}
                      <span className="text-note text-muted">°C</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Effective training time"
          subtitle={`Last 24 h, target ${ETT_TARGET}%`}
          value={kpis.ett.toFixed(1)}
          unit="%"
          tone={ettStatus === "watch" ? "warn" : null}
        >
          <LiveChart
            packs={WIDGETS}
            type="angulargauge"
            label={`Angular gauge of effective training time over the last 24 hours, ${kpis.ett.toFixed(1)}% against a ${ETT_TARGET}% target`}
            className="mx-auto h-[200px] w-full max-w-[320px]"
            version={staticVersion}
            build={() => build("ett", ettKey, () => ettSource(kpisAt(sim, viewT).ett, mode))}
            onChart={drop("ett")}
            onReady={ready("ett")}
          />
          <dl className="mt-2 grid grid-cols-2 gap-3 border-t border-line pt-3">
            <div>
              <dt className={LABEL}>Run to date</dt>
              <dd className="mt-0.5 text-lg tabular-nums text-ink">
                {runEtt.toFixed(1)}
                <span className="ml-1 text-note text-muted">%</span>
              </dd>
            </div>
            <div>
              <dt className={LABEL}>Lost, 24 h</dt>
              <dd className="mt-0.5 text-lg tabular-nums text-ink">
                {Math.round(lost24)}
                <span className="ml-1 text-note text-muted">min</span>
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel className="xl:col-span-4" title="Interruptions by cause" subtitle={`${RUN_DAY} days of this run`} value={fmtInt(counts.reduce((a, b) => a + b, 0))} unit="total">
          <LiveChart
            packs={CHARTS}
            type="pareto2d"
            label="Pareto chart of training interruptions by cause, with the cumulative share as a line"
            className="h-[300px] w-full"
            version={staticVersion}
            build={() => build("pareto", paretoKey, () => paretoSource(causeCounts(sim, viewT), null, mode, narrow, compact))}
            onChart={drop("pareto")}
            onReady={ready("pareto")}
          />
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-4"
          title="Network fabric"
          subtitle="Leaf and spine switches, every 30 s"
          aside={<Segmented label="Fabric view" options={FABRIC_VIEWS} value={fabricView} onChange={setFabricView} />}
        >
          <LiveChart
            packs={POWER}
            type="heatmap"
            label="Heat map of 120 leaf and spine switches colored by the load on their busiest link or by link errors"
            className="h-[300px] w-full"
            version="fabric"
            build={() => build("fabric", fabricKey, () => fabricSource(fabricView, fabricAt(sim, viewT), mode, narrow))}
            onChart={drop("fabric")}
            onReady={ready("fabric")}
          />
          <BandKey bands={FABRIC_BANDS[fabricView]} mode={mode} label="Fabric colors" />
        </Panel>
      </div>
      <p className="text-note text-muted">
        {OPERATOR}&apos;s {HALL} is simulated, and every name and figure is fictional. Magnitudes follow public reports on a 16,384-GPU training run.
      </p>
    </div>
  );
}
