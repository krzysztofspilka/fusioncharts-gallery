"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  alive,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBadge,
  StatusIcon,
  statusText,
  TimeControl,
  useNarrow,
  useTick,
  type Alert,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import {
  AREAS,
  BAYS,
  bayOfTool,
  CHAMBER_COUNT,
  chamberName,
  chamberOf,
  CLEAN_BAYS,
  cleanAt,
  clock,
  commonality,
  createFab,
  dateLabel,
  DAY,
  dayClock,
  DEFECTS,
  defects24,
  DRIFT_CH,
  DRIFT_TOOL,
  endScenario,
  equipmentStates,
  FAB,
  failing,
  faultAt,
  faultStatus,
  LAYER_TARGET,
  LAYERS,
  lastPoints,
  LIVE_MS,
  LIVE_START,
  lotFromPoint,
  lotFromRecord,
  oeeAt,
  PARAMS,
  particleStatus,
  pointAt,
  pointsBetween,
  PRODUCTS,
  rhStatus,
  RULE_TEXT,
  SCEN_MS,
  SCEN_STEPS,
  scenarioProgress,
  SIG_LABEL,
  startScenario,
  STATE_LABEL,
  step,
  tempStatus,
  TOOL_COUNT,
  TOOL_STATES,
  TOOLS,
  toolOf,
  toolState,
  waferMap,
  waferYields,
  wipByLayer,
  type Fab,
  type LotRec,
  type LotView,
} from "@/components/dashboards/SemiconductorFab.sim";
import {
  BAY_COLORS,
  C,
  cleanFeed,
  cleanSource,
  compareSource,
  cycleSource,
  FAULT_BANDS,
  gaugeSource,
  oeeSource,
  paretoSource,
  PRODUCT_COLORS,
  sankeySource,
  statesSource,
  STATE_COLORS,
  toolHeatSource,
  trendSource,
  waferSource,
  wipSource,
  wipStatus,
  type SpcInput,
} from "@/components/dashboards/SemiconductorFab.charts";
import { BandKey, Key, LABEL, LotCard, Reading, ReplayBar, SpcChart, WaferStrip } from "@/components/dashboards/SemiconductorFab.parts";
import {
  bayCells,
  bayChambers,
  cleanPoints,
  compareSeries,
  culpritOf,
  cycleValues,
  deltaOf,
  fmtKpi,
  headlineOf,
  KPI_DEFS,
  kpiNote,
  kpiStatus,
  pointStatus,
  RANGE_NOTE,
  SPAN,
  SPAN_TEXT,
  trendOf,
  zStatus,
} from "@/components/dashboards/SemiconductorFab.view";

const SEED = 20261217;
const POWER: Pack[] = ["powercharts"];
const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];
const ZOOM: Pack[] = ["zoomline"];
const REPLAY_MS = 600;

type Charts = Record<string, FusionChartInstance | undefined>;
type LotPick = { kind: "point"; ch: number; k: number } | { kind: "record"; id: string };

interface Live {
  sim: Fab;
  /** A state every 10 simulated minutes over the last day, for Replay. States share structure, so this is cheap. */
  frames: Fab[];
}

function initLive(): Live {
  const frames: Fab[] = [];
  const sim = createFab(SEED, LIVE_START, (f) => frames.push(f));
  return { sim, frames };
}

function advance(l: Live, minutes: number): Live {
  let sim = l.sim;
  let frames = l.frames;
  for (let i = 0; i < minutes; i++) {
    sim = step(sim);
    if (sim.t % 10 === 0) frames = [...frames.filter((x) => x.t > sim.t - DAY), sim];
  }
  return { sim, frames };
}

const COMMON_WINDOWS = [
  { value: "1440", label: "Last 24 h" },
  { value: "4320", label: "Last 3 days" },
  { value: "10080", label: "Last 7 days" },
  { value: "43200", label: "Last 30 days" },
];

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

type LotBasis = Pick<LotView, "seed" | "sig" | "sev" | "base">;
const lotKeyOf = (l: LotBasis) => `${l.seed}|${l.sig}|${l.sev.toFixed(3)}|${l.base}`;

/* Wafer maps are pure functions of the lot, so a small cache saves redrawing 25 wafers a tick. */
const yieldCache = new Map<string, number[]>();
function cachedYields(lot: LotBasis): number[] {
  const key = lotKeyOf(lot);
  let v = yieldCache.get(key);
  if (!v) {
    v = waferYields(lot);
    yieldCache.set(key, v);
    if (yieldCache.size > 60) yieldCache.delete(yieldCache.keys().next().value as string);
  }
  return v;
}

const mapCache = new Map<string, ReturnType<typeof waferMap>>();
function cachedMap(lot: LotBasis, w: number): ReturnType<typeof waferMap> {
  const key = `${lotKeyOf(lot)}|${w}`;
  let v = mapCache.get(key);
  if (!v) {
    v = waferMap(lot, w);
    mapCache.set(key, v);
    if (mapCache.size > 60) mapCache.delete(mapCache.keys().next().value as string);
  }
  return v;
}

export default function SemiconductorFab() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [live, setLive] = useState<Live>(initLive);
  const [replay, setReplay] = useState({ index: 0, playing: true });
  const [bay, setBay] = useState(() => bayOfTool(DRIFT_TOOL));
  const [primary, setPrimary] = useState(DRIFT_CH);
  const [partner, setPartner] = useState(() => chamberOf(DRIFT_TOOL, 0));
  const [lotPick, setLotPick] = useState<LotPick | null>(null);
  const [wafer, setWafer] = useState<number | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [brush, setBrush] = useState<{ from: number; to: number } | null>(null);
  const [commonWindow, setCommonWindow] = useState("4320");
  const [cleanBay, setCleanBay] = useState(1);
  // Bumped when the scenario starts, so streaming charts start fresh.
  const [epoch, setEpoch] = useState(0);

  const replaying = range === "replay";
  const scenario = live.sim.scenario !== null;
  useTick(() => setLive((l) => advance(l, l.sim.scenario ? SCEN_STEPS : 1)), scenario ? SCEN_MS : LIVE_MS, !replaying);
  useTick(
    () => setReplay((r) => (r.index >= live.frames.length - 1 ? { ...r, playing: false } : { ...r, index: r.index + 1 })),
    REPLAY_MS,
    replaying && replay.playing,
  );

  const sim = live.sim;
  const view = replaying ? (live.frames[Math.min(replay.index, live.frames.length - 1)] ?? sim) : sim;
  const version = `${mode}-${narrow}`;
  const span = SPAN[range];

  /* Derived numbers ------------------------------------------------------------------------ */

  const head = headlineOf(view);
  const kpis = view.samples[view.samples.length - 1]?.k ?? [];
  const points = useMemo(() => pointsBetween(view, primary, view.t - span, view.t), [view, primary, span]);
  const latestPoint = points[points.length - 1] ?? lastPoints(view, primary, view.t, 1)[0] ?? null;
  const violations = useMemo(() => view.violations.filter((v) => v.ch === primary && v.t > view.t - span - 30), [view, primary, span]);
  const chamberOutages = useMemo(() => view.outages.filter((o) => toolOf(o.ch) === toolOf(primary)), [view, primary]);

  const lotView: LotView | null = useMemo(() => {
    if (lotPick?.kind === "record") {
      const rec = view.lots.find((l) => l.id === lotPick.id);
      if (rec) return lotFromRecord(view, rec);
    }
    if (lotPick?.kind === "point") {
      const pt = pointAt(view, lotPick.ch, lotPick.k);
      if (pt && pt.t <= view.t) return lotFromPoint(view, pt);
    }
    return latestPoint ? lotFromPoint(view, latestPoint) : null;
  }, [lotPick, view, latestPoint]);
  const lotKey = lotView ? lotKeyOf(lotView) : "";
  const yields = lotView ? cachedYields(lotView) : [];
  const worst = yields.length ? yields.indexOf(Math.min(...yields)) : 0;
  const waferIndex = wafer ?? worst;
  const map = lotView ? cachedMap(lotView, waferIndex) : null;
  const selectedPoint = lotView && lotView.k !== null && lotView.ch === primary ? lotView.k : null;
  const lotPointStatus: Status = useMemo(() => {
    if (!lotView || lotView.k === null) return lotView && failing(lotView) ? "watch" : "normal";
    const pt = pointAt(view, lotView.ch, lotView.k);
    return pt ? pointStatus(view, pt) : "normal";
  }, [view, lotView]);

  const cells = useMemo(() => bayCells(view, bay), [view, bay]);
  const chambersInBay = useMemo(() => bayChambers(bay), [bay]);
  const cmp = useMemo(() => compareSeries(view, primary, partner, range), [view, primary, partner, range]);

  const trendLots = useMemo(() => view.lots.filter((l) => l.t > view.t - 30 * DAY), [view.lots, view.t]);
  const windowLots = useMemo(() => {
    const from = brush ? brush.from : view.t - Number(commonWindow);
    const to = brush ? brush.to : view.t;
    return view.lots.filter((l) => l.t >= from && l.t <= to);
  }, [view.lots, view.t, brush, commonWindow]);
  const common = useMemo(() => commonality(windowLots), [windowLots]);
  const culprit = culpritOf(common.flows);
  const selectedFlow = common.flows.find((f) => `${f.from}|${f.to}` === link) ?? null;
  const flowLots = useMemo(() => (selectedFlow ? windowLots.filter((l) => selectedFlow.lots.includes(l.id)).sort((a, b) => b.t - a.t) : []), [selectedFlow, windowLots]);

  const states = useMemo(() => equipmentStates(view, view.t), [view]);
  const hourKey = Math.floor(view.t / 60);
  const oee = oeeAt(view, view.t);
  const wip = wipByLayer(view, view.t);
  const cycles = cycleValues(view);
  const defects = defects24(view, view.t);
  const rising = view.bursts.some((b) => b.t > view.t - DAY && b.type === 5) ? DEFECTS.indexOf("Edge defects") : null;
  const cleanNow = CLEAN_BAYS.map((_, b) => cleanAt(view, b, view.t));
  const totalDown = states.reduce((a, row) => a + row[3] + row[4], 0);
  const oeePct = (oee.actual / oee.theoretical) * 100;

  /* Chart registry ------------------------------------------------------------------------- */

  const charts = useRef<Charts>({});
  const pushed = useRef<Record<string, string>>({});
  const busy = useRef<Record<string, number>>({});
  const latest = useRef(view);
  const fed = useRef(0);

  const scen = view.scenario !== null;
  const every = (liveMin: number, scenMin: number) => Math.floor(view.t / (scen ? scenMin : liveMin));
  const brushKey = brush ? `${brush.from}-${brush.to}` : commonWindow;
  const keys: Record<string, string> = {
    wafer: `${mode}|${narrow}|${lotKey}|${waferIndex}`,
    tools: `${mode}|${narrow}|${bay}|${primary}|${partner}|${every(1, 8)}`,
    compare: `${version}|${primary}|${partner}|${range}|${Math.floor(view.t / cmp.step)}`,
    trend: `${version}|${trendLots.length}|${trendLots[trendLots.length - 1]?.id}`,
    sankey: `${version}|${common.flows.map((f) => `${f.to}${f.value}`).join(",")}|${link}|${brushKey}`,
    states: `${version}|${every(15, 15)}|${view.outages.length}`,
    oee: `${version}|${oee.hour}|${oee.quality}`,
    wip: `${version}|${every(5, 5)}`,
    cycle: `${version}|${hourKey}`,
    pareto: `${version}|${hourKey}|${view.bursts.length}`,
    clean: `${version}|${range}|${range === "24h" ? Math.floor(view.t / 15) : view.t}`,
    temp: `${version}|${cleanBay}|${cleanNow[cleanBay].temp}`,
    rh: `${version}|${cleanBay}|${cleanNow[cleanBay].rh}`,
  };
  const keysRef = useRef(keys);

  const drop = useCallback((name: string) => {
    charts.current[name] = undefined;
  }, []);
  const keep = useCallback((name: string, chart: FusionChartInstance) => {
    charts.current[name] = chart;
    pushed.current[name] = keysRef.current[name] ?? "";
    busy.current[name] = 0;
    // A chart is busy from an update until it has drawn. Updating a busy chart makes FusionCharts
    // retry on a timer, which throws if the chart is disposed in the meantime.
    chart.addEventListener?.("renderComplete", () => {
      if (charts.current[name] === chart) busy.current[name] = 0;
    });
  }, []);
  const reg = (name: string) => ({ onChart: () => drop(name), onReady: (chart: FusionChartInstance) => keep(name, chart) });

  // Push fresh data into each chart instance on its own cadence. React never diffs chart data.
  useEffect(() => {
    latest.current = view;
    keysRef.current = keys;
    const c = charts.current;
    const now = performance.now();
    const put = (name: string, run: (chart: FusionChartInstance) => void, redraws = true) => {
      const chart = c[name];
      const key = keys[name];
      if (!alive(chart) || pushed.current[name] === key) return;
      if (redraws && now - (busy.current[name] || 0) < 3000) return;
      run(chart);
      pushed.current[name] = key;
      if (redraws) busy.current[name] = now;
    };
    if (map && lotView) put("wafer", (ch) => ch.setJSONData(waferSource(map.bins, mode, `${lotView.id}, wafer ${waferIndex + 1}`)));
    put("tools", (ch) => ch.setJSONData(toolHeatSource(bay, cells, [primary, partner], mode, narrow)));
    put("compare", (ch) => ch.setJSONData(compareSource(cmp.labels, { name: chamberName(primary), values: cmp.a }, { name: chamberName(partner), values: cmp.b }, mode, narrow)));
    // Updating the trend resets its zoom, so it holds still while a range is selected.
    if (!brush) put("trend", (ch) => ch.setJSONData(trendSource(trendLots, mode, narrow)));
    put("sankey", (ch) => ch.setJSONData(sankeySource(common.flows, culprit?.to ?? null, mode, narrow, link)));
    put("states", (ch) => ch.setJSONData(statesSource(states, mode, narrow)));
    put("oee", (ch) => ch.setJSONData(oeeSource(oee, mode, narrow)));
    put("wip", (ch) => ch.setJSONData(wipSource(wip, mode, narrow, true)));
    put("cycle", (ch) => ch.setJSONData(cycleSource(cycles, mode, narrow)));
    put("pareto", (ch) => ch.setJSONData(paretoSource(defects, rising, mode, narrow, true)));
    put("temp", (ch) => typeof ch.feedData === "function" && ch.feedData(`&value=${cleanNow[cleanBay].temp}`), false);
    put("rh", (ch) => typeof ch.feedData === "function" && ch.feedData(`&value=${cleanNow[cleanBay].rh}`), false);

    // The cleanroom chart streams one point a simulated minute while live. History windows redraw it.
    const clean = c.clean;
    if (alive(clean) && typeof clean.feedData === "function") {
      if (range === "live") {
        if (fed.current > 0 && view.t > fed.current) {
          for (let t = Math.max(fed.current + 1, view.t - 5); t <= view.t; t++) clean.feedData(cleanFeed({ t, values: CLEAN_BAYS.map((_, b) => cleanAt(view, b, t)) }, t % 10 === 0));
        }
        fed.current = view.t;
      } else put("clean", (ch) => ch.setJSONData(cleanSource(cleanPoints(view, range), false, mode, narrow)));
    }
  });

  /* Events --------------------------------------------------------------------------------- */

  const primaryRef = useRef(primary);
  useEffect(() => {
    primaryRef.current = primary;
  });
  const pickChamber = useCallback((ch: number) => {
    const prev = primaryRef.current;
    if (prev !== ch) {
      setPartner(prev);
      setPrimary(ch);
      primaryRef.current = ch;
    }
    setLotPick(null);
    setWafer(null);
  }, []);

  const toolEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { rowId?: string; rowid?: string; columnId?: string; columnid?: string } | undefined;
        const ids = [a?.rowId ?? a?.rowid ?? "", a?.columnId ?? a?.columnid ?? ""];
        const tool = Number(ids.find((x) => x.startsWith("t"))?.slice(1));
        const c = Number(ids.find((x) => x.startsWith("c"))?.slice(1));
        if (Number.isFinite(tool) && Number.isFinite(c)) pickChamber(chamberOf(tool, c));
      },
    }),
    [pickChamber],
  );

  const sankeyEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      linkClick: (event, args) => {
        const d = (args ?? event.data) as { from?: string; to?: string } | undefined;
        if (d?.from && d?.to) setLink((p) => (p === `${d.from}|${d.to}` ? null : `${d.from}|${d.to}`));
      },
    }),
    [],
  );

  const trendRef = useRef<LotRec[]>(trendLots);
  useEffect(() => {
    if (!brush) trendRef.current = trendLots;
  });
  const trendEvents = useMemo<FusionRenderProps["events"]>(() => {
    const fromArgs = (args: unknown) => {
      const a = args as { startIndex?: number; endIndex?: number } | undefined;
      const lots = trendRef.current;
      if (typeof a?.startIndex !== "number" || typeof a?.endIndex !== "number") return;
      const s = Math.max(0, Math.min(lots.length - 1, Math.ceil(a.startIndex)));
      const e = Math.max(0, Math.min(lots.length - 1, Math.floor(a.endIndex)));
      if (s === 0 && e >= lots.length - 1) setBrush(null);
      else if (e > s) setBrush({ from: lots[s].t, to: lots[e].t });
      setLink(null);
    };
    return {
      zoomed: (_e, args) => fromArgs(args),
      zoomedOut: (_e, args) => fromArgs(args),
      zoomReset: () => {
        setBrush(null);
        setLink(null);
      },
    };
  }, []);

  const pickTime = useCallback(
    (from: number, to: number) => {
      // The lot inside the hovered bin, or the nearest one to it.
      const inside = pointsBetween(latest.current, primary, from - 0.5, to - 0.5);
      const pts = inside.length ? inside : pointsBetween(latest.current, primary, from - 12, to + 12);
      if (!pts.length) return;
      const best = pts.reduce((a, b) => (Math.abs(b.t - from) < Math.abs(a.t - from) ? b : a));
      setLotPick({ kind: "point", ch: best.ch, k: best.k });
      setWafer(null);
    },
    [primary],
  );

  const chooseRange = (r: TimeRange) => {
    if (r === "replay") setReplay({ index: 0, playing: true });
    setRange(r);
  };
  const play = () => {
    setLive((l) => ({ ...l, sim: startScenario(l.sim) }));
    setRange("live");
    setBay(bayOfTool(DRIFT_TOOL));
    setPrimary(DRIFT_CH);
    setPartner(chamberOf(DRIFT_TOOL, 0));
    setLotPick(null);
    setWafer(null);
    setLink(null);
    setBrush(null);
    setCleanBay(1);
    setEpoch((e) => e + 1);
  };
  const stop = () => setLive((l) => ({ ...l, sim: endScenario(l.sim) }));

  const alerts: Alert[] = view.events.slice(0, 14).map((e) => ({ id: String(e.id), status: e.status, time: dayClock(e.t), title: e.title, detail: e.detail }));
  const selectAlert = (id: string) => {
    const e = view.events.find((x) => String(x.id) === id);
    if (!e || e.ch === null) return;
    setBay(bayOfTool(toolOf(e.ch)));
    pickChamber(e.ch);
    if (e.lot) setLotPick({ kind: "point", ch: e.lot.ch, k: e.lot.k });
    else if (e.key.startsWith("yield|")) {
      const rec = [...view.lots].reverse().find((l) => l.ch === e.ch && failing(l));
      if (rec) setLotPick({ kind: "record", id: rec.id });
    }
  };
  const openRecord = (rec: LotRec) => {
    setLotPick({ kind: "record", id: rec.id });
    setWafer(null);
  };

  /* Render --------------------------------------------------------------------------------- */

  const primaryFault = faultAt(view, primary, view.t);
  const partnerFault = faultAt(view, partner, view.t);
  const latestZ = latestPoint?.z ?? [0, 0, 0];
  const spcInput: SpcInput = { points, violations, outages: chamberOutages, from: view.t - span, to: view.t, selected: selectedPoint };
  const spcKey = `${primary}|${range}|${points[0]?.k}|${points[points.length - 1]?.k}|${Math.floor(view.t / (span >= DAY ? 30 : 10))}|${violations.length}|${chamberOutages.map((o) => `${o.kind}${o.to}`).join(",")}|${selectedPoint}|${replaying ? view.t : ""}`;
  const commonFrom = brush ? brush.from : view.t - Number(commonWindow);
  const commonTo = brush ? brush.to : view.t;
  const progress = scenarioProgress(sim);
  const statesTotal = states.map((row) => row.reduce((a, b) => a + b, 0));

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Fab status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <StatusIcon status={head.status} className="mt-1 size-5" />
            <div className="min-w-0">
              <p className={cn("text-lg font-semibold tracking-tight", head.status === "normal" ? "text-ink" : statusText(head.status))} aria-live="polite">
                {head.title}
              </p>
              <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
              <p className={cn(LABEL, "mt-1.5")}>
                {FAB}, 300 mm, {TOOL_COUNT} tools, {fmt(CHAMBER_COUNT)} chambers
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 lg:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <TimeControl value={range} onChange={chooseRange} />
              <ScenarioButton playing={scenario} progress={progress} onPlay={play} onStop={stop} label="Play chamber drift" />
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="font-mono tabular-nums text-ink">{dayClock(view.t)}</span>
              <span>{scen && !replaying ? "Scenario, 1 s is 8 simulated minutes" : RANGE_NOTE[range]}</span>
            </p>
          </div>
        </div>
      </section>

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

      <KpiGrid count={8}>
        {KPI_DEFS.map((def, i) => {
          const value = kpis[i] ?? 0;
          const trend = trendOf(view, range, i);
          return (
            <KpiTile
              key={def.label}
              label={narrow ? def.short : def.label}
              value={fmtKpi(i, value)}
              unit={def.unit === "wafers" ? undefined : def.unit}
              delta={deltaOf(i, value, trend.then, view)}
              spark={trend.spark}
              status={kpiStatus(i, value, view)}
              note={kpiNote(i, view)}
            />
          );
        })}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="SPC charts"
          subtitle={`${AREAS[TOOLS[toolOf(primary)].area].step} on ${chamberName(primary)}, ${SPAN_TEXT[range]}, per lot`}
          aside={
            <div className="flex flex-wrap gap-5">
              {PARAMS.map((p, i) => (
                <Reading
                  key={p.short}
                  label={p.short}
                  value={latestPoint ? latestPoint.v[i].toFixed(2) : "No lots"}
                  unit={latestPoint ? p.unit : undefined}
                  status={latestPoint ? zStatus(latestZ[i]) : undefined}
                  color={C[["cd", "ov", "th"][i]][mode]}
                />
              ))}
            </div>
          }
        >
          <SpcChart
            input={spcInput}
            dataKey={spcKey}
            mode={mode}
            narrow={narrow}
            onPick={pickTime}
            label={`Three stacked SPC charts, one per measurement, for each lot run on ${chamberName(primary)}. Control limits and rule violations are marked. Click a point to open that lot's wafer maps`}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
              <Key color={C.cd[mode]} label="Critical dimension" shape="line" />
              <Key color={C.ov[mode]} label="Overlay" shape="line" />
              <Key color={C.th[mode]} label="Thickness" shape="line" />
              <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label="Control limits" shape="dash" />
              <Key color={mode === "dark" ? "#f5a623" : "#e08e0b"} label="W marks a rule break, ! a point outside the limits" shape="dot" />
            </ul>
            <label className="flex items-center gap-2 text-xs text-muted">
              <span>Click a point, or pick a lot</span>
              <select
                className="h-8 max-w-[14rem] rounded-lg border border-line bg-surface px-2 text-xs text-ink"
                value={lotPick?.kind === "point" && lotPick.ch === primary ? String(lotPick.k) : ""}
                onChange={(e) => {
                  setLotPick(e.target.value ? { kind: "point", ch: primary, k: Number(e.target.value) } : null);
                  setWafer(null);
                }}
              >
                <option value="">Latest lot</option>
                {points
                  .slice(-40)
                  .reverse()
                  .map((p) => (
                    <option key={p.k} value={p.k}>
                      {p.lot}, {clock(p.t)}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          {violations.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Rule violations in this window">
              {violations.slice(-4).map((v) => {
                const pt = pointAt(view, v.ch, v.k);
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setLotPick({ kind: "point", ch: v.ch, k: v.k });
                        setWafer(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface2/60 px-2 py-1 text-xs text-ink hover:border-line-strong"
                    >
                      <StatusIcon status={v.rule === "beyond" ? "critical" : "watch"} className="size-3" />
                      {PARAMS[v.p].short}, {RULE_TEXT[v.rule].toLowerCase()}, {clock(v.t)}
                      {pt ? `, lot ${pt.lot}` : ""}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Wafer map" subtitle={lotView ? `Die test bins, wafer ${waferIndex + 1} of lot ${lotView.id}` : "Die test bins"}>
          {lotView && map ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-1">
                <div>
                  <LiveChart
                    packs={POWER}
                    type="heatmap"
                    label={`Wafer map of wafer ${waferIndex + 1} in lot ${lotView.id}: ${map.yield.toFixed(1)}% of ${map.bins.length} dies pass. Signature ${SIG_LABEL[lotView.sig].toLowerCase()}`}
                    className="mx-auto h-[332px] w-[300px] max-w-full"
                    build={() => waferSource(map.bins, mode, `${lotView.id}, wafer ${waferIndex + 1}`)}
                    {...reg("wafer")}
                  />
                  <p className="mt-1 text-center text-xs text-muted">
                    Wafer {waferIndex + 1}: <span className="tabular-nums text-ink">{map.yield.toFixed(1)}%</span> of {map.bins.length} dies pass
                  </p>
                </div>
                <LotCard lot={lotView} status={lotPointStatus} mode={mode} />
              </div>
              <WaferStrip yields={yields} base={lotView.base} selected={waferIndex} onSelect={setWafer} />
              {lotPick && (
                <button type="button" className="self-start text-xs text-muted underline underline-offset-2 hover:text-ink" onClick={() => setLotPick(null)}>
                  Follow the latest lot on {chamberName(primary)}
                </button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted">No lots ran on {chamberName(primary)} in this window</p>
          )}
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="Tool health"
          subtitle="Fault score per tool and chamber, every minute"
          aside={
            <label className="flex items-center gap-2 text-xs text-muted">
              <span className="sr-only">Choose a bay</span>
              <select className="h-8 max-w-[15rem] rounded-lg border border-line bg-surface px-2 text-xs text-ink" value={bay} onChange={(e) => setBay(Number(e.target.value))}>
                {AREAS.map((a, ai) => (
                  <optgroup key={a.name} label={a.name}>
                    {BAYS.map((b, bi) =>
                      b.area === ai ? (
                        <option key={b.name} value={bi}>
                          {b.name}, {b.range}
                        </option>
                      ) : null,
                    )}
                  </optgroup>
                ))}
              </select>
            </label>
          }
        >
          <div className="grid grid-cols-1 gap-5">
            <div className="min-w-0">
              <LiveChart
                packs={POWER}
                type="heatmap"
                interactive
                label={`Heat map of fault scores for every chamber in ${BAYS[bay].name}. Click a chamber to compare it`}
                className={narrow ? "h-[460px] w-full" : "h-[240px] w-full"}
                build={() => toolHeatSource(bay, bayCells(latest.current, bay), [primary, partner], mode, narrow)}
                events={toolEvents}
                {...reg("tools")}
              />
              <div className="mt-3 flex flex-col gap-2">
                <BandKey bands={FAULT_BANDS[mode]} label="Fault score bands" />
                <p className="text-xs text-muted">
                  {BAYS[bay].name}, {BAYS[bay].count} tools. Click a chamber to make it the SPC chamber and compare it with the last one
                </p>
              </div>
            </div>
            <div className="flex min-w-0 flex-col gap-3 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface2/60 p-3">
                  <Reading label={chamberName(primary)} value={String(Math.round(primaryFault))} status={faultStatus(primaryFault)} color={C.a[mode]} note={STATE_LABEL[toolStateOf(view, primary)]} />
                  <Reading label={chamberName(partner)} value={String(Math.round(partnerFault))} status={faultStatus(partnerFault)} color={C.b[mode]} note={STATE_LABEL[toolStateOf(view, partner)]} />
                </div>
                <label className="flex items-center gap-2 text-xs text-muted">
                  <span className="shrink-0">Compare with</span>
                  <select className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 text-xs text-ink" value={partner} onChange={(e) => setPartner(Number(e.target.value))}>
                    {(chambersInBay.includes(partner) ? chambersInBay : [partner, ...chambersInBay])
                      .filter((x) => x !== primary)
                      .map((x) => (
                        <option key={x} value={x}>
                          {chamberName(x)}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <LiveChart
                packs={CHARTS}
                type="msline"
                label={`Line chart comparing the fault score of ${chamberName(primary)} and ${chamberName(partner)} over the ${SPAN_TEXT[range]}`}
                className="h-[200px] w-full"
                version={version}
                build={() => {
                  const s = compareSeries(latest.current, primary, partner, range);
                  return compareSource(s.labels, { name: chamberName(primary), values: s.a }, { name: chamberName(partner), values: s.b }, mode, narrow);
                }}
                {...reg("compare")}
              />
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Alerts" subtitle="Newest first" bodyClassName="min-h-0">
          <div className="max-h-[420px] overflow-y-auto overscroll-contain pr-1" tabIndex={0} role="region" aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={selectAlert} empty="No alerts in this window" />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-6"
          title="Yield trend"
          subtitle="Die yield per lot, 30 days"
          aside={
            brush ? (
              <button
                type="button"
                className="text-xs text-muted underline underline-offset-2 hover:text-ink"
                onClick={() => {
                  setBrush(null);
                  setLink(null);
                  pushed.current.trend = "";
                }}
              >
                Clear the selected range
              </button>
            ) : (
              <span className="text-xs text-muted">Drag across the chart to filter commonality</span>
            )
          }
        >
          <LiveChart
            packs={ZOOM}
            type="zoomline"
            interactive
            label="Zoomable line chart of die yield for every lot over 30 days by product, with excursion lots marked. Drag across it to filter the commonality analysis"
            className="h-[300px] w-full"
            version={version}
            build={() => trendSource(trendRef.current, mode, narrow)}
            events={trendEvents}
            {...reg("trend")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            {PRODUCTS.map((p, i) => (
              <Key key={p.code} color={PRODUCT_COLORS[mode][i]} label={p.name} shape="line" />
            ))}
            <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label="Excursion lot" shape="dot" />
          </ul>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-6"
          title="Commonality analysis"
          subtitle={brush ? `Failing lots, ${dateLabel(commonFrom)} ${clock(commonFrom)} to ${dateLabel(commonTo)} ${clock(commonTo)}` : "Failing lots, product to step to tool to chamber"}
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {culprit && <StatusBadge status="critical" label={`${culprit.to}, ${culprit.value} lots`} />}
              {!brush && (
                <label className="flex items-center gap-2 text-xs text-muted">
                  <span className="sr-only">Window</span>
                  <select className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-ink" value={commonWindow} onChange={(e) => setCommonWindow(e.target.value)}>
                    {COMMON_WINDOWS.map((w) => (
                      <option key={w.value} value={w.value}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          }
        >
          {common.flows.length ? (
            <LiveChart
              packs={POWER}
              type="sankey"
              interactive
              label={`Sankey diagram of ${common.failing.length} failing lots from product through process step and tool to chamber. Click a band to list its lots`}
              className="h-[300px] w-full"
              version={version}
              build={() => sankeySource(common.flows, culprit?.to ?? null, mode, narrow, link)}
              events={sankeyEvents}
              {...reg("sankey")}
            />
          ) : (
            <p className="grid h-[300px] place-items-center rounded-xl border border-dashed border-line text-sm text-muted">No failing lots in this window</p>
          )}
          {selectedFlow ? (
            <div className="mt-3 rounded-xl border border-line bg-surface2/40 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-ink">
                  {selectedFlow.from} to {selectedFlow.to}
                </p>
                <button type="button" className="text-xs text-muted underline underline-offset-2 hover:text-ink" onClick={() => setLink(null)}>
                  Clear
                </button>
              </div>
              <p className="text-xs text-muted">{flowLots.length} failing lots, newest first. Click a lot to open its wafer maps</p>
              <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                {flowLots.slice(0, 10).map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => openRecord(l)} className="flex w-full items-baseline justify-between gap-3 border-b border-line py-1 text-left hover:text-ink">
                      <span className="font-mono text-ink">{l.id}</span>
                      <span className="truncate text-muted">
                        {l.yield.toFixed(1)}%, {dateLabel(l.t)} {clock(l.t)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {flowLots.length > 10 && <p className="mt-1 text-xs text-dim">{flowLots.length - 10} more on this path</p>}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">
              {common.failing.length} lots more than 3 points below their product baseline. Click a band to list them
            </p>
          )}
        </Panel>

        <Panel className="lg:col-span-4" title="Equipment states" subtitle="Share of tools by state, every 15 min" value={String(totalDown)} unit="down">
          <LiveChart packs={CHARTS} type="stackedbar2d" label="Stacked bar chart of the share of tools in each equipment state for every tool group" className="h-[280px] w-full" version={version} build={() => statesSource(equipmentStates(latest.current, latest.current.t), mode, narrow)} {...reg("states")} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            {TOOL_STATES.map((s, si) => (
              <Key key={s} color={STATE_COLORS[mode][s]} label={STATE_LABEL[s]} value={String(states.reduce((a, row) => a + row[si], 0))} />
            ))}
          </ul>
          <p className="sr-only">{AREAS.map((a, i) => `${a.name}: ${states[i][0]} of ${statesTotal[i]} productive`).join(". ")}</p>
        </Panel>

        <Panel className="lg:col-span-4" title="OEE loss bridge" subtitle={`Wafer moves, ${clock(oee.hour)} to ${clock(oee.hour + 60)}, hourly`} value={oeePct.toFixed(1)} unit="% OEE">
          <LiveChart packs={POWER} type="waterfall2d" label={`Waterfall chart from ${fmt(oee.theoretical)} theoretical wafer moves to ${fmt(oee.actual)} actual, with one bar for each loss`} className="h-[280px] w-full" version={version} build={() => oeeSource(oeeAt(latest.current, latest.current.t), mode, narrow)} {...reg("oee")} />
          <div className="mt-2 grid grid-cols-3 gap-3">
            <Reading label="Availability" value={(100 - (oee.availability / oee.theoretical) * 100).toFixed(1)} unit="%" />
            <Reading label="Speed" value={(100 - (oee.speed / (oee.theoretical - oee.availability)) * 100).toFixed(1)} unit="%" />
            <Reading label="Quality" value={(100 - (oee.quality / (oee.theoretical - oee.availability - oee.speed)) * 100).toFixed(1)} unit="%" />
          </div>
        </Panel>

        <Panel className="lg:col-span-4" title="WIP by layer" subtitle="Wafers waiting against line balance, every 5 min" value={fmt(wip.reduce((a, b) => a + b, 0))} unit="wafers">
          <LiveChart packs={CHARTS} type="mscombi2d" label="Column chart of wafers waiting at each process layer with the target line balance as a line" className="h-[280px] w-full" version={version} build={() => wipSource(wipByLayer(latest.current, latest.current.t), mode, narrow, true)} {...reg("wip")} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.wip[mode]} label="Waiting" />
            <Key color={C.target[mode]} label="Target" shape="dash" />
            {wip.some((v, i) => wipStatus(v, LAYER_TARGET[i]) !== "normal") && (
              <li className="inline-flex items-center gap-1.5">
                <StatusIcon status="watch" className="size-3" />
                {LAYERS.filter((_, i) => wipStatus(wip[i], LAYER_TARGET[i]) !== "normal").join(", ")} off balance
              </li>
            )}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Cycle time" subtitle="Days per lot by product, last 40 lots, hourly">
          <LiveChart packs={POWER} type="boxandwhisker2d" label="Box and whisker chart of cycle time in days for the last 40 lots of each product" className="h-[280px] w-full" version={version} build={() => cycleSource(cycleValues(latest.current), mode, narrow)} {...reg("cycle")} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.box[mode]} label="Middle half" />
            <Key color={C.ink[mode]} label="Median" shape="line" />
            <Key color={C.b[mode]} label="Hot or slow lot" shape="dot" />
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Defect Pareto" subtitle="Inline inspection, last 24 h, hourly" value={fmt(defects.reduce((a, b) => a + b, 0))} unit="defects">
          <LiveChart packs={CHARTS} type="pareto2d" label="Pareto chart of inspection defects by type with the cumulative share" className="h-[280px] w-full" version={version} build={() => paretoSource(defects24(latest.current, latest.current.t), rising, mode, narrow, true)} {...reg("pareto")} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.defect[mode]} label="Defects" />
            <Key color={C.cumulative[mode]} label="Cumulative share" shape="line" />
            {rising !== null && (
              <li className="inline-flex items-center gap-1.5">
                <StatusIcon status="watch" className="size-3" />
                Edge defects rising
              </li>
            )}
          </ul>
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Cleanroom"
          subtitle={range === "24h" ? "Particles per bay, last 24 h" : "Particles per bay, every minute"}
          aside={<Segmented label="Bay for the gauges" options={CLEAN_BAYS.map((b, i) => ({ value: String(i), label: b }))} value={String(cleanBay)} onChange={(v) => setCleanBay(Number(v))} />}
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimeline"
            label="Real-time line chart of particle counts of 0.1 micron and larger per cubic metre in each bay"
            className="h-[190px] w-full"
            version={`${version}-${range === "live" ? "live" : "history"}-${epoch}`}
            build={() => cleanSource(cleanPoints(latest.current, range), range === "live", mode, narrow)}
            onChart={() => drop("clean")}
            onReady={(chart) => {
              keep("clean", chart);
              fed.current = latest.current.t;
            }}
          />
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Particles per bay">
            {CLEAN_BAYS.map((b, i) => {
              const st = particleStatus(cleanNow[i].particles);
              return (
                <li key={b} className={cn("inline-flex items-center gap-1.5", st !== "normal" && statusText(st))}>
                  <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: BAY_COLORS[mode][i] }} aria-hidden="true" />
                  {st !== "normal" && <StatusIcon status={st} className="size-3" />}
                  {b} <span className="tabular-nums text-ink">{fmt(cleanNow[i].particles)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <GaugeRow label={`${CLEAN_BAYS[cleanBay]} temperature`} value={`${cleanNow[cleanBay].temp.toFixed(2)} °C`} status={tempStatus(cleanNow[cleanBay].temp)}>
              <LiveChart packs={WIDGETS} type="hlineargauge" label={`Linear gauge of ${CLEAN_BAYS[cleanBay]} bay temperature, ${cleanNow[cleanBay].temp.toFixed(2)} °C against a 22.0 °C set point`} className="h-[66px] w-full" version={`${version}-${cleanBay}`} build={() => gaugeSource("temp", cleanAt(latest.current, cleanBay, latest.current.t).temp, mode, "Temperature")} {...reg("temp")} />
            </GaugeRow>
            <GaugeRow label={`${CLEAN_BAYS[cleanBay]} humidity`} value={`${cleanNow[cleanBay].rh.toFixed(1)}%`} status={rhStatus(cleanNow[cleanBay].rh)}>
              <LiveChart packs={WIDGETS} type="hlineargauge" label={`Linear gauge of ${CLEAN_BAYS[cleanBay]} bay relative humidity, ${cleanNow[cleanBay].rh.toFixed(1)}% against a 43.5% set point`} className="h-[66px] w-full" version={`${version}-${cleanBay}`} build={() => gaugeSource("rh", cleanAt(latest.current, cleanBay, latest.current.t).rh, mode, "Humidity")} {...reg("rh")} />
            </GaugeRow>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function toolStateOf(f: Fab, ch: number) {
  return toolState(f, toolOf(ch), f.t);
}

function GaugeRow({ label, value, status, children }: { label: string; value: string; status: Status; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center justify-between gap-2 text-[11px]">
        <span className="truncate text-muted">{label}</span>
        <span className={cn("inline-flex items-center gap-1 tabular-nums", status === "normal" ? "text-ink" : statusText(status))}>
          {status !== "normal" && <StatusIcon status={status} className="size-3" />}
          {value}
        </span>
      </p>
      {children}
    </div>
  );
}
