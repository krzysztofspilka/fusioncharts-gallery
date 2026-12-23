import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
  PlayPause,
  ScenarioButton,
  StatusBadge,
  StatusBar,
  StatusIcon,
  statusText,
  TimeControl,
  useNarrow,
  useScenario,
  useSimulation,
  useTick,
  type Alert as RailAlert,
  type Delta,
  type TimeRange,
} from "@/components/dashboards/kit";
import {
  advanceTo,
  alerts,
  applyReberth,
  blockReefers,
  blocks,
  bootWithHistory,
  callStatus,
  canMove,
  clashes,
  clock,
  craneRate,
  cranesOf,
  CRANE_TARGET,
  dateLabel,
  DAY,
  DEP_TOLERANCE,
  deviation,
  dwellByLine,
  estDep,
  ETA_CRITICAL,
  etaLevel,
  FLEET_SIZE,
  FLEET_WATCH,
  fmtTemp,
  gateHours,
  LINES,
  metrics,
  modalLastWeek,
  modalToday,
  MODES,
  quarterOf,
  quayText,
  REEFER_DEV,
  REEFER_PLUGS,
  reeferById,
  rolling,
  sampled,
  scenarioMinutes,
  scenarioPace,
  SCENARIO_SECONDS,
  SCENARIO_TICK_MS,
  SECTIONS,
  span,
  stacks,
  step,
  stopScenario,
  sumOver,
  T_LIVE,
  TERMINAL,
  testReberth,
  TICK_MS,
  TRUCK_CRITICAL,
  TRUCK_WATCH,
  valueAt,
  when,
  WIND_CAUTION,
  WIND_LIMIT,
  worstLevel,
  YARD_COLS,
  YARD_CRITICAL,
  YARD_WATCH,
  yardLevel,
  type Level,
  type Reberth,
  type Ref,
  type SeriesKey,
  type Sim,
} from "@/components/dashboards/ContainerTerminal.sim";
import {
  adherenceSource,
  bulletSource,
  buckets,
  craneStreamFeed,
  dayCells,
  craneStreamSource,
  dwellSource,
  FLEET_PARTS,
  fleetFeed,
  fleetSource,
  GANTT_ALPHA,
  GANTT_COLORS,
  GANTT_FOOT,
  GANTT_HEAD,
  ganttDays,
  ganttRowPx,
  ganttSource,
  ganttWindow,
  gateBoxSource,
  levelHex,
  mapSource,
  MODE_COLORS,
  modalSource,
  portSource,
  progressSource,
  reeferFeed,
  reeferStreamSource,
  SERIES,
  STREAM,
  thermoSource,
  valueFeed,
  vesselMarker,
  windFeed,
  windSource,
  EUROSTAT_COLOR,
  YARD_BANDS,
  YEAR_COLORS,
  yardColor,
  yardSource,
  type ProgressRow,
  type VesselMark,
} from "@/components/dashboards/ContainerTerminal.charts";
import { along, NARROW_WINDOW, remainingPath, SPEED_KMH, WIDE_WINDOW } from "@/components/dashboards/ContainerTerminal.geo";
import { PORT_QUARTERS, PORT_SOURCES } from "@/components/dashboards/ContainerTerminal.data";
import { BayPlan, BlockDetail, CraneSplit, CropMap, GanttFrame, Key, KeyList, LABEL, Lanes, MapLabels, Reading, ReberthBar, toStatus, type MapInstance } from "@/components/dashboards/ContainerTerminal.parts";

const GANTT: Pack[] = ["gantt"];
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];


interface Slot {
  chart: FusionChartInstance;
  struct: string;
  data: string;
  at: number;
  busy: boolean;
  born: number;
  /** For streams: the last bucket fed. */
  fed: number;
  /** The chart's box, watched so charts off screen skip their updates. */
  el: Element | null;
}

/** The element FusionCharts draws a chart into. */
const boxOf = (chart: FusionChartInstance) => (chart as FusionChartInstance & { options?: { containerElement?: Element } }).options?.containerElement ?? null;

const SOURCE_LINK = "underline decoration-dotted underline-offset-2 hover:text-ink";

const signed = (n: number, digits = 0) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}`;
const dir = (d: number, eps = 0.05): Delta["direction"] => (d > eps ? "up" : d < -eps ? "down" : "flat");

function pickSnap(snaps: Sim[], t: number): Sim | null {
  let lo = 0;
  let hi = snaps.length - 1;
  let best: Sim | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (snaps[mid].t <= t) {
      best = snaps[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return best ?? snaps[0] ?? null;
}

/** Inbound vessels within three days, with their place on the sea lanes. */
function vesselMarks(s: Sim): VesselMark[] {
  let k = 0;
  return s.calls
    .filter((c) => (c.state === "inbound" && c.eta < s.t + 3 * DAY) || c.state === "anchor")
    .sort((a, b) => a.eta - b.eta)
    .map((c) => {
      const km = c.state === "anchor" ? 0 : Math.max(0, ((c.eta - s.t) / 60) * SPEED_KMH);
      const p = along(c.route, km);
      const offset = c.state === "anchor" ? 0.06 * k++ : 0;
      return { call: c, lat: p.lat + offset, lon: p.lon - offset, beyond: p.beyond, level: etaLevel(c.eta - c.planEta), dev: c.eta - c.planEta, path: c.state === "anchor" ? [] : remainingPath(c.route, km) };
    });
}

export default function ContainerTerminal() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const scenario = useScenario(SCENARIO_SECONDS, SCENARIO_TICK_MS);
  const [start] = useState(() => bootWithHistory(T_LIVE, false));
  const elapsed = useRef(0);
  const stepFn = useCallback((s: Sim) => (s.scenario && s.scenario.stop === null ? advanceTo(s, s.scenario.start + Math.round(scenarioMinutes(elapsed.current))) : step(s)), []);
  const [sim, setSim] = useSimulation(() => start.sim, stepFn, scenario.playing ? SCENARIO_TICK_MS : TICK_MS, range !== "replay");
  const snaps = useRef<Sim[]>(start.snaps);
  const [replay, setReplay] = useState<{ t: number; on: boolean; snaps: Sim[] } | null>(null);

  const [sel, setSel] = useState<string | null>(null);
  const [test, setTest] = useState<Reberth | null>(null);
  const [crane, setCrane] = useState<number | null>(null);
  const [block, setBlock] = useState<number | null>(null);
  const [reefer, setReefer] = useState<string | null>(null);
  const [dragUi, setDragUi] = useState<{ left: number; top: number; width: number; height: number; label: string; ok: boolean; labelLeft: number } | null>(null);

  useEffect(() => {
    elapsed.current = scenario.elapsed;
  });

  // Keep a state every 5 minutes for Replay, about a day of it.
  useEffect(() => {
    const list = snaps.current;
    const last = list[list.length - 1];
    if (last && last.log !== sim.log && last.log.t0 > sim.log.t0) return;
    if (!last || sim.t - last.t >= 5) {
      list.push(sim);
      if (list.length > 300) list.splice(0, list.length - 300);
    }
  }, [sim]);

  // Finishing the scenario hands back to normal running.
  const { done: scenarioDone, stop: resetScenario } = scenario;
  useEffect(() => {
    if (!scenarioDone) return;
    setSim((s) => stopScenario(s));
    resetScenario();
  }, [scenarioDone, resetScenario, setSim]);

  const replaySnap = useMemo(() => (replay ? pickSnap(replay.snaps, replay.t) : null), [replay]);
  const view = range === "replay" && replaySnap ? replaySnap : sim;

  /* ---------- Derived state ---------- */

  const met = useMemo(() => metrics(view), [view]);
  const clashList = useMemo(() => clashes(view), [view]);
  const statuses = useMemo(() => new Map(view.calls.map((c) => [c.id, callStatus(view, c, clashList)])), [view, clashList]);
  const levels = useMemo(() => new Map([...statuses].map(([id, st]) => [id, st.level])), [statuses]);
  const alertList = useMemo(() => alerts(view, met, clashList), [view, met, clashList]);
  const blockVals = useMemo(() => blocks(view), [view]);
  const mapStamp = Math.floor(view.t / 5);
  const marks = useMemo(() => vesselMarks(view), [mapStamp, view.rev]); // eslint-disable-line react-hooks/exhaustive-deps

  const [ganttW, setGanttW] = useState(0);
  const days = ganttDays(ganttW, narrow);
  const win = ganttWindow(view.t, days);
  const focusCall = useMemo(() => {
    const byId = sel ? view.calls.find((c) => c.id === sel) : null;
    if (byId) return byId;
    const clash = clashList[0];
    if (clash) return clash.a.berth > clash.b.berth ? clash.a : clash.b;
    return view.calls.filter((c) => c.state === "alongside").sort((a, b) => a.sec - b.sec)[0] ?? view.calls.find((c) => c.state === "inbound") ?? view.calls[0];
  }, [sel, view, clashList]);
  const testResult = useMemo(() => (test && test.id === focusCall?.id ? testReberth(view, test) : null), [test, view, focusCall]);

  const craneRates = useMemo(() => view.cranes.map((_, i) => craneRate(view, i)), [view]);
  const focusCrane = crane ?? (() => {
    let worst = 0;
    view.cranes.forEach((q, i) => {
      if (q.state === "paused" || q.state === "fault") worst = i;
    });
    return view.cranes[worst].call ? worst : view.cranes.findIndex((q) => q.call) >= 0 ? view.cranes.findIndex((q) => q.call) : 0;
  })();

  const worstBlock = blockVals.reduce((b, v, i) => (v > blockVals[b] ? i : b), 0);
  const focusBlock = block ?? worstBlock;
  const issues = view.reefer.issues.slice().sort((a, b) => b.dev - a.dev);
  const focusReeferId = reefer ?? issues[0]?.id ?? blockReefers(view, 4 * YARD_COLS)[0].id;
  const focusReefer = reeferById(view, focusReeferId) ?? reeferById(view, blockReefers(view, 4 * YARD_COLS)[0].id);

  const gateSpan = range === "24h" ? (narrow ? 12 : 24) : narrow ? 6 : 8;
  const gate = useMemo(() => gateHours(view, gateSpan), [view, gateSpan]);
  const modalNow = useMemo(() => ({ today: modalToday(view), week: modalLastWeek(view) }), [view]);
  const dwell = useMemo(() => dwellByLine(view), [view]);

  const progressRows: ProgressRow[] = useMemo(() => {
    const along = view.calls.filter((c) => c.state === "alongside" || c.state === "sailing").sort((a, b) => a.sec - b.sec);
    const next = view.calls.filter((c) => c.state === "inbound" || c.state === "anchor").sort((a, b) => a.berth - b.berth)[0];
    return [...along, ...(next ? [next] : [])].map((c) => {
      const st = statuses.get(c.id);
      return { call: c, dep: estDep(view, c), level: st?.level ?? "normal", word: st?.word ?? "", selected: c.id === focusCall?.id };
    });
  }, [view, statuses, focusCall]);

  /* ---------- Chart registry ---------- */

  const slots = useRef<Record<string, Slot | undefined>>({});
  const built = useRef<Record<string, number>>({});
  const version = `${mode}-${narrow ? "n" : "w"}`;
  const streamVersion = `${version}-${range}`;
  const latest = useRef({ view, mode, narrow, range, focusCrane, focusBlock, focusReefer, blockVals, marks, gate, modalNow, dwell, progressRows, sel: focusCall?.id ?? null });
  useEffect(() => {
    latest.current = { view, mode, narrow, range, focusCrane, focusBlock, focusReefer, blockVals, marks, gate, modalNow, dwell, progressRows, sel: focusCall?.id ?? null };
  });

  // Charts off screen skip their updates, and catch up on the first tick back in view.
  const onScreen = useRef(new WeakMap<Element, boolean>());
  const observer = useRef<IntersectionObserver | null>(null);
  const watch = useCallback((el: Element | null) => {
    if (!el || typeof IntersectionObserver === "undefined") return el;
    observer.current ??= new IntersectionObserver((entries) => {
      for (const e of entries) onScreen.current.set(e.target, e.isIntersecting);
    }, { rootMargin: "120px 0px" });
    observer.current.observe(el);
    return el;
  }, []);
  useEffect(() => () => observer.current?.disconnect(), []);

  const drawnMarkers = useRef(new Map<string, string>());
  const onMapReady = useCallback((chart: MapInstance) => {
    const l = latest.current;
    slots.current.map = { chart, struct: l.mode, data: "", at: 0, busy: false, born: performance.now(), fed: 0, el: watch(boxOf(chart)) };
    drawnMarkers.current = new Map(l.marks.map((m) => [m.call.id, markerKey(vesselMarker(m, l.view, l.mode, m.call.id === l.sel))]));
  }, [watch]);

  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      const slot: Slot = { chart: chart as FusionChartInstance, struct: "", data: "", at: 0, busy: false, born: performance.now(), fed: built.current[name] ?? latest.current.view.t, el: watch(boxOf(chart)) };
      chart.addEventListener?.("renderComplete", () => {
        slot.busy = false;
      });
      chart.addEventListener?.("drawComplete", () => {
        slot.busy = false;
      });
      slots.current[name] = slot;
    },
    [watch],
  );

  // A theme or layout change remounts most charts. The yard heat map and the map stay mounted and are restyled.
  useEffect(() => {
    slots.current = { yard: slots.current.yard, map: slots.current.map };
  }, [version]);
  useEffect(() => {
    for (const k of ["crane", "wind", "reefer", "fleet"]) slots.current[k] = undefined;
  }, [streamVersion]);

  const fast = scenario.playing || (range === "replay" && !!replay?.on);

  useEffect(() => {
    const nowMs = performance.now();
    const alive = (name: string) => {
      const slot = slots.current[name];
      if (!slot || slot.chart.disposed || nowMs - slot.born < 400) return null;
      if (slot.el && onScreen.current.get(slot.el) === false) return null;
      return slot;
    };
    const sync = (name: string, struct: string, data: string, every: number, build: () => object) => {
      const slot = alive(name);
      if (!slot || (slot.busy && nowMs - slot.at < 4000)) return;
      if (slot.struct === struct && (slot.data === data || nowMs - slot.at < every)) return;
      slot.busy = true;
      slot.chart.setJSONData(build());
      slot.struct = struct;
      slot.data = data;
      slot.at = nowMs;
    };
    const spec = STREAM[range];

    // Streams: feed new buckets, or start again after a jump back in time.
    const stream = (name: string, struct: string, source: () => object, feed: (pts: number[]) => string) => {
      const slot = alive(name);
      if (!slot) return;
      if (slot.struct === "") slot.struct = struct;
      if (slot.struct !== struct || view.t < slot.fed || view.t - slot.fed > spec.window) {
        slot.chart.setJSONData(source());
        slot.struct = struct;
        slot.fed = view.t;
        return;
      }
      const pts = buckets(slot.fed, view.t, spec.res);
      if (!pts.length) return;
      slot.chart.feedData(feed(pts));
      slot.fed = pts[pts.length - 1];
    };
    stream("crane", String(focusCrane), () => craneStreamSource(view, focusCrane, spec, mode, narrow), (pts) => craneStreamFeed(view, focusCrane, spec, narrow, pts));
    stream("wind", "w", () => windSource(view, spec, mode, narrow), (pts) => windFeed(view, spec, narrow, pts));
    stream("reefer", "r", () => reeferStreamSource(view, spec, mode, narrow), (pts) => reeferFeed(view, spec, narrow, pts));
    stream("fleet", "f", () => fleetSource(view, spec, mode, narrow), (pts) => fleetFeed(view, spec, narrow, pts));

    // Bullets: restyle when a crane's state changes, otherwise just move the bar.
    view.cranes.forEach((q, i) => {
      const slot = alive(`b${i}`);
      if (!slot) return;
      const rate = craneRates[i];
      const lvl: Level = q.state === "paused" || q.state === "fault" ? "critical" : q.call && rate < 22 ? "watch" : "normal";
      const struct = `${lvl}|${!!q.call}`;
      if (slot.struct === "") slot.struct = struct;
      if (slot.struct !== struct) {
        if (slot.busy && nowMs - slot.at < 4000) return;
        slot.busy = true;
        slot.chart.setJSONData(bulletSource(rate, lvl, !!q.call, mode));
        slot.struct = struct;
        slot.data = rate.toFixed(1);
        slot.at = nowMs;
        return;
      }
      const v = rate.toFixed(1);
      if (v !== slot.data && !slot.busy) {
        // A bullet feed without the target clears the target marker, so it is sent every time.
        slot.chart.feedData(`${valueFeed(rate)}&target=${CRANE_TARGET}`);
        slot.data = v;
      }
    });

    // Thermometer for the selected reefer.
    const th = alive("thermo");
    if (th && focusReefer) {
      const struct = `${focusReefer.id}|${Math.abs(focusReefer.temp - focusReefer.setpoint) > REEFER_DEV}`;
      if (th.struct === "") th.struct = struct;
      if (th.struct !== struct && !(th.busy && nowMs - th.at < 4000)) {
        th.busy = true;
        th.chart.setJSONData(thermoSource(focusReefer.id, focusReefer.setpoint, focusReefer.temp, mode));
        th.struct = struct;
        th.data = focusReefer.temp.toFixed(1);
        th.at = nowMs;
      } else if (th.data !== focusReefer.temp.toFixed(1) && !th.busy) {
        th.chart.feedData(valueFeed(focusReefer.temp));
        th.data = focusReefer.temp.toFixed(1);
      }
    }

    const fiveMin = String(Math.floor(view.t / 5));
    sync("progress", `${version}|${progressRows.map((r) => r.call.id).join(",")}`, progressRows.map((r) => `${r.call.done}${r.level}${r.selected}`).join("|"), fast ? 900 : 1800, () => progressSource(progressRows, view, mode, narrow));
    sync("gateBox", `${version}|${gateSpan}`, fiveMin, 0, () => gateBoxSource(gate, mode, narrow));
    sync("gateAdh", `${version}|${gateSpan}`, fiveMin, 0, () => adherenceSource(gate, mode, narrow));
    sync("modal", version, String(Math.floor(view.t / 15)), 0, () => modalSource(modalNow.today, modalNow.week, mode, narrow ? 88 : 98));
    sync("dwell", version, dwell.map((d) => d.days).join(","), 0, () => dwellSource(dwell, mode, narrow));
    sync("yard", `${mode}|${narrow}|${focusBlock}`, blockVals.map((v) => Math.round(v)).join(","), fast ? 1200 : 2500, () => yardSource(blockVals, focusBlock, mode, narrow));

    // Map: restyle on a theme change, otherwise move and recolour the vessel markers every 5 minutes.
    const mapSlot = alive("map");
    const map = mapSlot?.chart as MapInstance | undefined;
    if (mapSlot && map && !(mapSlot.busy && nowMs - mapSlot.at < 4000)) {
      const selId = focusCall?.id ?? null;
      if (mapSlot.struct !== mode) {
        mapSlot.busy = true;
        map.setJSONData(mapSource(marks, view, mode, selId));
        mapSlot.struct = mode;
        mapSlot.data = marks.map((m) => m.call.id).join(",");
        mapSlot.at = nowMs;
        drawnMarkers.current = new Map(marks.map((m) => [m.call.id, markerKey(vesselMarker(m, view, mode, m.call.id === selId))]));
      } else if (map.addMarker && map.removeMarker && map.updateMarker) {
        const want = new Set(marks.map((m) => m.call.id));
        for (const id of [...drawnMarkers.current.keys()]) {
          if (want.has(id)) continue;
          map.removeMarker(id);
          drawnMarkers.current.delete(id);
        }
        for (const m of marks) {
          const item = vesselMarker(m, view, mode, m.call.id === selId);
          const k = markerKey(item);
          const had = drawnMarkers.current.get(m.call.id);
          if (had === k) continue;
          if (had !== undefined && had.split("|")[0] === k.split("|")[0]) map.updateMarker(item.id, { fillcolor: item.fillcolor, radius: item.radius, bordercolor: item.bordercolor, borderthickness: item.borderthickness, tooltext: item.tooltext });
          else {
            if (had !== undefined) map.removeMarker(item.id);
            map.addMarker(item);
          }
          drawnMarkers.current.set(m.call.id, k);
        }
      }
    }
  }, [view, mode, narrow, range, version, focusCrane, focusBlock, focusReefer, craneRates, progressRows, gate, gateSpan, modalNow, dwell, blockVals, marks, fast, focusCall]);

  /* ---------- Interactions ---------- */

  const pickCall = useCallback((id: string) => {
    setSel(id);
    setTest((t) => (t && t.id !== id ? null : t));
  }, []);

  const progressEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
        const row = typeof i === "number" ? latest.current.progressRows[i] : undefined;
        if (row) pickCall(row.call.id);
      },
    }),
    [pickCall],
  );

  const yardEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { rowId?: string; columnId?: string; rowid?: string; columnid?: string } | undefined;
        const row = Number(String(a?.rowId ?? a?.rowid ?? "").replace(/\D/g, ""));
        const col = Number(String(a?.columnId ?? a?.columnid ?? "").replace(/\D/g, ""));
        if (Number.isFinite(row) && Number.isFinite(col)) setBlock(row * YARD_COLS + col);
      },
    }),
    [],
  );

  const mapEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      markerClick: (_e, args) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
        if (/^c\d+$/.test(id)) pickCall(id);
      },
    }),
    [pickCall],
  );

  // Berth plan: click a vessel to open it, drag it to test a re-berth.
  const hover = useRef<string | null>(null);
  const dragEnd = useRef(0);
  const ganttBox = useRef<HTMLDivElement | null>(null);
  const taskMeta = useRef(new Map<string, { from: number; to: number; row: number }>());
  const ganttEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotRollOver: (_e, args) => {
        const id = String((args as { taskId?: string; id?: string } | undefined)?.taskId ?? (args as { id?: string } | undefined)?.id ?? "").toLowerCase();
        hover.current = /^[vp]\d+r\d+$/.test(id) ? id : null;
      },
      dataplotRollOut: () => {
        if (!drag.current) hover.current = null;
      },
      dataplotClick: (_e, args) => {
        if (performance.now() - dragEnd.current < 400) return;
        const id = String((args as { taskId?: string; id?: string } | undefined)?.taskId ?? (args as { id?: string } | undefined)?.id ?? "").toLowerCase();
        const m = /^[vpqx](\d+)r\d+$/.exec(id);
        if (m && id[0] !== "x") pickCall(`c${m[1]}`);
      },
    }),
    [pickCall],
  );

  const drag = useRef<{ id: string; task: string; x: number; y: number; on: boolean; geo: { pxPerMin: number; x0: number; top0: number; pitch: number; from: number } | null; shift: number; sec: number } | null>(null);

  /** Reads the drawn chart's scales: time from the day headers, quay rows from the row labels. */
  const geometry = (box: HTMLDivElement, task: string) => {
    const meta = taskMeta.current.get(task);
    if (!meta) return null;
    const b = box.getBoundingClientRect();
    const w = latestWin.current;
    const days = dayCells(w, latest.current.narrow).filter((c) => c.label);
    const texts = [...box.querySelectorAll("text")];
    const marks: { x: number; t: number }[] = [];
    for (const d of days) {
      const node = texts.find((n) => n.textContent?.trim() === d.label);
      if (!node) continue;
      const r = node.getBoundingClientRect();
      marks.push({ x: r.left + r.width / 2 - b.left, t: (d.start + d.end) / 2 });
    }
    if (marks.length < 2) return null;
    const first = marks[0];
    const last = marks[marks.length - 1];
    const pxPerMin = (last.x - first.x) / Math.max(1, last.t - first.t);
    if (!(pxPerMin > 0)) return null;
    const x0 = first.x - (first.t - w.from) * pxPerMin;
    // Quay rows from their labels in the process column.
    const centers: number[] = [];
    for (let row = 0; row < SECTIONS; row++) {
      const want = latest.current.narrow ? String(row * 100) : `${row * 100}–${(row + 1) * 100}`;
      for (const node of texts) {
        if (node.textContent?.trim() !== want) continue;
        const nr = node.getBoundingClientRect();
        if (nr.left - b.left > b.width * 0.2) continue;
        centers[row] = nr.top + nr.height / 2 - b.top;
        break;
      }
    }
    const known = centers.map((c, i) => ({ c, i })).filter((x) => x.c !== undefined);
    if (known.length < 2) return null;
    const a = known[0];
    const z = known[known.length - 1];
    const pitch = (z.c - a.c) / (z.i - a.i);
    const top0 = a.c - pitch / 2 - a.i * pitch;
    return { pxPerMin, x0, top0, pitch, from: w.from };
  };

  const latestWin = useRef(win);
  useEffect(() => {
    latestWin.current = win;
  });

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType === "touch" || !hover.current || range === "replay") return;
    const n = Number(/^[vp](\d+)r/.exec(hover.current)?.[1]);
    const call = view.calls.find((c) => c.n === n);
    if (!call || !canMove(call)) return;
    const task = hover.current;
    const geo = geometry(e.currentTarget, task);
    drag.current = { id: call.id, task, x: e.clientX, y: e.clientY, on: false, geo, shift: test?.id === call.id ? test.shift : 0, sec: test?.id === call.id ? test.sec : call.sec };
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !d.geo) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const call = view.calls.find((c) => c.id === d.id);
    if (!call) return;
    const g = d.geo;
    const stepMin = narrow ? 30 : 60;
    const shift = d.shift + Math.round((e.clientX - d.x) / g.pxPerMin / stepMin) * stepMin;
    const sec = Math.max(0, Math.min(SECTIONS - call.len, d.sec + Math.round((e.clientY - d.y) / g.pitch)));
    const res = testReberth(view, { id: d.id, sec, shift });
    if (!res) return;
    const box = e.currentTarget.getBoundingClientRect();
    const left = Math.max(0, g.x0 + (res.from - g.from) * g.pxPerMin);
    const right = Math.min(box.width, g.x0 + (res.to - g.from) * g.pxPerMin);
    setDragUi({
      left,
      width: Math.max(8, right - left),
      top: g.top0 + res.sec * g.pitch,
      height: res.len * g.pitch,
      label: `${call.vessel} to ${quayText(res.sec, res.len)}, ${when(res.from, view.t)}. ${res.blocked ? "Not possible" : res.ok ? "Clear" : `Clashes with ${res.clashes[0].vessel}`}`,
      ok: res.ok && !res.blocked,
      labelLeft: Math.max(0, Math.min(left, box.width - 380)),
    });
    drag.current = { ...d, on: true };
    pendingTest.current = { id: d.id, sec, shift };
  };

  const pendingTest = useRef<Reberth | null>(null);
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.on) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDragUi(null);
    dragEnd.current = performance.now();
    if (pendingTest.current) {
      setSel(d.id);
      setTest(pendingTest.current);
      pendingTest.current = null;
    }
  };
  const onCancel = () => {
    drag.current = null;
    pendingTest.current = null;
    setDragUi(null);
  };

  const shiftTest = (dt: number, dsec: number) => {
    if (!focusCall || !canMove(focusCall)) return;
    setTest((t) => {
      const base = t && t.id === focusCall.id ? t : { id: focusCall.id, sec: focusCall.sec, shift: 0 };
      return { id: focusCall.id, shift: base.shift + dt, sec: Math.max(0, Math.min(SECTIONS - focusCall.len, base.sec + dsec)) };
    });
    setSel(focusCall.id);
  };
  const applyTest = () => {
    if (!test || range === "replay") return;
    const t = test;
    setSim((s) => applyReberth(s, t));
    setTest(null);
  };

  const onAlert = (id: string) => {
    const a = alertList.find((x) => x.id === id);
    const ref: Ref | undefined = a?.ref;
    if (!ref) return;
    if (ref.kind === "call") pickCall(ref.id);
    else if (ref.kind === "crane") setCrane(ref.i);
    else if (ref.kind === "block") setBlock(ref.i);
    else if (ref.kind === "reefer") {
      setReefer(ref.id);
      setBlock(4 * YARD_COLS + Math.max(0, Number(ref.id.slice(1, 3)) - 1));
    }
  };

  /* ---------- Time range, replay and scenario ---------- */

  useTick(
    () => {
      setReplay((r) => {
        if (!r || !r.on) return r;
        const end = sim.t;
        const next = r.t + 5;
        return next >= end ? { ...r, t: end, on: false } : { ...r, t: next };
      });
    },
    250,
    range === "replay" && !!replay?.on,
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") {
      if (scenario.playing) {
        scenario.stop();
        setSim((s) => stopScenario(s));
      }
      const from = sim.scenario ? sim.scenario.start - 15 : sim.t - 6 * 60;
      const list = snaps.current.slice();
      const first = pickSnap(list, Math.max(list[0]?.t ?? sim.t, from));
      setReplay({ t: first?.t ?? sim.t, on: true, snaps: list });
      setTest(null);
    } else {
      setReplay(null);
    }
    setRange(r);
  };

  // Another real quarter: start the terminal again at that quarter's volume and date.
  const pickQuarter = (id: string) => {
    if (id === sim.quarter) return;
    if (scenario.playing) scenario.stop();
    const b = bootWithHistory(T_LIVE, false, id);
    snaps.current = b.snaps;
    setSim(b.sim);
    setRange("live");
    setReplay(null);
    setSel(null);
    setTest(null);
    setCrane(null);
    setBlock(null);
    setReefer(null);
  };
  const pickQuarterRef = useRef(pickQuarter);
  useEffect(() => {
    pickQuarterRef.current = pickQuarter;
  });
  const portEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
        const q = typeof i === "number" ? PORT_QUARTERS[i] : undefined;
        if (q) pickQuarterRef.current(q.id);
      },
    }),
    [],
  );

  const play = () => {
    const now = Math.round(sim.t / 5) * 5;
    const b = bootWithHistory(now, true, sim.quarter);
    snaps.current = b.snaps;
    setSim(b.sim);
    setRange("live");
    setReplay(null);
    setSel(null);
    setTest(null);
    setCrane(null);
    setBlock(null);
    setReefer(null);
    scenario.play();
  };
  const stopPlay = () => {
    scenario.stop();
    setSim((s) => stopScenario(s));
  };

  /* ---------- Numbers ---------- */

  const t = view.t;
  const sparkFrom = range === "24h" ? t - DAY : t - 60;
  const every = range === "24h" ? 30 : 2;
  const craneSpark = useMemo(() => {
    const per = Array.from({ length: 8 }, (_, k) => rolling(view, `m${k}` as SeriesKey, 60, sparkFrom, t, every));
    return per[0].map((_, j) => per.reduce((a, p) => a + (p[j] ?? 0), 0));
  }, [view, sparkFrom, t, every]);
  const sp = (k: SeriesKey, mean = false) => sampled(view, k, sparkFrom, t, every, mean);

  const ago = (k: SeriesKey) => valueAt(view, k, t - 60);
  let craneBefore = 0;
  for (let k = 0; k < 8; k++) craneBefore += sumOver(view, `m${k}` as SeriesKey, 60, t - 60);
  const utilBefore = ago("util");
  const pmhBefore = ago("pmh");
  const pluggedBefore = ago("plugged");
  const reeferAlarms = met.reeferDev + met.reeferPower;

  const utilStatus = yardLevel(met.util);
  const truckStatus: Level = met.truckMedian > TRUCK_CRITICAL ? "critical" : met.truckMedian > TRUCK_WATCH ? "watch" : "normal";
  const craneStatus: Level = met.paused ? "critical" : met.craneHour < 150 ? "watch" : "normal";
  const reeferStatus: Level = met.reeferDev > 0 || met.reeferPower > 0 ? "watch" : "normal";
  const misses = view.calls.filter((c) => c.state !== "departed" && estDep(view, c) - c.planDep > DEP_TOLERANCE);
  const pmhStatus: Level = misses.some((c) => c.state === "alongside") ? "watch" : "normal";

  const ruleAlerts = alertList.filter((a) => a.rule);
  const worst = worstLevel(ruleAlerts);
  const headline: { status: Level; title: string; detail: string } = met.paused
    ? { status: "critical", title: "All cranes paused for wind", detail: `Gust ${Math.round(met.gust)} km/h over the ${WIND_LIMIT} km/h limit, restart after 6 calm min` }
    : clashList.length
      ? (() => {
          const x = clashList[0];
          return { status: "critical" as Level, title: `Berth clash at ${quayText(x.sec, x.len)}`, detail: `${x.a.vessel} and ${x.b.vessel} overlap for ${span(x.to - x.from)} from ${when(x.from, t)}` };
        })()
      : worst === "critical" && ruleAlerts[0]
        ? { status: ruleAlerts[0].level, title: ruleAlerts[0].title, detail: ruleAlerts[0].detail }
        : worst === "watch"
          ? { status: "watch", title: `Terminal running, ${ruleAlerts.length} ${ruleAlerts.length === 1 ? "item" : "items"} on watch`, detail: ruleAlerts[0].title }
        : { status: "normal", title: "Terminal running normally", detail: `${met.berthed} vessels alongside, ${met.inbound24} due in the next 24 h` };
  const speed =
    range === "replay" ? "is replaying recorded history" : scenario.playing ? `runs the scenario at ${scenarioPace(scenario.elapsed)} min a second` : "runs 1 min a second";
  const quarter = quarterOf(sim.quarter);
  const yearAgo = PORT_QUARTERS.find((q) => q.id === `${Number(quarter.id.slice(0, 4)) - 1}${quarter.id.slice(4)}`);
  const portChange = yearAgo ? (quarter.port / yearAgo.port - 1) * 100 : null;

  const rail: RailAlert[] = alertList.map((a) => ({ id: a.id, status: toStatus(a.level), time: when(a.t, t), title: a.title, detail: a.detail }));

  const focusCranes = focusCall ? cranesOf(view, focusCall).map((i) => ({ i, q: view.cranes[i] })) : [];
  const focusStatus = focusCall ? statuses.get(focusCall.id) : undefined;
  const mapWin = narrow ? NARROW_WINDOW : WIDE_WINDOW;
  const ganttHeight = GANTT_HEAD + SECTIONS * ganttRowPx(narrow) + GANTT_FOOT;
  const testKey = testResult ? `${test?.id}|${test?.sec}|${test?.shift}` : "";
  const ganttFrame = `${version}|${Math.floor(t / 30)}|${view.rev}|${focusCall?.id}|${testKey}|${win.from}|${clashList.length}|${range === "replay"}`;
  const avgRate = craneRates.filter((_, i) => view.cranes[i].call).reduce((a, v, _, arr) => a + v / arr.length, 0);
  const windStatus: Level = met.paused ? "critical" : met.gust > WIND_CAUTION ? "watch" : "normal";
  const inbound = marks.slice(0, narrow ? 4 : 6);
  const modalTotal = (v: number[]) => v.reduce((a, x) => a + x, 0) || 1;
  const gateNow = gate[gate.length - 1];
  const lastFull = gate.filter((h) => !h.partial).slice(-1)[0];

  const buildGantt = (width: number) => {
    const s = latest.current.view;
    const meta = new Map<string, { from: number; to: number; row: number }>();
    for (const c of s.calls) {
      const a = Math.max(c.berth, win.from);
      const b = Math.min(estDep(s, c), win.to);
      if (b - a >= 5) for (let row = c.sec; row < c.sec + c.len; row++) meta.set(`v${c.n}r${row}`, { from: a, to: b, row });
      const pa = Math.max(c.planBerth, win.from);
      const pb = Math.min(c.planDep, win.to);
      if (pb - pa >= 5) meta.set(`p${c.n}r${c.sec}`, { from: pa, to: pb, row: c.sec });
    }
    taskMeta.current = meta;
    return ganttSource({ s, win, mode, narrow, width, selected: focusCall?.id ?? null, levels, clashList, test: testResult, testCall: testResult ? (s.calls.find((c) => c.id === test?.id) ?? null) : null });
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar label="Terminal status" status={toStatus(headline.status)} title={headline.title} detail={headline.detail} meta={`${dateLabel(t)} ${clock(t)}`}>
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_SECONDS} onPlay={play} onStop={stopPlay} label="Play late arrival" />
      </StatusBar>
      {range === "replay" && replay && (
        <section aria-label="Replay" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <PlayPause running={replay.on} onToggle={() => setReplay((r) => (r ? { ...r, on: !r.on } : r))} />
          <label htmlFor="port-replay" className="sr-only">
            Replay position
          </label>
          <input
            id="port-replay"
            type="range"
            min={replay.snaps[0]?.t ?? sim.t}
            max={sim.t}
            step={5}
            value={replay.t}
            onChange={(e) => setReplay((r) => (r ? { ...r, t: Number(e.target.value), on: false } : r))}
            className="h-2 w-full min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
            aria-valuetext={`${dateLabel(replay.t)} ${clock(replay.t)}`}
          />
          <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
            {when(view.t, sim.t)} of {clock(sim.t)}
          </span>
        </section>
      )}

      <KpiGrid count={5} oneRow>
        <KpiTile label="Vessels at berth" value={String(met.berthed)} unit="of 3 berths" delta={{ text: `${met.inbound24} due in 24 h`, direction: "flat" }} spark={sp("berthed")} />
        <KpiTile
          label="Port moves/h"
          value={met.pmh.toFixed(0)}
          unit="per call"
          delta={pmhBefore !== null ? { text: `${signed(met.pmh - pmhBefore, 1)} in 1 h`, direction: dir(met.pmh - pmhBefore), good: met.pmh >= pmhBefore } : undefined}
          spark={sp("pmh")}
          status={toStatus(pmhStatus)}
        />
        <KpiTile
          label="Crane moves, 1 h"
          value={fmtInt(met.craneHour)}
          unit="moves"
          delta={{ text: `${signed(met.craneHour - craneBefore)} in 1 h`, direction: dir(met.craneHour - craneBefore, 0.5), good: met.craneHour >= craneBefore }}
          spark={craneSpark}
          status={toStatus(craneStatus)}
        />
        <KpiTile
          label="Yard utilization"
          value={met.util.toFixed(1)}
          unit="%"
          delta={utilBefore !== null ? { text: `${signed(met.util - utilBefore, 1)} pts in 1 h`, direction: dir(met.util - utilBefore), good: met.util <= utilBefore } : undefined}
          spark={sp("util")}
          status={toStatus(utilStatus)}
        />
        <KpiTile
          label="Reefers"
          value={fmtInt(met.plugged)}
          unit={`/ ${fmtInt(REEFER_PLUGS)}`}
          delta={pluggedBefore !== null ? { text: `${signed(met.plugged - pluggedBefore)} in 1 h`, direction: dir(met.plugged - pluggedBefore, 0.5) } : undefined}
          spark={sp("plugged")}
          status={toStatus(reeferStatus)}
          note={`${reeferAlarms} in alarm`}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-12"
          title="Berth plan"
          subtitle={`Simulated at Rotterdam's real ${quarter.label} volume, ${days} days`}
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {clashList.length > 0 && <StatusBadge status="critical" label={`${clashList.length} ${clashList.length === 1 ? "clash" : "clashes"}`} />}
              <label htmlFor="port-vessel" className="sr-only">
                Vessel
              </label>
              <select id="port-vessel" className={cn(CONTROL, "min-w-0 max-w-full")} value={focusCall?.id ?? ""} onChange={(e) => pickCall(e.target.value)}>
                {view.calls
                  .filter((c) => estDep(view, c) > win.from && c.berth < win.to)
                  .sort((a, b) => a.berth - b.berth)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.vessel}, {when(c.berth, t)}
                    </option>
                  ))}
              </select>
            </div>
          }
        >
          <div className="relative select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} style={{ touchAction: "pan-y" }}>
            <GanttFrame
              packs={GANTT}
              label={`Berth plan Gantt chart of the 1,000 m quay in 100 m rows from ${when(win.from, t)} to ${when(win.to, t)}. Each vessel is a block across the quay rows it takes, with its plan window as a line on top. Clashes are red blocks marked Clash`}
              height={ganttHeight}
              frame={ganttFrame}
              build={buildGantt}
              events={ganttEvents}
              boxRef={ganttBox}
              onWidth={setGanttW}
            />
            {dragUi && (
              <>
                <div
                  className={cn("pointer-events-none absolute rounded-md border-2 border-dashed", dragUi.ok ? "border-brand bg-brand/15" : "border-[#e5384c] bg-[#e5384c]/15 dark:border-[#ff5d6c]")}
                  style={{ left: dragUi.left, top: dragUi.top, width: dragUi.width, height: dragUi.height }}
                  aria-hidden="true"
                />
                <div className="pointer-events-none absolute rounded-md bg-surface px-2 py-1 text-xs font-medium text-ink shadow" style={{ left: dragUi.labelLeft, top: Math.max(0, dragUi.top - 28) }} aria-hidden="true">
                  {dragUi.label}
                </div>
              </>
            )}
          </div>
          <KeyList label="Berth plan key" className="mt-1">
            <Key color={GANTT_COLORS.alongside(mode)} label="Alongside" />
            <Key color={GANTT_COLORS.inbound(mode)} label="Due" alpha={GANTT_ALPHA.inbound / 100} />
            <Key color={GANTT_COLORS.departed(mode)} label="Sailed" alpha={0.45} />
            <Key color={GANTT_COLORS.plan(mode)} label="Plan window" kind="line" />
            <Key color={levelHex("critical", mode)} label="Clash" />
            <Key color={GANTT_COLORS.test(mode)} label="Re-berth test" alpha={0.6} />
            <Key color={SERIES.violet[mode]} label="Now" kind="line" />
          </KeyList>
          <KeyList label="Milestone key" className="mt-1">
            <Key color={levelHex("watch", mode)} label="ETA, shown when late" kind="tri" />
            <Key color={SERIES.ink[mode]} label="All fast" kind="dot" />
            <Key color={SERIES.ink[mode]} label="Sails" kind="star" />
            <li className="text-dim">Open a vessel to see all three</li>
          </KeyList>

          {focusCall && (
            <div className="mt-4 grid gap-x-6 gap-y-5 border-t border-line pt-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-semibold text-ink">{focusCall.vessel}</p>
                  {focusStatus && <StatusBadge status={toStatus(focusStatus.level)} label={focusStatus.word} />}
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {LINES[focusCall.line].name}, {fmtInt(focusCall.teu)} TEU, {focusCall.loa} m
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                  <Reading label="Quay" value={quayText(focusCall.sec, focusCall.len)} />
                  <Reading label="Moves" value={`${fmtInt(focusCall.done)} / ${fmtInt(focusCall.moves)}`} />
                  <Reading label="ETA" value={when(focusCall.eta, t)} status={focusCall.state === "inbound" || focusCall.state === "anchor" ? etaLevel(focusCall.eta - focusCall.planEta) : null} note={`Plan ${when(focusCall.planEta, t)}, ${deviation(focusCall.eta - focusCall.planEta)}`} />
                  <Reading label={focusCall.state === "inbound" || focusCall.state === "anchor" ? "Berths" : "All fast"} value={when(focusCall.berth, t)} note={`Plan ${when(focusCall.planBerth, t)}`} />
                  <Reading
                    label={focusCall.state === "departed" ? "Sailed" : "Sails"}
                    value={when(estDep(view, focusCall), t)}
                    status={estDep(view, focusCall) - focusCall.planDep > DEP_TOLERANCE && focusCall.state !== "departed" ? "critical" : null}
                    note={`Plan ${when(focusCall.planDep, t)}${estDep(view, focusCall) - focusCall.planDep > 15 ? `, ${span(estDep(view, focusCall) - focusCall.planDep)} late` : ""}`}
                  />
                  <Reading label="Cranes" value={String(focusCranes.length || focusCall.planCranes)} unit={focusCranes.length ? "working" : "planned"} />
                </dl>
              </div>
              <div className="min-w-0">
                <p className={cn(LABEL, "mb-2")}>Crane split</p>
                <CraneSplit call={focusCall} cranes={focusCranes} rates={craneRates} />
              </div>
              <div className="min-w-0 lg:col-span-2">
                <p className={cn(LABEL, "mb-2")}>Bay plan progress</p>
                <BayPlan call={focusCall} cranes={focusCranes} mode={mode} />
              </div>
              <div className="lg:col-span-2">
                <ReberthBar s={view} call={focusCall} test={testResult} onShift={shiftTest} onApply={applyTest} onClear={() => setTest(null)} disabled={range === "replay"} />
              </div>
            </div>
          )}
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-12"
          title="Port of Rotterdam"
          subtitle={`Real volumes, ${quarter.label} replayed`}
          value={(quarter.port / 1000).toFixed(2)}
          unit="M TEU"
          aside={
            <div className="flex items-center gap-2">
              <label htmlFor="port-quarter" className="text-xs text-muted">
                Quarter
              </label>
              <select id="port-quarter" className={CONTROL} value={sim.quarter} onChange={(e) => pickQuarter(e.target.value)}>
                {PORT_QUARTERS.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          }
        >
          <LiveChart
            packs={CHARTS}
            type="mscombi2d"
            label={`Columns of containers handled by the port of Rotterdam each quarter from ${PORT_QUARTERS[0].label} to ${PORT_QUARTERS[PORT_QUARTERS.length - 1].label}, in TEU, with Eurostat's count as a line. ${quarter.label} is replayed`}
            className="h-[240px] w-full"
            version={`${version}|${sim.quarter}`}
            build={() => portSource(PORT_QUARTERS, sim.quarter, mode, narrow)}
            events={portEvents}
            interactive
          />
          <KeyList label="Port chart key">
            {Object.entries(YEAR_COLORS).map(([year, c]) => (
              <Key key={year} color={c[mode]} label={`Port count, ${year}`} />
            ))}
            <Key color={EUROSTAT_COLOR[mode]} label="Eurostat count" kind="line" />
          </KeyList>
          <p className="mt-2 text-xs text-muted">
            {quarter.label} handled {(quarter.port / 1000).toFixed(2)} million TEU
            {portChange !== null && `, ${portChange >= 0 ? "up" : "down"} ${Math.abs(portChange).toFixed(1)}% on ${yearAgo?.label}`}. Eurostat counts 2% to 4% fewer on its own definition.
          </p>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Alerts" subtitle="Simulated, rules first" bodyClassName="min-h-[320px]">
          <div className="relative flex max-h-[560px] min-h-[320px] flex-1 flex-col xl:max-h-none">
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-1 xl:absolute xl:inset-0">
              <AlertRail alerts={rail} onSelect={onAlert} empty="No alerts, the terminal is running normally" />
            </div>
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Crane productivity"
          subtitle="Simulated gross moves an hour, last 60 min"
          value={avgRate.toFixed(1)}
          unit="avg / h"
          tone={met.paused ? "bad" : null}
        >
          <ul className="grid gap-x-5 gap-y-1 sm:grid-cols-2" aria-label="Cranes">
            {view.cranes.map((q, i) => {
              const rate = craneRates[i];
              const c = q.call ? view.calls.find((x) => x.id === q.call) : null;
              const lvl: Level = q.state === "paused" || q.state === "fault" ? "critical" : q.call && rate < 22 ? "watch" : "normal";
              const word = q.state === "working" ? (rate < 22 ? "Slow" : "Working") : q.state === "paused" ? "Paused" : q.state === "moving" ? "Moving" : q.state === "fault" ? "Fault" : "Idle";
              return (
                <li key={q.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setCrane(i)}
                    aria-pressed={focusCrane === i}
                    className={cn("flex min-h-8 w-full items-center gap-2 rounded-md px-1.5 py-0.5 text-left text-xs transition", focusCrane === i ? "bg-brand/10 ring-1 ring-brand/50" : "hover:bg-surface2")}
                  >
                    <span className="font-mono font-semibold text-ink">{q.id}</span>
                    <span className={cn("inline-flex items-center gap-1", lvl === "normal" ? "text-dim" : statusText(toStatus(lvl)))}>
                      {lvl !== "normal" && <StatusIcon status={toStatus(lvl)} className="size-3" />}
                      {word}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-dim">{c ? c.vessel : "No vessel"}</span>
                    <span className="font-mono tabular-nums text-ink">{rate.toFixed(0)}</span>
                  </button>
                  <LiveChart
                    packs={WIDGETS}
                    type="hbullet"
                    label={`${q.id} ${rate.toFixed(0)} gross moves an hour against a target of ${CRANE_TARGET}`}
                    className="h-[56px] w-full"
                    version={version}
                    build={() => bulletSource(rate, lvl, !!q.call, mode)}
                    onReady={keep(`b${i}`)}
                  />
                </li>
              );
            })}
          </ul>
          <div className="mt-3 border-t border-line pt-3">
            <p className={LABEL}>
              QC{String(focusCrane + 1).padStart(2, "0")} over time, moves an hour on a rolling {range === "24h" ? "60" : "15"} min
            </p>
            <LiveChart
              packs={WIDGETS}
              type="realtimeline"
              label={`Live line chart of crane QC${String(focusCrane + 1).padStart(2, "0")} gross moves an hour against the crane average and the target of ${CRANE_TARGET}`}
              className="mt-1 h-[218px] w-full"
              version={streamVersion}
              build={() => {
                built.current.crane = view.t;
                return craneStreamSource(view, focusCrane, STREAM[range], mode, narrow);
              }}
              onReady={keep("crane")}
            />
            <KeyList>
              <Key color={SERIES.violet[mode]} label={`QC${String(focusCrane + 1).padStart(2, "0")}`} kind="line" />
              <Key color={SERIES.muted[mode]} label="Crane average" kind="line" dashed />
              <Key color={levelHex("normal", mode)} label={`Target ${CRANE_TARGET}`} kind="line" dashed />
            </KeyList>
          </div>
        </Panel>

        <Panel className="xl:col-span-6" title="Crane wind" subtitle="Simulated peak gust at crane height, each minute" value={String(Math.round(met.gust))} unit="km/h" tone={windStatus === "critical" ? "bad" : windStatus === "watch" ? "warn" : null}>
          <LiveChart
            packs={WIDGETS}
            type="realtimeline"
            label={`Live line chart of peak gust and mean wind at crane height, with the caution zone from ${WIND_CAUTION} km/h and the crane stop limit at ${WIND_LIMIT} km/h`}
            className="h-[278px] w-full"
            version={streamVersion}
            build={() => {
              built.current.wind = view.t;
              return windSource(view, STREAM[range], mode, narrow);
            }}
            onReady={keep("wind")}
          />
          <KeyList>
            <Key color={SERIES.blue[mode]} label="Peak gust" kind="line" />
            <Key color={SERIES.muted[mode]} label="Mean wind" kind="line" />
            <Key color={levelHex("watch", mode)} label="Caution zone" alpha={0.5} />
            <Key color={levelHex("critical", mode)} label="Stop limit" kind="line" dashed />
          </KeyList>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Cranes" value={met.paused ? "Paused" : "Working"} status={met.paused ? "critical" : null} />
            <Reading label="Mean" value={String(Math.round(met.mean))} unit="km/h" />
            <Reading label="Limit" value={String(WIND_LIMIT)} unit="km/h" />
          </dl>
        </Panel>

        <Panel className="xl:col-span-6" title="Vessel progress" subtitle="Simulated moves done and left, every minute">
          <LiveChart
            packs={CHARTS}
            type="stackedbar2d"
            interactive
            label="Stacked bar chart of moves done and moves left for each vessel alongside and the next to berth. Click a bar to open the vessel"
            className="h-[238px] w-full"
            version={version}
            build={() => progressSource(latest.current.progressRows, latest.current.view, mode, narrow)}
            onReady={keep("progress")}
            events={progressEvents}
          />
          <ul className="mt-2 space-y-1.5" aria-label="Projected completion">
            {progressRows.map((r) => (
              <li key={r.call.id}>
                <button type="button" onClick={() => pickCall(r.call.id)} aria-pressed={r.selected} className={cn("flex min-h-8 w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md border px-1.5 py-1 text-left text-xs transition", r.selected ? "border-brand/60" : "border-transparent hover:border-line")}>
                  <span className="font-medium text-ink">{r.call.vessel}</span>
                  <StatusBadge status={toStatus(r.level)} label={r.word} />
                  <span className="ml-auto text-dim">
                    {r.call.state === "inbound" || r.call.state === "anchor" ? `Berths ${when(r.call.berth, t)}` : `Done ${when(r.dep - 60, t)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-12" title="Yard occupancy" subtitle="Simulated utilization per block, every minute">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <LiveChart
                packs={POWER}
                type="heatmap"
                interactive
                label={`Heat map of 60 yard blocks by row and number, coloured by how full they are. Overall ${met.util.toFixed(1)} percent. Click a block for its stacks`}
                className="h-[320px] w-full"
                version="yard"
                build={() => yardSource(latest.current.blockVals, latest.current.focusBlock, latest.current.mode, latest.current.narrow)}
                onReady={keep("yard")}
                events={yardEvents}
              />
              <KeyList label="Yard colours">
                {YARD_BANDS.map((b, i) => (
                  <Key key={b.label} color={yardColor(i, mode)} label={b.label} />
                ))}
              </KeyList>
              <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
                <Reading label="Yard" value={met.util.toFixed(1)} unit="%" status={utilStatus} />
                <Reading label="Over 85%" value={String(blockVals.filter((v) => v > YARD_WATCH).length)} unit="blocks" />
                <Reading label="Over 92%" value={String(blockVals.filter((v) => v > YARD_CRITICAL).length)} unit="blocks" status={blockVals.some((v) => v > YARD_CRITICAL) ? "critical" : null} />
              </dl>
            </div>
            <div className="min-w-0 rounded-xl border border-line bg-surface2/30 p-3">
              <BlockDetail index={focusBlock} util={blockVals[focusBlock]} grid={stacks(focusBlock, blockVals[focusBlock])} reefers={blockReefers(view, focusBlock)} onReefer={setReefer} selectedReefer={focusReeferId} />
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-6" title="Approaching vessels" subtitle="Simulated, next 3 days, positions every 5 min" aside={<p className="text-xs text-dim">Shape and colour show ETA against plan</p>}>
          <CropMap
            win={mapWin}
            label={`Map of the sea approaches to the terminal with ${marks.length} inbound vessels, marked by how late they are against plan. Click a vessel to open it in the berth plan`}
            build={() => mapSource(latest.current.marks, latest.current.view, latest.current.mode, latest.current.sel)}
            onReady={onMapReady}
            events={mapEvents}
            overlay={<Lanes marks={marks} mode={mode} selected={focusCall?.id ?? null} />}
            labels={(scale) => <MapLabels scale={scale} marks={marks} selected={focusCall?.id ?? null} />}
          />
          <KeyList label="Map key">
            <li className="inline-flex items-center gap-1.5">
              <StatusIcon status="normal" className="size-3" /> Within 1 h
            </li>
            <li className="inline-flex items-center gap-1.5">
              <StatusIcon status="watch" className="size-3" /> 1 to 4 h late
            </li>
            <li className="inline-flex items-center gap-1.5">
              <StatusIcon status="critical" className="size-3" /> Over {ETA_CRITICAL / 60} h late
            </li>
            <Key color={SERIES.violet[mode]} label="Terminal" kind="diamond" />
          </KeyList>
          <ul className="mt-3 divide-y divide-line border-t border-line" aria-label="Inbound vessels">
            {inbound.map((m) => (
              <li key={m.call.id}>
                <button type="button" onClick={() => pickCall(m.call.id)} aria-pressed={focusCall?.id === m.call.id} className={cn("flex min-h-8 w-full items-center gap-2 border-l-2 px-1.5 py-1.5 text-left text-xs transition", focusCall?.id === m.call.id ? "border-brand" : "border-transparent hover:bg-surface2")}>
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{m.call.vessel}</span>
                  <span className="hidden text-dim sm:inline">{m.call.state === "anchor" ? "At anchor" : `ETA ${when(m.call.eta, t)}`}</span>
                  <StatusBadge status={toStatus(m.level)} label={deviation(m.dev)} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-6" title="Reefer monitoring" subtitle="Simulated set-point deviations and power alarms" value={String(reeferAlarms)} unit="in alarm" tone={reeferAlarms ? "warn" : null}>
          <LiveChart
            packs={WIDGETS}
            type="realtimeline"
            label={`Live line chart of reefers more than ${REEFER_DEV} degrees off their set-point and reefers without power`}
            className="h-[210px] w-full"
            version={streamVersion}
            build={() => {
              built.current.reefer = view.t;
              return reeferStreamSource(view, STREAM[range], mode, narrow);
            }}
            onReady={keep("reefer")}
          />
          <KeyList>
            <Key color={SERIES.amber[mode]} label={`Over ${REEFER_DEV} °C off`} kind="line" />
            <Key color={SERIES.pink[mode]} label="No power" kind="line" dashed />
          </KeyList>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_8.5rem] gap-4 border-t border-line pt-3">
            <div className="min-w-0">
              <p className={cn(LABEL, "mb-1.5")}>Reefers with an issue</p>
              {issues.length ? (
                <ul className="space-y-1" aria-label="Reefers with an issue">
                  {issues.slice(0, 6).map((x) => {
                    const lvl: Level = x.dev > REEFER_DEV ? "watch" : "normal";
                    return (
                      <li key={x.id}>
                        <button type="button" onClick={() => setReefer(x.id)} aria-pressed={focusReeferId === x.id} className={cn("flex min-h-8 w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs transition", focusReeferId === x.id ? "border-brand/60 bg-brand/5" : "border-line hover:border-line-strong")}>
                          <span className="font-mono text-ink">{x.id}</span>
                          <span className="hidden text-dim sm:inline">{x.kind === "power" ? "No power" : `Set ${fmtTemp(x.setpoint)}`}</span>
                          <span className={cn("ml-auto inline-flex items-center gap-1 tabular-nums", lvl === "watch" ? statusText("watch") : "text-muted")}>
                            {lvl === "watch" && <StatusIcon status="watch" className="size-3" />}+{x.dev.toFixed(1)} °C
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-xs text-muted">
                  <StatusIcon status="normal" /> Every reefer within {REEFER_DEV} °C
                </p>
              )}
            </div>
            <div className="min-w-0 text-center">
              <p className={cn(LABEL, "truncate")}>{focusReefer?.id}</p>
              <LiveChart
                packs={WIDGETS}
                type="thermometer"
                label={focusReefer ? `Thermometer of reefer ${focusReefer.id} at ${focusReefer.temp.toFixed(1)} degrees against a set-point of ${focusReefer.setpoint}` : "Reefer thermometer"}
                className="mx-auto h-[220px] w-[130px]"
                version={version}
                build={() => {
                  const r = latest.current.focusReefer;
                  return thermoSource(r?.id ?? "", r?.setpoint ?? 2, r?.temp ?? 2, mode);
                }}
                onReady={keep("thermo")}
              />
              {focusReefer && <p className="text-[11px] text-dim">Set {fmtTemp(focusReefer.setpoint)}</p>}
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-12" title="Truck gate" subtitle={`Simulated turnaround and slot adherence, last ${gateSpan} h`}>
          <div className="grid gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <LiveChart
                packs={POWER}
                type="boxandwhisker2d"
                label={`Box and whisker chart of truck turnaround minutes for each of the last ${gateSpan} hours`}
                className="h-[288px] w-full"
                version={`${version}-${gateSpan}`}
                build={() => gateBoxSource(gate, mode, narrow)}
                onReady={keep("gateBox")}
              />
              <KeyList>
                <Key color={SERIES.blue[mode]} label="Upper quarter" />
                <Key color={SERIES.teal[mode]} label="Lower quarter" />
                <Key color={SERIES.ink[mode]} label="Median" kind="line" />
                <Key color={levelHex("watch", mode)} label={`Watch ${TRUCK_WATCH} min`} kind="line" dashed />
              </KeyList>
            </div>
            <div className="min-w-0">
              <p className={LABEL}>Arrived in their slot</p>
              <LiveChart
                packs={CHARTS}
                type="column2d"
                label="Column chart of the share of trucks that arrived inside their appointment slot, by hour"
                className="mt-1 h-[222px] w-full"
                version={`${version}-${gateSpan}`}
                build={() => adherenceSource(gate, mode, narrow)}
                onReady={keep("gateAdh")}
              />
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3">
                <Reading label="Median now" value={met.truckMedian.toFixed(0)} unit="min" status={truckStatus} />
                <Reading label="Trucks, 1 h" value={fmtInt(sumOver(view, "gN", 60))} note={lastFull ? `${lastFull.adherence.toFixed(0)}% in slot last full hour` : undefined} />
              </dl>
            </div>
          </div>
          {gateNow?.partial && <p className="mt-2 text-[11px] text-dim">The hour marked * is still running</p>}
        </Panel>


        <Panel className="xl:col-span-4" title="Automated fleet" subtitle="Simulated vehicles by state" value={String(met.fleet.work)} unit={`of ${FLEET_SIZE} working`}>
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedarea"
            label="Live stacked area chart of automated vehicles working, idle, charging and faulted"
            className="h-[248px] w-full"
            version={streamVersion}
            build={() => {
              built.current.fleet = view.t;
              return fleetSource(view, STREAM[range], mode, narrow);
            }}
            onReady={keep("fleet")}
          />
          <dl className="mt-3 grid grid-cols-4 gap-2 border-t border-line pt-3">
            {FLEET_PARTS.map((p) => {
              const v = p.key === "fWork" ? met.fleet.work : p.key === "fIdle" ? met.fleet.idle : p.key === "fCharge" ? met.fleet.charge : met.fleet.fault;
              return <Reading key={p.label} label={p.label} value={String(v)} color={p.color[mode]} status={p.key === "fFault" && v >= FLEET_WATCH ? "watch" : null} />;
            })}
          </dl>
        </Panel>

        <Panel className="xl:col-span-4" title="Modal split" subtitle="Simulated boxes by mode">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-cols-1">
            <LiveChart
              packs={POWER}
              type="multilevelpie"
              label="Multi-level pie of boxes moved today and on the same day last week, each split into truck, rail and barge"
              className="h-[258px] w-full"
              version={version}
              build={() => modalSource(latest.current.modalNow.today, latest.current.modalNow.week, mode, narrow ? 88 : 98)}
              onReady={keep("modal")}
            />
            <table className="w-full self-center text-xs">
              <caption className="sr-only">Share of boxes by mode, today against the same time last week</caption>
              <thead>
                <tr className={LABEL}>
                  <th scope="col" className="pb-1 text-left font-normal">
                    Mode
                  </th>
                  <th scope="col" className="pb-1 text-right font-normal">
                    Today
                  </th>
                  <th scope="col" className="pb-1 text-right font-normal">
                    Week ago
                  </th>
                </tr>
              </thead>
              <tbody>
                {MODES.map((name, i) => {
                  const a = (modalNow.today[i] / modalTotal(modalNow.today)) * 100;
                  const b = (modalNow.week[i] / modalTotal(modalNow.week)) * 100;
                  return (
                    <tr key={name} className="border-t border-line">
                      <th scope="row" className="py-1.5 text-left font-normal text-ink">
                        <span className="mr-1.5 inline-block h-2 w-3 rounded-sm align-middle" style={{ backgroundColor: MODE_COLORS[i][mode] }} aria-hidden="true" />
                        {name}
                      </th>
                      <td className="py-1.5 text-right font-mono tabular-nums text-ink">{a.toFixed(0)}%</td>
                      <td className="py-1.5 text-right font-mono tabular-nums text-dim">{b.toFixed(0)}%</td>
                    </tr>
                  );
                })}
                <tr className="border-t border-line">
                  <th scope="row" className="py-1.5 text-left font-normal text-dim">
                    Boxes
                  </th>
                  <td className="py-1.5 text-right font-mono tabular-nums text-ink">{fmtInt(modalTotal(modalNow.today))}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-dim">{fmtInt(modalTotal(modalNow.week))}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-dim">Solid slices are today, faded slices the same time last week</p>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Dwell time" subtitle="Simulated container-days by line">
          <LiveChart
            packs={CHARTS}
            type="pareto2d"
            label="Pareto chart of import container-days in the yard by shipping line, largest first, with the cumulative share as a line"
            className="h-[258px] w-full"
            version={version}
            build={() => dwellSource(latest.current.dwell, mode, narrow)}
            onReady={keep("dwell")}
          />
          <KeyList>
            <Key color={SERIES.violet[mode]} label="Container-days" />
            <Key color={SERIES.pink[mode]} label="Cumulative share" kind="line" />
          </KeyList>
          <p className="mt-2 text-xs text-muted">
            {dwell[0].line} holds the most, {fmtInt(dwell[0].boxes)} boxes at {dwell[0].mean.toFixed(1)} days on average
          </p>
        </Panel>
      </div>
      <p className="text-xs text-dim">
        Rotterdam&rsquo;s container volumes per quarter are real. {TERMINAL} is fictional and simulated, and its clock {speed}. Sources:{" "}
        <a href={PORT_SOURCES.port.url} target="_blank" rel="noreferrer" className={SOURCE_LINK}>
          {PORT_SOURCES.port.name}
        </a>{" "}
        and{" "}
        <a href={PORT_SOURCES.eurostat.url} target="_blank" rel="noreferrer" className={SOURCE_LINK}>
          {PORT_SOURCES.eurostat.name}
        </a>
        .
      </p>
    </div>
  );
}

function markerKey(m: { x: string; y: string; fillcolor: string; radius: string; bordercolor: string; tooltext: string }): string {
  return `${m.x},${m.y}|${m.fillcolor}${m.radius}${m.bordercolor}${m.tooltext.length}`;
}
