import { CONTROL, KpiStrip, Panel, PlayPause, Segmented, StatusBar, useChartsReady, useNarrow, useTick, type Status } from "@/components/dashboards/kit";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  acknowledge,
  clockOf,
  createPlant,
  DT,
  FRAME_MS,
  LIMITS,
  rodLimit,
  safetyFunctions,
  SPEED,
  startScenario,
  step,
  stopScenario,
  type Plant,
  type Scenario,
} from "@/components/dashboards/NuclearPlant.sim";
import {
  historySource,
  indicatorSource,
  PAL,
  polygonSource,
  rodSource,
  trendFeed,
  trendSource,
  trendSpecs,
  type IndicatorSpec,
  type Tone,
  type TrendSpec,
} from "@/components/dashboards/NuclearPlant.charts";
import { AckIcon, AlarmRow, Badge, CsfTile, Kpi, LABEL, Legend, PACKS, Reading, Stage, type Built } from "@/components/dashboards/NuclearPlant.parts";
import { Crossline } from "@/components/dashboards/NuclearPlant.trend";
import { OUTAGES, REAL_UNIT, SOURCES } from "@/components/dashboards/NuclearPlant.real";

const LAST_OUTAGE = OUTAGES[OUTAGES.length - 1];

interface Entry {
  chart: FusionChartInstance;
  tick: number;
  key: string;
  mode: ChartMode;
}

type Indicator = IndicatorSpec & { title: string; digits: number; tone: (p: Plant) => Tone };

const INDICATORS: Indicator[] = [
  {
    id: "ind-pzrp",
    ticks: 6,
    title: "Pressuriser pressure",
    unit: "MPa",
    digits: 2,
    min: 7,
    max: 17,
    bands: [
      { from: 7, to: LIMITS.pzrSi, tone: 1 },
      { from: LIMITS.pzrSi, to: LIMITS.pzrPLow, tone: 2 },
      { from: LIMITS.pzrPLow, to: LIMITS.pzrPHigh, tone: 0 },
      { from: LIMITS.pzrPHigh, to: LIMITS.pzrPHighTrip, tone: 2 },
      { from: LIMITS.pzrPHighTrip, to: 17, tone: 1 },
    ],
    value: (p) => [p.pzrP],
    tone: (p) => (p.pzrP < LIMITS.pzrSi || p.pzrP > LIMITS.pzrPHighTrip ? 1 : p.pzrP < LIMITS.pzrPLow || p.pzrP > LIMITS.pzrPHigh ? 2 : 0),
  },
  {
    id: "ind-subcool",
    ticks: 8,
    title: "Subcooling margin",
    unit: "°C",
    digits: 1,
    min: -10,
    max: 60,
    bands: [
      { from: -10, to: 0, tone: 1 },
      { from: 0, to: LIMITS.subcoolLow, tone: 2 },
      { from: LIMITS.subcoolLow, to: 60, tone: 0 },
    ],
    value: (p) => [p.subcool],
    tone: (p) => (p.subcool < 0 ? 1 : p.subcool < LIMITS.subcoolLow ? 2 : 0),
  },
  {
    id: "ind-cont",
    ticks: 7,
    title: "Containment pressure",
    unit: "kPa(g)",
    digits: 1,
    min: -5,
    max: 25,
    bands: [
      { from: -5, to: 10, tone: 0 },
      { from: 10, to: LIMITS.contHi1, tone: 2 },
      { from: LIMITS.contHi1, to: 25, tone: 1 },
    ],
    value: (p) => [p.contP],
    tone: (p) => (p.contP > LIMITS.contHi1 ? 1 : p.contP > 10 ? 2 : 0),
  },
  {
    id: "ind-rad",
    ticks: 7,
    title: "Secondary radiation",
    unit: "µSv/h",
    digits: 2,
    min: 0,
    max: 60,
    bands: [
      { from: 0, to: LIMITS.radAlert, tone: 0 },
      { from: LIMITS.radAlert, to: LIMITS.radHigh, tone: 2 },
      { from: LIMITS.radHigh, to: 60, tone: 1 },
    ],
    value: (p) => [p.rad],
    tone: (p) => (p.rad > LIMITS.radHigh ? 1 : p.rad > LIMITS.radAlert ? 2 : 0),
  },
  {
    id: "ind-chg",
    ticks: 7,
    title: "Charging flow",
    unit: "m³/h",
    digits: 1,
    min: 0,
    max: 60,
    bands: [
      { from: 0, to: LIMITS.chargingHigh, tone: 0 },
      { from: LIMITS.chargingHigh, to: 60, tone: 3 },
    ],
    value: (p) => [p.charging],
    tone: (p) => (p.charging > LIMITS.chargingHigh ? 3 : 0),
  },
];

/** The indicators in the Safety margins panel. Pressuriser pressure is a KPI, so it has no indicator of its own. */
const MARGINS = INDICATORS.slice(1);

const TREND_LABELS: Record<string, string> = {
  power: "Live trend of reactor power and turbine output",
  primary: "Live trend of primary coolant temperatures",
  pzr: "Live trend of pressuriser pressure and level",
  sg: "Live trend of steam generator levels",
};

const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: "steady", label: "Normal" },
  { value: "load", label: "Load follow" },
  { value: "trip", label: "Turbine trip" },
  { value: "leak", label: "Tube leak" },
];

/** Whether a scenario can start from the plant as it is; otherwise the plant resets first. */
function canStart(p: Plant, scenario: Scenario): boolean {
  if (scenario === "load") return !p.tripped && p.scenario === "steady";
  if (scenario === "trip") return !p.turbineTripped;
  return !p.tripped;
}

const STATUS_OF: Record<Tone, Status> = { 0: "normal", 1: "critical", 2: "watch", 3: "watch" };

const powerTone = (p: Plant): Tone => (p.power > LIMITS.powerTrip ? 1 : p.power > 100.6 ? 3 : 0);
const topTone = (p: Plant): Tone => p.alarms.filter((a) => a.active).reduce<Tone>((t, a) => (t === 0 || a.priority < t ? a.priority : t), 0);
const rodsKey = (p: Plant) => `${p.rods.join(",")}|${p.tripped ? "x" : Math.round(rodLimit(p.power))}`;
// Not the kit's fmtInt: it takes a decimal count and rounds through toLocaleString.
const fmt = (v: number, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

function flux(power: number): string {
  if (power >= 10) return power.toFixed(1);
  if (power >= 0.1) return power.toFixed(2);
  const [m, e] = power.toExponential(1).split("e");
  return `${m}×10${e.replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}`;
}

function headline(p: Plant, tone: Tone): { title: string; detail: string } {
  if (p.restore) return { title: "Recovering", detail: `${p.restore.label}, returning to normal` };
  if (p.tripped) {
    const after = p.si ? "Safety injection running" : p.tick * DT - p.tripAt > 150 ? "Stable in hot standby" : "Rods on bottom";
    return { title: "Reactor tripped", detail: `${p.tripCause}, ${after}` };
  }
  if (p.scenario === "leak") {
    if (p.ruptured) return { title: "Tube rupture in SG C", detail: `Leak ${fmt(p.leak)} m³/h, charging at limit` };
    return { title: tone ? "Primary-to-secondary leak" : "Power operation", detail: tone ? `SG C, ${p.leak.toFixed(1)} m³/h` : "Leak developing below alarm level" };
  }
  if (p.scenario === "load") {
    const detail = p.demand < 100 ? (p.load > p.demand + 0.05 ? "Ramping to 60% at 5%/min" : "Holding 60% for the grid") : "Returning to 100% at 5%/min";
    return { title: "Load follow", detail };
  }
  if (p.load < p.demand - 0.05) return { title: "Power operation", detail: "Returning to 100% at 5%/min" };
  return { title: "Power operation", detail: `Mode 1, ${fmt(p.load)}% rated power` };
}

function push(registry: Record<string, Entry>, p: Plant, mode: ChartMode, specs: TrendSpec[]) {
  const charts: Record<string, Entry> = Object.fromEntries(Object.entries(registry).filter(([, e]) => e.mode === mode));
  for (const spec of specs) {
    const e = charts[spec.id];
    if (!e) continue;
    for (const s of p.history) if (s.tick > e.tick) e.chart.feedData(trendFeed(spec, s, mode));
    e.tick = p.tick;
  }
  for (const ind of INDICATORS) {
    const e = charts[ind.id];
    if (!e) continue;
    const tone = ind.tone(p);
    const values = ind.value(p);
    if (e.key !== String(tone)) {
      e.chart.setChartData(indicatorSource(ind, values, tone, mode), "json");
      e.key = String(tone);
    } else e.chart.feedData(`&value=${values.map((v) => v.toFixed(3)).join("|")}`);
  }
  const rods = charts.rods;
  if (rods && rods.key !== rodsKey(p)) {
    rods.chart.setChartData(rodSource(p, mode), "json");
    rods.key = rodsKey(p);
  }
  const poly = charts.polygon;
  // The polygon is redrawn in full, so once a second is enough.
  if (poly && p.tick % 4 === 0) poly.chart.setChartData(polygonSource(p, topTone(p), mode), "json");
}

export default function NuclearPlant() {
  const ready = useChartsReady(PACKS);
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [plant, setPlant] = useState(createPlant);
  const [running, setRunning] = useState(true);
  const charts = useRef<Record<string, Entry>>({});
  const fed = useRef(0);
  const specs = useMemo(() => trendSpecs(mode), [mode]);

  useTick(() => setPlant((p) => step(step(p))), FRAME_MS, running);

  useEffect(() => {
    if (plant.tick === fed.current) return;
    fed.current = plant.tick;
    push(charts.current, plant, mode, Object.values(specs));
  }, [plant, mode, specs]);

  const keep = useCallback(
    (name: string, chart: FusionChartInstance, built: Built) => {
      if (charts.current[name]?.chart === chart) return;
      charts.current[name] = { chart, tick: built.tick, key: built.key, mode };
    },
    [mode],
  );

  const drop = useCallback((name: string, chart: FusionChartInstance) => {
    if (charts.current[name]?.chart === chart) delete charts.current[name];
  }, []);

  const chartOf = useCallback((name: string) => () => charts.current[name]?.chart, []);

  const choose = (scenario: Scenario) => {
    if (scenario === plant.scenario) return;
    if (scenario === "steady") setPlant((p) => stopScenario(p));
    else setPlant((p) => startScenario(canStart(p, scenario) ? p : startScenario(p, "steady"), scenario));
    setRunning(true);
  };
  const ack = (id?: string) => setPlant((p) => ({ ...p, alarms: acknowledge(p.alarms, id) }));

  const tone = topTone(plant);
  const head = headline(plant, tone);
  const csfs = safetyFunctions(plant);
  const active = plant.alarms.filter((a) => a.active);
  const unacked = plant.alarms.filter((a) => !a.acked).length;
  const tavgTone: Tone = !plant.tripped && Math.abs(plant.tavg - plant.tref) > LIMITS.tavgDev ? 3 : 0;

  const trend = (spec: TrendSpec, height: string) => (
    <>
      <Legend spec={spec} mode={mode} />
      <Crossline getChart={chartOf(spec.id)} spec={spec} history={plant.history} className={height}>
        <Stage
          ready={ready}
          mode={mode}
          type={spec.type}
          label={TREND_LABELS[spec.id]}
          className="h-full"
          name={spec.id}
          build={() => ({ source: trendSource(spec, plant.history, mode), tick: plant.tick, key: "" })}
          onChart={keep}
          onDrop={drop}
        />
      </Crossline>
    </>
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        label="Unit status"
        status={STATUS_OF[tone]}
        title={head.title}
        detail={head.detail}
        meta={clockOf(plant.tick)}
      >
        {/* Four scenarios at 14 px are wider than a phone, so a phone gets a select. */}
        {narrow ? (
          <select aria-label="Scenario" value={plant.scenario} onChange={(e) => choose(e.target.value as Scenario)} className={CONTROL}>
            {SCENARIOS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <Segmented label="Scenario" options={SCENARIOS} value={plant.scenario} onChange={choose} />
        )}
        <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
      </StatusBar>

      <KpiStrip count={4}>
        <Kpi label="Reactor power" value={flux(plant.power)} unit="%" note={plant.tripped ? "Tripped, decaying" : undefined} tone={plant.tripped ? 1 : powerTone(plant)} mode={mode} />
        <Kpi label="Generator" value={fmt(plant.mwe)} unit="MWe" note={plant.breaker ? undefined : "Breaker open"} tone={plant.breaker ? 0 : 2} mode={mode} />
        <Kpi label="Tavg" value={plant.tavg.toFixed(1)} unit="°C" note={`Tref ${plant.tref.toFixed(1)} °C`} tone={tavgTone} mode={mode} />
        <Kpi label="Pressuriser pressure" value={plant.pzrP.toFixed(2)} unit="MPa" tone={INDICATORS[0].tone(plant)} mode={mode} />
      </KpiStrip>

      {/* Columns follow the dashboard's own width: three side by side need about 960 px. */}
      <div className="@container">
        <div className="grid gap-4 sm:gap-5 @[40rem]:grid-cols-2 @[60rem]:grid-cols-12">
          <Panel className="@[60rem]:col-span-4" title="Critical safety functions" simulated>
            <ul className="grid grid-cols-2 gap-2" aria-label="Critical safety function status">
              {csfs.map((c) => (
                <CsfTile key={c.key} csf={c} mode={mode} />
              ))}
            </ul>
          </Panel>

          <Panel className="order-first @[40rem]:col-span-2 @[60rem]:order-none @[60rem]:col-span-5" title="Plant state polygon" simulated>
            <Stage
              ready={ready}
              mode={mode}
              type="radar"
              label="Radar polygon of eight safety parameters scaled so the normal state is a regular octagon"
              className="h-[280px]"
              name="polygon"
              build={() => ({ source: polygonSource(plant, tone, mode), tick: plant.tick, key: "" })}
              onChart={keep}
              onDrop={drop}
            />
          </Panel>

          <Panel
            className="@[60rem]:col-span-3"
            title="Alarms"
            subtitle={`${active.length} active, ${unacked} new`}
            simulated
            aside={
              <button type="button" onClick={() => ack()} disabled={unacked === 0} className={CONTROL} title="Acknowledge every new alarm">
                <AckIcon />
                Acknowledge all
              </button>
            }
          >
            {plant.alarms.length ? (
              <ol aria-label="Alarm list" className="-mx-1 max-h-[260px] overflow-y-auto overscroll-contain">
                {plant.alarms.map((a) => (
                  <AlarmRow key={a.id} alarm={a} mode={mode} onAck={ack} />
                ))}
              </ol>
            ) : (
              <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line py-10 text-center">
                <p className="text-sm text-muted">No alarms</p>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-8" title="Reactor and turbine" subtitle="Last 10 plant minutes" simulated>
          {trend(specs.power, "h-[280px]")}
        </Panel>

        <Panel className="xl:col-span-4" title="Control rods" subtitle="Steps withdrawn" simulated>
          <Stage
            ready={ready}
            mode={mode}
            type="column2d"
            label="Column chart of control and shutdown rod bank positions in steps withdrawn"
            className="h-[300px]"
            name="rods"
            build={() => ({ source: rodSource(plant, mode), tick: plant.tick, key: rodsKey(plant) })}
            onChart={keep}
            onDrop={drop}
          />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Panel className="md:col-span-2 xl:col-span-1" title="Primary coolant" simulated>
          {trend(specs.primary, "h-60")}
        </Panel>
        <Panel
          title="Pressuriser"
          simulated
          aside={<Reading label="Safety injection" value={fmt(plant.siFlow)} unit="m³/h" tone={plant.si ? 1 : 0} mode={mode} />}
        >
          {trend(specs.pzr, "h-60")}
        </Panel>
        <Panel title="Steam generator level" simulated>
          {trend(specs.sg, "h-60")}
        </Panel>
      </div>

      <Panel title="Safety margins" simulated>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {MARGINS.map((ind) => {
            const t = ind.tone(plant);
            const v = ind.value(plant);
            return (
              <div key={ind.id} className="flex min-w-0 flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={LABEL}>{ind.title}</p>
                  {t ? <Badge priority={t} mode={mode} small /> : null}
                </div>
                <p className="mt-1 text-[1.75rem] font-light leading-tight tabular-nums tracking-tight" style={{ color: t ? PAL[mode][t] : "var(--text)" }}>
                  {v[0].toFixed(ind.digits)}
                  <span className="ml-1 text-sm text-muted">{ind.unit}</span>
                </p>
                <Stage
                  ready={ready}
                  mode={mode}
                  type="hlineargauge"
                  label={`Linear indicator of ${ind.title.toLowerCase()} with normal band and alarm zones`}
                  className="mt-1 h-[84px]"
                  name={ind.id}
                  build={() => ({ source: indicatorSource(ind, ind.value(plant), ind.tone(plant), mode), tick: plant.tick, key: String(ind.tone(plant)) })}
                  onChart={keep}
                  onDrop={drop}
                />
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel
        title="Unit history"
        subtitle={`${REAL_UNIT} daily power, refuelling outages shaded`}
        aside={<Reading label="Last refuelling" value={String(LAST_OUTAGE.days)} unit="days" mode={mode} />}
      >
        <Stage
          key={narrow ? "narrow" : "wide"}
          ready={ready}
          mode={mode}
          type="msarea"
          label={`Area chart of ${REAL_UNIT}'s real percent power every day of 2025 and 2026, with its two refuelling outages shaded`}
          className="h-60"
          name={`history-${narrow ? "n" : "w"}`}
          build={() => ({ source: historySource(mode, narrow), tick: 0, key: "history" })}
          onChart={keep}
          onDrop={drop}
        />
      </Panel>

      <p className="text-[13px] text-muted">
        Unit 1 and its shift are simulated, at {SPEED} times real time. The unit history is real:{" "}
        <a href={SOURCES[0].url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-ink">
          {SOURCES[0].name}
        </a>
        , with outages checked against{" "}
        <a href={SOURCES[1].url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-ink">
          {SOURCES[1].name}
        </a>
        .
      </p>
    </div>
  );
}
