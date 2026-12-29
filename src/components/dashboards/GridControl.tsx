import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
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
  statusHex,
  TimeControl,
  useNarrow,
  useReducedMotion,
  useSimulation,
  useTick,
  type Alert,
  type Status,
  type TimeRange,
  useAlone,
} from "@/components/dashboards/kit";
import {
  CIRCUITS,
  circuitName,
  LINKS,
  PROVIDERS,
  SGT_LIMIT,
  SGTS,
  SUB_BY_ID,
  type Level,
} from "@/components/dashboards/GridControl.net";
import {
  ampsOf,
  BAND,
  clock,
  createGrid,
  DAY,
  freqStatus,
  headline,
  LEVEL_CIRCUITS,
  LEVEL_SUBS,
  loadStatus,
  normalize,
  pctText,
  RATING_A,
  REPLAY_END,
  REPLAY_SPEED,
  SCENARIO_TICKS,
  startScenario,
  stepGrid,
  TICK_MS,
  topCircuits,
  worstPerBucket,
  type Frame,
  type GridState,
  type MinuteRow,
  type MixRow,
} from "@/components/dashboards/GridControl.sim";
import {
  circuitSource,
  costSource,
  freqFeed,
  freqSource,
  heatCells,
  heatColor,
  HEAT_BANDS,
  heatSource,
  linksSource,
  LOAD_BANDS,
  loadBandColor,
  mixFeed,
  mixKey,
  mixSource,
  money,
  circuitPath,
  ink,
  LAYOUT,
  schemaLines,
  schemaSource,
  levelLines,
  networkSource,
  nodeAt,
  nodeLabel,
  PROVIDER_COLORS,
  responseSource,
  SERIES,
  type Point,
} from "@/components/dashboards/GridControl.charts";
import { BulletRow, buildDemandRows, HotSpotBar, DemandChart, Key, Keys, GridSigns, PowerFlow, Reading, ReplayBar, Sources, SubstationCard } from "@/components/dashboards/GridControl.parts";

const SEED = 7;
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];
const LIVE_WINDOW = 180;
/** Two hours of 30 s mix rows in Live, so the evening swing from solar to gas shows. */
const MIX_WINDOW = 240;
const TOP = 10;

type Live = FusionChartInstance & { hasRendered?: () => boolean; gridReadyAt?: number };

/** Quiet time after a chart reports ready before it takes new data, so its first draw can settle. */
const SETTLE_MS = 500;
type Charts = Record<string, Live | undefined>;

/**
 * A chart that can take data: registered after its first draw and not torn down by a remount since.
 * A chart being disposed loses its methods before its `disposed` flag is set, so the methods are checked too.
 */
const usable = (chart: Live | undefined): chart is Live =>
  !!chart &&
  !chart.disposed &&
  typeof chart.setChartData === "function" &&
  (typeof chart.hasRendered !== "function" || chart.hasRendered()) &&
  performance.now() - (chart.gridReadyAt ?? 0) > SETTLE_MS;

/** Streams one message into a real-time chart, if it still has its real-time methods. */
const feed = (chart: Live, message: string) => {
  if (typeof chart.feedData === "function") chart.feedData(message);
};

const LEVEL_OPTIONS: { value: Level; label: string }[] = [
  { value: "400", label: "400 kV" },
  { value: "275", label: "275 kV" },
  { value: "132", label: "132 kV" },
];

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const signed = (n: number, digits = 0) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(digits)}`;

/** The frame where a panel last refreshed: the earliest frame that still carries the same revision. */
function since(frames: Frame[], idx: number, key: keyof Frame["rev"]): Frame {
  let i = idx;
  const rev = frames[idx].rev[key];
  while (i > 0 && frames[i - 1].rev[key] === rev && idx - i < 400) i--;
  return frames[i];
}

const crosses = (prev: number, t: number, every: number) => Math.floor(t / every) > Math.floor(prev / every);

function livePoints(frames: Frame[], end: number): Point[] {
  const from = Math.max(0, end - LIVE_WINDOW + 1);
  const out: Point[] = [];
  for (let i = from; i <= end; i++) {
    const fr = frames[i];
    const prev = frames[i - 1] ?? fr;
    out.push({ t: fr.t, v: fr.f, show: crosses(prev.t, fr.t, 60 * fr.speed) });
  }
  return out;
}

/** Labels a point where the series crosses a round time, and names it by that round time. */
function labelled(points: Point[], every: number): Point[] {
  return points.map((p, i) => {
    const show = i > 0 && crosses(points[i - 1].t, p.t, every);
    return show ? { ...p, show, label: clock(Math.floor(p.t / every) * every, false) } : { ...p, show: false };
  });
}

function hourPoints(frames: Frame[], end: number): Point[] {
  const start = frames[end].t - 3600;
  const list = [];
  for (let i = end; i >= 0 && frames[i].t > start; i--) list.push({ t: frames[i].t, v: frames[i].f });
  list.reverse();
  // Replay frames are 15 s apart, so two a bucket keeps the worst in each 30 s.
  return labelled(worstPerBucket(list, 2), 600);
}

function dayPoints(minutes: MinuteRow[], now: number): Point[] {
  const list = minutes.filter((m) => m.t <= now && m.t > now - DAY).map((m) => ({ t: m.t, v: 50 - m.fLo > m.fHi - 50 ? m.fLo : m.fHi }));
  return labelled(worstPerBucket(list, 4), 10800);
}

function mixWindow(rows: MixRow[], now: number, range: TimeRange): MixRow[] {
  const upto = rows.filter((r) => r.t <= now);
  if (range === "1h") return upto.slice(-120);
  if (range === "24h") {
    const picked: MixRow[] = [];
    for (const r of upto) if (!picked.length || Math.floor(r.t / 300) !== Math.floor(picked[picked.length - 1].t / 300)) picked.push(r);
    return picked.slice(-288);
  }
  return upto.slice(-MIX_WINDOW);
}

function mixLabel(range: TimeRange): number {
  return range === "24h" ? 10800 : range === "1h" ? 600 : 1800;
}

function alertTime(t: number, now: number): string {
  return Math.floor(t / DAY) < Math.floor(now / DAY) ? `Yesterday ${clock(t, false)}` : clock(t);
}

/** One tick. The recorded day ends at midnight, so the replay then starts again from the afternoon. */
const advance = (s: GridState): GridState => (!s.sc && s.t >= REPLAY_END ? { ...createGrid(SEED), run: s.run + 1 } : stepGrid(s));

export default function GridControl() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const alone = useAlone();
  const reduced = useReducedMotion();
  const [range, setRange] = useState<TimeRange>("live");
  const [epoch, setEpoch] = useState(0);
  const [grid, setGrid] = useSimulation(() => createGrid(SEED), advance, TICK_MS, range !== "replay");
  const [level, setLevel] = useState<Level>("400");
  const [pickedSub, setPickedSub] = useState<string | null>(null);
  const [pickedCircuit, setPickedCircuit] = useState<string | null>(null);
  const [pickedSgt, setPickedSgt] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const [replaying, setReplaying] = useState(false);

  const charts = useRef<Charts>({});
  const fed = useRef<Record<string, string>>({});
  const built = useRef({ freq: 0, mix: 0 });

  const replay = range === "replay";
  const frames = grid.frames;
  const last = frames.length - 1;
  const idx = replay ? Math.min(cursor, last) : last;
  const view = frames[idx];
  const version = `${mode}-${narrow}-${epoch}-${grid.run}`;
  const streamVersion = `${version}-${range}`;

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

  // ---------------------------------------------------------------- derived values
  const minutesNow = useMemo(() => grid.minutes, [grid.minutes]);
  const top = topCircuits(view.load, TOP);
  const bulletFrame = since(frames, idx, "bullets");
  const bulletTop = topCircuits(bulletFrame.load, TOP);
  const circuitIdx = pickedCircuit ? CIRCUITS.findIndex((cd) => cd.id === pickedCircuit) : top[0];
  const sgtIdx = pickedSgt ?? view.hot.reduce((best, v, i) => (v > view.hot[best] ? i : best), 0);
  const critical = view.alarms.some((a) => a.status === "critical" && a.key.startsWith("c:"));
  const blink = !reduced && critical && Math.round(view.t / view.speed) % 2 === 1;
  const head = headline(view, replay ? grid.log.filter((e) => e.t <= view.t) : grid.log);
  const trips = grid.log.filter((e) => e.id.endsWith("-trip")).map((e) => e.t);

  // ---------------------------------------------------------------- chart registry
  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      const live = chart as Live;
      live.gridReadyAt = performance.now();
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

    // Frequency: streamed in Live, redrawn from history otherwise.
    if (range === "live") {
      if (usable(c.freq)) {
        for (let i = Math.max(1, last - 4); i <= last; i++) {
          if (frames[i].t <= built.current.freq) continue;
          feed(c.freq, freqFeed({ t: frames[i].t, v: frames[i].f, show: crosses(frames[i - 1].t, frames[i].t, 60 * frames[i].speed) }));
          built.current.freq = frames[i].t;
        }
      }
    } else if (range === "replay") {
      push("freq", `r${idx}`, set(freqSource(livePoints(frames, idx), mode, narrow)));
    } else {
      const pts = range === "1h" ? hourPoints(frames, idx) : dayPoints(grid.minutes, view.t);
      push("freq", `${range}${Math.floor(view.t / 10)}`, set(freqSource(pts, mode, narrow)));
    }

    // Generation mix: streamed every 30 s of grid time in Live.
    const rows = grid.mixRows;
    if (range === "live") {
      if (usable(c.mix)) {
        for (let i = Math.max(1, rows.length - 4); i < rows.length; i++) {
          if (rows[i].t <= built.current.mix) continue;
          feed(c.mix, mixFeed(rows[i], crosses(rows[i - 1].t, rows[i].t, 300), rows[i - 1].t, trips, mode));
          built.current.mix = rows[i].t;
        }
      }
    } else {
      const win = mixWindow(rows, view.t, range);
      push("mix", `${range}${since(frames, idx, "mix").rev.mix}`, set(mixSource(win, mode, narrow, mixLabel(range), trips)));
    }

    push("net", `${level}|${view.rev.node}|${pickedSub}|${pickedCircuit}|${blink}|${replay ? idx : ""}`, set(alone ? schemaSource(view, mode, narrow) : networkSource(level, view, mode, narrow, { sub: pickedSub, circuit: pickedCircuit }, blink)));
    const lf = since(frames, idx, "links");
    push("links", `${lf.t}`, set(linksSource(lf, mode, narrow)));
    // The heat map shows hourly cells, so every 5 grid minutes is plenty.
    push("heat", `${Math.floor(view.t / 300)}|${mode}|${narrow}|${sgtIdx}|${epoch}|${replay ? idx : ""}`, set(heatSource(heatCells(grid.minutes, view), mode, narrow, sgtIdx)));
    push("resp", `${view.rev.resp}`, set(responseSource(view.held, view.req, mode, narrow)));
    push("cost", `${view.rev.cost}`, set(costSource(view.costPanel, mode, narrow)));
    const circuitRows = grid.minutes.filter((m) => m.t <= view.t);
    const step = range === "24h" ? 15 : 1;
    push("circuit", `${view.rev.minute}|${circuitIdx}|${range}`, set(circuitSource(circuitIdx, circuitRows.slice(range === "24h" ? -1440 : -60), view, mode, narrow, step)));
  });

  // ---------------------------------------------------------------- interactions
  const pickCircuit = useCallback((id: string) => {
    const cd = CIRCUITS.find((x) => x.id === id);
    if (!cd) return;
    setPickedCircuit((p) => (p === id ? null : id));
    setLevel(cd.level);
  }, []);

  const netEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_event, args) => {
        const a = args as { id?: string; nodeId?: string } | undefined;
        const id = a?.id ?? a?.nodeId;
        if (id && SUB_BY_ID[id]) setPickedSub((p) => (p === id ? null : id));
      },
    }),
    [],
  );

  // Drag-node links raise no click event, so a click on the diagram is matched to the nearest drawn link.
  const onDiagramClick = (e: MouseEvent<HTMLDivElement>) => {
    const texts = [...e.currentTarget.querySelectorAll("svg text")];
    const ids = LEVEL_SUBS[level];
    const seen = ids
      .map((id) => {
        const el = texts.find((t) => t.textContent === nodeLabel(id, narrow));
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const [x, y] = nodeAt(id, narrow);
        return { x, y, px: r.left + r.width / 2, py: r.top + r.height / 2 };
      })
      .filter((p): p is { x: number; y: number; px: number; py: number } => !!p);
    if (seen.length < 2) return;
    const byX = [...seen].sort((p, q) => p.x - q.x);
    const byY = [...seen].sort((p, q) => p.y - q.y);
    const sx = (byX.at(-1)!.px - byX[0].px) / (byX.at(-1)!.x - byX[0].x || 1);
    const sy = (byY.at(-1)!.py - byY[0].py) / (byY.at(-1)!.y - byY[0].y || 1);
    const toPx = ([x, y]: [number, number]) => [byX[0].px + (x - byX[0].x) * sx, byY[0].py + (y - byY[0].y) * sy];
    const cx = e.clientX;
    const cy = e.clientY;
    if (seen.some((p) => Math.abs(p.px - cx) < (narrow ? 32 : 50) && Math.abs(p.py - cy) < 14)) return;
    let best = -1;
    let bestD = narrow ? 14 : 10;
    for (const ci of LEVEL_CIRCUITS[level]) {
      const pts = circuitPath(ci, narrow).map(toPx);
      for (let k = 1; k < pts.length; k++) {
        const [x1, y1] = pts[k - 1];
        const [x2, y2] = pts[k];
        const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
        const u = Math.max(0, Math.min(1, ((cx - x1) * (x2 - x1) + (cy - y1) * (y2 - y1)) / l2));
        const d = Math.hypot(cx - (x1 + u * (x2 - x1)), cy - (y1 + u * (y2 - y1)));
        if (d < bestD) {
          bestD = d;
          best = ci;
        }
      }
    }
    if (best >= 0 && !CIRCUITS[best].outage) setPickedCircuit((p) => (p === CIRCUITS[best].id ? null : CIRCUITS[best].id));
  };

  const heatEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_event, args) => {
        const a = args as { rowId?: string; rowid?: string } | undefined;
        const id = a?.rowId ?? a?.rowid;
        const i = SGTS.findIndex((g) => g.id === id);
        if (i >= 0) setPickedSgt(i);
      },
    }),
    [],
  );

  const onAlert = useCallback(
    (id: string) => {
      const entry = grid.log.find((e) => e.id === id);
      const ref = entry?.ref;
      if (!ref) return;
      if (ref.kind === "circuit") {
        const cd = CIRCUITS.find((x) => x.id === ref.id);
        if (cd) {
          setPickedCircuit(cd.id);
          setLevel(cd.level);
        }
      } else if (ref.kind === "sgt") {
        const i = SGTS.findIndex((g) => g.id === ref.id);
        if (i >= 0) {
          setPickedSgt(i);
          setPickedSub(SGTS[i].sub);
          setLevel("400");
        }
      } else if (ref.kind === "link") {
        const l = LINKS.find((x) => x.id === ref.id);
        if (l) {
          setPickedSub(l.bus);
          setLevel("400");
        }
      }
    },
    [grid.log],
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") {
      const trip = frames.findIndex((fr, i) => i > 0 && fr.up.some((u, k) => !u && frames[i - 1].up[k]));
      setCursor(trip > 0 ? Math.max(0, trip - 15) : Math.max(0, last - 300));
      setReplaying(false);
    }
    setRange(r);
  };

  const play = () => {
    setGrid(startScenario(SEED));
    setEpoch((e) => e + 1);
    setRange("live");
    setLevel("400");
    setPickedCircuit(null);
    setPickedSub(null);
  };
  const stop = () => setGrid((s: GridState) => normalize(s));

  // ---------------------------------------------------------------- KPIs
  const minutes = replay ? minutesNow.filter((m) => m.t <= view.t) : minutesNow;
  const hourAgo = minutes[Math.max(0, minutes.length - 61)];
  const fStatus = freqStatus(view.f);
  const loadSt: Status = view.load.some((v) => v > 100) ? "critical" : view.over90 > 0 ? "watch" : "normal";
  let lowest = view.f;
  for (let i = idx; i >= 0 && frames[i].t > view.t - 600; i--) lowest = Math.min(lowest, frames[i].f);

  const alerts: Alert[] = grid.log
    .filter((e) => e.t <= view.t)
    .slice(0, 14)
    .map((e) => ({ id: e.id, status: e.status, time: alertTime(e.t, view.t), title: e.title, detail: e.detail }));

  const demandRows = useMemo(() => buildDemandRows(grid.minutes.slice(-1440), grid.day0), [grid.minutes, grid.day0]);

  const sub = pickedSub ? SUB_BY_ID[pickedSub] : null;
  const subCircuits = sub ? CIRCUITS.map((cd, i) => (cd.from === sub.id || cd.to === sub.id ? i : -1)).filter((i) => i >= 0) : [];
  const ci = circuitIdx;
  const cd = CIRCUITS[ci];
  const region = SUB_BY_ID[cd.from].region;
  const sgt = SGTS[sgtIdx];
  const sgtHot = view.hot[sgtIdx];
  const sgtStatus: Status = sgtHot > SGT_LIMIT ? "critical" : "normal";
  const heldTotal = view.held.map((row) => row.reduce((a, v) => a + v, 0));
  const shortfall = heldTotal.some((v, s) => v < view.req[s] - 1);
  const linkOut = LINKS.filter((_, i) => !view.up[i]);
  const lastMix = mixWindow(grid.mixRows, view.t, "live").at(-1);
  const netImport = view.links.reduce((a, v) => a + v, 0);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <StatusBar status={head.status} title={head.title} detail={head.detail} meta={`22 Apr ${clock(view.t)}`} label="Grid status">
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={!!grid.sc} progress={grid.sc ? grid.sc.k / SCENARIO_TICKS : 0} duration={SCENARIO_TICKS} onPlay={play} onStop={stop} label="Play scenario" />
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
            if (!replaying && idx >= last) setCursor(Math.max(0, last - 300));
            setReplaying((r) => !r);
          }}
        />
      )}

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="Demand"
          value={(view.demand / 1000).toFixed(1)}
          unit="GW"
          note={`Forecast ${(view.forecast / 1000).toFixed(1)} GW`}
        />
        <KpiTile
          label="Renewables"
          value={view.renew.toFixed(1)}
          unit="%"
          delta={{ text: `${signed(view.renew - hourAgo.renew, 1)} pts`, direction: view.renew >= hourAgo.renew ? "up" : "down", good: view.renew >= hourAgo.renew }}
          note="in 1 h"
        />
        <KpiTile
          label="Inertia"
          value={fmt(view.inertia)}
          unit="GVA.s"
          delta={{ text: signed(view.inertia - hourAgo.inertia), direction: view.inertia >= hourAgo.inertia ? "up" : "down" }}
          note="in 1 h"
        />
        <KpiTile
          label="System price"
          value={signed(view.price, 0).replace("+", "")}
          unit="£/MWh"
          delta={{ text: `${signed(view.price - hourAgo.price)}`, direction: view.price > hourAgo.price ? "up" : view.price < hourAgo.price ? "down" : "flat" }}
          note="in 1 h"
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Network single-line diagram"
          simulated
          aside={!alone && (
            <Segmented
              label="Voltage level"
              options={LEVEL_OPTIONS}
              value={level}
              onChange={(lv) => {
                setLevel(lv);
                setPickedSub((p) => (p && SUB_BY_ID[p].level === lv ? p : null));
              }}
            />
          )}
        >
          {/* Clicks on links are matched to the nearest circuit; substations raise their own click. */}
          <div onClick={alone ? undefined : onDiagramClick} className="relative isolate flex min-h-0 flex-1 flex-col">
          <LiveChart
            packs={POWER}
            type="dragnode"
            interactive
            label={
              alone
                ? "Diagram of a power grid. Power flows from five kinds of plants on the left, through two voltage levels, to the places on the right that use it"
                : `Single-line diagram of the ${level} kV network. Substations are boxes. Circuits are links colored by loading, with arrows in the direction of power flow. Open breakers are dashed. Click a substation or a circuit for its details`
            }
            className="h-[440px] w-full sm:h-[520px] xl:h-auto xl:min-h-[560px] xl:flex-1"
            version={version}
            build={() => (alone ? schemaSource(view, mode, narrow) : networkSource(level, view, mode, narrow, { sub: pickedSub, circuit: pickedCircuit }, false))}
            onChart={drop("net")}
            onReady={keep("net")}
            events={alone ? undefined : netEvents}
          />
          <PowerFlow lines={alone ? schemaLines(view) : levelLines(level, view, narrow)} mode={mode} />
          {alone && <GridSigns />}
          </div>
          <Keys label="Diagram key" className="mt-2">
            {alone ? (
              <>
                <Key color={LAYOUT.sources[0].color} label="Makes power" />
                <Key color={ink(mode)} label="Busbar" line />
                <Key color={LAYOUT.use} label="Uses power" />
              </>
            ) : (
              <>
                {LOAD_BANDS.map((b, i) => (i < 3 ? null : <Key key={b.label} color={loadBandColor(mode, i)} label={b.label} line />))}
                <Key color={statusHex("offline", mode)} label="Breakers open" line dashed />
                {level === "400" && !narrow && <Key color={SERIES.importFlow[mode]} label="Interconnector" line />}
              </>
            )}
          </Keys>
          {sub && (
            <div className="mt-3">
              <SubstationCard sub={sub} fr={view} circuits={subCircuits} onPickCircuit={pickCircuit} />
            </div>
          )}
        </Panel>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-6 md:col-span-2 md:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          <Panel
            title="System frequency"
            subtitle={
              view.speed !== REPLAY_SPEED && range === "live"
                ? "Simulated trip, every second"
                : range === "live"
                  ? "Every 15 s, last 45 min"
                  : range === "1h"
                    ? "Last hour, worst in each 30 s"
                    : range === "24h"
                      ? "Last 24 h, worst in each 4 min"
                      : "180 samples to the cursor"
            }
            value={view.f.toFixed(3)}
            unit="Hz"
            tone={fStatus === "normal" ? null : fStatus === "watch" ? "warn" : "bad"}
          >
            <div className="grid grid-cols-2 gap-3">
              <Reading label="RoCoF" value={signed(view.rocof, 3)} unit="Hz/s" />
              <Reading label="Lowest in 10 min" value={lowest.toFixed(3)} unit="Hz" status={freqStatus(lowest)} />
            </div>
            <LiveChart
              packs={WIDGETS}
              type="realtimeline"
              label="Live line chart of system frequency with the operational band from 49.8 to 50.2 hertz shaded and the statutory limits at 49.5 and 50.5 hertz dashed"
              className="mt-3 h-[240px] w-full"
              version={streamVersion}
              build={() => {
                const pts = range === "live" || range === "replay" ? livePoints(frames, idx) : range === "1h" ? hourPoints(frames, idx) : dayPoints(grid.minutes, view.t);
                built.current.freq = view.t;
                return freqSource(pts, mode, narrow, range === "live" ? LIVE_WINDOW : pts.length);
              }}
              onChart={drop("freq")}
              onReady={keep("freq")}
            />
            <Keys label="Frequency chart key" className="mt-2">
              <Key color={statusHex("watch", mode)} label={`Operational ${BAND.op[0]} to ${BAND.op[1]}`} line dashed />
              <Key color={statusHex("critical", mode)} label={`Statutory ${BAND.stat[0]} to ${BAND.stat[1]}`} line dashed />
            </Keys>
          </Panel>

          <Panel title="Alarms and events" subtitle="Click one to locate it" simulated className="xl:max-h-[440px]" bodyClassName="min-h-0">
            <div className="max-h-[320px] overflow-y-auto overscroll-contain pr-1 xl:max-h-none xl:flex-1">
              <AlertRail alerts={alerts} onSelect={onAlert} empty="No alarms recorded" />
            </div>
          </Panel>
        </div>

        <Panel
          className="xl:col-span-4"
          title="Top 10 loaded circuits"
          subtitle="Current against static rating"
          simulated
          aside={loadSt === "normal" ? undefined : <StatusBadge status={loadSt} />}
        >
          <ol className="flex flex-col gap-0.5" aria-label="Most loaded circuits, highest first">
            {bulletTop.map((cIdx, slot) => (
              <BulletRow key={slot} ci={cIdx} fr={bulletFrame} mode={mode} selected={cIdx === ci} onPick={pickCircuit} />
            ))}
          </ol>
          <Keys label="Bullet key" className="mt-2">
            <Key color={statusHex("watch", mode)} label="Over 90%" />
            <Key color={statusHex("critical", mode)} label="Over rating" />
            <Key color={SERIES.dynamic[mode]} label="Dynamic rating" line />
          </Keys>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Circuit detail"
          subtitle={range === "24h" ? "Last 24 h, every 15 min" : "Last hour, every minute"}
          simulated
          aside={loadStatus(view.load[ci]) !== "normal" ? <StatusBadge status={loadStatus(view.load[ci])} /> : undefined}
        >
          <p className="truncate text-sm font-semibold text-ink" title={pickedCircuit ? "Selected circuit" : "Most loaded circuit"}>
            {circuitName(cd)}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-3">
            <Reading label="Current" value={fmt(ampsOf(ci, view.flow[ci]))} unit="A" status={loadStatus(view.load[ci])} />
            <Reading label="Of static" value={pctText(view.load[ci])} unit="%" status={loadStatus(view.load[ci])} />
            <Reading label="Dynamic" value={fmt(RATING_A[ci] * view.dlr[region])} unit="A" />
          </div>
          <LiveChart
            packs={CHARTS}
            type="mscombi2d"
            label={`Line chart of current on ${circuitName(cd)} against its static and dynamic ratings`}
            className="mt-3 h-[240px] w-full xl:h-auto xl:min-h-[240px] xl:flex-1"
            version={version}
            build={() => circuitSource(ci, grid.minutes.filter((m) => m.t <= view.t).slice(range === "24h" ? -1440 : -60), view, mode, narrow, range === "24h" ? 15 : 1)}
            onChart={drop("circuit")}
            onReady={keep("circuit")}
          />
          <Keys label="Circuit chart key" className="mt-2">
            <Key color={SERIES.current[mode]} label="Current" line />
            <Key color={statusHex("watch", mode)} label={`Static ${fmt(RATING_A[ci])} A`} line dashed />
            <Key color={SERIES.dynamic[mode]} label="Dynamic" line dashed />
          </Keys>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Transformer thermal" subtitle="Hottest hot-spot each hour" simulated>
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label="Heat map of the hottest winding hot-spot temperature each hour for sixteen supergrid transformers over the last 24 hours. Click a row to show it below"
            className="h-[320px] w-full"
            version="heat"
            build={() => heatSource(heatCells(grid.minutes, view), mode, narrow, sgtIdx)}
            onChart={drop("heat")}
            onReady={keep("heat")}
            events={heatEvents}
          />
          <Keys label="Heat map colors" className="mt-2">
            {HEAT_BANDS.map((b, i) => (i < 3 ? null : <Key key={b.label} color={heatColor(mode, i)} label={b.label} />))}
          </Keys>
          <div className="mt-3 flex items-center gap-4 border-t border-line pt-3">
            <HotSpotBar value={view.hot[sgtIdx]} status={sgtStatus} name={sgt.name} mode={mode} />
            <div className="min-w-0 flex-1">
              <select value={sgtIdx} onChange={(e) => setPickedSgt(Number(e.target.value))} aria-label="Transformer" className={cn(CONTROL, "w-full")}>
                {SGTS.map((g, i) => (
                  <option key={g.id} value={i}>
                    {g.name}
                  </option>
                ))}
              </select>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Reading label="Hot-spot" value={sgtHot.toFixed(0)} unit="°C" status={sgtStatus} />
                <Reading label="Loading" value={view.sgtLoad[sgtIdx].toFixed(0)} unit="%" note={sgt.cooling > 1.2 ? "Cooler bank out" : undefined} />
              </div>
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-6"
          title="Generation mix"
          subtitle={range === "live" ? "5 min data, last 2 h" : range === "1h" ? "Last hour" : range === "24h" ? "Last 24 h, every 5 min" : "2 h to the cursor"}
          aside={<Reading label="Gas" value={fmt(lastMix ? lastMix.mix[2] : 0)} unit="MW" />}
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedarea"
            label="Live stacked area chart of Great Britain's generation by source in gigawatts, replayed from 22 April 2026"
            className="h-[260px] w-full"
            version={streamVersion}
            build={() => {
              const win = mixWindow(grid.mixRows, view.t, range);
              built.current.mix = win.length ? win[win.length - 1].t : 0;
              return mixSource(win, mode, narrow, mixLabel(range), trips, range === "live" ? MIX_WINDOW : win.length);
            }}
            onChart={drop("mix")}
            onReady={keep("mix")}
          />
          <Keys label="Generation key" className="mt-2">
            {mixKey(mode).map((m) => (
              <Key key={m.name} color={m.color} label={m.name} />
            ))}
          </Keys>
        </Panel>

        <Panel className="xl:col-span-6" title="Interconnector flows" subtitle="Import positive" aside={<Reading label="Net import" value={fmt(netImport)} unit="MW" />}>
          <LiveChart
            packs={CHARTS}
            type="bar2d"
            label="Bar chart of flow on each of Great Britain's ten interconnectors in megawatts, imports to the right of zero and exports to the left"
            className="h-[280px] w-full"
            version={version}
            build={() => linksSource(since(frames, idx, "links"), mode, narrow)}
            onChart={drop("links")}
            onReady={keep("links")}
          />
          {linkOut.length > 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-note text-muted">
              <StatusBadge status="offline" label="Tripped" />
              {linkOut[0].name}, {fmt(linkOut[0].cap)} MW
            </p>
          )}
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Demand vs forecast">
          <DemandChart
            rows={demandRows}
            mode={mode}
            day0={grid.day0}
            now={grid.minutes[grid.minutes.length - 1].t}
            range={range === "replay" ? "live" : range}
            label="Time series of Great Britain's national demand against the day-ahead forecast, with a band of 2.5% either side"
            className="h-[250px] w-full"
          />
          <Keys label="Demand chart key" className="mt-2">
            <Key color={SERIES.actual[mode]} label="Actual" line />
            <Key color={SERIES.forecast[mode]} label="Day-ahead forecast" line dashed />
            <Key color={SERIES.band[mode]} label="±2.5%" />
          </Keys>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Response holding"
          subtitle="MW held against requirement"
          simulated
          aside={shortfall ? <StatusBadge status="watch" label="Below requirement" /> : undefined}
        >
          <LiveChart
            packs={CHARTS}
            type="stackedcolumn2dline"
            label={`Stacked column chart of frequency response held for each service by provider type, with the requirement as a dashed line, sized to the largest infeed of ${fmt(view.largest)} MW`}
            className="h-[250px] w-full"
            version={version}
            build={() => responseSource(view.held, view.req, mode, narrow)}
            onChart={drop("resp")}
            onReady={keep("resp")}
          />
          <Keys label="Response key" className="mt-2">
            {PROVIDERS.map((p, i) => (
              <Key key={p} color={PROVIDER_COLORS[mode][i]} label={p} />
            ))}
            <Key color={mode === "dark" ? "#e8ebf2" : "#14161d"} label="Requirement" line dashed />
          </Keys>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Balancing cost build-up" subtitle="Today so far" value={money(view.costPanel[0] + view.costPanel[1] + view.costPanel[2])}>
          <LiveChart
            packs={POWER}
            type="waterfall2d"
            label="Waterfall chart of the balancing cost on 22 April 2026, built up step by step to the total so far"
            className="h-[280px] w-full"
            version={version}
            build={() => costSource(view.costPanel, mode, narrow)}
            onChart={drop("cost")}
            onReady={keep("cost")}
          />
        </Panel>
      </div>

      <Sources sim={view.speed !== REPLAY_SPEED} />
    </div>
  );
}
