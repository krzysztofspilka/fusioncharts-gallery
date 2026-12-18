"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance } from "@/lib/fusion";
import {
  AlertRail,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBadge,
  StatusIcon,
  statusHex,
  statusText,
  TimeControl,
  useNarrow,
  useReducedMotion,
  useScenario,
  useSimulation,
  useTick,
  type Alert,
  type Delta,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import { CIRCUIT, TRACK_M } from "@/components/dashboards/F1PitWall.track";
import {
  boundaryAt,
  clock,
  COMPOUNDS,
  createRace,
  DRIVERS,
  endScript,
  LAPS,
  lapClock,
  lapEndTime,
  lapTime,
  leaderCross,
  leaderLapsDone,
  LIVE_FROM,
  orderAt,
  OURS,
  RACE_NAME,
  rejoinAt,
  scenarioRace,
  SECTORS,
  SEED,
  step,
  teamAt,
  TICK_MS,
  TRACK_LABEL,
  TRACK_STATUS,
  trackAt,
  windowOf,
  type Race,
  type Snap,
} from "@/components/dashboards/F1PitWall.sim";
import {
  brakesSource,
  carColor,
  COLOR,
  COMPOUND_COLOR,
  energySource,
  ganttSource,
  lapTraceSource,
  liveSample,
  paceSource,
  paceSpread,
  REJOIN_MAX,
  REJOIN_WORD,
  rejoinStatus,
  RPM_COLOR,
  SECTOR_COLOR,
  sectorMatrix,
  sectorSource,
  stampMs,
  TELE_POINTS,
  teleFeed,
  teleSource,
  TRACE_SCHEMA,
  traceCars,
  traceRows,
  traceSource,
  trackSource,
  tyreHeatSource,
  wxFeed,
  wxSource,
  wxWindow,
  ZOOM_CORNERS,
  type CornerView,
  type FieldView,
} from "@/components/dashboards/F1PitWall.charts";
import { BatteryBar, CompoundChip, GapBullet, Key, KeyList, LABEL, PitChips, PitDetail, PixelChart, RaceTrace, Reading, RejoinLabel, ReplayBar } from "@/components/dashboards/F1PitWall.parts";

const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];
const GANTT: Pack[] = ["gantt"];

/** Race seconds shown on the trace and laps shown on the trends for each time range. */
const TRACE_WINDOW: Record<Exclude<TimeRange, "replay">, number> = { live: 12 * 93, "1h": 3600, "24h": Infinity };
const TREND_LAPS: Record<Exclude<TimeRange, "replay">, number> = { live: 10, "1h": 39, "24h": LAPS };
const WX_WINDOW: Record<Exclude<TimeRange, "replay">, number> = { live: 1800, "1h": 3600, "24h": 86400 };

type Charts = Record<string, FusionChartInstance | undefined>;

const signed = (n: number, digits = 1) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(digits)}`;

function snapsUpTo(snaps: Snap[], lap: number): Snap[] {
  return snaps.filter((s) => s.lap <= lap);
}

/** Everything the header tiles show, for the live race or a replayed lap. */
function tiles(r: Race, slot: number, T: number, replayLap: number | null, trendLaps: number) {
  const tc = r.team[slot];
  const c = r.cars[tc.car];
  const lead = leaderCross(r, T);
  const leaderLap = Math.min(LAPS, Math.floor((lead.length - 1) / SECTORS) + 1);
  const all = replayLap === null ? tc.snaps : snapsUpTo(tc.snaps, replayLap);
  const trend = all.slice(-trendLaps);
  const last = all[all.length - 1] ?? null;
  const track = trackAt(r, T);
  const live = replayLap === null;
  const team = teamAt(r, slot, replayLap);
  const doneLaps = Math.floor(Math.max(0, boundaryAt(c, T)) / SECTORS);
  const compound = live ? c.stints[c.stints.length - 1].c : (last?.c ?? c.stints[0].c);
  const age = live ? c.age : (last?.age ?? 0);
  const window = live ? windowOf(r, c, track) : (last?.window ?? { open: false, text: "No data" });
  return { tc, c, leaderLap, trend, last, track, live, team, doneLaps, compound, age, window };
}

export default function F1PitWall() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [race, setRace] = useSimulation(() => createRace(SEED, LIVE_FROM), step, TICK_MS);
  const scenario = useScenario(90);
  const [range, setRange] = useState<TimeRange>("live");
  const [slot, setSlot] = useState<0 | 1>(0);
  const [rivalPick, setRivalPick] = useState<number | null>(null);
  const [corner, setCorner] = useState<CornerView>("lap");
  const [field, setField] = useState<FieldView>("top");
  const [replayLap, setReplayLap] = useState<number | null>(null);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [pitPick, setPitPick] = useState<string | null>(null);
  /** A window the visitor dragged on the trace, in race seconds. */
  const [selection, setSelection] = useState<{ from: number; to: number; atEdge: boolean } | null>(null);

  const charts = useRef<Charts>({});
  const keys = useRef<Record<string, string>>({});
  const latest = useRef(race);
  const simAt = useRef({ tick: race.tick, at: 0 });
  const version = `${mode}-${narrow ? "n" : "w"}`;
  const focus = OURS[slot];

  // When the scenario finishes, hand the race back to normal running.
  useTick(
    () => {
      if (!scenario.done) return;
      scenario.stop();
      setRace(endScript);
    },
    250,
    scenario.done,
  );

  const lapsDone = leaderLapsDone(race);
  const replay = range === "replay";
  const rLap = replay ? Math.max(1, Math.min(replayLap ?? Math.max(1, lapsDone - 1), Math.max(1, lapsDone))) : null;
  const T = rLap !== null ? lapEndTime(race, rLap) : race.t;

  useTick(
    () => {
      setReplayLap((l) => {
        const next = (l ?? 1) + 1;
        if (next >= leaderLapsDone(latest.current)) setReplayPlaying(false);
        return Math.min(next, Math.max(1, leaderLapsDone(latest.current)));
      });
    },
    1200,
    replay && replayPlaying,
  );

  const order = useMemo(() => orderAt(race, T), [race, T]);

  const myPos = order.indexOf(focus) + 1;
  const autoRival = myPos > 1 ? order[myPos - 2] : order[1];
  const rival = rivalPick !== null && rivalPick !== OURS[0] && rivalPick !== OURS[1] ? rivalPick : autoRival;
  const trendLaps = replay ? 10 : TREND_LAPS[range as Exclude<TimeRange, "replay">];
  const k = tiles(race, slot, T, rLap, trendLaps);
  const rejoin = rejoinAt(race, focus, T);
  const track = trackAt(race, T);
  const lead = leaderCross(race, T);
  const leaderBoundary = lead.length - 1;
  const leaderLap = Math.min(LAPS, Math.floor(leaderBoundary / SECTORS) + 1);
  const finished = race.finishedAt !== null && T >= race.finishedAt;
  const traceList = traceCars(race, order, field, rival);
  const winFrom = replay ? Math.max(0, T - TRACE_WINDOW.live) : Math.max(0, T - TRACE_WINDOW[range as Exclude<TimeRange, "replay">]);
  const scPeriod = [...race.periods].reverse().find((p) => p.from <= T);
  const flashing = !reduced && !replay && (track === "sc" || track === "vsc") && scPeriod !== undefined && race.t - scPeriod.from < race.step * 8;
  const focusColor = focus === OURS[0] ? COLOR.a[mode] : COLOR.b[mode];

  useEffect(() => {
    latest.current = race;
    if (simAt.current.tick !== race.tick) simAt.current = { tick: race.tick, at: performance.now() };
  }, [race]);

  // Live telemetry streams at 10 Hz between simulation ticks, straight into the chart.
  useTick(
    () => {
      const chart = charts.current.tele;
      const r = latest.current;
      if (!chart) return;
      const c = r.cars[focus];
      if (c.done || c.out !== null) return;
      const phase = Math.min(1, Math.max(0, (performance.now() - simAt.current.at) / TICK_MS));
      const dist = c.d + (phase * r.step) / Math.max(1, c.st);
      const s = liveSample(r, focus, dist, r.t);
      chart.feedData(teleFeed(s, r.t + phase * r.step, narrow));
    },
    100,
    !replay,
  );

  const drop = useCallback((name: string) => {
    charts.current[name] = undefined;
    delete keys.current[name];
  }, []);
  const keep = useCallback((name: string, chart: FusionChartInstance) => {
    charts.current[name] = chart;
  }, []);

  const lapInput = useMemo(() => {
    const c = race.cars[focus];
    const done = Math.floor(Math.max(0, boundaryAt(c, T)) / SECTORS);
    let lap: number | null = null;
    for (let l = done; l >= 1; l--) {
      if (lapTime(race.cars[focus], l) !== null) {
        lap = l;
        break;
      }
    }
    const rc = race.cars[rival];
    let rivalLap: number | null = null;
    let rivalTime: number | null = null;
    const rivalDone = Math.floor(Math.max(0, boundaryAt(rc, T)) / SECTORS);
    for (let l = 2; l <= rivalDone; l++) {
      const t = lapTime(rc, l);
      if (t !== null && (rivalTime === null || t < rivalTime) && t < 120) {
        rivalTime = t;
        rivalLap = l;
      }
    }
    const lt = lap !== null ? lapTime(c, lap) : null;
    const lapStart = lap !== null ? (c.cross[(lap - 1) * SECTORS] ?? 0) : 0;
    return { focus, lap, lapTime: lt, lapTrack: trackAt(race, lapStart + (lt ?? 0) / 2), rival, rivalLap, rivalTime };
  }, [race, focus, rival, T]);

  const sectors = useMemo(() => sectorMatrix(race, T, order), [race, T, order]);
  const spread = useMemo(() => paceSpread(race, T, order, replay ? 10 : TREND_LAPS[range as Exclude<TimeRange, "replay">]), [race, T, order, replay, range]);
  const energy = useMemo(() => {
    const rows = race.team[slot].energy.filter((e) => e.lap <= (rLap ?? LAPS));
    return rows.slice(-(replay ? 10 : TREND_LAPS[range as Exclude<TimeRange, "replay">]));
  }, [race, slot, rLap, replay, range]);
  const wxRows = useMemo(() => wxWindow(race.wx, T, replay ? WX_WINDOW.live : WX_WINDOW[range as Exclude<TimeRange, "replay">]), [race.wx, T, replay, range]);

  // Push data into the drawn charts. Each chart has a key; it is redrawn only when its key changes.
  useEffect(() => {
    const c = charts.current;
    const set = (name: string, key: string, build: () => object) => {
      const chart = c[name] as (FusionChartInstance) | undefined;
      if (!chart || chart.disposed || keys.current[name] === key) return;
      keys.current[name] = key;
      chart.setJSONData(build());
    };
    const sec = `${race.seed}-${Math.floor(race.tick / 2)}`;
    const lapKey = `${race.seed}-${leaderLap}`;
    set("sectors", `${race.seed}-${leaderBoundary}|${focus}|${rival}|${mode}|${narrow}`, () => sectorSource(sectors, order, focus, rival, mode, narrow));
    set("pace", `${lapKey}|${range}|${rLap}|${focus}|${mode}|${narrow}`, () => paceSource(spread, focus, mode, narrow));
    set("energy", `${race.seed}|${energy.length}|${energy[energy.length - 1]?.lap}|${slot}|${range}|${mode}|${narrow}`, () => energySource(energy, focus, mode, narrow));
    set("lapTrace", `${race.seed}|${lapInput.lap}|${focus}|${rival}|${lapInput.rivalLap}|${corner}|${mode}|${narrow}`, () => lapTraceSource(lapInput, corner, mode, narrow));
    const tempKey = replay ? `r${rLap}` : String(sec);
    set("tyres", `${tempKey}|${slot}|${mode}|${narrow}`, () => tyreHeatSource(k.team.tyre, k.team.c, mode, narrow));
    set("brakes", `${tempKey}|${slot}|${mode}`, () => brakesSource(k.team.brake, mode));
    set("track", `${replay ? `r${rLap}` : sec}|${focus}|${rival}|${mode}|${narrow}`, () => trackSource(race, T, order, focus, rival, mode, narrow));
    // Weather: a fresh window when the range changes, then one new sample every 30 race seconds.
    const wxKey = `${range}|${rLap}|${mode}|${narrow}`;
    const wx = c.wx;
    if (wx) {
      if (keys.current.wx !== wxKey) {
        keys.current.wx = wxKey;
        keys.current.wxFed = String(wxRows[wxRows.length - 1]?.t ?? 0);
        wx.setJSONData(wxSource(wxRows, mode, narrow));
      } else if (!replay) {
        const lastFed = Number(keys.current.wxFed ?? 0);
        for (const w of race.wx) if (w.t > lastFed) wx.feedData(wxFeed(w));
        keys.current.wxFed = String(race.wx[race.wx.length - 1].t);
      }
    }
  });

  // The Gantt is redrawn from scratch when its data changes: FusionCharts never settles a Gantt fed through setJSONData.
  const ganttKey = `${version}|${race.seed}-${leaderLap}|${race.pits.length}|${focus}|${rival}|${rLap}`;
  const traceKey = `${race.seed}|${leaderBoundary}|${field}|${rival}|${range}|${rLap}|${race.periods.length}|${race.pits.length}`;
  const buildTrace = useCallback(async () => {
    const r = latest.current;
    const rows = traceRows(r, T, traceList);
    const table = await makeDataTable(rows, TRACE_SCHEMA);
    // Keep a window the visitor dragged to unless it ends at the live edge, where it follows the race.
    let from = winFrom;
    let to = T;
    if (selection && !replay) {
      const width = selection.to - selection.from;
      if (selection.atEdge) from = Math.max(0, T - width);
      else {
        from = selection.from;
        to = Math.min(T, selection.to);
      }
    }
    return traceSource(table, r, T, traceList, rival, from, to, rLap, mode, narrow);
  }, [T, traceList, winFrom, rival, rLap, mode, narrow, selection, replay]);

  const pickMarker = useCallback(
    (start: number) => {
      const r = latest.current;
      let best: { id: string; d: number } | null = null;
      for (const p of r.pits) {
        const d = Math.abs(stampMs(p.t) - start);
        if (d < 5000 && (!best || d < best.d)) best = { id: p.id, d };
      }
      if (best) setPitPick(best.id);
    },
    [setPitPick],
  );
  const onSelection = useCallback((fromMs: number, toMs: number) => {
    const zero = stampMs(0);
    const from = (fromMs - zero) / 1000;
    const to = (toMs - zero) / 1000;
    const now = latest.current.t;
    setSelection({ from, to, atEdge: now - to < Math.max(45, (to - from) * 0.04) });
  }, []);

  const changeRange = (next: TimeRange) => {
    setRange(next);
    setSelection(null);
    setReplayPlaying(false);
    if (next === "replay") setReplayLap(Math.max(1, lapsDone - 1));
  };
  const play = () => {
    scenario.play();
    setRace(scenarioRace());
    setRange("live");
    setSelection(null);
    setReplayLap(null);
    setPitPick(null);
    keys.current = {};
  };
  const stop = () => {
    scenario.stop();
    setRace(endScript);
  };

  const trackEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "");
        const n = id.startsWith("car") ? Number(id.slice(3)) : NaN;
        if (Number.isFinite(n) && n !== OURS[0] && n !== OURS[1]) setRivalPick(n);
      },
    }),
    [],
  );

  const alerts: Alert[] = race.notes
    .filter((n) => n.t <= T)
    .slice(0, 24)
    .map((n) => ({ id: n.id, status: n.status, time: `L${n.lap} ${clock(n.t).slice(0, 5)}`, title: n.title, detail: n.detail }));
  const selectAlert = (id: string) => {
    const n = race.notes.find((x) => x.id === id);
    if (!n) return;
    if (n.pit) setPitPick(n.pit);
    setRange("replay");
    setReplayPlaying(false);
    setReplayLap(Math.max(1, Math.min(lapsDone, n.lap)));
  };

  const watchedStops = race.pits.filter((p) => p.t <= T && (p.car === OURS[0] || p.car === OURS[1] || p.car === rival));
  const picked = race.pits.find((p) => p.id === pitPick) ?? null;

  /* ---------------- header tiles ---------------- */
  const pos = myPos;
  const startPos = k.trend[0]?.pos ?? pos;
  const gained = startPos - pos;
  const lastLap = k.last?.last ?? null;
  const best = k.last?.best ?? null;
  const ahead = k.live ? intervalAhead(race, focus, order, T) : (k.last?.ahead ?? null);
  const behind = k.live ? intervalBehind(race, focus, order, T) : (k.last?.behind ?? null);
  const prevAhead = k.trend.length > 1 ? k.trend[k.trend.length - 2].ahead : null;
  const aheadDelta = ahead !== null && prevAhead !== null && k.last?.ahead !== undefined && k.last.ahead !== null ? k.last.ahead - prevAhead : null;
  const life = COMPOUNDS[k.compound].life;
  const tyreStatus: Status = k.age > life + 2 ? "critical" : k.age > life - 4 ? "watch" : "normal";
  const soc = k.team.soc;
  const socStatus: Status = soc < 12 ? "critical" : soc < 20 ? "watch" : "normal";
  const socPrev = k.trend.length > 1 ? k.trend[k.trend.length - 2].soc : null;
  const lapsLeft = finished ? 0 : Math.max(0, LAPS - (rLap ?? leaderLap));
  const avgLap = (() => {
    const times = k.trend.map((s) => s.last).filter((t) => t > 0 && t < 120);
    return times.length ? times.reduce((a, b) => a + b, 0) / times.length : 92;
  })();
  const stint = k.trend.filter((s) => s.c === k.compound && s.age > 0).map((s) => s.last).filter((t) => t < 120);
  const lastDelta: Delta | undefined =
    lastLap !== null && best !== null && Number.isFinite(best)
      ? lastLap - best < 0.0005
        ? { text: "Personal best", direction: "flat" }
        : { text: `${signed(lastLap - best, 3)} s to PB`, direction: "up", good: false }
      : undefined;

  const trackStatus = TRACK_STATUS[track];
  const lapText = rLap !== null ? `End of lap ${rLap} of ${LAPS}` : `Lap ${leaderLap} of ${LAPS}`;
  const headline = finished
    ? "Chequered flag"
    : track === "sc"
      ? `${lapText}, safety car deployed`
      : track === "vsc"
        ? `${lapText}, virtual safety car`
        : track === "yellow"
          ? `${lapText}, yellow flag`
          : `${lapText}, green flag`;

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Race status"
        className={cn(
          "relative overflow-hidden rounded-2xl border bg-surface transition-colors duration-300",
          trackStatus === "normal" ? "border-line" : trackStatus === "watch" ? "border-[#e08e0b] [[data-theme=dark]_&]:border-[#f5a623]" : "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]",
        )}
      >
        {flashing && <div aria-hidden="true" className="pointer-events-none absolute inset-0 animate-pulse bg-[#f5a623]/20 [animation-duration:0.8s]" />}
        <div className="relative flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <StatusIcon status={trackStatus} className="mt-1.5 size-5" />
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {headline}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
                <StatusBadge status={trackStatus} label={TRACK_LABEL[track]} />
                <span>
                  {RACE_NAME}, {CIRCUIT} {(TRACK_M / 1000).toFixed(2)} km
                </span>
                <span className="font-mono tabular-nums text-ink">{clock(T)}</span>
                <span className="rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Simulated</span>
                {replay && <StatusBadge status="offline" label={`Replaying lap ${rLap}`} />}
                {scenario.playing && <span className="text-xs text-muted">Scenario running at 10 times race speed</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Driver"
              value={String(slot)}
              onChange={(v) => setSlot(v === "1" ? 1 : 0)}
              options={OURS.map((i, n) => ({ value: String(n), label: `${DRIVERS[i].short} #${DRIVERS[i].no}` }))}
            />
            <TimeControl value={range} onChange={changeRange} />
            <ScenarioButton playing={scenario.playing} progress={scenario.progress} onPlay={play} onStop={stop} label="Play safety car" />
          </div>
        </div>
      </section>

      <KpiGrid count={8}>
        <KpiTile
          label="Position"
          value={`P${pos}`}
          unit={`of ${order.filter((i) => !(race.cars[i].outT !== null && (race.cars[i].outT ?? 0) <= T)).length}`}
          delta={{ text: gained === 0 ? `Held since lap ${k.trend[0]?.lap ?? leaderLap}` : `${Math.abs(gained)} since lap ${k.trend[0]?.lap ?? leaderLap}`, direction: gained > 0 ? "up" : gained < 0 ? "down" : "flat", good: gained > 0 }}
          spark={k.trend.map((s) => -s.pos)}
        />
        <KpiTile
          label="Ahead and behind"
          value={`${ahead === null ? "Leader" : ahead.toFixed(1)}${behind === null ? "" : ` / ${behind.toFixed(1)}`}`}
          unit={ahead === null && behind === null ? undefined : "s"}
          delta={aheadDelta === null ? undefined : { text: `${signed(aheadDelta)} s to car ahead`, direction: aheadDelta < -0.05 ? "down" : aheadDelta > 0.05 ? "up" : "flat", good: aheadDelta < 0 }}
          note={aheadDelta === null ? `${myPos > 1 ? DRIVERS[order[myPos - 2]].code : "Clear"} ahead` : undefined}
          spark={k.trend.map((s) => s.ahead ?? 0)}
        />
        <KpiTile label="Last lap" value={lastLap ? lapClock(lastLap) : "No time"} delta={lastDelta} note={!lastDelta && best ? `PB ${lapClock(best)}` : undefined} spark={k.trend.map((s) => s.last).filter((t) => t < 120)} />
        <KpiTile
          label="Tyres"
          value={COMPOUNDS[k.compound].name}
          unit={`${k.age} laps`}
          status={tyreStatus}
          note={tyreStatus === "normal" ? `Life about ${life} laps` : k.age > life ? "Past expected life" : "Near expected life"}
          spark={stint.length > 1 ? stint : undefined}
        />
        <KpiTile
          label="Battery"
          value={soc.toFixed(0)}
          unit="%"
          status={socStatus}
          delta={socPrev !== null && k.last ? { text: `${signed(k.last.soc - socPrev, 0)} pts last lap`, direction: k.last.soc - socPrev > 0.5 ? "up" : k.last.soc - socPrev < -0.5 ? "down" : "flat", good: k.last.soc - socPrev > 0 } : undefined}
          spark={k.trend.map((s) => s.soc)}
        />
        <KpiTile label="Pit window" value={k.window.open ? "Open" : "Closed"} note={k.window.text} />
        <KpiTile label="Track status" value={TRACK_LABEL[track]} status={trackStatus} note={scPeriod ? `Since lap ${scPeriod.lap}` : undefined} />
        <KpiTile label="Laps remaining" value={String(lapsLeft)} unit={`of ${LAPS}`} note={finished ? "Race complete" : `About ${Math.round((lapsLeft * avgLap) / 60)} min to go`} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Race trace"
          subtitle={replay ? `Every car to the end of lap ${rLap}` : range === "live" ? "Gap to the leader, last 12 laps" : range === "1h" ? "Gap to the leader, last hour" : "Gap to the leader, whole race"}
          aside={
            <Segmented
              label="Cars on the trace"
              value={field}
              onChange={setField}
              options={[
                { value: "top", label: "Top 10" },
                { value: "all", label: "All 22" },
              ]}
            />
          }
        >
          {replay && rLap !== null && (
            <div className="mb-3">
              <ReplayBar lap={rLap} max={Math.max(1, lapsDone)} playing={replayPlaying} onLap={(l) => setReplayLap(l)} onToggle={() => setReplayPlaying((p) => !p)} />
            </div>
          )}
          <RaceTrace
            version={version}
            dataKey={traceKey}
            build={buildTrace}
            label={`Race trace of the gap to the leader for ${traceList.length} cars, with pit stops and safety car periods marked. Click a pit marker for its details`}
            className="h-[320px] w-full sm:h-[380px] xl:h-[420px]"
            onMarker={pickMarker}
            onSelection={onSelection}
          />
          <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <KeyList label="Race trace key">
              <Key color={COLOR.a[mode]} label={DRIVERS[OURS[0]].short} />
              <Key color={COLOR.b[mode]} label={DRIVERS[OURS[1]].short} />
              <Key color={COLOR.rival[mode]} label={`${DRIVERS[rival].short}, rival`} />
              <Key color={COLOR.field[mode]} label="Rest of the field" />
              <Key color={COLOR.rival[mode]} label="Safety car period" kind="band" />
            </KeyList>
            <PitChips stops={watchedStops} picked={pitPick} onPick={(id) => setPitPick((cur) => (cur === id ? null : id))} colorOf={(car) => carColor(car, rival, mode)} />
          </div>
          {picked && <PitDetail stop={picked} onClose={() => setPitPick(null)} />}
        </Panel>

        <Panel className="lg:col-span-4" title="Alerts" subtitle={replay ? `Up to lap ${rLap}` : "Newest first, click to replay"}>
          <div className="relative min-h-[320px] flex-1">
            <div tabIndex={0} aria-label="Alert list" className="max-h-[520px] overflow-y-auto pr-1 lg:absolute lg:inset-0 lg:max-h-none">
              <AlertRail alerts={alerts} onSelect={selectAlert} empty="All quiet on the pit wall" />
            </div>
          </div>
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Live telemetry"
          subtitle={replay ? `${DRIVERS[focus].code}, stream paused during replay` : `${DRIVERS[focus].code} at 10 Hz`}
          aside={<Segmented label="Zoom the lap trace" value={corner} onChange={setCorner} options={[{ value: "lap", label: "Lap" }, ...ZOOM_CORNERS.map((c) => ({ value: c.id, label: c.label }))]} />}
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label={`Live line chart of ${DRIVERS[focus].name}'s speed and pedal inputs at 10 readings a second`}
            className="h-[200px] w-full"
            version={`${version}-${focus}`}
            build={() => teleSource(teleHistory(latest.current, focus), focus, mode, narrow)}
            onChart={() => drop("tele")}
            onReady={(chart) => keep("tele", chart)}
          />
          <KeyList label="Telemetry key" className="mt-1.5">
            <Key color={focusColor} label="Speed, km/h" />
            <Key color={COLOR.blue[mode]} label="Throttle %" />
            <Key color={COLOR.pink[mode]} label="Brake %" />
          </KeyList>
          <p className={cn(LABEL, "mt-4")}>
            {lapInput.lap ? `Lap ${lapInput.lap} against ${DRIVERS[rival].short}'s fastest` : "Waiting for a full lap"}
            {corner !== "lap" ? `, zoomed to ${ZOOM_CORNERS.find((c) => c.id === corner)?.label}` : ""}
          </p>
          <LiveChart
            packs={POWER}
            type="multiaxisline"
            label={`Multi-axis line chart of ${DRIVERS[focus].name}'s last lap against distance, with ${DRIVERS[rival].name}'s fastest lap overlaid on speed`}
            className="mt-1 h-[340px] w-full"
            version={version}
            build={() => lapTraceSource(lapInput, corner, mode, narrow)}
            onChart={() => drop("lapTrace")}
            onReady={(chart) => keep("lapTrace", chart)}
          />
          <KeyList label="Lap trace key" className="mt-1.5">
            <Key color={focusColor} label={`${DRIVERS[focus].code} speed`} />
            <Key color={COLOR.rival[mode]} label={`${DRIVERS[rival].code} fastest`} kind="dash" />
            <Key color={COLOR.blue[mode]} label="Throttle" />
            <Key color={COLOR.pink[mode]} label="Brake" />
            <Key color={COLOR.muted[mode]} label="Gear" />
            <Key color={RPM_COLOR[mode]} label="RPM" />
          </KeyList>
        </Panel>

        {/* Track and pit rejoin share one column beside the telemetry, so the row has no gaps. */}
        <div className="grid min-w-0 content-start gap-4 lg:col-span-5">
        <Panel
          title="Track position"
          subtitle={`${CIRCUIT}, ${replay ? `end of lap ${rLap}` : "live"}`}
          aside={
            <label className="flex items-center gap-2 text-xs text-muted">
              <span className="sr-only">Rival</span>
              <select
                value={rivalPick ?? ""}
                onChange={(e) => setRivalPick(e.target.value === "" ? null : Number(e.target.value))}
                className="h-8 max-w-[150px] rounded-lg border border-line bg-surface px-2 text-xs text-ink"
                aria-label="Rival to compare against"
              >
                <option value="">Car ahead</option>
                {DRIVERS.map((d, i) => (i === OURS[0] || i === OURS[1] ? null : <option key={d.code} value={i}>{`${d.code} ${d.short}`}</option>))}
              </select>
            </label>
          }
        >
          <LiveChart
            packs={POWER}
            type="selectscatter"
            interactive
            label={`Track map of ${CIRCUIT} with every car's position and the sector boundaries. Click a car to make it the rival`}
            className="h-[280px] w-full"
            version={version}
            build={() => trackSource(latest.current, T, order, focus, rival, mode, narrow)}
            onChart={() => drop("track")}
            onReady={(chart) => keep("track", chart)}
            events={trackEvents}
          />
          <KeyList label="Track key" className="mt-2">
            <Key color={COLOR.a[mode]} label={DRIVERS[OURS[0]].code} kind="swatch" />
            <Key color={COLOR.b[mode]} label={DRIVERS[OURS[1]].code} kind="swatch" />
            <Key color={COLOR.rival[mode]} label="Rival" kind="swatch" />
            <Key color={COLOR.ink[mode]} label="Leader" kind="swatch" />
          </KeyList>
          <p className="mt-2 text-xs text-muted">Click a car to compare against it</p>
        </Panel>

        <Panel
          title="Pit rejoin"
          subtitle="If you box this lap"
          value={rejoin ? `P${rejoin.pos}` : "None"}
          tone={rejoin && rejoin.pos > myPos ? "warn" : null}
        >
          {rejoin ? (
            <>
              <p className="text-xs text-muted">
                Pit loss {rejoin.loss.toFixed(1)} s {rejoin.track === "sc" ? "under the safety car" : rejoin.track === "vsc" ? "under the VSC" : "at racing speed"}
              </p>
              <ul className="mt-3 space-y-2.5" aria-label="Projected gaps to the cars around you after a stop">
                {rejoin.around.map((a, n) => {
                  const st = rejoinStatus(a.gap);
                  return (
                    <li key={n}>
                      <RejoinLabel pos={a.pos} car={a.car} gap={a.gap} status={st} word={REJOIN_WORD[st]} />
                      <GapBullet gap={a.gap} max={REJOIN_MAX} />
                    </li>
                  );
                })}
              </ul>
              <KeyList label="Rejoin key" className="mt-3">
                <Key color={statusHex("critical", mode)} label="Under 1 s" kind="swatch" />
                <Key color={statusHex("watch", mode)} label="1 to 2.5 s" kind="swatch" />
                <Key color={statusHex("normal", mode)} label="Clear" kind="swatch" />
              </KeyList>
            </>
          ) : (
            <p className="text-sm text-muted">{race.cars[focus].pit !== 0 ? "In the pit lane now" : "No projection for this car"}</p>
          )}
        </Panel>
        </div>

        <Panel
          className="lg:col-span-7"
          title="Tyre strategy"
          subtitle={replay ? `Stints to lap ${rLap}` : "Stints across 57 laps, predicted stops starred"}
          aside={
            <KeyList label="Compounds">
              {(["S", "M", "H"] as const).map((c) => (
                <li key={c}>
                  <CompoundChip c={c} color={COMPOUND_COLOR[c][mode]} />
                </li>
              ))}
              <Key color={COLOR.ink[mode]} label="Predicted stop" kind="star" />
            </KeyList>
          }
        >
          <PixelChart
            packs={GANTT}
            type="gantt"
            label="Gantt chart of every driver's tyre stints by compound across the 57 laps, with predicted stops"
            className="h-[560px] w-full"
            version={ganttKey}
            build={() => ganttSource(race, T, order, focus, rival, replay, mode, narrow)}
          />
        </Panel>

        <Panel className="lg:col-span-5" title="Sector times" subtitle={replay ? `As at the end of lap ${rLap}` : "Latest sector for every driver"}>
          <LiveChart
            packs={POWER}
            type="heatmap"
            label="Heat map of each driver's latest sector and lap times, coloured by how each compares with the best"
            className="h-[528px] w-full"
            build={() => sectorSource(sectors, order, focus, rival, mode, narrow)}
            onChart={() => drop("sectors")}
            onReady={(chart) => keep("sectors", chart)}
          />
          <KeyList label="Sector key" className="mt-2">
            <Key color={SECTOR_COLOR.fastest[mode]} label="Fastest overall" kind="swatch" />
            <Key color={SECTOR_COLOR.pb[mode]} label="Personal best" kind="swatch" />
            <Key color={SECTOR_COLOR.slower[mode]} label="Slower" kind="swatch" />
          </KeyList>
        </Panel>

        <Panel
          className="lg:col-span-6 xl:col-span-4"
          title="Tyres and brakes"
          subtitle={`${DRIVERS[focus].code}, ${COMPOUNDS[k.team.c].name.toLowerCase()} window ${COMPOUNDS[k.team.c].window[0]} to ${COMPOUNDS[k.team.c].window[1]} °C`}
          aside={<StatusBadge status={worstOf(race.team[slot].tyreStatus, race.team[slot].brakeStatus)} />}
        >
          <LiveChart
            packs={POWER}
            type="heatmap"
            label={`Heat map of ${DRIVERS[focus].name}'s tyre surface temperatures across the width of each tyre`}
            className="h-[200px] w-full"
            build={() => tyreHeatSource(k.team.tyre, k.team.c, mode, narrow)}
            onChart={() => drop("tyres")}
            onReady={(chart) => keep("tyres", chart)}
          />
          <p className={cn(LABEL, "mt-3")}>Brake discs, window 400 to 1,000 °C</p>
          <LiveChart
            packs={CHARTS}
            type="column2d"
            label={`Columns of the four brake disc temperatures against the 400 to 1,000 degree window: ${["front left", "front right", "rear left", "rear right"].map((w, n) => `${w} ${Math.round(k.team.brake[n])}`).join(", ")}`}
            className="mt-1 h-[200px] w-full"
            version={version}
            build={() => brakesSource(k.team.brake, mode)}
            onChart={() => drop("brakes")}
            onReady={(chart) => keep("brakes", chart)}
          />
        </Panel>

        <Panel className="lg:col-span-6 xl:col-span-4" title="Energy per lap" subtitle={`${DRIVERS[focus].code}, harvested against deployed`}>
          <div className="flex min-h-0 flex-1 gap-2">
            <LiveChart
              packs={CHARTS}
              type="stackedcolumn2dlinedy"
              label={`Stacked columns of energy harvested and deployed on each lap by ${DRIVERS[focus].name}, with battery charge at the end of each lap`}
              className="h-[300px] min-w-0 flex-1"
              version={version}
              build={() => energySource(energy, focus, mode, narrow)}
              onChart={() => drop("energy")}
              onReady={(chart) => keep("energy", chart)}
            />
            <div className="flex w-[64px] shrink-0 flex-col items-center gap-1 pb-8 pt-3">
              <BatteryBar soc={soc} status={socStatus} label={`Battery charge now, ${Math.round(soc)} percent`} />
              <span className={cn("text-xs font-medium tabular-nums", statusText(socStatus))}>{Math.round(soc)}%</span>
              <span className="text-[11px] text-muted">Now</span>
            </div>
          </div>
          <KeyList label="Energy key" className="mt-2">
            <Key color={mode === "dark" ? "#3dd68c" : "#1fae6a"} label="Harvest, braking" kind="swatch" />
            <Key color={mode === "dark" ? "#1f8f60" : "#7ee0ad"} label="Harvest, lift and coast" kind="swatch" />
            <Key color={COLOR.pink[mode]} label="Deployed" kind="swatch" />
            <Key color={focusColor} label="Battery at lap end" />
          </KeyList>
        </Panel>

        <Panel className="lg:col-span-5 xl:col-span-4" title="Weather" subtitle={replay ? "Last 30 minutes of the replayed lap" : range === "24h" ? "Race day since 08:00" : range === "1h" ? "Last hour" : "Last 30 minutes, every 30 s"}>
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label="Live line chart of temperatures at the circuit, with the chance of rain in the next 30 minutes on a second axis"
            className="h-[230px] w-full xl:h-[300px]"
            version={version}
            build={() => wxSource(wxRows, mode, narrow)}
            onChart={() => drop("wx")}
            onReady={(chart) => keep("wx", chart)}
          />
          <KeyList label="Weather key" className="mt-1.5">
            <Key color={COLOR.blue[mode]} label="Air °C" />
            <Key color={COLOR.rival[mode]} label="Track °C" />
            <Key color={COLOR.b[mode]} label="Rain chance, next 30 min" kind="dash" />
          </KeyList>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Air" value={(wxRows[wxRows.length - 1]?.air ?? 0).toFixed(1)} unit="°C" />
            <Reading label="Track" value={(wxRows[wxRows.length - 1]?.track ?? 0).toFixed(1)} unit="°C" />
            <Reading label="Rain" value={(wxRows[wxRows.length - 1]?.rain ?? 0).toFixed(0)} unit="%" note="Next 30 min" status={(wxRows[wxRows.length - 1]?.rain ?? 0) > 40 ? "watch" : undefined} />
          </dl>
        </Panel>

        <Panel
          className="lg:col-span-7 xl:col-span-12"
          title="Pace consistency"
          subtitle={replay ? `Clean laps, 10 to lap ${rLap}` : range === "live" ? "Clean laps, last 10" : range === "1h" ? "Clean laps, last hour" : "Clean laps, whole race"}
          aside={<p className="text-xs text-muted">Laps behind the safety car and pit laps left out</p>}
        >
          <LiveChart
            packs={POWER}
            type="boxandwhisker2d"
            label="Box and whisker chart of each driver's lap time spread over recent clean laps"
            className="h-[300px] w-full"
            version={version}
            build={() => paceSource(spread, focus, mode, narrow)}
            onChart={() => drop("pace")}
            onReady={(chart) => keep("pace", chart)}
          />
        </Panel>
      </div>
    </div>
  );
}

const RANK: Record<Status, number> = { offline: -1, normal: 0, watch: 1, critical: 2 };
const worstOf = (a: Status, b: Status): Status => (RANK[a] >= RANK[b] ? a : b);

function intervalAhead(r: Race, i: number, order: number[], T: number): number | null {
  const pos = order.indexOf(i);
  if (pos <= 0) return null;
  const me = r.cars[i];
  const other = r.cars[order[pos - 1]];
  const k = boundaryAt(me, T);
  if (k < 1 || other.cross[k] === undefined) return null;
  return me.cross[k] - other.cross[k];
}

function intervalBehind(r: Race, i: number, order: number[], T: number): number | null {
  const pos = order.indexOf(i);
  if (pos < 0 || pos >= order.length - 1) return null;
  const me = r.cars[i];
  const other = r.cars[order[pos + 1]];
  if (other.outT !== null && other.outT <= T) return null;
  const k = Math.min(boundaryAt(me, T), boundaryAt(other, T));
  if (k < 1) return null;
  return other.cross[k] - me.cross[k];
}

/** Recent samples to fill the stream when it is first drawn. */
function teleHistory(r: Race, i: number) {
  const c = r.cars[i];
  const out: { s: ReturnType<typeof liveSample>; t: number }[] = [];
  const per = r.step / 5 / Math.max(1, c.st);
  for (let n = TELE_POINTS - 1; n >= 0; n--) {
    const dist = Math.max(0, c.d - n * per);
    out.push({ s: liveSample(r, i, dist, r.t), t: r.t - (n * r.step) / 5 });
  }
  return out;
}

