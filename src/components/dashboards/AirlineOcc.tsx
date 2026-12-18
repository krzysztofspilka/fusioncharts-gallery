"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  PlayPause,
  ScenarioButton,
  StatusBadge,
  StatusIcon,
  statusText,
  TimeControl,
  useNarrow,
  useScenario,
  useSimulation,
  useTick,
  type Alert as RailAlert,
  type Delta,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import { AIRLINE, DAY, FLEETS, HUB_CODES, HUBS, NET, TAILS_AT } from "@/components/dashboards/AirlineOcc.net";
import {
  act,
  advance,
  advanceTo,
  airborne,
  alerts,
  at,
  boot,
  bucketSeries,
  clock,
  crewMargins,
  crewWatch,
  dateLabel,
  dayOf,
  dayStart,
  fleetCounts,
  hubNow,
  M_A14,
  M_ARR,
  M_CNX,
  M_D0,
  M_DEP,
  M_DIV,
  M_REB,
  METRICS,
  misconnectRisk,
  NETWORK,
  paxOf,
  planSwap,
  replayFrom,
  SCENARIO_SECONDS,
  SCENARIO_TICK_MS,
  scenarioTarget,
  scheduledDay,
  scheduledIn,
  seriesOf,
  span,
  sums,
  swapAction,
  TICK_MS,
  tightLinks,
  type LegRef,
  type Level,
  type Sim,
} from "@/components/dashboards/AirlineOcc.sim";
import {
  BANDS,
  A14_TARGET,
  capacitySource,
  causeSource,
  CREW_BANDS,
  CREW_FILL,
  crewSource,
  D0_TARGET,
  disruptionSource,
  FLEET_PARTS,
  fleetColor,
  fleetSource,
  GANTT_COLORS,
  ganttRowPx,
  ganttRows,
  ganttSource,
  hubMarkers,
  mapSource,
  otpStatus,
  RECOVERY,
  recoverySource,
  sankeySource,
  SERIES,
  type CrewCell,
  type Window,
} from "@/components/dashboards/AirlineOcc.charts";
import {
  CropMap,
  FixedChart,
  FleetTable,
  FlightsLayer,
  HubFilter,
  HubLabels,
  Key,
  KeyList,
  LABEL,
  NARROW_WINDOW,
  OtpBullet,
  PaxTable,
  Reading,
  SELECT,
  SwapBar,
  WIDE_WINDOW,
  type MapInstance,
} from "@/components/dashboards/AirlineOcc.parts";

const GANTT: Pack[] = ["gantt"];
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];

interface Slot {
  chart: FusionChartInstance;
  struct: string;
  data: string;
  at: number;
  /** True from a data push until FusionCharts reports the redraw done. A chart is never fed while it draws. */
  busy: boolean;
  /** When the instance arrived. A fresh instance is left alone briefly: in development React mounts it twice and disposes the first. */
  born: number;
}

const toStatus = (l: Level): Status => l;
const pct = (num: number, den: number) => (den > 0 ? (num / den) * 100 : 100);
const signed = (n: number, digits = 0) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}`;

/** Flight bars are "f<day>_<leg>". Their planned-time blocks behind are "p<day>_<leg>" and act for the same flight. */
function parseTask(id: string): LegRef | null {
  const m = /^[fp](-?\d+)_(\d+)$/.exec(id);
  return m ? { d: Number(m[1]), leg: Number(m[2]) } : null;
}

function rangeWindow(range: TimeRange, t: number, origin: number): { from: number; label: string } {
  if (range === "1h") return { from: Math.max(origin, t - 60), label: "Last hour" };
  if (range === "24h") return { from: Math.max(origin, t - DAY), label: "Last 24 h" };
  return { from: Math.max(origin, dayStart(dayOf(t))), label: "Today" };
}

function ganttWindow(range: TimeRange, t: number, narrow: boolean): Window {
  const r10 = (m: number) => Math.floor(m / 10) * 10;
  if (range === "24h") {
    const from = dayStart(dayOf(t));
    return { from, to: from + DAY };
  }
  if (range === "1h") return { from: r10(t - 60), to: r10(t - 60) + 240 };
  return narrow ? { from: r10(t - 60), to: r10(t - 60) + 360 } : { from: r10(t - 180), to: r10(t - 180) + 720 };
}

/** Rolling share over the previous hour, one point per 10-minute bucket. */
function rollingShare(s: Sim, from: number, to: number, row: number, num: number, den: number): number[] {
  const n = bucketSeries(s, from - 60, to, row, (b, r) => b[r * METRICS + num]);
  const d = bucketSeries(s, from - 60, to, row, (b, r) => b[r * METRICS + den]);
  const out: number[] = [];
  for (let i = 6; i < n.length; i++) {
    let a = 0;
    let b = 0;
    for (let k = i - 5; k <= i; k++) {
      a += n[k];
      b += d[k];
    }
    if (b > 0) out.push((a / b) * 100);
  }
  return out;
}

function cumulative(s: Sim, from: number, to: number, row: number, metric: number): number[] {
  let sum = 0;
  return bucketSeries(s, from, to, row, (b, r) => b[r * METRICS + metric]).map((v) => (sum += v));
}

export default function AirlineOcc() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [hub, setHub] = useState<number | null>(null);
  const [fleet, setFleet] = useState<number | null>(null);
  const [sel, setSel] = useState<LegRef | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [flow, setFlow] = useState<string | null>(null);
  const [replay, setReplay] = useState<{ t: number; sim: Sim } | null>(null);
  const [replayOn, setReplayOn] = useState(false);
  const [dragUi, setDragUi] = useState<{ top: number; height: number; label: string } | null>(null);
  const scenario = useScenario(SCENARIO_SECONDS, SCENARIO_TICK_MS);

  const [start] = useState(() => boot(false));
  const elapsed = useRef(0);
  const step = useCallback((s: Sim) => (s.scenario && !s.scenario.done && s.scenario.stop === null ? advanceTo(s, scenarioTarget(elapsed.current)) : advance(s, 1)), []);
  const [sim, setSim] = useSimulation(() => start.sim, step, scenario.playing ? SCENARIO_TICK_MS : TICK_MS, range !== "replay");

  const live = useRef(sim);
  const checkpoints = useRef<Sim[]>(start.checkpoints);
  useEffect(() => {
    elapsed.current = scenario.elapsed;
  });
  useEffect(() => {
    live.current = sim;
    const list = checkpoints.current;
    const last = list[list.length - 1];
    if (!last || last.origin !== sim.origin) return;
    if (Math.floor(sim.t / 60) > Math.floor(last.t / 60)) {
      list.push(sim);
      if (list.length > 34) list.splice(1, 1);
    }
  }, [sim]);

  const view = range === "replay" && replay ? replay.sim : sim;
  const storm = view.scenario;
  const focusHub = hub ?? (storm ? storm.hub : 0);
  const row = hub ?? NETWORK;
  const win = rangeWindow(range === "replay" ? "live" : range, view.t, view.origin);
  const gw = ganttWindow(range === "replay" ? "live" : range, view.t, narrow);

  /* ---------- Derived state ---------- */

  const nowHubs = useMemo(() => hubNow(view), [view]);
  const crew = useMemo(() => crewWatch(view), [view]);
  const risk = useMemo(() => misconnectRisk(view), [view]);
  const winSums = useMemo(() => sums(view, win.from, view.t + 1), [view, win.from]);
  const hourSums = useMemo(() => sums(view, view.t - 60, view.t + 1), [view]);
  const prevSums = useMemo(() => sums(view, view.t - 120, view.t - 60), [view]);
  const alertList = useMemo(() => alerts(view, nowHubs, crew), [view, nowHubs, crew]);
  const flights = useMemo(() => airborne(view, hub), [view, hub]);
  const links = useMemo(() => tightLinks(view, focusHub), [view, focusHub]);
  const fleetNow = useMemo(() => fleetCounts(view, hub), [view, hub]);
  const extra = useMemo(() => {
    if (!sel) return [] as number[];
    const day = view.days.find((d) => d.d === sel.d);
    return day ? [day.tail[sel.leg]] : [];
  }, [sel, view]);
  const gantt = useMemo(() => {
    const r = ganttRows(view, focusHub, fleet, narrow);
    for (const tail of extra) {
      if (r.rows.some((x) => x.tail === tail)) continue;
      const g = r.rows.findIndex((x) => x.group && x.fleet === NET.tails[tail].fleet);
      if (g >= 0) r.rows.splice(g + 1, 0, { id: `p${tail}`, label: String(NET.tails[tail].ship), group: false, tail, fleet: NET.tails[tail].fleet, state: "Selected" });
    }
    return r;
  }, [view, focusHub, fleet, narrow, extra]);
  const plan = useMemo(() => (sel && target !== null ? planSwap(view, sel, target) : null), [view, sel, target]);
  const sankey = useMemo(() => sankeySource(links, focusHub, mode, narrow), [links, focusHub, mode, narrow]);

  const hubLevel: Status[] = HUBS.map((_, h) => {
    const a = view.hubAlert[h];
    const worst = Math.max(a, nowHubs[h].level === "critical" ? 2 : nowHubs[h].level === "watch" ? 1 : 0);
    return worst === 2 ? "critical" : worst === 1 ? "watch" : "normal";
  });

  /* ---------- Chart registry ---------- */

  const slots = useRef<Record<string, Slot | undefined>>({});
  const version = `${mode}-${narrow ? "n" : "w"}`;
  const ganttVersion = `${version}-${focusHub}-${fleet}-${gantt.rows.length}`;
  const ganttHeight = 72 + gantt.rows.length * ganttRowPx(narrow);
  const latest = useRef({ view, mode, narrow, hub, focusHub, fleet, gantt, gw, winSums, win, sel, target, nowHubs, sankey, fleetNow, range });
  useEffect(() => {
    latest.current = { view, mode, narrow, hub, focusHub, fleet, gantt, gw, winSums, win, sel, target, nowHubs, sankey, fleetNow, range };
  });

  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      const slot: Slot = { chart, struct: "", data: "", at: 0, busy: false, born: performance.now() };
      chart.addEventListener?.("renderComplete", () => {
        slot.busy = false;
      });
      chart.addEventListener?.("drawComplete", () => {
        slot.busy = false;
      });
      slots.current[name] = slot;
    },
    [],
  );

  // A theme or layout change remounts most charts. The map and the crew heat map stay mounted and are restyled.
  useEffect(() => {
    const keepers: Record<string, Slot | undefined> = { map: slots.current.map, crew: slots.current.crew };
    slots.current = keepers;
  }, [version]);

  const fast = scenario.playing;
  // The Gantt is redrawn from scratch, so it follows the clock at its own, slower pace.
  const [ganttStamp, setGanttStamp] = useState(0);
  useTick(() => setGanttStamp(latest.current.view.t), fast ? 1000 : 3000);
  useEffect(() => {
    const nowMs = performance.now();
    const sync = (name: string, struct: string, data: string, every: number, build: () => object) => {
      const slot = slots.current[name];
      if (!slot || slot.chart.disposed || nowMs - slot.born < 500 || (slot.busy && nowMs - slot.at < 4000)) return;
      if (slot.struct === struct && (slot.data === data || nowMs - slot.at < every)) return;
      slot.busy = true;
      slot.chart.setJSONData(build());
      slot.struct = struct;
      slot.data = data;
      slot.at = nowMs;
    };
    const t = String(view.t);
    const filt = `${hub}|${range}|${mode}|${narrow}`;
    sync("causes", filt, t, fast ? 2000 : 6000, () => causeSource(winSums, hub, mode, narrow));
    sync("cap", `${filt}|${focusHub}`, t, fast ? 2000 : 6000, () => capacitySource(view, hub, mode, narrow));
    sync("crew", `${filt}|${focusHub}`, t, fast ? 1500 : 5000, () => crewData(view, hub, mode, narrow));
    if (sankey.links.length) sync("sankey", `${filt}|${focusHub}`, t, fast ? 1500 : 4000, () => sankey.source);
    sync("fleet", filt, `${fleetNow.service}|${fleetNow.spare}|${fleetNow.down}`, fast ? 2000 : 8000, () => fleetSource(fleetNow, mode, narrow));
    sync("disr", filt, t, fast ? 2000 : 6000, () => disruptionSource(winSums, hub, mode, narrow));
    sync("rec", filt, t, fast ? 2500 : 8000, () => recoverySource(view, win.from, view.t + 1, hub, mode, narrow));

    const map = slots.current.map?.chart as MapInstance | undefined;
    if (map && !map.disposed) {
      const slot = slots.current.map as Slot;
      if (slot.struct !== mode) {
        map.setJSONData(mapSource(nowHubs, mode, hub));
        slot.struct = mode;
        slot.data = "";
      }
      const items = hubMarkers(nowHubs, mode, hub);
      const key = items.map((m) => `${m.fillcolor}${m.radius}${m.bordercolor}`).join("|");
      if (key !== slot.data && map.updateMarker) {
        const tips = slot.data === "" || nowMs - slot.at > 5000;
        for (const m of items) map.updateMarker(m.id, { fillcolor: m.fillcolor, radius: m.radius, bordercolor: m.bordercolor, borderthickness: m.borderthickness, ...(tips ? { tooltext: m.tooltext } : {}) });
        slot.data = key;
        slot.at = nowMs;
      }
    }
  }, [view, mode, narrow, hub, focusHub, range, winSums, win.from, sankey, fleetNow, nowHubs, fast]);

  /* ---------- Interactions ---------- */

  const pickHub = useCallback((h: number | null) => {
    setHub(h);
    setFlow(null);
    setSel(null);
    setTarget(null);
  }, []);

  const mapEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      markerClick: (_e, args) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "").toUpperCase();
        const h = HUB_CODES.indexOf(id);
        if (h >= 0) setHub((cur) => (cur === h ? null : h));
        setFlow(null);
      },
    }),
    [],
  );

  const hover = useRef<string | null>(null);
  const ganttEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotRollOver: (_e, args) => {
        const id = String((args as { taskId?: string } | undefined)?.taskId ?? "");
        if (parseTask(id)) hover.current = `f${id.slice(1)}`;
      },
      dataplotRollOut: (_e, args) => {
        const id = String((args as { taskId?: string } | undefined)?.taskId ?? "");
        if (hover.current === `f${id.slice(1)}`) hover.current = null;
      },
      dataplotClick: (_e, args) => {
        const ref = parseTask(String((args as { taskId?: string } | undefined)?.taskId ?? ""));
        if (!ref) return;
        setSel((cur) => (cur && cur.d === ref.d && cur.leg === ref.leg ? null : ref));
        setTarget(null);
      },
    }),
    [],
  );

  const sankeyEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      linkClick: (_e, args) => {
        const nodes = (args as { linkedNodes?: string[] } | undefined)?.linkedNodes;
        if (!nodes || nodes.length < 2) return;
        const f = latest.current.sankey.links.find((x) => (x.from === nodes[0] && x.to === nodes[1]) || (x.from === nodes[1] && x.to === nodes[0]));
        if (f) setFlow((cur) => (cur === f.key ? null : f.key));
      },
    }),
    [],
  );

  // Dragging a flight bar onto another ship's row tests a swap.
  const drag = useRef<{ id: string; x: number; y: number; on: boolean; bands: { tail: number; top: number; bottom: number; label: string }[] } | null>(null);
  const bandsOf = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    const rows = latest.current.gantt.rows;
    const labels = new Map(rows.filter((r) => !r.group).map((r) => [r.label, r.tail]));
    const centers: { tail: number; y: number; label: string }[] = [];
    el.querySelectorAll("text").forEach((node) => {
      const text = node.textContent?.trim() ?? "";
      const tail = labels.get(text);
      if (tail === undefined) return;
      const r = node.getBoundingClientRect();
      if (r.left - box.left > box.width * 0.16) return;
      centers.push({ tail, y: r.top + r.height / 2 - box.top, label: text });
    });
    centers.sort((a, b) => a.y - b.y);
    const gap = centers.length > 1 ? (centers[centers.length - 1].y - centers[0].y) / Math.max(1, centers.length - 1) : 21;
    const half = Math.min(gap, 24) / 2;
    return centers.map((c) => ({ tail: c.tail, top: c.y - half, bottom: c.y + half, label: c.label }));
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType === "touch" || !hover.current || range === "replay") return;
    drag.current = { id: hover.current, x: e.clientX, y: e.clientY, on: false, bands: [] };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.on = true;
      d.bands = bandsOf(e.currentTarget);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    const band = d.bands.find((b) => y >= b.top && y < b.bottom);
    const ref = parseTask(d.id);
    setDragUi(band && ref ? { top: band.top, height: band.bottom - band.top, label: `Move ${NET.fno[ref.leg]} to ship ${band.label}` } : null);
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.on) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDragUi(null);
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    const band = d.bands.find((b) => y >= b.top && y < b.bottom);
    const ref = parseTask(d.id);
    if (!band || !ref) return;
    setSel(ref);
    setTarget(band.tail);
  };
  const onCancel = () => {
    drag.current = null;
    setDragUi(null);
  };

  const scrub = useCallback((t: number) => {
    const now = live.current;
    const list = checkpoints.current;
    let cp = list[0];
    for (const c of list) if (c.origin === now.origin && c.t <= t && c.t >= cp.t) cp = c;
    const to = Math.max(now.origin, Math.min(now.t, Math.round(t)));
    const s = cp.t <= to ? replayFrom(cp, to, now.actions.slice(cp.actions.length)) : cp;
    setReplay({ t: to, sim: s });
  }, []);

  useTick(
    () => {
      if (!replay) return;
      const next = replay.t + 10;
      if (next >= live.current.t) {
        setReplayOn(false);
        scrub(live.current.t);
      } else scrub(next);
    },
    450,
    range === "replay" && replayOn,
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") {
      if (scenario.playing) {
        scenario.stop();
        setSim((s) => act(s, { t: s.t, kind: "stop" }));
      }
      setReplayOn(true);
      scrub(Math.max(live.current.origin, live.current.t - 240));
    } else {
      setReplay(null);
      setReplayOn(false);
    }
    setRange(r);
  };

  const play = () => {
    const b = boot(true);
    checkpoints.current = b.checkpoints;
    live.current = b.sim;
    setSim(b.sim);
    setRange("live");
    setReplay(null);
    setReplayOn(false);
    pickHub(null);
    scenario.play();
  };
  const stopScenario = () => {
    scenario.stop();
    setSim((s) => act(s, { t: s.t, kind: "stop" }));
  };

  const applySwap = () => {
    if (!sel || target === null || range === "replay") return;
    const ref = sel;
    const to = target;
    setSim((s) => act(s, swapAction(s, ref, to)));
    setTarget(null);
  };

  /* ---------- Numbers ---------- */

  const t = view.t;
  const deps = at(winSums, row, M_DEP);
  const scheduled = range === "live" || range === "replay" ? scheduledDay(hub) : scheduledIn(win.from, t + 1, hub);
  const d0 = pct(at(winSums, row, M_D0), deps);
  const a14 = pct(at(winSums, row, M_A14), at(winSums, row, M_ARR));
  const d0Hour = pct(at(hourSums, row, M_D0), at(hourSums, row, M_DEP));
  const a14Hour = pct(at(hourSums, row, M_A14), at(hourSums, row, M_ARR));
  const d0Prev = pct(at(prevSums, row, M_D0), at(prevSums, row, M_DEP));
  const a14Prev = pct(at(prevSums, row, M_A14), at(prevSums, row, M_ARR));
  const d0Delta = range === "1h" ? d0Hour - d0Prev : d0Hour - d0;
  const a14Delta = range === "1h" ? a14Hour - a14Prev : a14Hour - a14;
  const cnx = at(winSums, row, M_CNX);
  const div = at(winSums, row, M_DIV);
  const oosNow = fleetNow.down;
  const riskNow = hub === null ? risk.pax : risk.perHub[hub];
  const crewNow = hub === null ? crew.near : crew.perBase[hub];
  const ago = (key: "risk" | "crew" | "oos") => {
    const list = seriesOf(view, key, row, t - 65, t - 55);
    return list.length ? list[0] : null;
  };
  const deltaOf = (now: number, before: number | null, goodWhenDown = true): Delta | undefined =>
    before === null ? undefined : { text: `${signed(now - before)} in 1 h`, direction: now > before ? "up" : now < before ? "down" : "flat", good: goodWhenDown ? now < before : now > before };

  const sparkFrom = Math.max(view.origin, win.from);
  const sparks = {
    deps: bucketSeries(view, sparkFrom, t + 1, row, (b, r) => b[r * METRICS + M_DEP]),
    d0: rollingShare(view, sparkFrom, t + 1, row, M_D0, M_DEP),
    a14: rollingShare(view, sparkFrom, t + 1, row, M_A14, M_ARR),
    cnx: cumulative(view, sparkFrom, t + 1, row, M_CNX),
    div: cumulative(view, sparkFrom, t + 1, row, M_DIV),
    oos: seriesOf(view, "oos", row, sparkFrom, t),
    risk: seriesOf(view, "risk", row, sparkFrom, t),
    crew: seriesOf(view, "crew", row, sparkFrom, t),
  };
  const d0Status: Status = d0 < 50 ? "critical" : d0 < 70 ? "watch" : "normal";
  const a14Status: Status = a14 < 65 ? "critical" : a14 < 80 ? "watch" : "normal";
  const cnxShare = scheduled ? (cnx / scheduled) * 100 : 0;
  const cnxStatus: Status = cnxShare > 3 ? "critical" : cnxShare > 1 ? "watch" : "normal";
  const divStatus: Status = div >= (hub === null ? 15 : 8) ? "critical" : div >= (hub === null ? 5 : 3) ? "watch" : "normal";
  const oosStatus: Status = oosNow >= (hub === null ? 20 : 6) ? "critical" : oosNow >= (hub === null ? 12 : 3) ? "watch" : "normal";
  const riskStatus: Status = riskNow >= (hub === null ? 2000 : 600) ? "critical" : riskNow >= (hub === null ? 1100 : 300) ? "watch" : "normal";
  const crewStatus: Status = (hub === null ? crew.critical.reduce((a, v) => a + v, 0) : crew.critical[hub]) >= 4 ? "critical" : crewNow >= 4 ? "watch" : "normal";

  /* ---------- Headline ---------- */

  const stormOn = !!storm && !storm.done && storm.stop === null && t - storm.start >= 30 && t - storm.start < 540;
  const stormHub = storm ? storm.hub : 0;
  const stormDay = storm ? sums(view, dayStart(dayOf(storm.start)), dayStart(dayOf(storm.start)) + DAY) : null;
  const ruleAlerts = alertList.filter((a) => !a.id.startsWith("log-"));
  const worst: Status = ruleAlerts.some((a) => a.level === "critical") ? "critical" : ruleAlerts.some((a) => a.level === "watch") ? "watch" : "normal";
  const headline = stormOn
    ? {
        status: "critical" as Status,
        title: `Winter storm at ${HUB_CODES[stormHub]}`,
        detail: `Arrival rate ${Math.round(view.cap[stormHub] * 100)}%. ${fmtInt(at(stormDay as Float64Array, stormHub, M_CNX))} flights cancelled and ${fmtInt(at(stormDay as Float64Array, stormHub, M_REB))} passengers rebooked there today`,
      }
    : worst === "normal"
      ? { status: "normal" as Status, title: "Network running normally", detail: `${fmtInt(deps)} of ${fmtInt(scheduled)} flights operated ${win.label.toLowerCase()}. On-time departures ${d0.toFixed(0)}%` }
      : {
          status: worst,
          title: `${ruleAlerts.length} ${ruleAlerts.length === 1 ? "issue needs" : "issues need"} the duty director`,
          detail: `${fmtInt(deps)} of ${fmtInt(scheduled)} flights operated ${win.label.toLowerCase()}. On-time departures ${d0.toFixed(0)}%`,
        };
  const speed =
    range === "replay" ? "Replay of recorded history" : scenario.playing ? (t < dayStart(dayOf(storm?.start ?? 0)) + 15 * 60 ? "Scenario, 8 min a second" : "Scenario, overnight at 25 min a second") : "Simulated, 1 s is 1 min";

  const rail: RailAlert[] = alertList.map((a) => ({ id: a.id, status: toStatus(a.level), time: clock(a.t), title: a.title, detail: a.detail }));
  const onAlert = (id: string) => {
    const a = alertList.find((x) => x.id === id);
    if (!a) return;
    if (a.hub !== null) setHub(a.hub);
    setFlow(null);
    setTarget(null);
    setSel(a.ref ?? null);
  };

  /* ---------- Panels data ---------- */

  const flowInfo = flow ? sankey.links.find((f) => f.key === flow) : null;
  const flowLinks = flowInfo
    ? links.filter((l) =>
        flowInfo.key === "miss"
          ? l.slack < 20
          : flowInfo.key.startsWith("in") && flowInfo.key !== "inOther"
            ? l.inLeg === Number(flowInfo.key.slice(2))
            : flowInfo.key.startsWith("out") && flowInfo.key !== "outOther"
              ? l.outLeg === Number(flowInfo.key.slice(3)) && l.slack >= 20
              : false,
      )
    : [];
  const groups = flowLinks.flatMap((l) => paxOf(view, l)).slice(0, 60);
  const rebookedAtHub = at(sums(view, dayStart(dayOf(t)), t + 1), focusHub, M_REB);
  const candidates = useMemo(() => {
    const set = new Set<number>(gantt.rows.filter((r) => !r.group && NET.tails[r.tail].role !== "check").map((r) => r.tail));
    for (const f of FLEETS.keys()) for (const i of TAILS_AT[focusHub][f]) if (NET.tails[i].role === "spare") set.add(i);
    return [...set];
  }, [gantt.rows, focusHub]);

  const mapWin = narrow ? NARROW_WINDOW : WIDE_WINDOW;
  const capNow = view.cap[focusHub];

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Operations status" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <StatusIcon status={headline.status} className="mt-1 size-5" />
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {headline.title}
              </p>
              <p className="text-sm text-muted">{headline.detail}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-mono text-sm tabular-nums text-ink">
                  {dateLabel(t)} {clock(t)} ET
                </span>
                <span className={LABEL}>
                  {AIRLINE}, {speed}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <TimeControl value={range} onChange={changeRange} />
            <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_SECONDS} onPlay={play} onStop={stopScenario} label="Play winter storm" />
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 border-t border-line pt-3 lg:flex-row lg:items-center lg:justify-between">
          <HubFilter value={hub} onChange={pickHub} levels={hubLevel} />
          <p className="text-xs text-dim">{hub === null ? "Click a hub here or on the map to filter every panel" : `Every panel shows ${HUB_CODES[hub]}, ${HUBS[hub].city}`}</p>
        </div>
        {range === "replay" && replay && (
          <div className="mt-3 flex flex-col gap-2 rounded-xl bg-surface2/60 p-3 sm:flex-row sm:items-center">
            <PlayPause running={replayOn} onToggle={() => setReplayOn((r) => !r)} />
            <label htmlFor="airline-replay" className={cn(LABEL, "shrink-0")}>
              Replay
            </label>
            <input
              id="airline-replay"
              type="range"
              min={sim.origin}
              max={sim.t}
              step={10}
              value={replay.t}
              onChange={(e) => {
                setReplayOn(false);
                scrub(Number(e.target.value));
              }}
              className="w-full accent-[var(--brand)]"
              aria-valuetext={`${dateLabel(replay.t)} ${clock(replay.t)}`}
            />
            <span className="shrink-0 font-mono text-xs tabular-nums text-ink">
              {clock(replay.t)} of {clock(sim.t)}
            </span>
          </div>
        )}
      </section>

      <KpiGrid count={8}>
        <KpiTile
          label="Flights operated"
          value={fmtInt(deps)}
          unit={`/ ${fmtInt(scheduled)}`}
          delta={{ text: `${fmtInt(at(hourSums, row, M_DEP))} last hour`, direction: "flat" }}
          spark={sparks.deps}
          note={win.label}
        />
        <KpiTile label="Departures D0" value={d0.toFixed(1)} unit="%" delta={{ text: `${signed(d0Delta, 1)} pts, 1 h`, direction: d0Delta > 0.05 ? "up" : d0Delta < -0.05 ? "down" : "flat", good: d0Delta > 0 }} spark={sparks.d0} status={d0Status} />
        <KpiTile label="Arrivals A14" value={a14.toFixed(1)} unit="%" delta={{ text: `${signed(a14Delta, 1)} pts, 1 h`, direction: a14Delta > 0.05 ? "up" : a14Delta < -0.05 ? "down" : "flat", good: a14Delta > 0 }} spark={sparks.a14} status={a14Status} />
        <KpiTile
          label="Cancellations"
          value={fmtInt(cnx)}
          unit={`${cnxShare.toFixed(1)}%`}
          delta={{ text: `${signed(at(hourSums, row, M_CNX))} last hour`, direction: at(hourSums, row, M_CNX) > 0 ? "up" : "flat", good: false }}
          spark={sparks.cnx}
          status={cnxStatus}
        />
        <KpiTile label="Diversions" value={fmtInt(div)} delta={{ text: `${signed(at(hourSums, row, M_DIV))} last hour`, direction: at(hourSums, row, M_DIV) > 0 ? "up" : "flat", good: false }} spark={sparks.div} status={divStatus} />
        <KpiTile label="Out of service" value={fmtInt(oosNow)} unit="U/S" delta={deltaOf(oosNow, ago("oos"))} spark={sparks.oos} status={oosStatus} note={`${fleetNow.check} in checks`} />
        <KpiTile label="Pax at risk" value={fmtInt(riskNow)} unit="pax" delta={deltaOf(riskNow, ago("risk"))} spark={sparks.risk} status={riskStatus} note="Next 3 h" />
        <KpiTile label="Crews at limit" value={fmtInt(crewNow)} unit="crews" delta={deltaOf(crewNow, ago("crew"))} spark={sparks.crew} status={crewStatus} note="Under 60 min" />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Panel
          className="md:col-span-2 lg:col-span-12"
          title="Aircraft rotations"
          subtitle={`Ships based at ${HUB_CODES[focusHub]}${fleet === null ? ", by fleet" : `, ${FLEETS[fleet].name}`}${gantt.hidden ? `, ${gantt.hidden} more not shown` : ""}`}
          aside={
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="airline-fleet" className="sr-only">
                Fleet
              </label>
              <select id="airline-fleet" className={SELECT} value={fleet ?? ""} onChange={(e) => setFleet(e.target.value === "" ? null : Number(e.target.value))}>
                <option value="">All fleets</option>
                {FLEETS.map((f, i) =>
                  TAILS_AT[focusHub][i].length ? (
                    <option key={f.name} value={i}>
                      {f.name}, {TAILS_AT[focusHub][i].length} ships
                    </option>
                  ) : null,
                )}
              </select>
              {hub === null && (
                <span className="text-xs text-dim">
                  {storm ? `Following the storm at ${HUB_CODES[focusHub]}` : "Pick a hub to switch"}
                </span>
              )}
            </div>
          }
        >
          <div
            className="relative select-none"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onCancel}
            style={{ touchAction: "pan-y" }}
          >
            <FixedChart
              packs={GANTT}
              type="gantt"
              label={`Gantt chart of ${gantt.rows.filter((r) => !r.group).length} aircraft based at ${HUB_CODES[focusHub]}, one row per ship, with flights coloured by status from ${clock(gw.from)} to ${clock(gw.to)}`}
              height={ganttHeight}
              frame={`${ganttVersion}|${range}|${sel?.d}-${sel?.leg}|${target}|${view.rev}|${gw.from}|${ganttStamp}|${view.origin}`}
              build={() => ganttSource(view, gantt.rows, gw, mode, narrow, sel, target)}
              events={ganttEvents}
            />
            {dragUi && (
              <>
                <div className="pointer-events-none absolute inset-x-0 rounded-md border-2 border-dashed border-brand bg-brand/10" style={{ top: dragUi.top, height: dragUi.height }} aria-hidden="true" />
                <div className="pointer-events-none absolute right-2 rounded-md bg-surface px-2 py-1 text-xs font-medium text-ink shadow" style={{ top: Math.max(0, dragUi.top - 30) }} aria-hidden="true">
                  {dragUi.label}
                </div>
              </>
            )}
          </div>
          <KeyList label="Gantt key">
            <Key color={GANTT_COLORS.normal(mode)} label="On time" />
            <Key color={GANTT_COLORS.watch(mode)} label="15 to 59 min late" />
            <Key color={GANTT_COLORS.critical(mode)} label="60 min or more late, or diverted" />
            <Key color={GANTT_COLORS.cancelled(mode)} label="Cancelled, CNX" alpha={0.5} />
            <Key color={GANTT_COLORS.planned(mode)} label="Planned times" />
            <Key color={GANTT_COLORS.mx(mode)} label="Maintenance" alpha={0.5} />
            <Key color={GANTT_COLORS.swap(mode)} label="Swapped, ⇄" kind="ring" />
            <Key color={SERIES.violet[mode]} label="Now" kind="line" />
          </KeyList>
          <SwapBar
            sim={view}
            sel={sel}
            target={target}
            plan={plan}
            candidates={candidates}
            onTarget={setTarget}
            onApply={applySwap}
            onClear={() => {
              setSel(null);
              setTarget(null);
            }}
            disabled={range === "replay"}
          />
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Alerts" subtitle="Rules first, then the log" bodyClassName="min-h-[320px]">
          <div className="relative flex max-h-[560px] min-h-[320px] flex-1 flex-col lg:max-h-none">
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-1 lg:absolute lg:inset-0">
              <AlertRail alerts={rail} onSelect={onAlert} empty="No alerts, the operation is running normally" />
            </div>
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="Network map"
          subtitle={`${fmtInt(flights.length)} flights airborne${hub === null ? "" : ` to or from ${HUB_CODES[hub]}`}`}
          aside={<p className="text-xs text-dim">Hubs coloured by departure delay</p>}
        >
          <CropMap
            win={mapWin}
            label={`World map of ${AIRLINE}'s eight hubs coloured by average departure delay, with ${flights.length} airborne flights. Click a hub to filter the dashboard`}
            build={() => mapSource(latest.current.nowHubs, mode, latest.current.hub)}
            onReady={(chart) => {
              slots.current.map = { chart, struct: mode, data: "", at: 0, busy: false, born: performance.now() };
            }}
            events={mapEvents}
            overlay={<FlightsLayer flights={flights} mode={mode} focus={hub} />}
            labels={(scale) => <HubLabels scale={scale} now={nowHubs} selected={hub} narrow={narrow} />}
          />
          <KeyList>
            <Key color={SERIES.teal[mode]} label="Flight on time" kind="dot" />
            <Key color={mode === "dark" ? "#f5a623" : "#c77700"} label="Flight 15+ min late" kind="ring" />
            <li className="inline-flex items-center gap-1.5">
              <StatusIcon status="normal" className="size-3" /> Under 15 min
            </li>
            <li className="inline-flex items-center gap-1.5">
              <StatusIcon status="watch" className="size-3" /> 15 to 40 min
            </li>
            <li className="inline-flex items-center gap-1.5">
              <StatusIcon status="critical" className="size-3" /> Over 40 min
            </li>
          </KeyList>
        </Panel>

        <Panel className="lg:col-span-7" title="Hub on-time performance" subtitle={`${win.label}, against target`}>
          <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
            <span />
            <span className={LABEL}>D0, target {D0_TARGET}%</span>
            <span className={LABEL}>A14, target {A14_TARGET}%</span>
            {HUBS.map((h, i) => {
              const v0 = pct(at(winSums, i, M_D0), at(winSums, i, M_DEP));
              const v14 = pct(at(winSums, i, M_A14), at(winSums, i, M_ARR));
              const dimmed = hub !== null && hub !== i;
              const cell = (v: number, kind: "d0" | "a14") => {
                const st = otpStatus(v, kind);
                return (
                  <div className={cn("flex min-w-0 items-center gap-1.5", dimmed && "opacity-50")}>
                    <span className={cn("inline-flex w-12 shrink-0 items-center gap-1 text-xs tabular-nums", statusText(st))}>
                      <StatusIcon status={st} className="size-3" />
                      {v.toFixed(0)}%
                    </span>
                    <OtpBullet
                      label={`${h.code} ${kind === "d0" ? "on-time departures" : "on-time arrivals"} ${v.toFixed(0)} percent against a ${kind === "d0" ? D0_TARGET : A14_TARGET} percent target`}
                      value={v}
                      lo={kind === "d0" ? 50 : 65}
                      mid={kind === "d0" ? 70 : 80}
                      target={kind === "d0" ? D0_TARGET : A14_TARGET}
                      bands={BANDS[mode]}
                      bar={mode === "dark" ? "#c9cfdb" : "#3b4152"}
                      mark={SERIES.violet[mode]}
                    />
                  </div>
                );
              };
              return (
                <div key={h.code} className="contents">
                  <button
                    type="button"
                    onClick={() => pickHub(hub === i ? null : i)}
                    aria-pressed={hub === i}
                    className={cn("rounded-md px-1 py-1 text-left font-mono text-xs font-semibold text-ink hover:bg-surface2", hub === i && "bg-brand/10", dimmed && "opacity-60")}
                  >
                    {h.code}
                  </button>
                  {cell(v0, "d0")}
                  {cell(v14, "a14")}
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="lg:col-span-5" title="Fleet status" subtitle={hub === null ? "All 900 aircraft, now" : `Ships based at ${HUB_CODES[hub]}, now`}>
          <LiveChart packs={CHARTS} type="doughnut2d" label="Doughnut of all aircraft by state, now" className="h-[220px] w-full" version={version} build={() => fleetSource(latest.current.fleetNow, mode, narrow)} onReady={keep("fleet")} />
          <ul className="mt-2 grid grid-cols-2 gap-2" aria-label="Fleet status counts">
            {FLEET_PARTS.map((p) => (
              <li key={p.key} className="flex items-center gap-2 rounded-lg bg-surface2/60 px-2.5 py-1.5">
                <span className="h-2 w-3 shrink-0 rounded-sm" style={{ backgroundColor: fleetColor(p.key, mode) }} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-xs text-muted">{p.label}</span>
                <span className={cn("font-mono text-sm tabular-nums", p.key === "down" && fleetNow.down > 0 ? statusText(oosStatus === "normal" ? "watch" : oosStatus) : "text-ink")}>{fleetNow[p.key]}</span>
              </li>
            ))}
          </ul>
          <FleetTable sim={view} hub={hub} />
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-7"
          title="Connections at risk"
          subtitle={`Tight connections at ${HUB_CODES[focusHub]}, next 3 h`}
          aside={
            <div className="flex gap-5">
              <Reading label="At risk" value={fmtInt(sankey.total)} unit="pax" status={sankey.total > 300 ? "watch" : null} />
              <Reading label="Will miss" value={fmtInt(sankey.missing)} unit="pax" status={sankey.missing > 0 ? "critical" : null} />
              <Reading label="Rebooked today" value={fmtInt(rebookedAtHub)} unit="pax" />
            </div>
          }
        >
          <div className="relative">
            <LiveChart
              packs={POWER}
              type="sankey"
              interactive
              label={`Sankey diagram of passengers with tight connections at ${HUB_CODES[focusHub]}, from inbound flights through the hub to outbound flights or a rebooking`}
              className="h-[320px] w-full"
              version={`${version}-${focusHub}`}
              build={() => latest.current.sankey.source}
              onReady={keep("sankey")}
              events={sankeyEvents}
            />
            {!sankey.links.length && (
              <div className="absolute inset-0 grid place-items-center rounded-xl border border-dashed border-line bg-surface text-sm text-muted">
                <span className="inline-flex items-center gap-2">
                  <StatusIcon status="normal" /> No tight connections at {HUB_CODES[focusHub]} in the next 3 hours
                </span>
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Show the passengers on a band">
            {sankey.links
              .filter((f) => !f.key.endsWith("Other"))
              .map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={flow === f.key}
                  onClick={() => setFlow((cur) => (cur === f.key ? null : f.key))}
                  className={cn("inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] transition", flow === f.key ? "border-brand bg-brand/10 text-ink" : "border-line text-muted hover:text-ink")}
                >
                  {f.key === "miss" && <StatusIcon status="critical" className="size-3" />}
                  {f.from === HUB_CODES[focusHub] ? f.to : f.from}
                  <span className="tabular-nums text-dim">{f.pax}</span>
                </button>
              ))}
          </div>
          {flowInfo && groups.length > 0 && <PaxTable groups={groups} title={`${flowInfo.from} to ${flowInfo.to}`} onClose={() => setFlow(null)} />}
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-5" title="Crew legality" subtitle={hub === null ? "Tightest crew finishing duty, by base and hour" : `Ten tightest crews based at ${HUB_CODES[hub]}, by hour`}>
          <LiveChart
            packs={POWER}
            type="heatmap"
            label={hub === null ? "Heat map of minutes left to the duty limit for the tightest crew finishing duty at each base, hour by hour" : `Heat map of minutes left to the duty limit for the ten tightest crews at ${HUB_CODES[hub]}, hour by hour`}
            className="h-[330px] w-full"
            version="crew"
            build={() => crewData(latest.current.view, latest.current.hub, latest.current.mode, latest.current.narrow)}
            onReady={keep("crew")}
          />
          <KeyList label="Heat map colours">
            {CREW_BANDS.map((b, i) => (
              <Key key={b.key} color={CREW_FILL[mode][i]} label={b.label} />
            ))}
          </KeyList>
        </Panel>

        <Panel className="lg:col-span-6" title="Delay causes" subtitle={`Delay minutes, ${win.label.toLowerCase()}`}>
          <LiveChart packs={CHARTS} type="pareto2d" label="Pareto chart of departure delay minutes by cause, with the cumulative share as a line" className="h-[250px] w-full" version={version} build={() => causeSource(latest.current.winSums, latest.current.hub, mode, narrow)} onReady={keep("causes")} />
          <KeyList>
            <Key color={SERIES.violet[mode]} label="Delay minutes" />
            <Key color={SERIES.teal[mode]} label="Cumulative share" kind="line" />
          </KeyList>
        </Panel>

        <Panel
          className="lg:col-span-6"
          title="Hub capacity"
          subtitle={hub === null ? "Arrivals this hour, every hub" : `Arrivals per hour at ${HUB_CODES[hub]}`}
          aside={capNow < 0.97 ? <StatusBadge status={capNow <= 0.6 ? "critical" : "watch"} label={`${HUB_CODES[focusHub]} at ${Math.round(capNow * 100)}%`} /> : undefined}
        >
          <LiveChart packs={CHARTS} type="mscombi2d" label="Columns of scheduled arrivals against a line for the arrival rate allowed" className="h-[250px] w-full" version={version} build={() => capacitySource(latest.current.view, latest.current.hub, mode, narrow)} onReady={keep("cap")} />
          <KeyList>
            <Key color={SERIES.blue[mode]} label="Scheduled arrivals" />
            <Key color={GANTT_COLORS.watch(mode)} label="Over the allowed rate" />
            <Key color={SERIES.ink[mode]} label="Allowed rate" kind="line" />
          </KeyList>
        </Panel>

        <Panel className="lg:col-span-6" title="Disruption" subtitle={`Per hub, ${win.label.toLowerCase()}`} value={fmtInt(at(winSums, NETWORK, M_CNX) + at(winSums, NETWORK, M_DIV))} unit="flights">
          <LiveChart packs={CHARTS} type="stackedcolumn2d" label="Stacked columns of cancelled and diverted flights for each hub" className="h-[250px] w-full" version={version} build={() => disruptionSource(latest.current.winSums, latest.current.hub, mode, narrow)} onReady={keep("disr")} />
          <KeyList>
            <Key color={SERIES.pink[mode]} label="Cancelled" />
            <Key color={SERIES.blue[mode]} label="Diverted" />
          </KeyList>
        </Panel>

        <Panel className="lg:col-span-6" title="Customer recovery" subtitle={`${hub === null ? "Network" : HUB_CODES[hub]}, ${win.label.toLowerCase()}`} value={fmtInt(at(winSums, row, M_REB))} unit="rebooked">
          <LiveChart packs={CHARTS} type="stackedcolumn2d" label="Stacked columns of customer recovery actions, by hour" className="h-[250px] w-full" version={version} build={() => recoverySource(latest.current.view, latest.current.win.from, latest.current.view.t + 1, latest.current.hub, mode, narrow)} onReady={keep("rec")} />
          <KeyList>
            {RECOVERY.map((r) => (
              <Key key={r.label} color={r.color[mode]} label={r.label} />
            ))}
          </KeyList>
        </Panel>
      </div>
    </div>
  );
}

/** Heat map cells: the tightest crew per base per hour, or the ten tightest crews at one base. */
function crewData(s: Sim, hub: number | null, mode: "dark" | "light", narrow: boolean) {
  const hours = narrow ? 8 : 12;
  const first = Math.floor(s.t / 60) - (narrow ? 2 : 4);
  const cols = Array.from({ length: hours }, (_, k) => {
    const h = first + k;
    return { id: `h${k}`, label: `${String(((h % 24) + 24) % 24).padStart(2, "0")}`, from: h * 60, to: h * 60 + 60 };
  });
  const cells: CrewCell[] = [];
  const rows: { id: string; label: string }[] = [];
  type Entry = { base: number; id: number; report: number; end: number; margin: number };
  const entries: Entry[] = [];
  for (const day of s.days) {
    const { margin, end, active } = crewMargins(day);
    NET.duties.forEach((duty, k) => {
      if (!active[k]) return;
      const base = day.d * DAY;
      entries.push({ base: duty.base, id: duty.id, report: base + day.report[k], end: base + end[k], margin: margin[k] });
    });
  }
  const overlaps = (e: Entry, c: { from: number; to: number }) => e.report < c.to && e.end > c.from;
  if (hub === null) {
    // Each crew counts in the hour its duty ends: how close to the limit the crews finishing then will be.
    HUBS.forEach((h, b) => {
      rows.push({ id: `b${b}`, label: h.code });
      for (const c of cols) {
        let min = Infinity;
        let n = 0;
        for (const e of entries) {
          if (e.base !== b || e.end < c.from || e.end >= c.to) continue;
          n += 1;
          if (e.margin < min) min = e.margin;
        }
        if (n) cells.push({ row: `b${b}`, col: c.id, value: Math.round(min), tip: `<b>${h.code}, ${c.label}:00 to ${c.label}:59</b>{br}${n} ${n === 1 ? "crew finishes" : "crews finish"} duty{br}Tightest ${min < 0 ? `${-Math.round(min)} min over the limit` : `${span(min)} inside the limit`}` });
      }
    });
  } else {
    const window = { from: cols[0].from, to: cols[cols.length - 1].to };
    const tight = entries
      .filter((e) => e.base === hub && overlaps(e, window))
      .sort((a, b) => a.margin - b.margin)
      .slice(0, 10);
    for (const e of tight) {
      rows.push({ id: `c${e.id}`, label: `Crew ${e.id}` });
      for (const c of cols) if (overlaps(e, c)) cells.push({ row: `c${e.id}`, col: c.id, value: Math.round(e.margin), tip: `<b>Crew ${e.id}</b>{br}On duty ${clock(e.report)} to ${clock(e.end)}{br}${e.margin < 0 ? `${-Math.round(e.margin)} min over the limit` : `${span(e.margin)} to the limit`}` });
    }
    if (!rows.length) rows.push({ id: "none", label: "No crews" });
  }
  return crewSource(rows, cols, cells, mode, narrow);
}
