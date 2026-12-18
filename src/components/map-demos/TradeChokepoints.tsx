"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { AlertRail, KpiGrid, KpiTile, LiveChart, MAP_REDRAW_GAP, Panel, scaleOf, Segmented, TransportBar, useNarrow, usePusher, useReducedMotion, useScenario, useTick, useWidth, type Alert, type MapInstance, type MapScale, type Speed } from "@/components/dashboards/kit";
import { CHOKE, CHOKEPOINTS, CHOKE_IDS, GATEWAY_MASS, ZONE, type ChokeId } from "./TradeChokepoints.geo";
import {
  ASIA_EUROPE,
  BEATS,
  DAYS,
  LANES,
  LAST_WEEK,
  PARTNER,
  SCENARIO_SECONDS,
  TODAY,
  buildModel,
  chokeState,
  closeAt,
  closedAt,
  days1,
  events,
  isoOf,
  money,
  reopenAt,
  routingAt,
  scenarioDay,
  shortDate,
  truncateAfter,
  warningsAt,
  weekLabel,
  zonesAt,
  EMPTY_PLAN,
  type Plan,
} from "./TradeChokepoints.sim";
import {
  SERIES_A,
  SERIES_B,
  fmt,
  laneRows,
  laneSource,
  mapSource,
  rankRows,
  rankSource,
  type Layer,
  type TimeMark,
} from "./TradeChokepoints.charts";
import {
  ChokeGrid,
  LABEL,
  MapChart,
  mapFrame,
  MapKey,
  Pill,
  SeriesKey,
  ShipLayer,
  TimeChart,
  type ChokeRow,
} from "./TradeChokepoints.parts";

const BAR_PACKS: Pack[] = ["charts"];
const TICK_MS = 200;
const LANE_ROWS = 12;

type Window = "year" | "all";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function joinNames(ids: ChokeId[]): string {
  const names = ids.map((c) => CHOKE[c].name);
  return names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names.length} chokepoints`;
}

export default function TradeChokepoints() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();

  /* The plan of closures, and the model that follows from it. */
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN);
  const model = useMemo(() => buildModel(plan), [plan]);
  const planKey = useMemo(() => JSON.stringify(plan), [plan]);
  const [selected, setSelected] = useState<ChokeId>("suez");
  const [layer, setLayer] = useState<Layer>("via");

  /* Time: a day position on the transport, or the scenario's while it runs. */
  const [pos, setPos] = useState(TODAY);
  const exact = useRef(TODAY);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(10);
  const scenario = useScenario(SCENARIO_SECONDS, TICK_MS);
  const day = scenario.playing ? scenarioDay(scenario.progress) : scenario.done ? TODAY : pos;
  const week = Math.min(LAST_WEEK, Math.floor(day / 7));

  const jump = useCallback((d: number) => {
    const v = Math.max(0, Math.min(TODAY, d));
    exact.current = v;
    setPos(v);
  }, []);

  useTick(
    () => {
      const next = Math.min(TODAY, exact.current + speed * (TICK_MS / 1000));
      exact.current = next;
      setPos(next);
      if (next >= TODAY) setPlaying(false);
    },
    TICK_MS,
    playing && !scenario.playing,
  );

  /* The scripted scenario: beats land as the replay passes their week. */
  const beatsDone = useRef(0);
  useTick(
    () => {
      while (beatsDone.current < BEATS.length && week >= BEATS[beatsDone.current].week) {
        const beat = BEATS[beatsDone.current];
        beatsDone.current++;
        setPlan((p) => beat.apply(p));
        if (beat.select) setSelected(beat.select);
        if (beat.rerouted) setLayer("rerouted");
      }
    },
    TICK_MS,
    scenario.playing,
  );

  /** Stops a running or finished scenario. Scripted events after `d` never happen. */
  const stopScenarioAt = useCallback(
    (d: number) => {
      const w = Math.min(LAST_WEEK, Math.floor(d / 7));
      setPlan((p) => truncateAfter(p, w));
      beatsDone.current = BEATS.length;
      scenario.stop();
      jump(d);
    },
    [scenario, jump],
  );

  const runScenario = () => {
    setPlan(EMPTY_PLAN);
    setSelected("suez");
    setLayer("via");
    setPlaying(false);
    beatsDone.current = 0;
    // Finishing returns to normal running at today's week, with the Red Sea still closed.
    jump(TODAY);
    scenario.play();
  };

  const onPlayPause = () => {
    if (scenario.done) scenario.stop();
    if (scenario.playing) {
      stopScenarioAt(day);
      setPlaying(false);
      return;
    }
    if (!playing && day >= TODAY) jump(0);
    setPlaying((p) => !p);
  };
  const onScrub = (w: number) => {
    if (scenario.done) scenario.stop();
    if (scenario.playing) stopScenarioAt(day);
    jump(w * 7);
  };
  const onSpeed = (s: Speed) => {
    setSpeed(s);
    if (scenario.done) scenario.stop();
    if (scenario.playing) {
      stopScenarioAt(day);
      setPlaying(true);
    }
  };

  const toggle = useCallback(
    (c: ChokeId) => {
      let w = week;
      if (scenario.done) scenario.stop();
      if (scenario.playing) {
        stopScenarioAt(day);
        w = Math.min(LAST_WEEK, Math.floor(day / 7));
      }
      const closing = !closedAt(plan, w).includes(c);
      setPlan((p) => (closedAt(p, w).includes(c) ? reopenAt(p, c, w) : closeAt(p, c, w, "you")));
      setSelected(c);
      // A closed chokepoint carries no trade, so show where trade was pushed instead.
      if (closing) setLayer("rerouted");
    },
    [week, day, plan, scenario, stopScenarioAt],
  );

  /* This week. */
  const route = routingAt(model, week);
  const states = useMemo(() => Object.fromEntries(CHOKE_IDS.map((c) => [c, chokeState(model, c, week)])) as Record<ChokeId, ReturnType<typeof chokeState>>, [model, week]);
  const zones = zonesAt(plan, week);
  const zonesKey = zones.map((z) => `${z.zone}:${z.closed}`).join(",");

  /* The map. */
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const mf = mapFrame(width);
  const [scale, setScale] = useState<MapScale | null>(null);
  const hoverAt = useRef(0);
  // One full map redraw every 800 ms at most, whatever the speed.
  const map = usePusher({ minGap: MAP_REDRAW_GAP, holding: () => hoverAt.current > 0 && performance.now() - hoverAt.current < 4000 });
  const frame = useRef<{ key: string; build: () => object }>({ key: "", build: () => ({}) });
  const scaleKey = scale ? `${scale.s.toFixed(4)}:${Math.round(scale.tx)}:${Math.round(scale.ty)}` : "";
  const mapKey = `${planKey}|${week}|${selected}|${layer}|${mode}|${narrow}|${Math.round(width / 40)}|${zonesKey ? scaleKey : ""}|${zonesKey}`;
  useEffect(() => {
    frame.current = { key: mapKey, build: () => mapSource({ model, route, week, selected, layer, mode, width, narrow, scale, zones }) };
  });
  useEffect(() => {
    map.push(frame.current.key, frame.current.build);
  }, [mapKey, map]);

  const onMapReady = useCallback(
    (chart: FusionChartInstance) => {
      map.attach(chart as MapInstance);
      map.push(frame.current.key, frame.current.build);
    },
    [map],
  );

  const select = useRef((c: ChokeId) => setSelected(c));
  const mapEvents = useMemo<FusionRenderProps["events"]>(() => {
    const read = (chart: MapInstance) => {
      const next = scaleOf(chart);
      if (!next) return;
      setScale((cur) => (cur && Math.abs(cur.s - next.s) < 1e-4 && Math.abs(cur.tx - next.tx) < 0.5 && Math.abs(cur.ty - next.ty) < 0.5 ? cur : next));
    };
    const over = () => {
      hoverAt.current = performance.now();
    };
    const out = () => {
      hoverAt.current = 0;
    };
    return {
      renderComplete: (e) => read(e.sender as MapInstance),
      drawComplete: (e) => read(e.sender as MapInstance),
      resized: (e) => read(e.sender as MapInstance),
      markerClick: (_e, args) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
        if (id.startsWith("k") && (CHOKE_IDS as string[]).includes(id.slice(1))) select.current(id.slice(1) as ChokeId);
      },
      entityRollOver: over,
      entityRollOut: out,
      markerRollOver: over,
      markerRollOut: out,
      connectorRollOver: over,
      connectorRollOut: out,
    };
  }, []);

  /* Linked charts. */
  const what = layer === "via" ? `through ${CHOKE[selected].short}` : "rerouted or stuck";
  const ranks = useMemo(() => rankRows(route, layer, selected), [route, layer, selected]);
  const rankKey = `${route.key}|${layer}|${selected}|${mode}|${narrow}`;
  const ranksRef = useRef({ ranks, layer, what });
  useEffect(() => {
    ranksRef.current = { ranks, layer, what };
  });
  const rankPusher = usePusher();
  useEffect(() => {
    rankPusher.push(rankKey, () => rankSource(ranksRef.current.ranks, ranksRef.current.layer, mode, narrow, ranksRef.current.what));
  }, [rankKey, rankPusher, mode, narrow]);

  const lanes = useMemo(() => laneRows(route, LANE_ROWS), [route]);
  const laneKey = `${route.key}|${mode}|${narrow}`;
  const routeRef = useRef(route);
  useEffect(() => {
    routeRef.current = route;
  });
  const lanePusher = usePusher();
  useEffect(() => {
    lanePusher.push(laneKey, () => laneSource(routeRef.current, laneRows(routeRef.current, LANE_ROWS), mode, narrow));
  }, [laneKey, lanePusher, mode, narrow]);

  /* Daily transits: the selected chokepoint and the one that takes its traffic. */
  const partner = PARTNER[selected];
  const pair: ChokeId[] = partner ? [selected, partner] : [selected];
  const [win, setWin] = useState<Window>("year");
  const log = useMemo(() => events(model), [model]);
  const marks: TimeMark[] = useMemo(() => {
    const out: TimeMark[] = log.filter((e) => e.mark).map((e) => ({ day: e.week * 7, label: e.mark, kind: e.status === "critical" ? "bad" : "event" }));
    out.push({ day: TODAY + 1, end: DAYS - 1, label: "Projection", kind: "ahead" });
    if (week < LAST_WEEK) out.push({ day: week * 7, label: "Map week", kind: "now" });
    return out;
  }, [log, week]);
  const anchor = week * 7;
  const winTo = Math.min(DAYS - 1, Math.max(anchor + 91, 364));
  const window = win === "year" ? { from: isoOf(Math.max(0, winTo - 364)), to: isoOf(winTo) } : null;
  const timeKey = `${planKey}|${pair.join(",")}|${marks.map((m) => `${m.day}${m.label}`).join(",")}|${window ? window.from : "all"}`;

  /* Header numbers. */
  const closed = closedAt(plan, week);
  const warned = warningsAt(plan, week);
  const total = CHOKE_IDS.reduce((s, c) => s + states[c].ships, 0);
  const normalTotal = CHOKE_IDS.reduce((s, c) => s + states[c].normal, 0);
  const totalSpark = useMemo(() => {
    const out: number[] = [];
    for (let w = Math.max(0, week - 25); w <= week; w++) out.push(CHOKE_IDS.reduce((s, c) => s + model.weekly[c][w], 0));
    return out;
  }, [model, week]);
  const ae = route.lanes[ASIA_EUROPE];
  const totalChange = total / normalTotal - 1;

  const head = (() => {
    if (closed.length) {
      const security = plan.closures.some((c) => c.choke === "bab" && c.reason === "security" && closed.includes("bab"));
      const title = security && closed.length === 1 ? "Red Sea closed to through traffic" : `${joinNames(closed)} closed`;
      const parts: string[] = [];
      if (route.reroutedLanes) parts.push(`${plural(route.reroutedLanes, "lane", "lanes")} rerouted`);
      if (ae.status === "rerouted") parts.push(`Shanghai to Rotterdam takes ${days1(ae.addedDays ?? 0)} more days`);
      if (route.blockedLanes) parts.push(`${plural(route.blockedLanes, "lane has", "lanes have")} no sea route`);
      return { title, detail: parts.length ? `${parts.join(". ")}` : "No lane uses it, so nothing reroutes" };
    }
    if (warned.length) return { title: `Security warning for ${ZONE[warned[0]].where}`, detail: `${CHOKE[ZONE[warned[0]].choke].name} is still open. Ships are advised to review their passage` };
    return { title: "All eight chokepoints open", detail: `${fmt(total)} ships a day pass through them. Click one to see who depends on it` };
  })();

  const alerts: Alert[] = useMemo(
    () =>
      log
        .filter((e) => e.week <= week)
        .reverse()
        .slice(0, 6)
        .map((e) => ({ id: e.id, status: e.status, time: shortDate(e.week * 7), title: e.title, detail: e.detail })),
    [log, week],
  );

  const rows: ChokeRow[] = CHOKEPOINTS.map((c) => {
    const s = states[c.id];
    const spark: number[] = [];
    for (let w = Math.max(0, week - 25); w <= week; w++) spark.push(model.weekly[c.id][w]);
    return { id: c.id, status: s.status, word: s.word, ships: s.ships, ratio: s.ratio, closed: s.closed, lanes: route.lanes.filter((l) => l.via.includes(c.id)).length, spark };
  });

  const isPlaying = scenario.playing || playing;
  const showShips = !reduced && scale && width > 0;

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Shipping lanes and chokepoints"
        subtitle="Click a chokepoint to select it"
        aside={
          <div className="flex flex-col items-start gap-1">
            <span className={LABEL}>Colour countries by</span>
            <Segmented
              label="Colour countries by"
              value={layer}
              onChange={setLayer}
              options={[
                { value: "via", label: `Trade through ${CHOKE[selected].short}` },
                { value: "rerouted", label: "Rerouted or stuck" },
              ]}
            />
          </div>
        }
      >
        <div ref={boxRef} className="relative w-full overflow-hidden" style={{ height: width ? mf.boxH : 200 }}>
          {width > 0 && (
            <div className="absolute left-0" style={{ top: -mf.top, width: mf.chartW, height: mf.chartH }}>
              <MapChart
                label="World map of shipping lanes through eight chokepoints. Countries are shaded by the share of their seaborne trade through the selected chokepoint. Circles grow with ships a day and take a status colour."
                width={mf.chartW}
                height={mf.chartH}
                build={() => frame.current.build()}
                onReady={onMapReady}
                events={mapEvents}
              />
              {showShips && <ShipLayer route={route} scale={scale} width={width} mode={mode} />}
            </div>
          )}
        </div>
        <MapKey layer={layer} mode={mode} width={width} what={layer === "via" ? `Share of trade through ${CHOKE[selected].short}` : "Share of trade rerouted or stuck"} />
      </Panel>

      <TransportBar
        playing={isPlaying}
        onPlayPause={onPlayPause}
        speed={speed}
        onSpeed={onSpeed}
        position={week}
        max={LAST_WEEK}
        onScrub={onScrub}
        stamp={weekLabel(week)}
        scenario={{ playing: scenario.playing, progress: scenario.progress, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: () => stopScenarioAt(day), label: "Close the Red Sea" }}
      />

      <section aria-label="Shipping status" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-ink">{head.title}</p>
          <p className="text-sm text-muted">{head.detail}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Pill>Simulated</Pill>
            <span className="font-mono text-sm tabular-nums text-ink">{weekLabel(week)}</span>
            {week === LAST_WEEK && <span className={LABEL}>This week</span>}
          </div>
        </div>
        <p className="max-w-md text-xs leading-5 text-muted lg:text-right">Transits are simulated at real-world scale. Each lane stands for a whole trade corridor.</p>
      </section>

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile label="Chokepoints open" value={String(CHOKE_IDS.length - closed.length)} unit={`of ${CHOKE_IDS.length}`} status={closed.length ? "critical" : undefined} note={closed.length ? undefined : "None closed"} />
        <KpiTile
          label="Ships a day"
          value={fmt(total)}
          delta={Math.abs(totalChange) >= 0.01 ? { text: `${totalChange > 0 ? "+" : "−"}${Math.abs(Math.round(totalChange * 100))}% on normal`, direction: totalChange > 0 ? "up" : "down" } : undefined}
          spark={totalSpark}
          note={Math.abs(totalChange) >= 0.01 ? undefined : "Through all eight"}
        />
        <KpiTile label="Lanes rerouted" value={String(route.reroutedLanes)} unit={`of ${LANES.length}`} status={route.reroutedLanes ? "watch" : undefined} note={route.reroutedLanes ? `${fmt(route.reroutedShips)} ships a week` : "All on normal routes"} />
        <KpiTile
          label="Asia to Europe"
          value={ae.status === "blocked" ? "No route" : ae.status === "rerouted" ? `+${days1(ae.addedDays ?? 0)}` : `${days1(ae.days)}`}
          unit={ae.status === "blocked" ? undefined : ae.status === "rerouted" ? "days" : "days"}
          status={ae.status === "normal" ? undefined : ae.status === "blocked" ? "critical" : "watch"}
          note={ae.status === "rerouted" ? `${days1(ae.days)} days in all` : "Shanghai to Rotterdam"}
        />
        <KpiTile label="Extra fuel" value={money(route.extraFuelWeek)} unit="a week" status={route.extraFuelWeek > 0 ? "watch" : undefined} note={route.extraFuelWeek > 0 ? "On rerouted voyages" : "No detours"} />
        <KpiTile label="No sea route" value={fmt(route.blockedShips)} unit="ships a week" status={route.blockedShips ? "critical" : undefined} note={route.blockedShips ? `${plural(route.blockedLanes, "lane", "lanes")} stuck` : "Every lane has a route"} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-12" title="Chokepoints" subtitle="Select one to follow it, or close it to reroute its lanes">
          <ChokeGrid rows={rows} selected={selected} onSelect={setSelected} onToggle={toggle} />
        </Panel>

        <Panel
          className="xl:col-span-7"
          title={partner ? `Daily transits, ${CHOKE[selected].short} and ${CHOKE[partner].short}` : `Daily transits, ${CHOKE[selected].short}`}
          subtitle={partner ? `${CHOKE[partner].short} takes the most traffic when ${CHOKE[selected].short} closes` : "No other chokepoint takes its traffic"}
          aside={
            <Segmented
              label="Time window"
              value={win}
              onChange={setWin}
              options={[
                { value: "year", label: "12 months" },
                { value: "all", label: "Since 2023" },
              ]}
            />
          }
        >
          <TimeChart
            series={pair.map((c) => model.daily[c])}
            names={pair.map((c) => CHOKE[c].short)}
            marks={marks}
            window={window}
            mode={mode}
            narrow={narrow}
            busy={isPlaying}
            iso={isoOf}
            dataKey={timeKey}
            label={`Line chart of ships a day through ${pair.map((c) => CHOKE[c].name).join(" and ")}, from January 2023 with a projection of the next three months`}
            className="h-[300px] w-full sm:h-[320px]"
          />
          <SeriesKey items={pair.map((c, i) => ({ label: `${CHOKE[c].name}, ships a day`, color: (i === 0 ? SERIES_A : SERIES_B)[mode] }))} />
        </Panel>

        <Panel className="xl:col-span-5" title="Events" subtitle="Newest first">
          <AlertRail alerts={alerts} empty="No closures. Close a chokepoint or run the scenario" />
        </Panel>

        <Panel className="xl:col-span-7" title="Voyage days by lane" subtitle="Normal voyage, plus days added by rerouting">
          <LiveChart
            packs={BAR_PACKS}
            type="stackedbar2d"
            label={`Bar chart of voyage days for the ${lanes.length} lanes most affected, with the days rerouting adds`}
            className="h-[420px] w-full"
            version={`${mode}-${narrow}`}
            build={() => laneSource(routeRef.current, laneRows(routeRef.current, LANE_ROWS), mode, narrow)}
            onReady={(chart) => lanePusher.attach(chart as MapInstance)}
          />
          <SeriesKey
            items={[
              { label: "Normal voyage", color: mode === "dark" ? "#4a5163" : "#c3c8d4" },
              { label: "Added by rerouting", color: mode === "dark" ? "#f5a623" : "#c27400" },
            ]}
          />
        </Panel>

        <Panel className="xl:col-span-5" title={layer === "via" ? `Who depends on ${CHOKE[selected].short}` : "Most trade rerouted"} subtitle={`Share of seaborne trade ${what}, top 10`}>
          <div className="relative">
            {ranks.length === 0 && (
              <p className="absolute inset-x-0 top-1/3 z-[1] text-center text-sm text-muted">
                {layer === "via" ? `No trade passes ${CHOKE[selected].short} this week` : "No trade is rerouted this week"}
              </p>
            )}
          <LiveChart
            packs={BAR_PACKS}
            type="bar2d"
            label={`Bar chart of the ten countries with the largest share of seaborne trade ${what}`}
            className="h-[420px] w-full"
            version={`${mode}-${narrow}`}
            build={() => rankSource(ranksRef.current.ranks, ranksRef.current.layer, mode, narrow, ranksRef.current.what)}
            onReady={(chart) => rankPusher.attach(chart as MapInstance)}
          />
          </div>
          <p className="mt-2 text-xs text-muted">From a simple gravity model of trade between {Object.keys(GATEWAY_MASS).length} gateway ports</p>
        </Panel>
      </div>
    </div>
  );
}
