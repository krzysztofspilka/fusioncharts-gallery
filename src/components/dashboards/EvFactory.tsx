import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { alive, KpiGrid, KpiTile, LiveChart, Panel, PlayPause, ScenarioButton, Segmented, StatusBadge, StatusBar, useNarrow, useTick, useAlone,
  useWidth, type Delta } from "@/components/dashboards/kit";
import { builtBy, crewAt, hasOvertime, INCIDENT_MIN, isFast, LINKS, PLAN, plannedBy, runLine, SHIFT, SHOPS, STATIONS, BOLT_GUN, TAKT } from "@/components/dashboards/EvFactory.sim";
import {
  aheadOfPlan,
  allNow,
  BIN,
  bridge,
  carId,
  carRecord,
  clockOf,
  endStop,
  energyHistory,
  fillHistory,
  forecastOf,
  halfHours,
  headline,
  inRepair,
  kpiHistory,
  kpisAt,
  levers,
  lossGrid,
  newestFault,
  newestTested,
  openPlant,
  playStop,
  reasons,
  SCENARIO_LENGTH,
  SCENARIO_STEP,
  secondsPerCar,
  sendCrew,
  setOvertime,
  setPace,
  shiftName,
  tick,
  type LeverId,
} from "@/components/dashboards/EvFactory.view";
import { BLOCKED, carOfNode, INK, layoutFor, lineSource, mapHeight, mix, SHOP_COLORS, STARVED, STOPPED, SURFACE } from "@/components/dashboards/EvFactory.map";
import { bridgeSource, cellSource, chargeSource, cycleSource, energySource, fillSource, halfColors, halfSource, leakSource, leverSource, reasonSource, spreadColors, spreadSource } from "@/components/dashboards/EvFactory.charts";
import { ChoiceControls, Key, Keys, PackTests, StationStory } from "@/components/dashboards/EvFactory.parts";

const SEED = 20530;
const POWER: Pack[] = ["powercharts"];
const CHARTS: Pack[] = ["charts"];
/** Seconds the scenario takes on screen. */
const SCENARIO_SECONDS = SCENARIO_LENGTH / SCENARIO_STEP;

type Follow = "fault" | "newest" | "picked";

const num = (n: number) => n.toLocaleString("en-US");

/** The change since an hour ago, from a history with a value every ten minutes. */
function sinceHour(values: number[], unit: string): Delta | undefined {
  const then = values.at(-7);
  const now = values.at(-1);
  if (then === undefined || now === undefined) return undefined;
  const d = now - then;
  return { text: d === 0 ? "No change in 1 h" : `${Math.abs(d)}${unit} in 1 h`, direction: d > 0 ? "up" : d < 0 ? "down" : "flat", good: d > 0 };
}

/** The label a click on a category chart carries. A Pareto chart sends it as the id. */
const labelOf = (args: unknown) => {
  const a = args as { categoryLabel?: string; id?: string } | undefined;
  return a?.categoryLabel ?? a?.id ?? "";
};

export default function EvFactory() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [plant, setPlant] = useState(() => openPlant(SEED));
  const [running, setRunning] = useState(true);
  const [station, setStation] = useState(() => {
    const { cost } = bridge(runLine(plant.shift, plant.choices, plant.t), 1);
    return cost.indexOf(Math.max(...cost));
  });
  const [follow, setFollow] = useState<Follow>("fault");
  const [picked, setPicked] = useState(0);
  const [mapRef, mapWidth] = useWidth<HTMLDivElement>();

  useTick(() => setPlant(tick), 1000, running);

  /* Derived numbers ------------------------------------------------------------------------ */

  const { shift, run, t, choices } = plant;
  const forecast = useMemo(() => runLine(shift, choices, t), [shift, choices, t]);
  const total = forecastOf(forecast);
  const steps = useMemo(() => bridge(forecast, narrow ? 3 : 4), [forecast, narrow]);
  const now = useMemo(() => allNow(run, t), [run, t]);
  const head = headline(plant, total, now, steps.cost);
  const kpis = kpisAt(run, t);
  const tenMin = Math.floor(t / 600);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the history only grows every ten minutes, or when a choice changes it
  const history = useMemo(() => kpiHistory(plant), [shift, choices, tenMin]);
  const minute = Math.floor(t / 60);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once a minute is enough for five more forecasts
  const options = useMemo(() => levers(plant, station), [shift, choices, minute, station]);
  const built = builtBy(run, t);
  const planned = Math.round(plannedBy(t));
  const lead = aheadOfPlan(run, t);
  const clock = useCallback((x: number) => clockOf(shift, x), [shift]);

  const cars = useMemo(() => secondsPerCar(run, minute * 60), [run, minute]);
  const fill = useMemo(() => fillHistory(run, station, minute * 60), [run, station, minute]);
  const halves = useMemo(() => halfHours(forecast, t), [forecast, t]);
  const bins = narrow ? 12 : 24;
  const block = Math.floor(t / BIN);
  const grid = useMemo(() => lossGrid(run, block * BIN, bins), [run, block, bins]);
  const why = useMemo(() => reasons(run, t), [run, t]);
  const repairs = inRepair(run, t);
  const quarter = Math.floor(t / 900);
  const energy = useMemo(() => energyHistory(run, quarter * 900), [run, quarter]);
  const kwh = energy.shops.reduce((a, s) => a + (s.at(-1) ?? 0), 0);

  // The car on show moves on every ten minutes at most, so there is time to read it.
  const pinned = picked - shift.carNo;
  const chosen = follow === "picked" && pinned >= 0 && pinned < run.n ? pinned : follow === "newest" ? newestTested(run, tenMin * 600) : newestFault(run, tenMin * 600);
  const car = useMemo(() => carRecord(run, chosen, t), [run, chosen, t]);

  /* Chart registry ------------------------------------------------------------------------- */

  const version = `${mode}-${narrow}`;
  const alone = useAlone();
  // On Home the map has a stage of its own, so it takes the layout in five rows. On a phone it is drawn at a size its
  // words fit in, and scaled down.
  const zoom = alone && mapWidth > 0 && mapWidth < 520 ? mapWidth / 390 : 1;
  const width = zoom !== 1 ? 390 : Math.max(300, Math.min(alone ? 790 : Infinity, Math.floor(mapWidth / 10) * 10));
  const layout = useMemo(() => layoutFor(width), [width]);
  const charts = useRef<Record<string, FusionChartInstance | undefined>>({});
  const pushed = useRef<Record<string, string>>({});
  const busy = useRef<Record<string, number>>({});

  const at = (times: number[]) => times.map(clock);
  const build = {
    line: () => lineSource({ run, t, now, cost: steps.cost, station, car: chosen, built, planned }, layout, mode),
    cycle: () => cycleSource(cars, station, mode, narrow),
    fill: () => fillSource(at(fill.times), fill.series, mode),
    half: () => halfSource(halves, at(halves.map((h) => h.from)), mode, narrow),
    lever: () => leverSource(options, mode),
    spread: () => spreadSource(grid, at(grid.times), station, mode, narrow),
    bridge: () => bridgeSource(steps, mode, narrow),
    cells: () => cellSource(car, mode, narrow),
    coolant: () => leakSource("coolant", car.pack?.coolant ?? 0, mode),
    housing: () => leakSource("housing", car.pack?.housing ?? 0, mode),
    charge: () => chargeSource(car, mode),
    reasons: () => reasonSource(why, mode, narrow),
    energy: () => energySource(energy, at(energy.times), mode, narrow),
  };
  type Name = keyof typeof build;
  const day = `${version}|${shift.index}|${shift.seed}`;
  const carKey = `${day}|${car.id}|${car.pack !== null}|${car.charge !== null}`;
  const plan = JSON.stringify(choices);
  const keys: Record<Name, string> = {
    line: `${day}|${t}|${station}|${chosen}|${width}|${plan}`,
    cycle: `${day}|${minute}|${station}|${plan}`,
    fill: `${day}|${Math.floor(minute / 5)}|${station}`,
    half: `${day}|${halves.map((h) => `${h.built}/${h.ahead}`).join(",")}`,
    lever: `${day}|${options.map((o) => `${o.label}${o.cars}${o.on}`).join(",")}`,
    spread: `${day}|${block}|${station}|${bins}`,
    bridge: `${day}|${steps.steps.map((s) => `${s.label}${s.cars}`).join(",")}`,
    cells: carKey,
    coolant: carKey,
    housing: carKey,
    charge: carKey,
    reasons: `${day}|${why.map((r) => `${r.k}:${r.count}`).join(",")}`,
    energy: `${day}|${quarter}`,
  };

  const drop = useCallback((name: string) => {
    charts.current[name] = undefined;
  }, []);
  const keep = useCallback((name: string, chart: FusionChartInstance) => {
    charts.current[name] = chart;
    // Data may have moved on while the chart was drawing, so the next tick sends it again.
    pushed.current[name] = "";
    busy.current[name] = 0;
    // Updating a chart that is still drawing makes FusionCharts retry on a timer, so each waits for its last draw.
    chart.addEventListener?.("renderComplete", () => {
      if (charts.current[name] === chart) busy.current[name] = 0;
    });
  }, []);
  const reg = (name: string) => ({ onChart: () => drop(name), onReady: (chart: FusionChartInstance) => keep(name, chart) });

  // Push fresh data into each chart when what it shows has changed. React never diffs chart data.
  useEffect(() => {
    const clockNow = performance.now();
    for (const name of Object.keys(build) as Name[]) {
      const chart = charts.current[name];
      if (!alive(chart) || pushed.current[name] === keys[name] || clockNow - (busy.current[name] || 0) < 3000) continue;
      busy.current[name] = clockNow;
      pushed.current[name] = keys[name];
      chart.setJSONData(build[name]());
    }
  });

  /* Events --------------------------------------------------------------------------------- */

  const latest = useRef({ plant, why, options, station, steps });
  useEffect(() => {
    latest.current = { plant, why, options, station, steps };
  });

  const pickCar = useCallback((c: number) => {
    setPicked(carId(latest.current.plant.shift, c));
    setFollow("picked");
  }, []);

  const chooseLever = useCallback((id: LeverId) => {
    const { station: m } = latest.current;
    setPlant((p) => {
      const c = p.choices;
      if (id === "crew") return sendCrew(p, crewAt(c) === m ? null : m);
      if (id === "pace") return setPace(p, !isFast(c));
      if (id === "overtime") return setOvertime(p, !hasOvertime(c));
      if (id === "all") return setOvertime(setPace(sendCrew(p, m), true), true);
      return p;
    });
  }, []);

  const lineEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const id = (args as { id?: string } | undefined)?.id ?? "";
        const p = latest.current.plant;
        // The box of the repair bay stands for the first car in it, the end of the line for the newest car built.
        const node = id === "repair" ? "r0" : id === "done" ? "c-1" : id;
        const n = Number(node.slice(1));
        if (!Number.isInteger(n)) return;
        if (node[0] === "s") setStation(n);
        else if (node[0] === "b") setStation(LINKS[n].to);
        else if ("cpr".includes(node[0])) {
          const c = carOfNode(p.run, p.t, node);
          if (c !== undefined && c >= 0) pickCar(c);
        }
      },
    }),
    [pickCar],
  );
  const stationEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { rowId?: string; rowid?: string } | undefined;
        const row = a?.rowId ?? a?.rowid;
        const m = row ? Number(row.slice(1)) : STATIONS.findIndex((s) => s.name === labelOf(args));
        if (m >= 0) setStation(m);
      },
    }),
    [],
  );
  const bridgeEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        // The first column is the plan, then one for each step.
        const index = (args as { dataIndex?: number } | undefined)?.dataIndex ?? 0;
        const m = latest.current.steps.steps[index - 1]?.station;
        if (typeof m === "number") setStation(m);
      },
    }),
    [],
  );
  const leverEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const lever = latest.current.options.find((o) => o.label === labelOf(args));
        if (lever) chooseLever(lever.id);
      },
    }),
    [chooseLever],
  );
  const reasonEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const reason = latest.current.why.find((r) => r.name === labelOf(args));
        if (reason) pickCar(reason.latest);
      },
    }),
    [pickCar],
  );

  const play = () => {
    setPlant((p) => playStop(p, INCIDENT_MIN));
    setStation(BOLT_GUN);
    setRunning(true);
  };

  /* Render --------------------------------------------------------------------------------- */

  const scenario = plant.scenario !== null;
  const states = [
    { label: "Stopped", color: STOPPED(mode), share: 0.55 },
    { label: "Blocked, no room ahead", color: BLOCKED(mode), share: 0.42 },
    { label: "Starved, nothing to work on", color: STARVED[mode], share: 0.16 },
  ];
  const half = halfColors(mode);
  const spread = spreadColors(mode);
  const gap = total - PLAN;
  const pace = Math.round(kpis.perHour) - Math.round(3600 / TAKT);
  const crew = crewAt(choices);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <StatusBar label="Plant status" status={head.status} title={head.title} detail={head.detail} meta={`${shiftName(shift)}, ${clock(t)}`}>
        <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
        <ScenarioButton
          playing={scenario}
          progress={plant.scenario === null ? 0 : (t - plant.scenario) / SCENARIO_LENGTH}
          duration={SCENARIO_SECONDS}
          onPlay={play}
          onStop={() => setPlant(endStop)}
          label="Play marriage stop"
        />
      </StatusBar>

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="Shift forecast"
          value={String(total)}
          unit="cars"
          delta={{ text: gap === 0 ? "On plan" : `${Math.abs(gap)} ${gap > 0 ? "over" : "under"} plan`, direction: gap > 0 ? "up" : gap < 0 ? "down" : "flat", good: gap > 0 }}
          spark={history.forecast}
          status={gap < 0 ? head.status : "normal"}
        />
        <KpiTile
          label="Cars per hour"
          value={kpis.perHour.toFixed(0)}
          delta={{ text: pace === 0 ? "On plan" : `${Math.abs(pace)} ${pace > 0 ? "over" : "under"} plan`, direction: pace > 0 ? "up" : pace < 0 ? "down" : "flat", good: pace > 0 }}
          spark={history.perHour}
        />
        <KpiTile label="Right first time" value={kpis.first.toFixed(0)} unit="%" delta={sinceHour(history.first, " pts")} spark={history.first} />
        <KpiTile label="OEE" value={kpis.oee.toFixed(0)} unit="%" delta={sinceHour(history.oee, " pts")} spark={history.oee} />
      </KpiGrid>

      <Panel title="Where the line loses cars" subtitle="Each block is a car or a battery pack" simulated>
        <div ref={mapRef} className="min-w-0" style={{ minHeight: mapHeight(width) * zoom }}>
          {mapWidth > 0 && (
            <div style={{ height: mapHeight(width), ...(zoom === 1 ? {} : { width, transform: `scale(${zoom})`, transformOrigin: "0 0" }) }}>
              <LiveChart
                packs={POWER}
                type="dragnode"
                label={`Map of the factory line with ${STATIONS.length} stations and the cars between them. ${head.title}. ${head.detail}. Click a station for its story or a car for its record`}
                className="h-full w-full"
                version={`${version}-${width}`}
                interactive
                events={lineEvents}
                build={build.line}
                {...reg("line")}
              />
            </div>
          )}
        </div>
        <Keys label="Station states" className="mt-2">
          <Key color={SHOP_COLORS[mode][3]} tint={mix(SURFACE[mode], SHOP_COLORS[mode][3], 0.2)} label="Running, in its shop's color" />
          {states.map((s) => (
            <Key key={s.label} color={s.color} tint={mix(SURFACE[mode], s.color, s.share)} label={s.label} />
          ))}
        </Keys>
      </Panel>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-12">
        <Panel title="Station times against takt" subtitle="Seconds for each car, last hour" className="xl:col-span-8" bodyClassName="justify-between">
          <LiveChart
            packs={CHARTS}
            type={narrow ? "stackedbar2d" : "stackedcolumn2d"}
            label={`Stacked ${narrow ? "bars" : "columns"} of seconds per car at each station over the last hour, split into working, stopped, blocked and starved time, with the ${TAKT} second takt as a dashed line. Click a station for its story`}
            className="h-[440px] w-full sm:h-[360px] xl:h-[432px]"
            version={version}
            interactive
            events={stationEvents}
            build={build.cycle}
            {...reg("cycle")}
          />
          <Keys label="Time key" className="mt-2">
            <Key color={INK[mode]} label={`Takt, ${TAKT} s a car`} dashed />
            <Key color={SHOP_COLORS[mode][0]} label="Working" />
            <Key color={STOPPED(mode)} label="Stopped" />
            <Key color={BLOCKED(mode)} label="Blocked" />
            <Key color={STARVED[mode]} label="Starved" />
          </Keys>
        </Panel>
        <Panel title="One station" className="xl:col-span-4">
          <StationStory
            run={run}
            t={t}
            station={station}
            now={now[station]}
            lost={Math.round(steps.cost[station])}
            crew={crew}
            mode={mode}
            version={version}
            times={at(fill.times)}
            build={build.fill}
            reg={reg}
            onPick={setStation}
            onCrew={(m) => setPlant((p) => sendCrew(p, m))}
          />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-12">
        <Panel
          title="Cars built each half hour"
          subtitle={`${built} built, ${planned} due by now`}
          className="xl:col-span-7"
          value={`${lead > 0 ? "+" : lead < 0 ? "−" : ""}${Math.abs(lead)}`}
          unit="cars"
          tone={lead < 0 ? "bad" : "ok"}
          bodyClassName="justify-between"
        >
          <LiveChart
            packs={CHARTS}
            type="stackedcolumn2dline"
            label={`Columns of cars built in each half hour of the shift, then the forecast for the rest of it, against a plan of 28 cars each half hour. The forecast is ${total} cars against ${PLAN} planned`}
            className="h-[280px] w-full xl:h-[320px]"
            version={version}
            build={build.half}
            {...reg("half")}
          />
          <Keys label="Half hour key" className="mt-2">
            <Key color={half.over} label="Built" />
            <Key color={half.under} label="Built, under plan" />
            <Key color={half.ahead} label="Forecast" />
            <Key color={INK[mode]} label="Plan" dashed />
          </Keys>
        </Panel>
        <Panel title="Win cars back" subtitle="Forecast over or under plan with each choice" className="xl:col-span-5" bodyClassName="justify-between">
          <LiveChart
            packs={CHARTS}
            type="bar2d"
            label={`Bar chart of the shift forecast with each choice, against the plan of ${PLAN} cars: ${options.map((o) => `${o.label} ${o.cars}`).join(", ")}. Click a bar to choose it`}
            className="h-[280px] w-full"
            version={version}
            interactive
            events={leverEvents}
            build={build.lever}
            {...reg("lever")}
          />
          <ChoiceControls
            fast={isFast(choices)}
            overtime={hasOvertime(choices)}
            late={hasOvertime(choices) && t >= SHIFT}
            onPace={(fast) => setPlant((p) => setPace(p, fast))}
            onOvertime={(on) => setPlant((p) => setOvertime(p, on))}
          />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-12">
        <Panel title="How a stop spreads" subtitle={`${block < bins ? "This shift" : narrow ? "Last hour" : "Last two hours"}, five minutes a cell`} className="xl:col-span-7">
          <LiveChart
            packs={POWER}
            type="heatmap"
            label={`Heat map of ${STATIONS.length} stations over time. Each cell shows whether the station ran, stopped, was blocked or was starved in those five minutes. Click a row for that station's story`}
            className="h-[440px] w-full"
            version={version}
            interactive
            events={stationEvents}
            build={build.spread}
            {...reg("spread")}
          />
          <Keys label="Heat map key" className="mt-2">
            <Key color={spread[0]} label="Ran" />
            <Key color={spread[6]} label="Stopped" />
            <Key color={spread[2]} label="Blocked" />
            <Key color={spread[4]} label="Starved" />
          </Keys>
        </Panel>
        <Panel title="From plan to forecast" subtitle="Cars won and lost over the shift" className="xl:col-span-5" bodyClassName="justify-between">
          <LiveChart
            packs={CHARTS}
            type="waterfall2d"
            label={`Waterfall from the plan of ${PLAN} cars to the forecast of ${total}: ${steps.steps.map((s) => `${s.label} ${s.cars}`).join(", ")}. Click a station's column for its story`}
            className="h-[320px] w-full xl:h-[468px]"
            version={version}
            interactive
            events={bridgeEvents}
            build={build.bridge}
            {...reg("bridge")}
          />
        </Panel>
      </div>

      <Panel
        title="Battery and charge test"
        subtitle={`Car ${num(car.id)}, ${car.where.toLowerCase()}`}
        aside={
          <Segmented<Follow>
            label="Car on show"
            options={[
              { value: "fault", label: "Newest fault" },
              { value: "newest", label: "Newest car" },
              ...(follow === "picked" ? [{ value: "picked" as const, label: `Car ${num(car.id)}` }] : []),
            ]}
            value={follow}
            onChange={setFollow}
          />
        }
      >
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-8">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              {car.pack ? <StatusBadge status={car.pack.retested ? "watch" : "normal"} label={car.pack.retested ? "Passed on the second test" : "Pack passed"} /> : <StatusBadge status="offline" label="Pack not tested yet" />}
              {car.charge && <StatusBadge status={car.charge.ok ? "normal" : "critical"} label={car.charge.ok ? "Charged as expected" : "Charging dropped"} />}
              {car.fails.filter((f) => f !== "Pack retest" && f !== "Charge port").map((f) => (
                <StatusBadge key={f} status="watch" label={f} />
              ))}
              {car.pack && (
                <span className="text-note leading-5 text-muted">
                  Cell lot {car.pack.lots[0]}, also in cars {num(car.pack.lotFrom)} to {num(car.pack.lotTo)}
                </span>
              )}
            </div>
            <LiveChart
              packs={POWER}
              type="heatmap"
              label={car.pack ? `Heat map of 96 cell group voltages in the pack of car ${num(car.id)}, as millivolts from the pack average, by module` : `The pack of car ${num(car.id)} has not been tested yet`}
              className="h-[280px] w-full xl:h-[376px]"
              version={version}
              build={build.cells}
              {...reg("cells")}
            />
            <p className="mt-1 text-note leading-5 text-muted">Millivolts from the pack average, by module</p>
          </div>
          <div className="min-w-0 xl:col-span-4">
            <PackTests car={car} mode={mode} version={version} buildCoolant={build.coolant} buildHousing={build.housing} buildCharge={build.charge} reg={reg} />
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-12">
        <Panel title="Faults found this shift" subtitle={`${repairs.length} ${repairs.length === 1 ? "car" : "cars"} in the repair bay now`} className="xl:col-span-5">
          <LiveChart
            packs={CHARTS}
            type="pareto2d"
            label={`Pareto chart of faults found on cars built this shift: ${why.map((r) => `${r.name} ${r.count}`).join(", ")}. Click a fault for its newest car`}
            className="h-[280px] w-full xl:h-[320px]"
            version={version}
            interactive
            events={reasonEvents}
            build={build.reasons}
            {...reg("reasons")}
          />
        </Panel>
        <Panel title="Electricity for each car" subtitle="By shop, over the hour before" className="xl:col-span-7" value={num(Math.round(kwh))} unit="kWh now" bodyClassName="justify-between">
          <LiveChart
            packs={CHARTS}
            type="stackedarea2d"
            label={`Stacked areas of electricity used for each car built, by shop, since ${clock(900)}. It is ${num(Math.round(kwh))} kilowatt-hours now and rises when the line stands still`}
            className="h-[280px] w-full"
            version={version}
            build={build.energy}
            {...reg("energy")}
          />
          <Keys label="Shop key" className="mt-2">
            {[1, 0, 2, 3, 4].map((s) => (
              <Key key={s} color={SHOP_COLORS[mode][s]} label={SHOPS[s]} />
            ))}
          </Keys>
        </Panel>
      </div>

      <p className="text-note leading-5 text-muted">
        A simulated plant. Rates cover the last hour. OEE counts the cars right first time at the 56 s cycle the stations were designed for.
      </p>
    </div>
  );
}
