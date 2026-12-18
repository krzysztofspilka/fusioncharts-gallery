"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { KpiTile, LiveChart, Panel, scaleOf, StatusBadge, TransportBar, useNarrow, useReducedMotion, useSimulation, type MapInstance, type MapScale, type Speed, type Status } from "@/components/dashboards/kit";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { Pack } from "@/lib/catalog";
import { BASE, CLIMB_PLACES, nextClimb, PLACE_BY_ID, STAGE_KM, WINDOW, WINDOW_NARROW } from "./GrandTour.geo";
import {
  clock,
  END_T,
  gapText,
  GROUP_NAME,
  headKmAt,
  KOM,
  leadByKm,
  membersOf,
  passAt,
  RADIO,
  radioUntil,
  raceAt,
  SCENARIO_FROM,
  SCENARIO_SECONDS,
  SCENARIO_TO,
  speedOf,
  START_T,
  T_BREAK,
  TEAMS,
  TICK_MS,
  TIME_CUT,
  WINNER,
  type GroupId,
} from "./GrandTour.race";
import { climbSource, fmt, gradientColor, leadSource, mapSource, profileSource, SEA, speedSource } from "./GrandTour.charts";
import { frameFor, MapChart, MapLegend, RaceOverlay, RaceRadio, RaceStrip, RiderList, Stat } from "./GrandTour.parts";

const CHART_PACKS: Pack[] = ["charts"];
const STREAM_PACKS: Pack[] = ["widgets"];
const SELECT =
  "h-9 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

interface Model {
  /** Race clock, seconds since the flag dropped in Pau. */
  t: number;
  speed: Speed;
  /** Seconds into the scenario, or null when it is not running. */
  scenario: number | null;
  /** False right after a jump in time, so groups move there at once instead of gliding. */
  glide: boolean;
  tick: number;
  /** Kilometres of route the map colours as raced. Refreshed every 5 seconds, as the spec asks, or at once after a jump. */
  raced: number;
}

const racedAt = (t: number) => {
  const km = headKmAt(t);
  return km >= STAGE_KM - 1e-6 ? STAGE_KM : Math.floor(km);
};

const init = (): Model => ({ t: START_T, speed: 60, scenario: null, glide: false, tick: 0, raced: racedAt(START_T) });

function step(m: Model): Model {
  const tick = m.tick + 1;
  if (m.scenario !== null) {
    const elapsed = m.scenario + TICK_MS / 1000;
    const done = elapsed >= SCENARIO_SECONDS;
    const t = done ? SCENARIO_TO : SCENARIO_FROM + (SCENARIO_TO - SCENARIO_FROM) * (elapsed / SCENARIO_SECONDS);
    return { ...m, t, scenario: done ? null : elapsed, glide: true, tick, raced: tick % 5 === 0 || done ? racedAt(t) : m.raced };
  }
  if (m.t >= END_T) return m;
  const t = Math.min(END_T, m.t + m.speed * (TICK_MS / 1000));
  return { ...m, t, glide: true, tick, raced: tick % 5 === 0 || t >= END_T ? racedAt(t) : m.raced };
}


/** A linked chart's instance, set once it has drawn and cleared when it is rebuilt. */
function useChart(version: string) {
  const ref = useRef<FusionChartInstance | null>(null);
  const ready = useCallback((chart: FusionChartInstance) => {
    ref.current = chart;
  }, []);
  useEffect(() => {
    ref.current = null;
  }, [version]);
  const get = useCallback(() => (ref.current && !ref.current.disposed ? ref.current : null), []);
  return [get, ready] as const;
}

/** Race seconds between two ticks. */
const perTickOf = (m: Model) => (m.scenario !== null ? (SCENARIO_TO - SCENARIO_FROM) / SCENARIO_SECONDS : m.speed) * (TICK_MS / 1000);

function speedHistory(id: GroupId, t: number, perTick: number) {
  return Array.from({ length: 40 }, (_, i) => {
    const tau = Math.max(0, t - (39 - i) * perTick);
    return { label: clock(tau), value: speedOf(id, tau) };
  });
}

export default function GrandTour() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [m, setM] = useSimulation(init, step, TICK_MS, playing);
  const [selected, setSelected] = useState<GroupId>("break");
  const [climbPick, setClimbPick] = useState<string | null>(null);

  const { t } = m;
  const ended = t >= END_T;
  const running = playing && !ended;
  const perTick = perTickOf(m);

  /* The race at this moment. */
  const race = useMemo(() => raceAt(t), [t]);
  const head = race.head;
  const sel = race.groups.find((g) => g.id === selected) ?? race.groups.find((g) => g.id === "peloton")!;
  const riders = useMemo(() => membersOf(sel.id, t), [sel.id, t]);
  const radio = useMemo(() => radioUntil(t), [t]);
  const lead = useMemo(() => leadByKm(t), [t]);
  const autoClimb = nextClimb(head.km) ?? PLACE_BY_ID.get("superbagneres")!;
  const climb = (climbPick ? PLACE_BY_ID.get(climbPick) : null) ?? autoClimb;
  const toGo = Math.max(0, STAGE_KM - head.km);

  /* Map box size. */
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let first = true;
    // Measure at once, then settle resizes so the map is not redrawn on every frame of a window drag.
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setBoxW((cur) => (cur === 0 || Math.abs(cur - w) > 2 ? w : cur)), first ? 0 : 150);
      first = false;
    });
    ro.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      ro.disconnect();
    };
  }, []);
  const win = narrow ? WINDOW_NARROW : WINDOW;
  const frame = boxW ? frameFor(win, boxW, narrow ? 440 : 700) : null;

  /* The FusionMaps instance, its scale, and what it last drew. */
  const chartRef = useRef<MapInstance | null>(null);
  const busy = useRef(false);
  const drawn = useRef("");
  const hoverAt = useRef(0);
  const [scale, setScale] = useState<MapScale | null>(null);
  const actions = useRef({ pickClimb: (id: string) => void id });

  const events = useMemo<FusionRenderProps["events"]>(() => {
    const read = (chart: MapInstance) => {
      const next = scaleOf(chart);
      if (!next) return;
      setScale((cur) => (cur && Math.abs(cur.s - next.s) < 1e-3 && Math.abs(cur.tx - next.tx) < 0.5 && Math.abs(cur.ty - next.ty) < 0.5 ? cur : next));
    };
    const hover = () => {
      hoverAt.current = performance.now();
    };
    const leave = () => {
      hoverAt.current = 0;
    };
    return {
      renderComplete: (e) => {
        const chart = e.sender as MapInstance;
        chartRef.current = chart;
        busy.current = false;
        read(chart);
      },
      drawComplete: (e) => read(e.sender as MapInstance),
      resized: (e) => {
        read(e.sender as MapInstance);
        drawn.current = "";
      },
      markerClick: (_e, args) => actions.current.pickClimb(String((args as { id?: string } | undefined)?.id ?? "")),
      entityRollOver: hover,
      entityRollOut: leave,
      markerRollOver: hover,
      markerRollOut: leave,
      connectorRollOver: hover,
      connectorRollOut: leave,
    };
  }, []);

  useEffect(() => {
    actions.current.pickClimb = (id: string) => {
      if (PLACE_BY_ID.get(id)?.climb) setClimbPick(id);
    };
  }, []);

  const pxPerUnit = scale?.s ?? (frame ? frame.chartW / BASE.w : 15);
  const mapInput = { mode, narrow, raced: m.raced, headKm: m.raced, climb: climbPick, pxPerUnit };
  // Restyle the map when what it shows has changed. While the reader hovers an item, wait (up to 6 s) so the tooltip stays put.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.disposed || busy.current) return;
    const key = [mode, narrow, m.raced, climbPick, pxPerUnit.toFixed(2)].join("|");
    const hovering = hoverAt.current > 0 && performance.now() - hoverAt.current < 6000;
    if (key === drawn.current || hovering) return;
    drawn.current = key;
    busy.current = true;
    chart.setJSONData(mapSource(mapInput));
  });
  const buildMap = () => mapSource(mapInput);

  /* Linked charts. */
  // Linked charts stay mounted for the life of the page; theme, size and selection changes restyle them in place.
  const [profileChart, profileReady] = useChart("");
  const [leadChart, leadReady] = useChart("");
  const [speedChart, speedReady] = useChart("");
  const [climbChart, climbReady] = useChart("");

  // Profile: the group markers move once a kilometre; redraw at most every 2 s while time runs, at once after a jump.
  const profileKey = `${race.groups.map((g) => `${g.id}${Math.round(g.km)}:${g.riders}`).join(",")}|${Math.floor(head.km)}|${sel.id}|${mode}|${narrow}`;
  const profileSent = useRef({ key: "", at: 0 });
  useEffect(() => {
    const c = profileChart();
    if (!c || profileSent.current.key === profileKey) return;
    const now = performance.now();
    const restyle = !profileSent.current.key.endsWith(`|${mode}|${narrow}`);
    if (m.glide && !restyle && now - profileSent.current.at < 2000) return;
    profileSent.current = { key: profileKey, at: now };
    c.setJSONData(profileSource(race.groups, head.km, sel.id, mode, narrow));
  });

  const leadKey = `${lead.filter((v) => v !== null).length}|${mode}|${narrow}`;
  useEffect(() => {
    leadChart()?.setJSONData(leadSource(lead, mode, narrow));
  }, [leadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Speed: one new point a tick. After a jump in time or a new group, start again from that group's recent history.
  const fed = useRef<{ t: number; id: GroupId | ""; mode: string }>({ t: -1, id: "", mode: "" });
  useEffect(() => {
    const c = speedChart();
    if (!c) return;
    const f = fed.current;
    if (f.t === t && f.id === sel.id && f.mode === mode) return;
    const jump = f.id !== sel.id || f.mode !== mode || t < f.t || t - f.t > perTick * 1.5 + 1;
    if (jump) c.setJSONData(speedSource(speedHistory(sel.id, t, perTick), sel.id, mode));
    else c.feedData(`&label=${clock(t)}&value=${speedOf(sel.id, t).toFixed(1)}`);
    fed.current = { t, id: sel.id, mode };
  });
  const onSpeedReady = useCallback(
    (chart: FusionChartInstance) => {
      fed.current = { t: -1, id: "", mode: "" };
      speedReady(chart);
    },
    [speedReady],
  );

  const climbed = climb.climb ? Math.max(0, Math.min(Math.ceil(climb.climb.length), Math.ceil(head.km - climb.climb.foot))) : 0;
  useEffect(() => {
    climbChart()?.setJSONData(climbSource(climb, head.km, mode, narrow));
  }, [climbed, climb.id, mode, narrow]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Controls. */
  const scenarioOn = m.scenario !== null;
  const runScenario = () => {
    setM((s) => ({ ...s, t: SCENARIO_FROM, scenario: 0, glide: false, raced: racedAt(SCENARIO_FROM) }));
    setPlaying(true);
    setSelected("break");
    setClimbPick(null);
  };
  const stopScenario = () => setM((s) => ({ ...s, scenario: null }));
  const scrub = (v: number) => setM((s) => ({ ...s, t: v, scenario: null, glide: false, raced: racedAt(v) }));
  const playPause = () => {
    if (ended) {
      setM((s) => ({ ...s, t: 0, scenario: null, glide: false, raced: 0 }));
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  /* Headline numbers. */
  const brk = race.groups.find((g) => g.id === "break");
  const pel = race.groups.find((g) => g.id === "peloton")!;
  const grp = race.groups.find((g) => g.id === "gruppetto");
  const leadNow = race.lead;
  const leadStatus: Status = leadNow === null ? "normal" : leadNow < 45 ? "critical" : leadNow < 120 ? "watch" : "normal";
  const leadSpark = lead.filter((v): v is number => v !== null).slice(-12);
  const leadDelta = leadSpark.length >= 6 ? leadSpark[leadSpark.length - 1] - leadSpark[leadSpark.length - 6] : 0;
  const headSpark = useMemo(() => Array.from({ length: 12 }, (_, i) => speedOf(head.id, Math.max(0, t - (11 - i) * perTick * 5))), [head.id, t, perTick]);
  const summit = nextClimb(head.km);
  const average = t > 60 ? head.km / (t / 3600) : 0;

  const headline: { status: Status; text: string } =
    t < T_BREAK
      ? { status: "normal", text: `The peloton rolls out of Pau. ${toGo.toFixed(1)} km to go` }
      : race.won
        ? { status: "normal", text: grp && !grp.finished ? `${WINNER.name} wins at Superbagnères. The gruppetto has ${(STAGE_KM - grp.km).toFixed(1)} km to go` : `${WINNER.name} wins at Superbagnères` }
        : brk && leadNow !== null
          ? { status: leadStatus, text: `A breakaway of ${brk.riders} leads the peloton by ${gapText(leadNow)}. ${toGo.toFixed(1)} km to go` }
          : { status: "watch", text: `Breakaway caught. The favourites race for the stage. ${toGo.toFixed(1)} km to go` };

  const glide = m.glide && !reduced ? TICK_MS : 0;
  const view = frame ? { x: -frame.left, y: -frame.top, w: boxW, h: frame.height } : null;
  const mapLabel = [
    "Map of the stage across three French departments, from Pau to Superbagnères",
    `${race.groups.length} groups on the road`,
    ...race.groups.map((g) => `${g.name}, ${g.riders} riders, km ${g.km.toFixed(1)}${g.gapToHead > 0 ? `, ${gapText(g.gapToHead)} behind` : ""}`),
  ].join(". ");

  const c = climb.climb!;
  const firstOver = head.km >= climb.km ? KOM[climb.id] : null;
  const firstTime = firstOver ? passAt(climb.id === "superbagneres" ? "peloton" : "break", climb.km) : 0;

  return (
    <div className="space-y-4">
      <Panel title="Stage 16: Les Quatre Cols" subtitle={`Pau to Superbagnères, ${STAGE_KM} km, summit finish`}>
        <div ref={box} role="group" aria-label={mapLabel} className="relative w-full overflow-hidden rounded-xl" style={{ height: frame?.height ?? 420, backgroundColor: SEA[mode] }}>
          {frame && (
            <div className="absolute" style={{ left: frame.left, top: frame.top, width: frame.chartW, height: frame.chartH }}>
              <MapChart width={frame.chartW} height={frame.chartH} build={buildMap} events={events} />
              {scale && view && (
                <RaceOverlay groups={race.groups} scale={scale} mode={mode} narrow={narrow} glide={glide} selected={sel.id} onSelect={setSelected} raced={m.raced} view={view} />
              )}
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={headline.status} label={headline.status === "normal" ? "Racing" : headline.status === "watch" ? "Gap closing" : "Decisive"} />
          <p className="text-sm text-ink">{headline.text}</p>
        </div>
        <div className="mt-3">
          <RaceStrip groups={race.groups} selected={sel.id} onSelect={setSelected} mode={mode} />
        </div>
        <TransportBar
          className="mt-3"
          playing={running}
          onPlayPause={playPause}
          speed={m.speed}
          onSpeed={(speed) => setM((s) => ({ ...s, speed }))}
          position={Math.round(t)}
          max={END_T}
          onScrub={scrub}
          stamp={clock(t)}
          scenario={{ playing: scenarioOn, progress: (m.scenario ?? 0) / SCENARIO_SECONDS, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: stopScenario, label: "Run scenario" }}
        />
        <p className="mt-2 text-xs text-muted">Click a group for its riders. Click a climb for its profile. Hover the route for the distance to the finish</p>
        <div className="mt-4 border-t border-line pt-4">
          <MapLegend mode={mode} />
        </div>
      </Panel>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <KpiTile label="Distance to go" value={toGo.toFixed(1)} unit="km" note={`${head.name} at ${fmt(head.altitude)} m`} />
          <KpiTile
            label="Gap to peloton"
            value={leadNow === null ? (t < T_BREAK ? "None" : "Caught") : gapText(leadNow)}
            status={leadStatus}
            spark={leadSpark.length > 1 ? leadSpark : undefined}
            delta={leadNow !== null && leadSpark.length >= 6 ? { text: `${leadDelta <= 0 ? "-" : "+"}${gapText(Math.abs(leadDelta))} in 5 km`, direction: leadDelta < 0 ? "down" : leadDelta > 0 ? "up" : "flat" } : undefined}
          />
          <KpiTile
            label="Front speed"
            value={head.finished ? "Finished" : head.speed.toFixed(1)}
            unit={head.finished ? undefined : "km/h"}
            spark={headSpark}
            note={head.finished ? `${head.name} at the line` : `${head.gradient >= 0 ? "+" : ""}${head.gradient.toFixed(1)} % here`}
          />
          <KpiTile label="Next summit" value={summit ? (summit.km - head.km).toFixed(1) : "0"} unit="km" note={summit ? summit.name : "All climbs done"} />
          <KpiTile label="Peloton" value={String(pel.riders)} unit="riders" note={grp ? `Gruppetto ${grp.riders} at +${gapText(grp.gapToHead)}` : "Gruppetto not formed"} />
          <KpiTile label="Race time" value={clock(t)} note={average ? `Average ${average.toFixed(1)} km/h` : "Before the start"} />
        </dl>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Panel title={sel.name} subtitle={`${sel.riders} riders`} className="lg:col-span-4">
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Behind" value={sel.gapToHead > 0 ? gapText(sel.gapToHead) : "Leads"} />
                <Stat label="Speed" value={sel.speed.toFixed(1)} unit="km/h" />
                <Stat label="To go" value={(STAGE_KM - sel.km).toFixed(1)} unit="km" />
              </div>
              {sel.id === "gruppetto" && <p className="text-xs text-muted">Time cut today {gapText(TIME_CUT)}. Riders dropped from the groups ahead are counted here</p>}
              <RiderList riders={riders} label={`Riders in the ${GROUP_NAME[sel.id].toLowerCase()}, by team`} />
            </div>
          </Panel>
        <Panel title="Stage profile" subtitle="Altitude, with every group on the road" className="lg:col-span-8">
          <LiveChart
            packs={CHART_PACKS}
            type="mscombi2d"
            label="Stage profile from Pau to Superbagnères, raced part filled, with a marker for each rider group"
            className="h-[280px] w-full"
            build={() => profileSource(race.groups, head.km, sel.id, mode, narrow)}
            onReady={profileReady}
          />
        </Panel>

        <Panel title={`${sel.name} speed`} subtitle="Live, km/h" className="lg:col-span-4">
          <LiveChart
            packs={STREAM_PACKS}
            type="realtimeline"
            label={`Live speed of the ${sel.name.toLowerCase()}`}
            className="h-[280px] w-full"
            build={() => speedSource(speedHistory(sel.id, t, perTick), sel.id, mode)}
            onReady={onSpeedReady}
          />
        </Panel>
        <Panel title="Gap to the peloton" subtitle="Breakaway advantage, by kilometre" className="lg:col-span-8">
          <LiveChart
            packs={CHART_PACKS}
            type="msline"
            label="The breakaway's lead over the peloton at every kilometre so far"
            className="h-[280px] w-full"
            build={() => leadSource(lead, mode, narrow)}
            onReady={leadReady}
          />
        </Panel>

        <Panel
          title={climb.name}
          subtitle={`${c.category === "HC" ? "Hors catégorie" : `Category ${c.category}`}, summit at km ${climb.km}`}
          className="lg:col-span-7"
          aside={
            <>
              <label className="sr-only" htmlFor="gt-climb">
                Climb
              </label>
              <select id="gt-climb" className={SELECT} value={climb.id} onChange={(e) => setClimbPick(e.target.value)}>
                {CLIMB_PLACES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </>
          }
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Length" value={String(c.length)} unit="km" />
              <Stat label="Average" value={c.avg.toFixed(1)} unit="%" />
              <Stat label="Steepest km" value={Math.max(...c.gradients).toFixed(1)} unit="%" />
              <Stat label="Summit" value={fmt(c.top)} unit="m" />
            </div>
            <p className="text-xs text-muted">
              {firstOver
                ? `First over the top: ${firstOver.name} (${TEAMS[firstOver.team].name}) at ${clock(firstTime)}`
                : head.km >= c.foot
                  ? `The head of the race is on the climb, ${(climb.km - head.km).toFixed(1)} km from the summit`
                  : `The head of the race reaches the foot in ${(c.foot - head.km).toFixed(1)} km`}
            </p>
            <LiveChart
              packs={CHART_PACKS}
              type="column2d"
              label={`Gradient of each kilometre of the ${climb.name}`}
              className="h-[220px] w-full"
              build={() => climbSource(climb, head.km, mode, narrow)}
              onReady={climbReady}
            />
            <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Gradient colours">
              {[
                [2, "Under 4 %"],
                [5, "4 to 6 %"],
                [7, "6 to 8 %"],
                [9, "8 % and over"],
              ].map(([g, text]) => (
                <li key={text} className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <span className="size-3 rounded-sm" style={{ backgroundColor: gradientColor(Number(g), mode) }} aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </Panel>
          <Panel title="Race radio" subtitle={`${radio.length} of ${RADIO.length} updates`} className="lg:col-span-5">
            <div className="max-h-[320px] overflow-y-auto pr-1" tabIndex={0} role="region" aria-label="Race radio, newest first">
              <RaceRadio items={radio} clockOf={clock} />
            </div>
          </Panel>
      </div>
    </div>
  );
}
