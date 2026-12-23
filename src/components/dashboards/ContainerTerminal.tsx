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
  estDep,
  ETA_CRITICAL,
  etaLevel,
  gateHours,
  LINES,
  metrics,
  quarterOf,
  quayText,
  REEFER_PLUGS,
  sampled,
  scenarioMinutes,
  SCENARIO_SECONDS,
  SCENARIO_TICK_MS,
  SECTIONS,
  span,
  stacks,
  step,
  stopScenario,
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
  portSource,
  SERIES,
  STREAM,
  valueFeed,
  vesselMarker,
  windFeed,
  windSource,
  EUROSTAT_COLOR,
  YARD_BANDS,
  yardColor,
  yardSource,
  type VesselMark,
} from "@/components/dashboards/ContainerTerminal.charts";
import { along, NARROW_WINDOW, remainingPath, SPEED_KMH, WIDE_WINDOW } from "@/components/dashboards/ContainerTerminal.geo";
import { PORT_QUARTERS, PORT_SOURCES } from "@/components/dashboards/ContainerTerminal.data";
import { BayPlan, BlockDetail, CropMap, GanttFrame, Key, KeyList, Lanes, MapLabels, Reading, ReberthBar, toStatus, type MapInstance } from "@/components/dashboards/ContainerTerminal.parts";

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

const SOURCE_LINK = "underline underline-offset-2 hover:text-ink";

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

  const gateSpan = range === "24h" ? (narrow ? 12 : 24) : narrow ? 6 : 8;
  const gate = useMemo(() => gateHours(view, gateSpan), [view, gateSpan]);

  /* ---------- Chart registry ---------- */

  const slots = useRef<Record<string, Slot | undefined>>({});
  const built = useRef<Record<string, number>>({});
  const version = `${mode}-${narrow ? "n" : "w"}`;
  const streamVersion = `${version}-${range}`;
  const latest = useRef({ view, mode, narrow, range, focusCrane, focusBlock, blockVals, marks, gate, sel: focusCall?.id ?? null });
  useEffect(() => {
    latest.current = { view, mode, narrow, range, focusCrane, focusBlock, blockVals, marks, gate, sel: focusCall?.id ?? null };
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
    for (const k of ["crane", "wind"]) slots.current[k] = undefined;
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

    const fiveMin = String(Math.floor(view.t / 5));
    sync("gateBox", `${version}|${gateSpan}`, fiveMin, 0, () => gateBoxSource(gate, mode, narrow));
    sync("gateAdh", `${version}|${gateSpan}`, fiveMin, 0, () => adherenceSource(gate, mode, narrow));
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
  }, [view, mode, narrow, range, version, focusCrane, focusBlock, craneRates, gate, gateSpan, blockVals, marks, fast, focusCall]);

  /* ---------- Interactions ---------- */

  const pickCall = useCallback((id: string) => {
    setSel(id);
    setTest((t) => (t && t.id !== id ? null : t));
  }, []);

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
  const sp = (k: SeriesKey, mean = false) => sampled(view, k, sparkFrom, t, every, mean);

  const ago = (k: SeriesKey) => valueAt(view, k, t - 60);
  const utilBefore = ago("util");
  const pmhBefore = ago("pmh");
  const pluggedBefore = ago("plugged");
  const reeferAlarms = met.reeferDev + met.reeferPower;

  const utilStatus = yardLevel(met.util);
  const truckStatus: Level = met.truckMedian > TRUCK_CRITICAL ? "critical" : met.truckMedian > TRUCK_WATCH ? "watch" : "normal";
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
  const quarter = quarterOf(sim.quarter);

  const rail: RailAlert[] = alertList.map((a) => ({ id: a.id, status: toStatus(a.level), time: when(a.t, t), title: a.title, detail: a.detail }));

  const focusCranes = focusCall ? cranesOf(view, focusCall).map((i) => ({ i, q: view.cranes[i] })) : [];
  const focusStatus = focusCall ? statuses.get(focusCall.id) : undefined;
  const focusInbound = !!focusCall && (focusCall.state === "inbound" || focusCall.state === "anchor");
  const mapWin = narrow ? NARROW_WINDOW : WIDE_WINDOW;
  const ganttHeight = GANTT_HEAD + SECTIONS * ganttRowPx(narrow) + GANTT_FOOT;
  const testKey = testResult ? `${test?.id}|${test?.sec}|${test?.shift}` : "";
  const ganttFrame = `${version}|${Math.floor(t / 30)}|${view.rev}|${focusCall?.id}|${testKey}|${win.from}|${clashList.length}|${range === "replay"}`;
  const avgRate = craneRates.filter((_, i) => view.cranes[i].call).reduce((a, v, _, arr) => a + v / arr.length, 0);
  const windStatus: Level = met.paused ? "critical" : met.gust > WIND_CAUTION ? "watch" : "normal";
  const inbound = marks.slice(0, narrow ? 4 : 6);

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
          <span className="shrink-0 text-[13px] tabular-nums text-muted">
            {when(view.t, sim.t)} of {clock(sim.t)}
          </span>
        </section>
      )}

      <KpiGrid count={4} oneRow>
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
              <select id="port-vessel" title="Open a vessel, or click one in the plan" className={cn(CONTROL, "min-w-0 max-w-full")} value={focusCall?.id ?? ""} onChange={(e) => pickCall(e.target.value)}>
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
            <Key color={GANTT_COLORS.plan(mode)} label="Plan window" kind="line" />
            <Key color={levelHex("critical", mode)} label="Clash" />
          </KeyList>

          {focusCall && (
            <div className="mt-4 grid gap-x-6 gap-y-5 border-t border-line pt-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold text-ink">{focusCall.vessel}</p>
                  {focusStatus && focusStatus.level !== "normal" && <StatusBadge status={toStatus(focusStatus.level)} label={focusStatus.word} />}
                </div>
                <p className="mt-0.5 text-[13px] text-muted">
                  {LINES[focusCall.line].name}, {fmtInt(focusCall.teu)} TEU
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                  <Reading label="Quay" value={quayText(focusCall.sec, focusCall.len)} />
                  <Reading label="Moves" value={`${fmtInt(focusCall.done)} / ${fmtInt(focusCall.moves)}`} />
                  {focusInbound ? (
                    <Reading label="ETA" value={when(focusCall.eta, t)} status={etaLevel(focusCall.eta - focusCall.planEta)} note={`Plan ${when(focusCall.planEta, t)}`} />
                  ) : (
                    <Reading label="All fast" value={when(focusCall.berth, t)} note={`Plan ${when(focusCall.planBerth, t)}`} />
                  )}
                  <Reading
                    label={focusCall.state === "departed" ? "Sailed" : "Sails"}
                    value={when(estDep(view, focusCall), t)}
                    status={estDep(view, focusCall) - focusCall.planDep > DEP_TOLERANCE && focusCall.state !== "departed" ? "critical" : null}
                    note={`Plan ${when(focusCall.planDep, t)}`}
                  />
                </dl>
              </div>
              <div className="min-w-0">
                <p className="mb-2 text-[13px] text-muted">Bay plan progress</p>
                <BayPlan call={focusCall} cranes={focusCranes} mode={mode} />
              </div>
              <div className="lg:col-span-2">
                <ReberthBar s={view} call={focusCall} test={testResult} onShift={shiftTest} onApply={applyTest} onClear={() => setTest(null)} disabled={range === "replay"} />
              </div>
            </div>
          )}
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-7"
          title="Port of Rotterdam"
          subtitle={`Real volumes, ${quarter.label} replayed`}
          value={(quarter.port / 1000).toFixed(2)}
          unit="M TEU"
          aside={
            <div className="flex items-center gap-2">
              <label htmlFor="port-quarter" className="sr-only">
                Quarter
              </label>
              <select id="port-quarter" title="Replay the terminal at this quarter's real volume" className={CONTROL} value={sim.quarter} onChange={(e) => pickQuarter(e.target.value)}>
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
            className="h-[280px] w-full"
            version={`${version}|${sim.quarter}`}
            build={() => portSource(PORT_QUARTERS, sim.quarter, mode, narrow)}
            events={portEvents}
            interactive
          />
          <KeyList label="Port chart key">
            <Key color={EUROSTAT_COLOR[mode]} label="Eurostat count" kind="line" />
          </KeyList>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-5" title="Crane wind" subtitle="Peak gust at crane height" simulated value={String(Math.round(met.gust))} unit="km/h" tone={windStatus === "critical" ? "bad" : windStatus === "watch" ? "warn" : null}>
          <LiveChart
            packs={WIDGETS}
            type="realtimeline"
            label={`Live line chart of peak gust and mean wind at crane height, with the caution zone from ${WIND_CAUTION} km/h and the crane stop limit at ${WIND_LIMIT} km/h`}
            className="h-[280px] w-full"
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
          </KeyList>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-7"
          title="Crane productivity"
          subtitle="Gross moves an hour, last 60 min"
          simulated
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
                    title={`Show ${q.id} over time${c ? `, working ${c.vessel}` : ""}`}
                    className={cn("flex min-h-8 w-full items-center gap-2 rounded-md px-1.5 py-0.5 text-left text-sm transition", focusCrane === i ? "bg-brand/10 ring-1 ring-brand/50" : "hover:bg-surface2")}
                  >
                    <span className="font-semibold text-ink">{q.id}</span>
                    {lvl !== "normal" && (
                      <span className={cn("inline-flex items-center gap-1", statusText(toStatus(lvl)))}>
                        <StatusIcon status={toStatus(lvl)} />
                        {word}
                      </span>
                    )}
                    <span className="ml-auto tabular-nums text-ink">{rate.toFixed(0)}</span>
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
            <p className="text-[13px] text-muted">QC{String(focusCrane + 1).padStart(2, "0")} over time</p>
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
            </KeyList>
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-5" title="Alerts" bodyClassName="min-h-[320px]">
          <div className="relative flex max-h-[560px] min-h-[320px] flex-1 flex-col xl:max-h-none">
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-1 xl:absolute xl:inset-0">
              <AlertRail alerts={rail} onSelect={onAlert} empty="No alerts, the terminal is running normally" />
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-12" title="Yard occupancy" subtitle="Utilization per block" simulated>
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
                {YARD_BANDS.map((b, i) => (b.min < YARD_WATCH ? null : <Key key={b.label} color={yardColor(i, mode)} label={b.label} />))}
              </KeyList>
            </div>
            <div className="min-w-0 rounded-xl border border-line p-3">
              <BlockDetail index={focusBlock} util={blockVals[focusBlock]} grid={stacks(focusBlock, blockVals[focusBlock])} reefers={blockReefers(view, focusBlock)} selectedReefer={focusReeferId} />
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-6" title="Approaching vessels" subtitle="Next 3 days" simulated>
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
            <li className={cn("inline-flex items-center gap-1.5", statusText("watch"))}>
              <StatusIcon status="watch" /> 1 to 4 h late
            </li>
            <li className={cn("inline-flex items-center gap-1.5", statusText("critical"))}>
              <StatusIcon status="critical" /> Over {ETA_CRITICAL / 60} h late
            </li>
          </KeyList>
          <ul className="mt-3 divide-y divide-line border-t border-line" aria-label="Inbound vessels">
            {inbound.map((m) => (
              <li key={m.call.id}>
                <button type="button" onClick={() => pickCall(m.call.id)} aria-pressed={focusCall?.id === m.call.id} title={`Open ${m.call.vessel} in the berth plan`} className={cn("flex min-h-9 w-full items-center gap-2 border-l-2 px-1.5 py-1.5 text-left text-sm transition", focusCall?.id === m.call.id ? "border-brand" : "border-transparent hover:bg-surface2")}>
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{m.call.vessel}</span>
                  <span className="hidden text-muted sm:inline">{m.call.state === "anchor" ? "At anchor" : `ETA ${when(m.call.eta, t)}`}</span>
                  <StatusBadge status={toStatus(m.level)} label={deviation(m.dev)} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          className="xl:col-span-6"
          title="Truck gate"
          subtitle={`Turnaround, last ${gateSpan} h`}
          simulated
          value={met.truckMedian.toFixed(0)}
          unit="min median"
          tone={truckStatus === "critical" ? "bad" : truckStatus === "watch" ? "warn" : null}
        >
          <LiveChart
            packs={POWER}
            type="boxandwhisker2d"
            label={`Box and whisker chart of truck turnaround minutes for each of the last ${gateSpan} hours`}
            className="h-[240px] w-full"
            version={`${version}-${gateSpan}`}
            build={() => gateBoxSource(gate, mode, narrow)}
            onReady={keep("gateBox")}
          />
          <p className="mt-4 text-[13px] text-muted">Arrived in their slot</p>
          <LiveChart
            packs={CHARTS}
            type="column2d"
            label="Column chart of the share of trucks that arrived inside their appointment slot, by hour"
            className="mt-1 h-[200px] w-full"
            version={`${version}-${gateSpan}`}
            build={() => adherenceSource(gate, mode, narrow)}
            onReady={keep("gateAdh")}
          />
        </Panel>
      </div>
      <p className="text-[13px] text-muted">
        Rotterdam&rsquo;s container volumes per quarter are real. {TERMINAL} is fictional and simulated. Sources:{" "}
        <a href={PORT_SOURCES.port.url} target="_blank" rel="noreferrer" className={SOURCE_LINK}>
          {PORT_SOURCES.port.name}
        </a>
        ,{" "}
        <a href={PORT_SOURCES.eurostat.url} target="_blank" rel="noreferrer" className={SOURCE_LINK}>
          {PORT_SOURCES.eurostat.name}
        </a>
      </p>
    </div>
  );
}

function markerKey(m: { x: string; y: string; fillcolor: string; radius: string; bordercolor: string; tooltext: string }): string {
  return `${m.x},${m.y}|${m.fillcolor}${m.radius}${m.bordercolor}${m.tooltext.length}`;
}
