import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  CONTROL,
  fmtCompact,
  fmtInt,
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
  TimeControl,
  useNarrow,
  useSimulation,
  useTick,
  type Alert,
  type Delta,
  type Status,
  type TimeRange,
  useAlone,
} from "@/components/dashboards/kit";
import { FLEET, LINES, REAL_DAY, SCENARIO_TUNNEL, STATIONS, TUNNELS, driverOf, stationRate, trainNumber, TRAIN_LINE } from "@/components/dashboards/MetroControl.net";
import { REAL_SOURCES } from "@/components/dashboards/MetroControl.data";
import {
  applyTool,
  arm,
  clock,
  createMetro,
  CROWD_SAFE,
  crowdStatus,
  declareEmergency,
  type Frame,
  type Kpi,
  lateStatus,
  type Metro,
  nextAction,
  nextStops,
  SCENARIO_TICKS,
  setEntry,
  SMOKE_ALARM,
  SMOKE_WATCH,
  standDown,
  startScenario,
  startLate,
  step,
  stopSome,
  STEP_IDS,
  stopScenario,
  TEMP_ALARM,
  TEMP_WATCH,
  TICK_MS,
  TOOL_IDS,
  type ToolId,
  trainWhere,
  tunnelStatus,
} from "@/components/dashboards/MetroControl.sim";
import {
  detrainSource,
  frameAt,
  GANTT_ROW,
  ganttSource,
  gapsOf,
  gateFeed,
  gateSource,
  halfHours,
  heatKey,
  heatSource,
  LINE_COLORS,
  mmssOf,
  schematicSource,
  SERIES,
  STEP_LABEL,
  stepElapsed,
  stepState,
  TOOL_TARGET,
  trainCountSource,
  trainGraphSource,
  tunnelBarSource,
  valueFeed,
} from "@/components/dashboards/MetroControl.charts";
import { Card, ConfirmButton, EmptyNote, Key, Keys, LayeredChart, ReplayBar, Reading, TimerBar, ToolLamp } from "@/components/dashboards/MetroControl.parts";

const SEED = 11;
const POWER: Pack[] = ["powercharts"];
const ZOOM: Pack[] = ["zoomline"];
const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];
const GANTT: Pack[] = ["gantt"];

/** A chart that can take data: registered after its first draw and not torn down since. */
const usable = (chart: FusionChartInstance | undefined): chart is FusionChartInstance => !!chart && !chart.disposed;

type Selection = { kind: "train"; id: number } | { kind: "station"; id: number } | null;

const TOOL_NAME: Record<ToolId, string> = {
  hold: "Hold all trains",
  power: "Section power-off",
  fans: "Tunnel fans",
  pa: "Evacuation PA",
  eru: "Emergency response unit",
  plan: "Contingency plan",
};

/** What each tool's phase is called, and its status for the badge. */
function toolWord(id: ToolId, phase: number): { word: string; status: Status } {
  if (phase === 0) return { word: "Ready", status: "offline" };
  if (phase === 1) return { word: id === "power" ? "Requested" : id === "eru" ? "On the way" : "Starting", status: "watch" };
  if (phase === 3) return { word: "Restoring", status: "watch" };
  const active: Record<ToolId, string> = { hold: "Holding", power: "Power off", fans: "Running", pa: "Broadcasting", eru: "On scene", plan: "Open" };
  return { word: active[id], status: "normal" };
}

const LINE_OPTIONS = LINES.map((l) => ({ value: String(l.id), label: l.code }));
const TUNNEL_CODES = TUNNELS.map((t) => t.code);

function delta(now: number, before: number, unit: string, goodWhenUp: boolean | null, digits = 0): Delta {
  const d = now - before;
  const small = Math.abs(d) < 10 ** -digits / 2;
  return {
    text: `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d).toFixed(digits)}${unit}`,
    direction: small ? "flat" : d > 0 ? "up" : "down",
    good: goodWhenUp === null || small ? undefined : goodWhenUp ? d > 0 : d < 0,
  };
}

/** Sparkline points for a window ending at t: frames for Live and 1 h, five-minute buckets for 24 h. */
function kpiSeries(m: Metro, range: TimeRange, t: number): Kpi[] {
  if (range === "24h") return m.buckets.filter((b) => b.t <= t).slice(-288).filter((_, i, a) => (a.length - 1 - i) % 8 === 0).map((b) => b.kpi);
  const span = range === "1h" ? 3600 : 1800;
  const out: Kpi[] = [];
  for (let x = t - span; x <= t; x += span / 30) {
    const f = frameAt(m.frames, x);
    if (f) out.push(f.kpi);
  }
  return out;
}

/** The status headline. While the drill runs, every headline says so, since the network is real. */
function headline(m: Metro, frame: Frame): { title: string; detail: string } {
  const h = stateHeadline(m, frame);
  if (!m.script || h.title.startsWith("Drill")) return h;
  return { ...h, title: `Drill: ${h.title.charAt(0).toLowerCase()}${h.title.slice(1)}` };
}

function stateHeadline(m: Metro, frame: Frame): { title: string; detail: string } {
  const inc = m.incident;
  if (frame.emergency && inc) {
    const tun = TUNNELS[inc.tunnel];
    const lead = m.script ? "Drill" : "Emergency mode";
    return {
      title: inc.kind === "smoke" ? `${lead}: smoke in tunnel ${tun.code}` : `${lead}: tunnel ${tun.code}`,
      detail: `${LINES[tun.line].name}, ${tun.name}, open ${Math.max(0, Math.round((frame.t - inc.openedAt) / 60))} min`,
    };
  }
  const crowded = STATIONS.filter((st) => Math.max(frame.dens[st.id * 3], frame.dens[st.id * 3 + 1]) >= CROWD_SAFE);
  if (crowded.length)
    return {
      title: crowded.length === 1 ? `Platform above the safe level at ${crowded[0].name}` : `${crowded.length} platforms above the safe level`,
      detail: "Station entry can be closed from Platform crowding",
    };
  const smoky = TUNNELS.find((_, i) => tunnelStatus(frame.smoke[i], frame.temp[i]) !== "normal");
  if (smoky) return { title: `Smoke rising in tunnel ${smoky.code}`, detail: `${smoky.name}, see Tunnel environment` };
  const gaps = frame.status === "watch" ? gapsOf(frame) : [];
  if (gaps.length) {
    const line = LINES[gaps[0].line];
    return { title: `Gap in service on the ${line.name}`, detail: `About ${Math.round(gaps[0].minutes)} min between trains, scheduled every ${(line.headway / 60).toFixed(1)} min` };
  }
  return { title: "Good service on all four lines", detail: "Real ridership, post-pandemic record day" };
}

const stepLate = (m: Metro): Metro => stopSome(step(m));

export default function MetroControl() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const alone = useAlone();
  const [range, setRange] = useState<TimeRange>("live");
  const [cursor, setCursor] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const [focus, setFocus] = useState(1);
  const [sel, setSel] = useState<Selection>(null);
  const [graphHover, setGraphHover] = useState(false);
  const [graphDir, setGraphDir] = useState<0 | 1>(0);
  const replay = range === "replay";
  // On Home the metro has a bad morning, so its marks for late and stopped trains have something to show.
  const [m, setM] = useSimulation(() => (alone ? startLate(createMetro(SEED)) : createMetro(SEED)), alone ? stepLate : step, TICK_MS, !replay);
  const charts = useRef<Record<string, FusionChartInstance | undefined>>({});
  // Charts off screen skip their updates and catch up when they scroll back in.
  const shown = useRef<{ io: IntersectionObserver | null; els: Map<string, Element>; on: Set<string> }>({ io: null, els: new Map(), on: new Set() });
  const [, setWake] = useState(0);
  const replayRef = useRef(replay);
  useEffect(() => {
    replayRef.current = replay;
  });
  const fed = useRef<Record<string, string>>({});
  const built = useRef<Record<string, number>>({});

  useTick(
    () => {
      if (cursor >= m.frames.length - 1) setReplaying(false);
      else setCursor(Math.min(m.frames.length - 1, cursor + 2));
    },
    400,
    replay && replaying,
  );

  const at = replay ? Math.min(cursor, m.frames.length - 1) : m.frames.length - 1;
  const frame = m.frames[at];
  const viewT = frame.t;
  const kpi = frame.kpi;
  const before = frameAt(m.frames, viewT - 900)?.kpi ?? m.frames[0].kpi;
  const series = useMemo(() => kpiSeries(m, range, viewT), [m, range, viewT]);
  const spark = (pick: (k: Kpi) => number) => series.map(pick);
  const head = headline(m, frame);
  const status = frame.status;
  const emergency = frame.emergency;
  const inc = m.incident && m.incident.openedAt <= viewT ? m.incident : null;
  const incOpen = !!inc && (inc.closedAt === null || inc.closedAt > viewT);
  const armed = frame.armed >= 0 ? frame.armed : null;
  const locked = replay || (m.incident !== null && m.incident.closedAt === null) || TOOL_IDS.some((id) => m.tools[id].phase !== 0);
  const focusLine = LINES[focus];
  const playing = !!m.script;
  const progress = m.script ? m.script.k / SCENARIO_TICKS : 0;

  /* ---------------------------------------------------------------- chart registry */

  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      charts.current[name] = chart;
      delete fed.current[name];
      const v = shown.current;
      const el = document.getElementById((chart as { id?: string }).id ?? "");
      if (!el || typeof IntersectionObserver === "undefined") return;
      v.io ??= new IntersectionObserver(
        (entries) => {
          let woke = false;
          for (const e of entries) {
            const n = (e.target as HTMLElement).dataset.metroChart;
            if (!n) continue;
            if (e.isIntersecting && !v.on.has(n)) woke = true;
            if (e.isIntersecting) v.on.add(n);
            else v.on.delete(n);
          }
          if (woke) setWake((w) => w + 1);
        },
        { rootMargin: "200px" },
      );
      const old = v.els.get(name);
      if (old) v.io.unobserve(old);
      el.dataset.metroChart = name;
      v.els.set(name, el);
      v.io.observe(el);
    },
    [],
  );
  const drop = useCallback(
    (name: string) => () => {
      charts.current[name] = undefined;
      const v = shown.current;
      const el = v.els.get(name);
      if (el) v.io?.unobserve(el);
      v.els.delete(name);
      v.on.delete(name);
    },
    [],
  );
  useEffect(() => {
    const v = shown.current;
    return () => v.io?.disconnect();
  }, []);
  /** True unless the chart is known to be off screen. */
  const onScreen = (name: string) => !shown.current.els.has(name) || shown.current.on.has(name);
  /** Props for a LiveChart that registers its instance once drawn. */
  const reg = (name: string) => ({ onChart: drop(name), onReady: keep(name) });

  const picked = { train: sel?.kind === "train" ? sel.id : null, station: sel?.kind === "station" ? sel.id : null, tunnel: armed, focus };
  const pickKey = `${picked.train}|${picked.station}|${armed}|${focus}`;

  const graphWindow = useMemo(() => {
    const span = range === "1h" ? 3600 : 2400;
    const ahead = replay ? 0 : 600;
    const stepS = range === "1h" ? 60 : 30;
    const to = Math.floor((viewT + ahead) / stepS) * stepS;
    return { from: to - span - ahead, to, now: viewT, step: stepS };
  }, [range, replay, viewT]);

  const gateBuckets = useMemo(() => {
    const upTo = m.buckets.filter((b) => b.t <= viewT);
    if (range === "24h") return halfHours(upTo.slice(-288));
    return upTo.slice(-12);
  }, [m.buckets, range, viewT]);

  useEffect(() => {
    const c = charts.current;
    const f = fed.current;
    const push = (name: string, key: string, run: (chart: FusionChartInstance) => void) => {
      const chart = c[name];
      if (!usable(chart) || f[name] === key || !onScreen(name)) return;
      f[name] = key;
      run(chart);
    };
    const set = (build: () => object) => (chart: FusionChartInstance) => chart.setChartData(build(), "json");
    const feed = (name: string, message: string) => push(name, message, (chart) => chart.feedData(message));

    push("hero", `${viewT}|${pickKey}|${mode}`, set(() => schematicSource(frame, mode, picked, narrow)));

    if (!graphHover) {
      const graphKey = range === "24h" ? `24h|${m.buckets.length}|${focus}` : replay ? `r|${Math.floor(at / 3)}|${focus}|${graphDir}` : `${range}|${Math.floor(m.tick / 5)}|${focus}|${graphDir}`;
      push(
        "graph",
        graphKey,
        set(() => (range === "24h" ? trainCountSource(m.buckets.slice(-288), focusLine, mode, narrow) : trainGraphSource(m.frames, m.t0, focusLine, graphDir, graphWindow, mode, narrow))),
      );
    }

    push("heat", `${Math.floor(viewT / 60)}|${focus}|${mode}|${narrow}`, set(() => heatSource(frame, focusLine, mode, narrow)));

    if (range === "live") {
      const gates = c.gates;
      if (usable(gates) && onScreen("gates")) {
        for (const b of m.buckets) {
          if (b.t <= (built.current.gates ?? Infinity)) continue;
          gates.feedData(gateFeed(b));
          built.current.gates = b.t;
        }
      }
    } else {
      push("gates", `${range}|${gateBuckets.length}|${gateBuckets.at(-1)?.t}|${mode}`, set(() => gateSource(gateBuckets, mode, narrow, false)));
    }

    const temps = Array.from(frame.temp, (v) => v.toFixed(1)).join(",");
    const smokes = Array.from(frame.smoke, (v) => v.toFixed(2)).join(",");
    push("tunnelTemp", `${temps}|${mode}|${narrow}`, set(() => tunnelBarSource("temp", frame.temp, TUNNEL_CODES, mode, narrow)));
    push("tunnelSmoke", `${smokes}|${mode}|${narrow}`, set(() => tunnelBarSource("smoke", frame.smoke, TUNNEL_CODES, mode, narrow)));
    // The dial is only mounted while an incident has a train in the section.
    if (inc && inc.train !== null) feed("detrain", valueFeed(frame.detrained));
    else c.detrain = undefined;
  });

  /* ---------------------------------------------------------------- interactions */

  const chooseRange = (r: TimeRange) => {
    setRange(r);
    if (r === "replay") {
      setCursor(Math.max(0, m.frames.length - 1 - 180));
      setReplaying(true);
    } else setReplaying(false);
  };

  const armTunnel = useCallback(
    (i: number | null) => {
      setM((s) => arm(s, i));
      if (i !== null) setFocus(TUNNELS[i].line);
    },
    [setM],
  );

  const heroEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { id?: string; nodeId?: string } | undefined;
        const id = a?.id ?? a?.nodeId ?? "";
        const n = Number(id.slice(1));
        if (!Number.isFinite(n)) return;
        if (id[0] === "s") {
          setSel((p) => (p?.kind === "station" && p.id === n ? null : { kind: "station", id: n }));
          setFocus(STATIONS[n].line);
        } else if (id[0] === "t") {
          setSel((p) => (p?.kind === "train" && p.id === n ? null : { kind: "train", id: n }));
          setFocus(TRAIN_LINE[n]);
        } else if (id[0] === "x") {
          if (replayRef.current) return;
          setM((s) => arm(s, s.armed === n ? null : n));
          setFocus(TUNNELS[n].line);
        }
      },
    }),
    [setM],
  );

  const heatEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = (args ?? {}) as Record<string, unknown>;
        const ids = [a.rowId, a.columnId, a.rowid, a.columnid].filter((x): x is string => typeof x === "string");
        const sid = ids.find((x) => x.startsWith("s"));
        if (sid) setSel({ kind: "station", id: Number(sid.slice(1)) });
      },
    }),
    [],
  );

  const onAlert = (id: string) => {
    const a = m.alerts.find((x) => String(x.id) === id);
    const target = a?.target;
    if (!target) return;
    if (target.kind === "station") {
      setSel({ kind: "station", id: target.id });
      setFocus(STATIONS[target.id].line);
    } else if (target.kind === "tunnel") {
      if (!locked) armTunnel(target.id);
      else setFocus(TUNNELS[target.id].line);
    } else setFocus(target.id);
  };

  const play = () => {
    setRange("live");
    setReplaying(false);
    setFocus(TUNNELS[SCENARIO_TUNNEL].line);
    setM(startScenario);
  };

  /* ---------------------------------------------------------------- derived view */

  const alerts: Alert[] = m.alerts
    .filter((a) => a.t <= viewT)
    .slice(0, 30)
    .map((a) => ({ id: String(a.id), status: a.status, time: clock(a.t), title: a.title, detail: a.detail }));
  const crowdedNow = STATIONS.flatMap((st) =>
    [0, 1].map((dir) => ({ st, dir, d: frame.dens[st.id * 3 + dir] })).filter((x) => x.d >= CROWD_SAFE),
  ).sort((a, b) => b.d - a.d);
  const closedEntries = STATIONS.filter((st) => m.entryClosed[st.id]);
  /** A tile note that only shows when the KPI row is wide enough to keep it on the same line as the change. */
  const wide = (text: string) => <span className="hidden @[60rem]:inline">{text}</span>;
  const heroHeight = narrow ? "h-[440px]" : "h-[500px]";

  /* ---------------------------------------------------------------- render */

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <StatusBar
        label="Network status"
        status={status}
        title={head.title}
        detail={head.detail}
        meta={clock(viewT, true)}
        // Important, because `cn` joins classes without merging and the kit's own border and fill come later in the CSS.
        className={cn(emergency && "border-[#e5384c]! bg-[#e5384c]/10! dark:border-[#ff5d6c]! dark:bg-[#ff5d6c]/12!")}
      >
        <TimeControl value={range} onChange={chooseRange} />
        <ScenarioButton playing={playing} progress={progress} duration={SCENARIO_TICKS} onPlay={play} onStop={() => setM(stopScenario)} label="Play tunnel smoke drill" />
      </StatusBar>
      {replay && (
        <ReplayBar
          index={at}
          max={m.frames.length - 1}
          label={`${clock(viewT, true)}, ${Math.round((m.frames[m.frames.length - 1].t - viewT) / 60)} min ago`}
          playing={replaying}
          onScrub={(i) => {
            setReplaying(false);
            setCursor(i);
          }}
          onToggle={() => setReplaying((p) => !p)}
        />
      )}

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="Trains running"
          value={fmtInt(kpi.inService)}
          unit={`of ${kpi.timetable}`}
          delta={delta(kpi.inService, before.inService, " in 15 min", true)}
          spark={spark((k) => k.inService)}
          status={kpi.inService < kpi.timetable * 0.85 ? "critical" : kpi.inService < kpi.timetable * 0.97 ? "watch" : "normal"}
          note={wide(`Fleet ${FLEET}`)}
        />
        <KpiTile
          label="On headway"
          value={`${kpi.adherence.toFixed(1)}%`}
          delta={delta(kpi.adherence, before.adherence, " pts", true, 1)}
          spark={spark((k) => k.adherence)}
          status={kpi.adherence < 75 ? "critical" : kpi.adherence < 85 ? "watch" : "normal"}
        />
        <KpiTile
          label="Over 2 min late"
          value={fmtInt(kpi.late)}
          unit={kpi.late === 1 ? "train" : "trains"}
          delta={delta(kpi.late, before.late, " in 15 min", false)}
          spark={spark((k) => k.late)}
          status={kpi.late >= 30 ? "critical" : kpi.late >= 10 ? "watch" : "normal"}
        />
        <KpiTile
          label="Entries today"
          value={fmtCompact(kpi.today)}
          delta={{ text: `+${fmtCompact(Math.max(0, kpi.today - before.today))} in 15 min`, direction: kpi.today > before.today ? "up" : "flat" }}
          spark={spark((k) => k.today)}
          note={wide("Real")}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Line diagram"
          subtitle={`Real ridership, New York, ${REAL_DAY.label}`}
          aside={<Segmented label="Focus line" options={LINE_OPTIONS} value={String(focus)} onChange={(v) => setFocus(Number(v))} />}
        >
          <div className={cn(narrow && "-mx-1 overflow-x-auto px-1 pb-1")} tabIndex={narrow ? 0 : undefined} aria-label={narrow ? "Line diagram, scroll sideways" : undefined} role={narrow ? "region" : undefined}>
            <div className={cn(narrow && "min-w-[920px]")}>
              <LiveChart
                packs={POWER}
                type="dragnode"
                interactive
                label="Line diagram of four New York City subway lines. Stations are circles joined by track sections. Simulated trains above a line run outbound and trains below run back. Train shape and color show lateness. Click any marker for its details"
                className={cn(heroHeight, "w-full")}
                version={`hero-${mode}-${narrow}`}
                build={() => schematicSource(frame, mode, picked, narrow)}
                events={alone ? undefined : heroEvents}
                {...reg("hero")}
              />
            </div>
          </div>
          <Keys label="Line diagram key" className="mt-2">
            <Key shape="triangle" color={statusHex("watch", mode)} label="2 to 5 min late" />
            <Key shape="diamond" color={statusHex("critical", mode)} label="Over 5 min late" />
            <Key shape="square" color={mode === "dark" ? "#9098aa" : "#5a6175"} label="Held or stopped" />
            {!alone && <Key shape="ring" color={SERIES.brand[mode]} label="Tunnel section, click to arm" />}
          </Keys>
          {sel && (
          <div className="mt-3">
            {sel.kind === "train" && !Number.isNaN(frame.pos[sel.id]) ? (
              <TrainCard m={m} frame={frame} id={sel.id} replay={replay} onClose={() => setSel(null)} />
            ) : sel.kind === "station" ? (
              <StationCard m={m} frame={frame} id={sel.id} replay={replay} onEntry={(closed) => setM((s) => setEntry(s, sel.id, closed))} onClose={() => setSel(null)} />
            ) : null}
          </div>
          )}
        </Panel>

        <Panel className="xl:col-span-4" title="Alerts" simulated bodyClassName="min-h-0">
          {/* On wide screens the list fills the height its row neighbour sets, and scrolls. */}
          <div className="relative flex-1 xl:min-h-[320px]">
            <div className="max-h-[440px] overflow-y-auto pr-1 xl:absolute xl:inset-0 xl:max-h-none" tabIndex={0} aria-label="Alert list">
              <AlertRail alerts={alerts} onSelect={onAlert} empty="No alerts in the last hour" />
            </div>
          </div>
        </Panel>

        <Panel
          className={cn("xl:col-span-12", emergency && "border-[#e5384c]! dark:border-[#ff5d6c]!")}
          title="Emergency tools"
          subtitle={armed !== null ? `Armed for ${TUNNELS[armed].code}, ${LINES[TUNNELS[armed].line].name}` : undefined}
          simulated
          aside={
            <label className="flex items-center gap-2">
              <span className="sr-only">Section</span>
              <select
                value={armed ?? ""}
                disabled={locked}
                title={locked ? "Locked while tools are in use" : "Arm the tools for one tunnel section, or click its marker on the line diagram"}
                onChange={(e) => armTunnel(e.target.value === "" ? null : Number(e.target.value))}
                className={cn(CONTROL, "max-w-[220px] min-w-0")}
              >
                <option value="">Not armed</option>
                {TUNNELS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} {t.name}
                  </option>
                ))}
              </select>
            </label>
          }
        >
          <div className={cn("mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 py-2.5", emergency ? "border-[#e5384c]/60 dark:border-[#ff5d6c]/60" : "border-line")}>
            <div className="min-w-0">
              {emergency && inc ? (
                <>
                  <StatusBadge status="critical" label="Emergency mode" />
                  <p className="mt-1 text-sm text-ink">
                    {TUNNELS[inc.tunnel].code} {TUNNELS[inc.tunnel].name}, open <span className="font-mono tabular-nums">{mmssOf(viewT - inc.openedAt)}</span>
                  </p>
                </>
              ) : armed !== null ? (
                <p className="text-sm text-ink">Tools act on {TUNNELS[armed].code} only</p>
              ) : (
                <p className="text-sm text-muted">Arm a section to use the tools</p>
              )}
            </div>
            {emergency ? (
              <ConfirmButton label="Stand down" confirm="Confirm stand down" detail="Closes the incident and resets every tool" disabled={replay} onConfirm={() => setM(standDown)} tone="plain" />
            ) : (
              <ConfirmButton
                label="Declare emergency"
                confirm="Confirm emergency"
                detail={armed !== null ? `Opens emergency mode for ${TUNNELS[armed].code}` : ""}
                disabled={replay || armed === null}
                onConfirm={() => setM(declareEmergency)}
              />
            )}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Emergency tools">
            {TOOL_IDS.map((id, k) => {
              const phase = frame.tools[k];
              const w = toolWord(id, phase);
              const elapsed = phase === 0 ? 0 : viewT - frame.toolSince[k];
              const action = replay ? null : nextAction(m, id);
              return (
                <li key={id} className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-line p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <ToolLamp phase={phase} label={`${TOOL_NAME[id]} lamp, ${w.word}`} />
                    <div className="min-w-0 flex-1">
                      <p className="min-w-0 text-sm font-medium leading-snug text-ink">{TOOL_NAME[id]}</p>
                      <div className="mt-1">
                        <StatusBadge status={w.status} label={w.word} />
                      </div>
                    </div>
                    <span className="shrink-0 text-right tabular-nums" aria-label={`Timer ${mmssOf(elapsed)} against a ${TOOL_TARGET[id]} minute target`}>
                      <span className="block text-lg text-ink">{mmssOf(elapsed)}</span>
                      <span className="block text-note text-muted">of {TOOL_TARGET[id]} min</span>
                    </span>
                  </div>
                  <TimerBar minutes={elapsed / 60} target={TOOL_TARGET[id]} label={`${TOOL_NAME[id]} timer against a ${TOOL_TARGET[id]} minute target`} />
                  {action ? (
                    <ConfirmButton size="sm" label={action.label} confirm={action.confirm} detail={action.detail} onConfirm={() => setM((s) => applyTool(s, id))} tone={phase === 0 ? "danger" : "plain"} />
                  ) : (
                    (phase === 1 || phase === 3) && !replay && <span className="text-note text-muted">Waiting for confirmation</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel className="xl:col-span-12" title="Tunnel environment" subtitle="Six monitored sections" simulated>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <ul className="flex flex-col gap-1.5 md:col-span-2 xl:col-span-1" aria-label="Tunnel sections">
            {TUNNELS.map((tun, i) => {
              const st = tunnelStatus(frame.smoke[i], frame.temp[i]);
              const isArmed = armed === i;
              return (
                <li key={tun.id} className={cn("rounded-xl border px-2.5 py-1.5", isArmed ? "border-brand/70 bg-brand/5" : "border-line")}>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => armTunnel(isArmed ? null : i)}
                      disabled={locked}
                      aria-pressed={isArmed}
                      className="min-h-8 min-w-0 truncate rounded text-left text-sm text-ink transition hover:text-brand disabled:cursor-not-allowed disabled:hover:text-ink"
                      title={locked ? "Locked while tools are in use" : "Arm the emergency tools for this section"}
                    >
                      <span className="font-semibold">{tun.code}</span> <span className="text-muted">{tun.name}</span>
                    </button>
                    {(isArmed || st !== "normal") && <StatusBadge status={st} label={isArmed ? `${st === "normal" ? "Armed" : st === "watch" ? "Watch, armed" : "Critical, armed"}` : undefined} />}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="min-w-0">
            <p className="text-note text-muted">Temperature, °C</p>
            <LiveChart
              packs={CHARTS}
              type="column2d"
              label={`Columns of temperature in each tunnel section against the watch level of ${TEMP_WATCH} °C and the alarm level of ${TEMP_ALARM} °C`}
              className="mt-1 h-[230px] w-full"
              version={`tunnel-temp-${mode}-${narrow}`}
              build={() => tunnelBarSource("temp", frame.temp, TUNNEL_CODES, mode, narrow)}
              {...reg("tunnelTemp")}
            />
          </div>
          <div className="min-w-0">
            <p className="text-note text-muted">Smoke, %/m</p>
            <LiveChart
              packs={CHARTS}
              type="column2d"
              label={`Columns of smoke obscuration in each tunnel section against the watch level of ${SMOKE_WATCH} and the alarm level of ${SMOKE_ALARM} per meter`}
              className="mt-1 h-[230px] w-full"
              version={`tunnel-smoke-${mode}-${narrow}`}
              build={() => tunnelBarSource("smoke", frame.smoke, TUNNEL_CODES, mode, narrow)}
              {...reg("tunnelSmoke")}
            />
          </div>
          </div>
          <Keys label="Tunnel bands key" className="mt-2">
            <Key color={statusHex("watch", mode)} label="Watch band" />
            <Key color={statusHex("critical", mode)} label="Alarm band, opens emergency mode" />
          </Keys>
        </Panel>

        <Panel className="xl:col-span-12" title="Incident timeline" subtitle={inc ? `Tunnel ${TUNNELS[inc.tunnel].code}, ${incOpen ? "open" : "closed"}` : undefined} simulated>
          {inc ? (
            <>
              <LayeredChart
                packs={GANTT}
                type="gantt"
                label={`Gantt chart of incident steps in tunnel ${TUNNELS[inc.tunnel].code}, with elapsed time per step`}
                height={GANTT_ROW * 6 + 64}
                frame={`${inc.id}|${Math.min(viewT, inc.closedAt ?? viewT)}|${mode}|${narrow}`}
                build={(width) => ganttSource(inc, Math.min(viewT, inc.closedAt ?? viewT), mode, narrow, width)}
              />
              <ol className="sr-only">
                {STEP_IDS.map((id) => {
                  const e = stepElapsed(inc, id, Math.min(viewT, inc.closedAt ?? viewT));
                  return (
                    <li key={id}>
                      {STEP_LABEL[id]}: {stepState(inc, id, viewT)}
                      {e !== null ? `, ${mmssOf(e)}` : ""}
                    </li>
                  );
                })}
              </ol>
              <div className={cn("mt-3 grid grid-cols-1 items-center gap-3 border-t border-line pt-3", inc.train !== null && "sm:grid-cols-[200px_1fr]")}>
                {inc.train !== null && (
                <LiveChart
                  packs={WIDGETS}
                  type="angulargauge"
                  label="Dial of passengers detrained from the stopped train"
                  className="mx-auto h-[150px] w-full max-w-[220px]"
                  version={`detrain-${mode}-${inc.id}-${Math.round(inc.onboard)}`}
                  build={() => detrainSource(frame.detrained, inc.onboard, mode)}
                  {...reg("detrain")}
                />
                )}
                <dl className="grid grid-cols-2 gap-3">
                  {inc.train !== null ? (
                    <Reading label="Detrained" value={fmtInt(frame.detrained)} unit={`of ${fmtInt(inc.onboard)}`} note={`Train ${trainNumber(inc.train)}`} />
                  ) : (
                    <Reading
                      label="Steps done"
                      value={String(STEP_IDS.filter((id) => stepState(inc, id, Math.min(viewT, inc.closedAt ?? viewT)) === "done").length)}
                      unit={`of ${STEP_IDS.filter((id) => stepState(inc, id, Math.min(viewT, inc.closedAt ?? viewT)) !== "skipped").length}`}
                    />
                  )}
                  <Reading label="Open for" value={mmssOf(Math.min(viewT, inc.closedAt ?? viewT) - inc.openedAt)} unit="min" note={incOpen ? "Still open" : `Closed ${clock(inc.closedAt ?? viewT)}`} />
                </dl>
              </div>
            </>
          ) : (
            <EmptyNote>No incident in the last hour</EmptyNote>
          )}
        </Panel>

        <Panel
          className="xl:col-span-8"
          title="Train graph"
          subtitle={range === "24h" ? `${focusLine.name}, against the timetable` : `${focusLine.name}, ${range === "1h" ? "last hour" : "last 40 min"}`}
          simulated
          aside={
            range === "24h" ? undefined : (
              <Segmented
                label="Direction"
                options={[
                  { value: "0", label: `To ${focusLine.ends[1]}` },
                  { value: "1", label: `To ${focusLine.ends[0]}` },
                ]}
                value={String(graphDir)}
                onChange={(v) => setGraphDir(v === "1" ? 1 : 0)}
              />
            )
          }
        >
          <div onPointerEnter={() => setGraphHover(true)} onPointerLeave={() => setGraphHover(false)}>
            <LiveChart
              packs={ZOOM}
              type="zoomline"
              interactive
              label={`Train graph for the ${focusLine.name}: time across, distance along the line up. Dashed lines are the timetable, solid lines are where trains actually ran`}
              className="h-[320px] w-full"
              version={`graph-${mode}-${narrow}-${range === "24h" ? "count" : "paths"}`}
              build={() => (range === "24h" ? trainCountSource(m.buckets.slice(-288), focusLine, mode, narrow) : trainGraphSource(m.frames, m.t0, focusLine, graphDir, graphWindow, mode, narrow))}
              {...reg("graph")}
            />
          </div>
          {graphHover && <p className="mt-1 text-note text-muted">Updates paused while you point at the chart</p>}
          <Keys label="Train graph key" className="mt-2">
            {range === "24h" ? (
              <>
                <Key shape="dash" color={SERIES.planned[mode]} label="Timetable" />
                <Key shape="line" color={LINE_COLORS[mode][focus]} label="Running" />
              </>
            ) : (
              <>
                <Key shape="dash" color={SERIES.planned[mode]} label="Timetable" />
                <Key shape="line" color={statusHex("watch", mode)} label="Late" />
                <Key shape="line" color={statusHex("critical", mode)} label="Over 5 min late" />
              </>
            )}
          </Keys>
        </Panel>

        <Panel className="xl:col-span-4" title="Gate flows" subtitle={range === "24h" ? "Real entries, half-hourly over 24 h" : "Real entries, per 5 min"}>
          <LiveChart
            packs={WIDGETS}
            type="realtimecolumn"
            label="Columns of gate entries and exits across the network for each five-minute window"
            className="h-[280px] w-full xl:h-[320px]"
            version={`gates-${mode}-${narrow}-${range}`}
            build={() => {
              built.current.gates = gateBuckets.at(-1)?.t ?? 0;
              return gateSource(gateBuckets, mode, narrow, range === "live");
            }}
            {...reg("gates")}
          />
          <Keys label="Gate flows key" className="mt-2">
            <Key color={SERIES.entries[mode]} label="Entries" />
            <Key color={SERIES.exits[mode]} label="Exits, modeled" />
          </Keys>
          {closedEntries.length > 0 && (
            <p className="mt-2 text-note text-muted">
              {closedEntries.length} {closedEntries.length === 1 ? "station is" : "stations are"} exit only
            </p>
          )}
        </Panel>
        <Panel className="xl:col-span-12" title="Platform crowding" subtitle={`${focusLine.name}, people per m², from real entries`} simulated>
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label={`Heat map of crowd density on each ${focusLine.name} platform and ticket hall. Click a cell for the station`}
            className={narrow ? "h-[660px] w-full" : "h-[240px] w-full xl:h-[300px]"}
            version="heat"
            events={heatEvents}
            build={() => heatSource(frame, focusLine, mode, narrow)}
            {...reg("heat")}
          />
          <Keys label="Crowding key" className="mt-2">
            {heatKey(mode)
              .slice(-2)
              .map((k) => (
                <Key key={k.label} color={k.color} label={k.label} />
              ))}
          </Keys>
          <div className="mt-3 grid gap-2 border-t border-line pt-3 lg:grid-cols-2">
            {crowdedNow.length === 0 && closedEntries.length === 0 && (
              <p className="flex items-center gap-2 text-sm text-muted lg:col-span-2">
                <StatusIcon status="normal" /> Every platform below {CROWD_SAFE} people per m²
              </p>
            )}
            {crowdedNow.slice(0, 4).map(({ st, dir, d }) => (
              <div key={`${st.id}-${dir}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5384c]/50 px-3 py-2 dark:border-[#ff5d6c]/50">
                <div className="min-w-0">
                  <StatusBadge status="critical" label={`${d.toFixed(1)} per m²`} />
                  <p className="mt-1 truncate text-sm text-ink">
                    {st.name}, {LINES[st.line].code}
                  </p>
                </div>
                {m.entryClosed[st.id] ? (
                  <span className="text-note text-muted">Entry closed</span>
                ) : (
                  <ConfirmButton size="sm" label="Close station entry" confirm="Confirm close" detail={`Sets ${st.name} gates to exit only`} disabled={replay} onConfirm={() => setM((s) => setEntry(s, st.id, true))} />
                )}
              </div>
            ))}
            {closedEntries.map((st) => (
              <div key={`closed-${st.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                <div className="min-w-0">
                  <StatusBadge status="watch" label="Entry closed" />
                  <p className="mt-1 truncate text-sm text-ink">{st.name}</p>
                </div>
                <ConfirmButton size="sm" label="Reopen entry" confirm="Confirm reopen" detail={`Opens ${st.name} gates both ways`} disabled={replay} tone="plain" onConfirm={() => setM((s) => setEntry(s, st.id, false))} />
              </div>
            ))}
          </div>
        </Panel>

      </div>
      <p className="text-note text-muted">
        Station entries are real, from {REAL_DAY.weekday} {REAL_DAY.label}. Everything else is simulated, trains included. Sources:{" "}
        <a href={REAL_SOURCES[0].url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          MTA ridership data
        </a>
        ,{" "}
        <a href={REAL_SOURCES[3].url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          Time Out New York
        </a>
      </p>
    </div>
  );
}

function TrainCard({ m, frame, id, replay, onClose }: { m: Metro; frame: Frame; id: number; replay: boolean; onClose: () => void }) {
  const line = LINES[TRAIN_LINE[id]];
  const late = frame.late[id];
  const held = frame.held[id];
  const status: Status = held === 2 ? "critical" : lateStatus(late);
  const stops = replay ? [] : nextStops(m, id, 3);
  return (
    <Card title={`Train ${trainNumber(id)}`} aside={<StatusBadge status={status} label={held === 2 ? "Stopped in section" : held === 1 ? "Held" : late <= 60 ? "On time" : `${Math.round(late / 60)} min late`} />} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Reading label="Line" value={line.code} note={line.name} />
        <Reading label="Driver" value={driverOf(id)} />
        <Reading label="Load" value={`${frame.load[id]}%`} note={`${fmtInt((frame.load[id] / 100) * 1000)} on board`} status={frame.load[id] >= 95 ? "watch" : null} />
      </dl>
      {!replay && <p className="mt-2 text-sm text-ink">{trainWhere(m, id)}</p>}
      <p className="mt-3 text-note text-muted">Next stops</p>
      {stops.length ? (
        <ol className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {stops.map((s, i) => (
            <li key={`${i}-${s.name}`} className="text-ink">
              {s.name} <span className="text-note tabular-nums text-muted">{clock(s.at)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-1 text-sm text-muted">Next stops show in Live</p>
      )}
    </Card>
  );
}

function StationCard({ m, frame, id, replay, onEntry, onClose }: { m: Metro; frame: Frame; id: number; replay: boolean; onEntry: (closed: boolean) => void; onClose: () => void }) {
  const st = STATIONS[id];
  const line = LINES[st.line];
  const [back, out] = line.ends;
  const dens = [frame.dens[id * 3], frame.dens[id * 3 + 1], frame.dens[id * 3 + 2]];
  const worst: Status = crowdStatus(Math.max(dens[0], dens[1]));
  const closed = !!m.entryClosed[id];
  return (
    <Card title={st.name} aside={worst !== "normal" && <StatusBadge status={worst} label={worst === "critical" ? "Above safe level" : "Busy"} />} onClose={onClose}>
      <p className="text-note text-muted">People per m²</p>
      <dl className="mt-1 grid grid-cols-3 gap-2 sm:max-w-md">
        <Reading label={`To ${out}`} value={dens[0].toFixed(2)} status={crowdStatus(dens[0])} />
        <Reading label={`To ${back}`} value={dens[1].toFixed(2)} status={crowdStatus(dens[1])} />
        <Reading label="Ticket hall" value={dens[2].toFixed(2)} />
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {closed ? (
          <ConfirmButton size="sm" label="Reopen entry" confirm="Confirm reopen" detail={`Opens ${st.name} gates both ways`} disabled={replay} tone="plain" onConfirm={() => onEntry(false)} />
        ) : (
          <ConfirmButton size="sm" label="Close station entry" confirm="Confirm close" detail={`Sets ${st.name} gates to exit only`} disabled={replay} onConfirm={() => onEntry(true)} />
        )}
        <p className="text-note text-muted">Real gate entries {fmtInt(stationRate(id, frame.t) * 3600)} an hour</p>
      </div>
    </Card>
  );
}
