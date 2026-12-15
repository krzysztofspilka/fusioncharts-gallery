"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { loadFusion, peekFusion, type FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  acknowledge,
  clockOf,
  createPlant,
  DT,
  LIMITS,
  rodLimit,
  safetyFunctions,
  SPEED,
  startScenario,
  step,
  stopScenario,
  TICK_MS,
  type Plant,
  type Scenario,
} from "@/components/lab/NuclearPlant.sim";
import {
  indicatorSource,
  PAL,
  polygonSource,
  powerGaugeSource,
  rodSource,
  trendFeed,
  trendSource,
  trendSpecs,
  type IndicatorSpec,
  type Tone,
  type TrendSpec,
} from "@/components/lab/NuclearPlant.charts";
import { AlarmRow, Badge, CsfTile, Icon, Kpi, LABEL, Legend, PACKS, Panel, Reading, Seg, Stage, type Built } from "@/components/lab/NuclearPlant.parts";
import { Crossline } from "@/components/lab/NuclearPlant.trend";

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
    id: "ind-pzrl",
    ticks: 5,
    title: "Pressuriser level",
    unit: "%",
    digits: 1,
    min: 0,
    max: 100,
    second: "Program",
    bands: [
      { from: 0, to: LIMITS.letdownIso, tone: 2 },
      { from: LIMITS.letdownIso, to: LIMITS.pzrLHighTrip, tone: 0 },
      { from: LIMITS.pzrLHighTrip, to: 100, tone: 1 },
    ],
    value: (p) => [p.pzrL, p.pzrProg],
    tone: (p) => (p.pzrL > LIMITS.pzrLHighTrip ? 1 : p.pzrL < p.pzrProg - 5 ? 2 : 0),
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

const TREND_LABELS: Record<string, string> = {
  power: "Live trend of reactor power and turbine output",
  primary: "Live trend of primary coolant temperatures",
  pzr: "Live trend of pressuriser pressure and level",
  sg: "Live trend of steam generator levels",
};

const powerTone = (p: Plant): Tone => (p.power > LIMITS.powerTrip ? 1 : p.power > 100.6 ? 3 : 0);
const topTone = (p: Plant): Tone => p.alarms.filter((a) => a.active).reduce<Tone>((t, a) => (t === 0 || a.priority < t ? a.priority : t), 0);
const rodsKey = (p: Plant) => `${p.rods.join(",")}|${p.tripped ? "x" : Math.round(rodLimit(p.power))}`;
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

function useChartsReady(): boolean {
  const [ready, setReady] = useState(() => peekFusion(PACKS) !== null);
  useEffect(() => {
    let active = true;
    loadFusion(PACKS).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);
  return ready;
}

function push(registry: Record<string, Entry>, p: Plant, mode: ChartMode, specs: TrendSpec[]) {
  const charts: Record<string, Entry> = Object.fromEntries(Object.entries(registry).filter(([, e]) => e.mode === mode));
  for (const spec of specs) {
    const e = charts[spec.id];
    if (!e) continue;
    for (const s of p.history) if (s.tick > e.tick) e.chart.feedData(trendFeed(spec, s, mode));
    e.tick = p.tick;
  }
  const gauge = charts.flux;
  if (gauge) {
    const tone = powerTone(p);
    if (gauge.key !== String(tone)) {
      gauge.chart.setChartData(powerGaugeSource(p.power, tone, mode), "json");
      gauge.key = String(tone);
    } else gauge.chart.feedData(`&value=${p.power.toFixed(2)}`);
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
  if (poly && p.tick % 2 === 0) poly.chart.setChartData(polygonSource(p, topTone(p), mode), "json");
}

export default function NuclearPlant() {
  const ready = useChartsReady();
  const { mode } = useTheme();
  const [plant, setPlant] = useState(createPlant);
  const [running, setRunning] = useState(true);
  const charts = useRef<Record<string, Entry>>({});
  const fed = useRef(0);
  const specs = useMemo(() => trendSpecs(mode), [mode]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setPlant((p) => step(p)), TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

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

  const run = (scenario: Scenario) => {
    setPlant((p) => startScenario(p, scenario));
    setRunning(true);
  };
  const flip = (scenario: Scenario) => (plant.scenario === scenario ? setPlant((p) => stopScenario(p)) : run(scenario));
  const ack = (id?: string) => setPlant((p) => ({ ...p, alarms: acknowledge(p.alarms, id) }));

  const tone = topTone(plant);
  const head = headline(plant, tone);
  const headColor = tone ? PAL[mode][tone] : undefined;
  const csfs = safetyFunctions(plant);
  const active = plant.alarms.filter((a) => a.active);
  const unacked = plant.alarms.filter((a) => !a.acked).length;
  const counts = [1, 2, 3].map((n) => active.filter((a) => a.priority === n).length);
  const atRest = plant.scenario === "steady" && !plant.tripped && plant.load > 99.9;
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
    <div className="flex flex-col gap-4">
      <section
        aria-label="Unit status"
        className="overflow-hidden rounded-2xl border bg-surface transition-colors duration-300"
        style={{ borderColor: headColor ?? "var(--border)" }}
      >
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-1.5 flex size-3 shrink-0" aria-hidden="true">
              {tone && running ? <span className="absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping" style={{ backgroundColor: headColor }} /> : null}
              <span className="relative inline-flex size-3 rounded-full" style={{ backgroundColor: headColor ?? PAL[mode].soft }} />
            </span>
            <div className="min-w-0" aria-live="polite">
              <p className="flex items-center gap-2 text-lg font-semibold tracking-tight" style={{ color: headColor ?? "var(--text)" }}>
                {tone ? <Badge priority={tone} mode={mode} /> : null}
                {head.title}
              </p>
              <p className="text-sm text-muted">{head.detail}</p>
              <p className={`mt-1.5 ${LABEL}`}>Unit 1, simulated 4-loop PWR, 3,411 MWt</p>
            </div>
          </div>
          <div className="flex flex-col gap-2.5 lg:items-end">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                Simulator
              </span>
              <span className="font-mono text-sm tabular-nums text-ink">{clockOf(plant.tick)}</span>
              <span className={LABEL}>
                clock ×{SPEED}
                {!running && ", paused"}
              </span>
            </div>
            <div role="group" aria-label="Scenarios" className="flex flex-wrap gap-2">
              <Seg onClick={() => flip("load")} disabled={plant.scenario !== "load" && (plant.tripped || plant.scenario !== "steady")} active={plant.scenario === "load"}>
                <Icon name="ramp" />
                Load follow
              </Seg>
              <Seg onClick={() => flip("trip")} disabled={plant.scenario !== "trip" && plant.turbineTripped} active={plant.scenario === "trip"}>
                <Icon name="trip" />
                Turbine trip
              </Seg>
              <Seg onClick={() => flip("leak")} disabled={plant.scenario !== "leak" && plant.tripped} active={plant.scenario === "leak"}>
                <Icon name="leak" />
                Tube leak
              </Seg>
              <Seg onClick={() => run("steady")} disabled={atRest}>
                <Icon name="reset" />
                Reset
              </Seg>
              <Seg onClick={() => setRunning((r) => !r)}>
                <Icon name={running ? "pause" : "play"} />
                {running ? "Pause" : "Resume"}
              </Seg>
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
          <Kpi label="Reactor power" value={flux(plant.power)} unit="%" note={plant.tripped ? "Tripped, decaying" : "Power range flux"} tone={plant.tripped ? 1 : powerTone(plant)} mode={mode} />
          <Kpi label="Generator" value={fmt(plant.mwe)} unit="MWe" note={plant.breaker ? "Breaker closed" : "Breaker open"} tone={plant.breaker ? 0 : 2} mode={mode} />
          <Kpi label="Tavg" value={plant.tavg.toFixed(1)} unit="°C" note={`Tref ${plant.tref.toFixed(1)} °C`} tone={tavgTone} mode={mode} />
          <Kpi label="Pzr pressure" value={plant.pzrP.toFixed(2)} unit="MPa" note="Setpoint 15.51" tone={INDICATORS[0].tone(plant)} mode={mode} />
          <Kpi label="Pzr level" value={plant.pzrL.toFixed(1)} unit="%" note={`Program ${plant.pzrProg.toFixed(1)}%`} tone={INDICATORS[1].tone(plant)} mode={mode} />
          <Kpi label="Subcooling" value={plant.subcool.toFixed(1)} unit="°C" note="Margin to boiling" tone={INDICATORS[2].tone(plant)} mode={mode} />
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-4" title="Critical safety functions" subtitle="Status trees">
          <ul className="grid grid-cols-2 gap-2" aria-label="Critical safety function status">
            {csfs.map((c) => (
              <CsfTile key={c.key} csf={c} mode={mode} />
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Plant state polygon" subtitle="Regular octagon when normal">
          <Stage
            ready={ready}
            mode={mode}
            type="radar"
            label="Radar polygon of eight safety parameters scaled so the normal state is a regular octagon"
            className="h-[272px]"
            name="polygon"
            build={() => ({ source: polygonSource(plant, tone, mode), tick: plant.tick, key: "" })}
            onChart={keep}
            onDrop={drop}
          />
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Alarms"
          subtitle={`${active.length} active, ${unacked} unacknowledged`}
          aside={
            <button
              type="button"
              onClick={() => ack()}
              disabled={unacked === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-muted transition enabled:hover:border-line-strong enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Icon name="ack" />
              Acknowledge all
            </button>
          }
        >
          <div className="mb-2 flex gap-3" aria-label="Active alarms by priority">
            {counts.map((n, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-muted">
                <Badge priority={(i + 1) as 1 | 2 | 3} mode={mode} small />
                {n}
              </span>
            ))}
          </div>
          {plant.alarms.length ? (
            <ol aria-label="Alarm list" className="-mx-1 max-h-[236px] overflow-y-auto overscroll-contain">
              {plant.alarms.map((a) => (
                <AlarmRow key={a.id} alarm={a} mode={mode} onAck={ack} />
              ))}
            </ol>
          ) : (
            <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line py-10 text-center">
              <p className="text-sm text-muted">
                No alarms
                <span className={`mt-1 block ${LABEL}`}>All parameters inside limits</span>
              </p>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Reactor and turbine"
          subtitle="Last 10 plant minutes"
          aside={
            <div className="flex gap-5">
              <Reading label="Steam flow" value={plant.steam.toFixed(1)} unit="%" mode={mode} />
              <Reading label="Load demand" value={fmt(plant.turbineTripped ? 0 : plant.demand)} unit="%" mode={mode} />
            </div>
          }
        >
          {trend(specs.power, "h-[280px]")}
        </Panel>

        <Panel className="lg:col-span-4" title="Reactor core" subtitle="Nuclear instrumentation">
          <Stage
            ready={ready}
            mode={mode}
            type="angulargauge"
            label="Angular gauge of power range neutron flux from 0 to 120 percent with the trip setpoint at 109 percent"
            className="h-[178px]"
            name="flux"
            build={() => ({ source: powerGaugeSource(plant.power, powerTone(plant), mode), tick: plant.tick, key: String(powerTone(plant)) })}
            onChart={keep}
            onDrop={drop}
          />
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Flux" value={flux(plant.power)} unit="%" mode={mode} />
            <Reading label="Startup rate" value={plant.tripped ? plant.sur.toFixed(2) : "0.00"} unit="dpm" mode={mode} />
            <Reading label="Thermal" value={fmt(plant.thermal * 34.11)} unit="MWt" mode={mode} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-4"
          title="Primary coolant"
          subtitle="Loop temperatures"
          aside={<Reading label="Core ΔT" value={(plant.thot - plant.tcold).toFixed(1)} unit="°C" mode={mode} />}
        >
          {trend(specs.primary, "h-[250px]")}
        </Panel>
        <Panel
          className="lg:col-span-4"
          title="Pressuriser"
          subtitle="Pressure and level"
          aside={<Reading label="SI flow" value={fmt(plant.siFlow)} unit="m³/h" tone={plant.si ? 1 : 0} mode={mode} />}
        >
          {trend(specs.pzr, "h-[250px]")}
        </Panel>
        <Panel
          className="lg:col-span-4"
          title="Steam generators"
          subtitle="Narrow-range level"
          aside={<Reading label="Steam" value={plant.steamP.toFixed(2)} unit="MPa" tone={plant.steamP > LIMITS.steamPorv ? 3 : 0} mode={mode} />}
        >
          {trend(specs.sg, "h-[250px]")}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-4"
          title="Control rods"
          subtitle="Bank position, steps"
          aside={<Reading label="Bank D" value={String(plant.rods[7])} unit="steps" mode={mode} />}
        >
          <Stage
            ready={ready}
            mode={mode}
            type="column2d"
            label="Column chart of control and shutdown rod bank positions in steps withdrawn"
            className="h-[236px]"
            name="rods"
            build={() => ({ source: rodSource(plant, mode), tick: plant.tick, key: rodsKey(plant) })}
            onChart={keep}
            onDrop={drop}
          />
        </Panel>
        <section aria-label="Analog indicators" className="grid gap-4 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
          {INDICATORS.map((ind) => {
            const t = ind.tone(plant);
            const v = ind.value(plant);
            return (
              <div key={ind.id} className="flex flex-col rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={LABEL}>{ind.title}</p>
                  {t ? <Badge priority={t} mode={mode} small /> : null}
                </div>
                <p className="mt-1 text-2xl font-light tabular-nums tracking-tight" style={{ color: t ? PAL[mode][t] : "var(--text)" }}>
                  {v[0].toFixed(ind.digits)}
                  <span className="ml-1 text-sm text-dim">{ind.unit}</span>
                </p>
                <Stage
                  ready={ready}
                  mode={mode}
                  type="hlineargauge"
                  label={`Linear indicator of ${ind.title.toLowerCase()} with normal band and alarm zones`}
                  className="mt-1 h-[76px]"
                  name={ind.id}
                  build={() => ({ source: indicatorSource(ind, ind.value(plant), ind.tone(plant), mode), tick: plant.tick, key: String(ind.tone(plant)) })}
                  onChart={keep}
                  onDrop={drop}
                />
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
