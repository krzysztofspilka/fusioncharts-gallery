import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  alive,
  CONTROL,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  StatusBadge,
  StatusBar,
  StatusIcon,
  TimeControl,
  useAlone,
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
  chamberName,
  chamberOf,
  clock,
  commonality,
  createFab,
  dateLabel,
  DAY,
  dayClock,
  DRIFT_CH,
  DRIFT_TOOL,
  endScenario,
  FAB,
  failing,
  faultAt,
  FAULT_WATCH,
  faultStatus,
  lastPoints,
  LIVE_MS,
  LIVE_START,
  lotFromPoint,
  lotFromRecord,
  PARAMS,
  pointAt,
  pointsBetween,
  PRODUCTS,
  RULE_TEXT,
  SCEN_MS,
  SCEN_STEPS,
  scenarioProgress,
  SIG_LABEL,
  startScenario,
  STATE_LABEL,
  step,
  TOOL_COUNT,
  toolOf,
  toolState,
  waferMap,
  waferYields,
  type Fab,
  type LotRec,
  type LotView,
} from "@/components/dashboards/SemiconductorFab.sim";
import {
  C,
  compareSource,
  FAULT_BANDS,
  PRODUCT_COLORS,
  sankeySource,
  SPC_STORY,
  toolHeatSource,
  trendSource,
  waferSource,
  type SpcInput,
} from "@/components/dashboards/SemiconductorFab.charts";
import { BandKey, Key, LotCard, Reading, ReplayBar, SpcChart, WaferStrip } from "@/components/dashboards/SemiconductorFab.parts";
import {
  bayCells,
  bayChambers,
  compareSeries,
  culpritOf,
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
} from "@/components/dashboards/SemiconductorFab.view";

const SEED = 20261217;
const POWER: Pack[] = ["powercharts"];
const CHARTS: Pack[] = ["charts"];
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


/** The four header tiles, by their index in KPI_DEFS, most checked first. */
const KPI_SHOWN = [2, 1, 6, 7];

/** The charts that stand alone, as on Home, tell the chamber drift from start to end. They open this many minutes into it, show this many, and run on for an hour. */
const TOLD_AT = 432;
const TOLD_SPAN = 480;

function initTold(): Live {
  let sim = startScenario(createFab(SEED, LIVE_START));
  while (sim.t < LIVE_START + TOLD_AT) sim = step(sim);
  return { sim, frames: [] };
}

export default function SemiconductorFab() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const alone = useAlone();
  const [range, setRange] = useState<TimeRange>("live");
  const [live, setLive] = useState<Live>(() => (alone ? initTold() : initLive()));
  const [replay, setReplay] = useState({ index: 0, playing: true });
  const [bay, setBay] = useState(() => bayOfTool(DRIFT_TOOL));
  const [primary, setPrimary] = useState(DRIFT_CH);
  const [partner, setPartner] = useState(() => chamberOf(DRIFT_TOOL, 0));
  const [lotPick, setLotPick] = useState<LotPick | null>(null);
  const [wafer, setWafer] = useState<number | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [brush, setBrush] = useState<{ from: number; to: number } | null>(null);
  const [commonWindow, setCommonWindow] = useState("4320");

  const replaying = range === "replay";
  const scenario = live.sim.scenario !== null;
  const fast = scenario && !alone;
  useTick(() => setLive((l) => advance(l, fast ? SCEN_STEPS : 1)), fast ? SCEN_MS : LIVE_MS, !replaying && !(alone && live.sim.t >= LIVE_START + TOLD_AT + 60));
  useTick(
    () => setReplay((r) => (r.index >= live.frames.length - 1 ? { ...r, playing: false } : { ...r, index: r.index + 1 })),
    REPLAY_MS,
    replaying && replay.playing,
  );

  const sim = live.sim;
  const view = replaying ? (live.frames[Math.min(replay.index, live.frames.length - 1)] ?? sim) : sim;
  const version = `${mode}-${narrow}`;
  const span = alone ? TOLD_SPAN : SPAN[range];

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

  /* Chart registry ------------------------------------------------------------------------- */

  const charts = useRef<Charts>({});
  const pushed = useRef<Record<string, string>>({});
  const busy = useRef<Record<string, number>>({});
  const latest = useRef(view);

  const scen = view.scenario !== null;
  const every = (liveMin: number, scenMin: number) => Math.floor(view.t / (scen ? scenMin : liveMin));
  const brushKey = brush ? `${brush.from}-${brush.to}` : commonWindow;
  const keys: Record<string, string> = {
    wafer: `${mode}|${narrow}|${lotKey}|${waferIndex}`,
    tools: `${mode}|${narrow}|${bay}|${primary}|${partner}|${every(1, 8)}`,
    compare: `${version}|${primary}|${partner}|${range}|${Math.floor(view.t / cmp.step)}`,
    trend: `${version}|${trendLots.length}|${trendLots[trendLots.length - 1]?.id}`,
    sankey: `${version}|${common.flows.map((f) => `${f.to}${f.value}`).join(",")}|${link}|${brushKey}`,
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
  const spcInput: SpcInput = { points, violations, outages: chamberOutages, from: view.t - span, to: view.t, selected: alone ? null : selectedPoint, told: alone };
  const spcKey = `${primary}|${range}|${points[0]?.k}|${points[points.length - 1]?.k}|${Math.floor(view.t / (span >= DAY ? 30 : 10))}|${violations.length}|${chamberOutages.map((o) => `${o.kind}${o.to}`).join(",")}|${selectedPoint}|${replaying ? view.t : ""}`;
  const commonFrom = brush ? brush.from : view.t - Number(commonWindow);
  const commonTo = brush ? brush.to : view.t;
  const progress = scenarioProgress(sim);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <StatusBar label="Fab status" status={head.status} title={head.title} detail={head.detail} meta={dayClock(view.t)}>
        <TimeControl value={range} onChange={chooseRange} />
        <ScenarioButton playing={scenario} progress={progress} onPlay={play} onStop={stop} label="Play chamber drift" />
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

      <KpiGrid count={4} oneRow>
        {KPI_SHOWN.map((i) => {
          const def = KPI_DEFS[i];
          const value = kpis[i] ?? 0;
          const trend = trendOf(view, range, i);
          const status = kpiStatus(i, value, view);
          const note = kpiNote(i, view);
          return (
            <KpiTile
              key={def.label}
              label={narrow ? def.short : def.label}
              value={fmtKpi(i, value)}
              unit={def.unit === "wafers" ? undefined : def.unit}
              delta={deltaOf(i, value, trend.then, view)}
              spark={trend.spark}
              status={status}
              // A note on a tile in a normal state only shows when the row is wide enough to keep it beside the change.
              note={note && status === "normal" ? <span className="hidden @[60rem]:inline">{note}</span> : note}
            />
          );
        })}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title={`SPC charts, ${chamberName(primary)}`}
          subtitle={alone ? "Three measurements of every lot from one chamber" : undefined}
        >
          <SpcChart
            input={spcInput}
            dataKey={spcKey}
            mode={mode}
            narrow={narrow}
            onPick={pickTime}
            label={
              alone
                ? `Three stacked SPC charts, one per measurement, for each lot run on ${chamberName(primary)}. Seven lots rise in a row, and the next one breaks the upper limit. The tool is stopped, cleaned and tested, and the measurements are back on target`
                : `Three stacked SPC charts, one per measurement, for each lot run on ${chamberName(primary)}. Control limits and rule violations are marked. Click a point to open that lot's wafer maps`
            }
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
              <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label="Control limits" shape="dash" />
              {!alone && <Key color={mode === "dark" ? "#f5a623" : "#e08e0b"} label="Rule break" shape="dot" />}
            </ul>
            {/* A small screen has no room for the words on the chart, so the flags' numbers are told here. */}
            {alone && (
              <ol className="grid list-inside list-decimal gap-1 text-note text-ink sm:hidden">
                {Object.values(SPC_STORY).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            )}
            <label className={cn("flex items-center gap-2", alone && "hidden")}>
              <span className="sr-only">Lot</span>
              <select
                title="Pick a lot to open its wafer maps, or click a point on the chart"
                className={cn(CONTROL, "min-w-0 max-w-[14rem]")}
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
          {violations.length > 0 && !alone && (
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
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-control-line bg-control px-2.5 py-1 text-sm text-ink hover:bg-control-hover"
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

        <Panel
          className="md:col-span-2 xl:col-span-4"
          title="Wafer map"
          subtitle={lotView ? `Wafer ${waferIndex + 1} of lot ${lotView.id}` : undefined}
          value={map ? map.yield.toFixed(1) : undefined}
          unit="% pass"
        >
          {lotView && map ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-1">
                <div>
                  <LiveChart
                    packs={POWER}
                    type="heatmap"
                    label={`Wafer map of wafer ${waferIndex + 1} in lot ${lotView.id}: ${map.yield.toFixed(1)}% of ${map.bins.length} dies pass. Signature ${SIG_LABEL[lotView.sig].toLowerCase()}`}
                    className="mx-auto h-[332px] w-[300px] max-w-full"
                    build={() => waferSource(map.bins, mode, `${lotView.id}, wafer ${waferIndex + 1}`)}
                    {...reg("wafer")}
                  />
                </div>
                <LotCard lot={lotView} status={lotPointStatus} mode={mode} />
              </div>
              <WaferStrip yields={yields} base={lotView.base} selected={waferIndex} onSelect={setWafer} />
              {lotPick && (
                <button type="button" className="min-h-8 self-start text-note text-muted underline underline-offset-2 hover:text-ink" onClick={() => setLotPick(null)}>
                  Follow the latest lot on {chamberName(primary)}
                </button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted">No lots ran on {chamberName(primary)} in this window</p>
          )}
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Tool health"
          subtitle="Fault score by chamber"
          aside={
            <label className="flex items-center gap-2">
              <span className="sr-only">Choose a bay</span>
              <select title="Pick a bay" className={cn(CONTROL, "min-w-0 max-w-[15rem]")} value={bay} onChange={(e) => setBay(Number(e.target.value))}>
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
              <BandKey bands={FAULT_BANDS[mode].filter((b) => b.min < 0 || b.min >= FAULT_WATCH)} label="Fault score bands" />
            </div>
            <div className="flex min-w-0 flex-col gap-3 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <Reading label={chamberName(primary)} value={String(Math.round(primaryFault))} status={faultStatus(primaryFault)} color={C.a[mode]} note={STATE_LABEL[toolStateOf(view, primary)]} />
                  <Reading label={chamberName(partner)} value={String(Math.round(partnerFault))} status={faultStatus(partnerFault)} color={C.b[mode]} note={STATE_LABEL[toolStateOf(view, partner)]} />
                </div>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <span className="shrink-0">Compare with</span>
                  <select title="The chamber to compare with" className={cn(CONTROL, "w-full min-w-0")} value={partner} onChange={(e) => setPartner(Number(e.target.value))}>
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

        <Panel className="md:col-span-2 xl:col-span-4" title="Alerts" bodyClassName="min-h-0">
          <div className="max-h-[420px] overflow-y-auto overscroll-contain pr-1" tabIndex={0} role="region" aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={selectAlert} empty="No alerts in this window" />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-6"
          title="Yield trend"
          subtitle="Die yield per lot, 30 days"
          aside={
            brush ? (
              <button
                type="button"
                className={CONTROL}
                onClick={() => {
                  setBrush(null);
                  setLink(null);
                  pushed.current.trend = "";
                }}
              >
                Clear range
              </button>
            ) : (
              <span className="text-note text-muted">Drag across to filter commonality</span>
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
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
            {PRODUCTS.map((p, i) => (
              <Key key={p.code} color={PRODUCT_COLORS[mode][i]} label={p.name} shape="line" />
            ))}
            <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label="Excursion lot" shape="dot" />
          </ul>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-6"
          title="Commonality analysis"
          subtitle={brush ? `Failing lots, ${dateLabel(commonFrom)} ${clock(commonFrom)} to ${dateLabel(commonTo)} ${clock(commonTo)}` : "Failing lots, product to chamber"}
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {culprit && <StatusBadge status="critical" label={`${culprit.to}, ${culprit.value} lots`} />}
              {!brush && (
                <label className="flex items-center gap-2">
                  <span className="sr-only">Window</span>
                  <select title="How far back to look for failing lots" className={CONTROL} value={commonWindow} onChange={(e) => setCommonWindow(e.target.value)}>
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
                <button type="button" className="min-h-8 px-1 text-note text-muted underline underline-offset-2 hover:text-ink" onClick={() => setLink(null)}>
                  Clear
                </button>
              </div>
              <p className="text-note text-muted">{flowLots.length} failing lots. Click one for its wafer maps</p>
              <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                {flowLots.slice(0, 10).map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => openRecord(l)} className="flex min-h-8 w-full items-center justify-between gap-3 border-b border-line py-1 text-left hover:text-ink">
                      <span className="font-mono text-ink">{l.id}</span>
                      <span className="truncate text-muted">
                        {l.yield.toFixed(1)}%, {dateLabel(l.t)} {clock(l.t)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {flowLots.length > 10 && <p className="mt-1 text-note text-muted">{flowLots.length - 10} more on this path</p>}
            </div>
          ) : (
            <p className="mt-2 text-note text-muted">{common.failing.length} failing lots. Click a band to list them</p>
          )}
        </Panel>

      </div>
      <p className="text-note text-muted">
        Simulated: {FAB}, a 300 mm fab of {TOOL_COUNT} tools. {scen && !replaying ? "In the scenario, 1 s is 8 fab minutes" : RANGE_NOTE[range]}.
      </p>
    </div>
  );
}

function toolStateOf(f: Fab, ch: number) {
  return toolState(f, toolOf(ch), f.t);
}
