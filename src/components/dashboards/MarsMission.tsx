"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import { CONTROL, fmtInt, Kpi, KpiStrip, LiveChart, Panel, PlayPause, TONE_DOT, toneHex, useNarrow, useSimulation, type Tone } from "@/components/dashboards/kit";
import {
  ARRIVAL_DAY,
  CANISTER_STOCK,
  canStart,
  CAREER_LIMIT,
  clock,
  CO2_ALARM,
  CO2_CAUTION,
  createMission,
  CREW,
  crewStatus,
  dayOf,
  decide,
  distanceAu,
  DT,
  flightLog,
  lightSeconds,
  RAD_ALARM,
  REPAIR_TICKS,
  RESERVE_DAYS,
  resolved,
  span,
  startScrubber,
  startStorm,
  step,
  supplyUse,
  telemetry,
  TICK_MS,
  type Choice,
  type Mission,
  type Projection,
  type Sample,
  type Ship,
} from "@/components/dashboards/MarsMission.sim";
import {
  co2Feed,
  co2Source,
  doseSource,
  lightSource,
  powerFeed,
  powerSource,
  radFeed,
  radSource,
  SERIES,
  sparkSource,
  supplySource,
  type Supply,
} from "@/components/dashboards/MarsMission.charts";
import { Chip, CrewCard, Decision, FanIcon, FlightLog, Key, KeyList, LABEL, LightPath, MessageTable, PhaseStrip, Reading, ResetIcon, SunIcon } from "@/components/dashboards/MarsMission.parts";

const PACKS: Pack[] = ["charts", "widgets"];
const STREAMS = { co2: co2Feed, rad: radFeed, power: powerFeed } as const;
const SUPPLY_WORD: Record<Tone, string> = { ok: "OK", warn: "Below reserve", bad: "Short", info: "OK" };
const ACTIVE = "border-brand bg-brand/10 text-ink";

interface Slot {
  chart: FusionChartInstance;
  /** False until FusionCharts finishes the first render. Updating before that throws. */
  ready: boolean;
  fed: number;
  key: string;
  version: string;
}

const avg = (values: number[]) => values.reduce((a, v) => a + v, 0) / values.length;
const signed = (n: number, digits = 1) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

function suppliesOf(s: Ship, daysLeft: number): Supply[] {
  const use = supplyUse(s);
  const items: [string, number][] = [
    ["Oxygen", s.o2 / use.o2],
    ["Water", s.water / use.water],
    ["Food", s.food / use.food],
    ["Nitrogen", s.n2 / use.n2],
  ];
  return items.map(([name, days]) => ({ name, days, tone: days < daysLeft ? "bad" : days < daysLeft + RESERVE_DAYS ? "warn" : "ok" }));
}

/** CO2 change over the last ten minutes of telemetry, in ppm per hour. */
function co2Trend(history: Sample[]): number {
  const recent = history.slice(-21);
  if (recent.length < 2) return 0;
  return ((recent[recent.length - 1].co2 - recent[0].co2) / ((recent.length - 1) * DT)) * 3600;
}

function headline(m: Mission, tele: Ship): { tone: Tone; title: string; detail: string } {
  const day = dayOf(tele.tick);
  if (m.scenario === "storm" && m.onset !== null) {
    if (resolved(m)) return { tone: "ok", title: "Proton storm over", detail: `Crew received ${avg(tele.crew.map((v) => v.event)).toFixed(1)} mSv each from the storm, on average` };
    if (tele.tick < m.onset) {
      const ahead = m.onset - m.tick;
      return {
        tone: "warn",
        title: "Solar flare, protons on the way",
        detail: ahead > 0 ? `Protons reach the ship in ${span(ahead * DT)}` : `Protons are at the ship now, telemetry shows them at ${clock(m.onset + m.lag)}`,
      };
    }
    const sealed = tele.crew.every((v) => v.activity === "Storm shelter");
    const building = tele.crew.some((v) => v.activity === "Building shelter");
    return { tone: "bad", title: "Proton storm at the ship", detail: sealed ? "Crew sealed in the storm shelter" : building ? "Crew building the storm shelter" : "Crew still at their stations" };
  }
  if (m.scenario === "scrubber") {
    if (resolved(m)) return { tone: "ok", title: "CO2 scrubber repaired", detail: `Cabin CO2 peaked at ${fmtInt(m.peak)} ppm` };
    return {
      tone: tele.co2 >= CO2_ALARM ? "bad" : "warn",
      title: "CO2 scrubber fault",
      detail: `Cabin CO2 ${fmtInt(tele.co2)} ppm and ${tele.backup ? "falling on backup canisters" : "rising"}`,
    };
  }
  return { tone: "ok", title: "Cruise, all systems nominal", detail: `Day ${Math.floor(day)} of ${ARRIVAL_DAY}, ${(ARRIVAL_DAY - day).toFixed(1)} days to Mars orbit insertion` };
}

function pick(list: Projection[] | null, choice: Choice): Projection | undefined {
  return list?.find((p) => p.choice === choice);
}

/** What the director needs to know before choosing, as short separate lines. */
function decisionFacts(m: Mission, tele: Ship): { question: string; facts: string[] } {
  if (m.scenario === "storm" && m.onset !== null) {
    const deadline = m.onset - m.lag - 30;
    const facts = [
      `Protons reach the ship at ${clock(m.onset)}`,
      `An order sent now reaches the crew at ${clock(m.tick + m.lag)}`,
      "The shelter takes 15 min to build",
      m.tick <= deadline ? `Send by ${clock(deadline)} to finish it in time` : "Too late to finish the shelter before the protons",
    ];
    if (m.choice) {
      const p = pick(m.outlook, m.choice);
      return {
        question: "",
        facts: [
          m.choice === "shelter" ? (p?.inTime ? "The shelter will be ready before the protons" : "The protons arrive before the shelter is ready") : "The crew shelters when the onboard alarm sounds",
          `Projected storm dose about ${p ? p.dose.toFixed(1) : "?"} mSv each`,
          `You see the crew react ${Math.round((m.lag * DT * 2) / 60)} min after sending`,
        ],
      };
    }
    return { question: "Shelter the crew now or wait for the onboard alarm?", facts };
  }
  const fault = tele.fault ?? m.tick;
  if (m.choice) {
    const p = pick(m.outlook, m.choice);
    return {
      question: "",
      facts: [`Projected CO2 peak near ${p ? fmtInt(Math.round(p.peakCo2 / 50) * 50) : "?"} ppm`, `Repair due at ${clock(fault + REPAIR_TICKS)} ship time`, `You see the crew react ${Math.round((m.lag * DT * 2) / 60)} min after sending`],
    };
  }
  return {
    question: "How should the crew hold CO2 until the repair?",
    facts: [
      `Scrubber stopped at ${clock(fault)} ship time`,
      `Repair due at ${clock(fault + REPAIR_TICKS)} ship time`,
      `An order sent now reaches the crew at ${clock(m.tick + m.lag)}`,
      `Without an order the crew switches to canisters at the ${fmtInt(CO2_ALARM)} ppm alarm`,
    ],
  };
}

function outcomeOf(m: Mission, tele: Ship): { lines: string[] } | null {
  if (!resolved(m)) return null;
  if (m.scenario === "storm") {
    const dose = avg(tele.crew.map((v) => v.event));
    const hours = tele.shelterStart !== null && tele.allClear !== null ? ((tele.allClear - tele.shelterStart) * DT) / 3600 : 0;
    const early = pick(m.initial, "shelter");
    const lines = [`Crew received ${dose.toFixed(1)} mSv each from the storm`, hours > 0 ? `Crew spent ${hours.toFixed(1)} h in the shelter` : "The crew never sheltered"];
    if (m.choice === "shelter") {
      const late = pick(m.outlook, "hold");
      if (late) lines.push(`Waiting for the alarm meant about ${late.dose.toFixed(1)} mSv`);
    } else if (early) lines.push(`An order at the first warning meant about ${early.dose.toFixed(1)} mSv`);
    return { lines };
  }
  const used = CANISTER_STOCK - tele.canisters;
  const lines = [`Cabin CO2 peaked at ${fmtInt(m.peak)} ppm`, `${Math.round(used)} backup canisters used, ${Math.floor(tele.canisters)} left`];
  if (m.choice === "canisters") {
    const other = pick(m.outlook, "rest");
    if (other) lines.push(`Cutting exertion meant a peak near ${fmtInt(Math.round(other.peakCo2 / 50) * 50)} ppm`);
  } else if (m.choice === "rest") {
    const other = pick(m.outlook, "canisters");
    if (other) lines.push(`Canisters would have held CO2 near ${fmtInt(Math.round(other.peakCo2 / 50) * 50)} ppm`);
  } else lines.push("No order sent, the crew followed onboard procedure");
  return { lines };
}

export default function MarsMission() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [running, setRunning] = useState(true);
  const [epoch, setEpoch] = useState(0);
  const [m, setM] = useSimulation(createMission, step, TICK_MS, running);
  const slots = useRef<Record<string, Slot>>({});
  const version = `${mode}-${narrow ? "n" : "w"}-${epoch}`;

  const tele = telemetry(m);
  const lastTick = m.history[m.history.length - 1]?.tick ?? 0;
  const day = dayOf(tele.tick);
  const daysLeft = ARRIVAL_DAY - day;
  const earthDay = dayOf(m.tick);
  const lt = lightSeconds(earthDay);
  const statuses = CREW.map((_, i) => crewStatus(i, tele));
  const supplies = suppliesOf(tele, daysLeft);
  const habitat = tele.gcr + tele.proton;
  const crewRate = avg(tele.crew.map((v) => v.rate));
  const stormDose = avg(tele.crew.map((v) => v.event));
  const radHigh = m.history.some((s) => s.habitat > RAD_ALARM * 0.6) ? "hi" : "lo";
  const doseKey = tele.crew.map((v) => `${v.mission.toFixed(1)}:${v.event.toFixed(2)}`).join(",");
  const supplyKey = `${supplies.map((s) => `${s.days.toFixed(0)}${s.tone}`).join(",")}|${daysLeft.toFixed(1)}`;
  const lightKey = String(Math.floor(day * 4));

  useEffect(() => {
    const live = (name: string) => {
      const s = slots.current[name];
      return s && s.ready && s.version === version ? s : null;
    };
    const redraw = (name: string, key: string, build: () => object) => {
      const s = live(name);
      if (!s || s.key === key) return;
      s.chart.setJSONData(build());
      s.key = key;
    };
    const rad = live("rad");
    if (rad && rad.key !== radHigh) {
      rad.chart.setJSONData(radSource(m.history, mode, narrow, radHigh === "hi"));
      rad.key = radHigh;
      rad.fed = lastTick;
    }
    for (const name of ["co2", "rad", "power"] as const) {
      const s = live(name);
      if (!s) continue;
      for (const sample of m.history) if (sample.tick > s.fed) s.chart.feedData(STREAMS[name](sample, narrow));
      s.fed = lastTick;
    }
    if (m.tick % 2 === 0) tele.crew.forEach((v, i) => redraw(`hr-${i}`, String(m.tick), () => sparkSource(v.hrHist, mode)));
    redraw("dose", doseKey, () => doseSource(tele, mode, narrow));
    redraw("supply", supplyKey, () => supplySource(supplies, daysLeft, mode));
    redraw("light", lightKey, () => lightSource(day, mode, narrow));
  });

  const register = useCallback((name: string, chart: FusionChartInstance, meta: Pick<Slot, "fed" | "key" | "version">) => {
    const slot: Slot = { chart, ready: false, ...meta };
    slots.current[name] = slot;
    chart.addEventListener?.("renderComplete", () => {
      slot.ready = true;
    });
  }, []);

  /** Props for a LiveChart that registers its instance so ticks can update it. */
  const chart = (name: string, build: () => object, key = "") => ({
    packs: PACKS,
    version,
    build,
    onChart: (instance: FusionChartInstance) => register(name, instance, { fed: lastTick, key, version }),
  });

  const start = (fn: (x: Mission) => Mission) => {
    setM(fn);
    setRunning(true);
  };
  const choose = (choice: Choice) => setM((x) => decide(x, choice));
  const reset = () => {
    setM(createMission());
    setEpoch((e) => e + 1);
    setRunning(true);
  };

  const head = headline(m, tele);
  const ask = decisionFacts(m, tele);
  const outcome = outcomeOf(m, tele);
  const nominal = statuses.filter((s) => s.tone === "ok").length;
  const watch = statuses.filter((s) => s.tone === "warn").length;
  const alert = statuses.filter((s) => s.tone === "bad").length;
  const crewTone: Tone | null = alert ? "bad" : watch > 1 ? "warn" : null;
  const co2Tone: Tone | null = tele.co2 >= CO2_ALARM ? "bad" : tele.co2 >= CO2_CAUTION ? "warn" : null;
  const radTone: Tone | null = habitat >= RAD_ALARM ? "bad" : habitat >= 200 ? "warn" : null;
  const margin = tele.gen - tele.load;
  const trend = co2Trend(m.history);
  const inFlight = m.messages
    .filter((x) => x.sent <= m.tick && x.arrive > m.tick)
    .sort((a, b) => a.arrive - b.arrive)
    .map((msg, i) => ({ n: i + 1, msg }));
  const delivered = m.messages.filter((x) => x.arrive <= m.tick).sort((a, b) => b.arrive - a.arrive)[0];
  const closest = CREW.map((c, i) => ({ name: c.name.split(" ")[0], pct: ((c.prior + tele.crew[i].mission) / CAREER_LIMIT) * 100 })).sort((a, b) => b.pct - a.pct)[0];
  const sheltered = tele.crew.filter((v) => v.activity === "Storm shelter").length;
  const building = tele.crew.some((v) => v.activity === "Building shelter");
  const shelterText = sheltered === CREW.length ? "Sealed" : building ? "Building" : tele.allClear !== null ? "Open" : "Not in use";
  const protonText =
    m.onset === null ? "None" : tele.allClear !== null ? "Over" : tele.tick < m.onset ? `Due ${clock(m.onset)}` : tele.proton > 0 ? "Passing" : "Due";
  const scrubberText = tele.scrubber ? (tele.fault !== null ? "Repaired" : "Running") : "Stopped";
  const repairLeft = tele.fault !== null && !tele.scrubber ? (tele.fault + REPAIR_TICKS - tele.tick) * DT : 0;
  const busy = !canStart(m);
  const pulseColor = toneHex(head.tone, mode);

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Mission status"
        className="overflow-hidden rounded-2xl border bg-surface transition-colors duration-300"
        style={{ borderColor: head.tone === "ok" ? "var(--border)" : pulseColor }}
      >
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-2 flex size-3 shrink-0" aria-hidden="true">
              {running && head.tone !== "ok" && <span className={cn("absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping", TONE_DOT[head.tone])} />}
              <span className={cn("relative inline-flex size-3 rounded-full", TONE_DOT[head.tone])} />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {head.title}
              </p>
              <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
              <p className={`mt-1.5 ${LABEL}`}>Transit ship Meridian, simulated, 1 s = 1 min{!running && ", paused"}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 lg:items-end">
            <dl className="flex flex-wrap items-end gap-x-5 gap-y-2">
              <div>
                <dt className={LABEL}>Earth time</dt>
                <dd className="font-mono text-2xl font-light tabular-nums tracking-tight text-ink">{clock(m.tick, true)}</dd>
              </div>
              <div>
                <dt className={LABEL}>Telemetry from</dt>
                <dd className="font-mono text-base tabular-nums text-muted">
                  {clock(tele.tick, true)}
                  <span className="ml-1.5 text-xs text-dim">{span(lt)} old</span>
                </dd>
              </div>
            </dl>
            <div role="group" aria-label="Scenarios" className="flex flex-wrap gap-2 lg:justify-end">
              <button
                type="button"
                onClick={() => start(startStorm)}
                disabled={busy}
                aria-pressed={m.scenario === "storm" && busy}
                className={cn(CONTROL, m.scenario === "storm" && busy && ACTIVE)}
              >
                <SunIcon />
                Solar particle event
              </button>
              <button
                type="button"
                onClick={() => start(startScrubber)}
                disabled={busy}
                aria-pressed={m.scenario === "scrubber" && busy}
                className={cn(CONTROL, m.scenario === "scrubber" && busy && ACTIVE)}
              >
                <FanIcon />
                CO2 scrubber fault
              </button>
              <button type="button" onClick={reset} className={CONTROL}>
                <ResetIcon />
                Reset
              </button>
              <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
            </div>
          </div>
        </div>
        {m.scenario !== "nominal" && <Decision m={m} onDecide={choose} outcome={outcome} facts={ask.facts} question={ask.question} />}
      </section>

      <KpiStrip>
        <Kpi label="Light time" value={(lt / 60).toFixed(2)} unit="min" note={`One way, round trip ${((lt * 2) / 60).toFixed(1)} min`} />
        <Kpi label="Crew" value={String(nominal)} unit="of 8 nominal" note={alert ? `${alert} on alert` : watch ? `${watch} on watch` : "All in range"} tone={crewTone} />
        <Kpi label="Cabin CO2" value={fmtInt(tele.co2)} unit="ppm" note={`Caution at ${fmtInt(CO2_CAUTION)}`} tone={co2Tone} />
        <Kpi label="Radiation" value={fmtInt(habitat)} unit="µSv/h" note={`Habitat, alarm at ${fmtInt(RAD_ALARM)}`} tone={radTone} />
      </KpiStrip>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-12"
          title="Crew vitals"
          subtitle={`Telemetry ${clock(tele.tick)}, heart rate over 20 min`}
          aside={
            <KeyList label="Crew status">
              <li className="inline-flex items-center gap-1.5">
                <Chip tone="ok">Nominal</Chip>
                {nominal}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Chip tone="warn">Watch</Chip>
                {watch}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Chip tone="bad">Alert</Chip>
                {alert}
              </li>
            </KeyList>
          }
        >
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Crew">
            {CREW.map((def, i) => (
              <CrewCard
                key={def.name}
                def={def}
                v={tele.crew[i]}
                status={statuses[i]}
                spark={
                  <LiveChart
                    type="sparkline"
                    label={`${def.name} heart rate over the last 20 minutes`}
                    className="h-full w-full"
                    {...chart(`hr-${i}`, () => sparkSource(tele.crew[i].hrHist, mode))}
                  />
                }
              />
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-7" title="Comms with Earth" subtitle="Messages in flight" value={(lt / 60).toFixed(2)} unit="min one way">
          <LightPath messages={inFlight} tick={m.tick} distance={`${distanceAu(earthDay).toFixed(3)} AU, ${fmtInt(distanceAu(earthDay) * 149.6)} million km`} />
          <MessageTable rows={inFlight} tick={m.tick} />
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-2 text-xs text-muted">
            <KeyList label="Message markers">
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: SERIES.purple[mode] }} aria-hidden="true" />
                Earth to ship
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: SERIES.teal[mode] }} aria-hidden="true" />
                Ship to Earth
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full ring-2 ring-[#e08e0b] [[data-theme=dark]_&]:ring-[#f5a623]" aria-hidden="true" />
                Your order
              </li>
            </KeyList>
            {delivered && (
              <p className="min-w-0 truncate">
                Last in <span className="font-mono tabular-nums text-ink">{clock(delivered.arrive)}</span> {delivered.title}
              </p>
            )}
          </div>
        </Panel>

        <Panel className="lg:col-span-5" title="Light time to Earth" subtitle="Whole mission, minutes">
          <LiveChart
            type="msline"
            label="Line chart of one-way and round-trip light time between Earth and the ship across the mission, with today and Mars orbit insertion marked"
            className="h-[236px] w-full"
            {...chart("light", () => lightSource(day, mode, narrow), lightKey)}
          />
          <KeyList label="Light time key" className="mt-2">
            <Key line color={SERIES.purple[mode]} label="One way" />
            <Key line color={SERIES.teal[mode]} label="Round trip" />
            <Key dashed color={mode === "dark" ? "#868ea1" : "#646b7f"} label="Projected" />
          </KeyList>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Today" value={((lightSeconds(day) * 2) / 60).toFixed(1)} unit="min" note="Round trip" />
            <Reading label="Mars orbit" value={((lightSeconds(ARRIVAL_DAY) * 2) / 60).toFixed(1)} unit="min" note="Round trip" />
            <Reading label="Per day" value={signed(lightSeconds(day + 1) - lightSeconds(day))} unit="s" note="One way" />
          </dl>
        </Panel>

        <Panel className="lg:col-span-7" title="Life support" subtitle="Cabin CO2, last hour" value={fmtInt(tele.co2)} unit="ppm" tone={co2Tone}>
          <LiveChart
            type="realtimearea"
            label="Live area chart of cabin CO2 in parts per million over the last hour, with caution and alarm lines"
            className="h-[220px] w-full"
            {...chart("co2", () => co2Source(m.history, mode, narrow))}
          />
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-3">
            <Reading label="CO2 trend" value={signed(trend, 0)} unit="ppm/h" tone={trend > 600 ? "warn" : null} note={trend > 200 ? "Rising" : trend < -200 ? "Falling" : "Steady"} />
            <Reading
              label="Primary scrubber"
              value={scrubberText}
              tone={tele.scrubber ? null : "warn"}
              note={tele.scrubber ? (tele.fault !== null ? "Back in service" : "Removing CO2") : `Repair in ${span(repairLeft)}`}
            />
            <Reading
              label="Backup canisters"
              value={String(Math.floor(tele.canisters))}
              unit="left"
              tone={tele.backup ? "info" : null}
              note={tele.backup ? "In use" : "Standby"}
            />
            <Reading label="Oxygen" value={tele.ppo2.toFixed(1)} unit="kPa" note="Partial pressure" />
            <Reading label="Cabin pressure" value={tele.kpa.toFixed(1)} unit="kPa" note="Sea level" />
            <Reading label="Temperature" value={tele.temp.toFixed(1)} unit="°C" note={`Humidity ${Math.round(tele.rh)}%`} />
          </dl>
        </Panel>

        <Panel className="lg:col-span-5" title="Power" subtitle="Solar arrays against load" value={signed(margin)} unit="kW margin" tone={margin < 0 ? "warn" : null}>
          <LiveChart
            type="realtimeline"
            label="Live line chart of solar array generation and ship load in kilowatts over the last hour"
            className="h-[220px] w-full"
            {...chart("power", () => powerSource(m.history, mode, narrow))}
          />
          <KeyList label="Power key" className="mt-2">
            <Key line color={SERIES.teal[mode]} label="Generation" />
            <Key line color={SERIES.purple[mode]} label="Load" />
          </KeyList>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Battery" value={tele.battery.toFixed(1)} unit="%" note={margin >= 0 ? "Charging" : "Discharging"} />
            <Reading label="Arrays" value={tele.gen.toFixed(1)} unit="kW" note={`${(tele.arrayLoss * 100).toFixed(1)}% wear`} tone={tele.arrayLoss > 0.005 ? "warn" : null} />
            <Reading label="Load" value={tele.load.toFixed(1)} unit="kW" note={tele.backup ? "Canister fans on" : tele.scrubber ? "Scrubber on" : "Scrubber off"} />
          </dl>
        </Panel>

        <Panel className="lg:col-span-7" title="Radiation" subtitle="Dose rate, last hour" value={fmtInt(habitat)} unit="µSv/h" tone={radTone}>
          <LiveChart
            type="realtimeline"
            label="Live line chart of radiation dose rate in the habitat and the average the crew receives, in microsieverts per hour"
            className="h-[220px] w-full"
            {...chart("rad", () => radSource(m.history, mode, narrow, radHigh === "hi"), radHigh)}
          />
          <KeyList label="Radiation key" className="mt-2">
            <Key line color={SERIES.blue[mode]} label="Habitat" />
            <Key line color={SERIES.purple[mode]} label="Crew average" />
            {radHigh === "hi" && <Key dashed color={toneHex("bad", mode)} label="Alarm" />}
          </KeyList>
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
            <Reading label="Crew average" value={fmtInt(crewRate)} unit="µSv/h" tone={crewRate >= RAD_ALARM ? "bad" : null} />
            <Reading label="Storm dose" value={stormDose.toFixed(2)} unit="mSv" note="Each, on average" tone={stormDose > 5 ? "warn" : null} />
            <Reading label="Storm shelter" value={shelterText} tone={building ? "warn" : null} />
            <Reading label="Protons" value={protonText} tone={m.onset !== null && tele.allClear === null ? "warn" : null} />
          </dl>
        </Panel>

        <Panel
          className="lg:col-span-5"
          title="Crew dose against limits"
          subtitle={`Career dose, limit ${CAREER_LIMIT} mSv`}
          aside={
            <dl>
              <Reading label="Closest" value={`${Math.round(closest.pct)}%`} note={closest.name} />
            </dl>
          }
        >
          <LiveChart
            type="stackedbar2d"
            label="Stacked bar chart of each crew member's career radiation dose against the 600 mSv career limit"
            className="h-[272px] w-full"
            {...chart("dose", () => doseSource(tele, mode, narrow), doseKey)}
          />
          <KeyList label="Dose key" className="mt-2">
            <Key color={SERIES.quiet[mode]} label="Before this mission" />
            <Key color={SERIES.purple[mode]} label="This mission" />
            <Key color={SERIES.pink[mode]} label="Solar storm" />
            <Key dashed color={toneHex("bad", mode)} label="Limit" />
          </KeyList>
        </Panel>

        <Panel className="lg:col-span-5" title="Consumables" subtitle="Days of supply at current use">
          <LiveChart
            type="bar2d"
            label="Bar chart of days of supply left for each consumable at the current rate of use, against days to Mars and the reserve"
            className="h-[196px] w-full"
            {...chart("supply", () => supplySource(supplies, daysLeft, mode), supplyKey)}
          />
          <KeyList label="Consumables key" className="mt-2">
            <Key dashed color={mode === "dark" ? "#e8ebf2" : "#14161d"} label={`Mars in ${daysLeft.toFixed(0)} d`} />
            <Key dashed color={toneHex("warn", mode)} label={`Reserve ${RESERVE_DAYS} d more`} />
          </KeyList>
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">Days of supply and status for each consumable</caption>
            <thead>
              <tr className={LABEL}>
                <th scope="col" className="pb-1 text-left font-normal">Supply</th>
                <th scope="col" className="pb-1 text-right font-normal">Days</th>
                <th scope="col" className="pb-1 text-right font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {supplies.map((s) => (
                <tr key={s.name} className="border-t border-line">
                  <td className="py-1.5 text-ink">{s.name}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-ink">{s.days.toFixed(0)}</td>
                  <td className="py-1.5 text-right">
                    <Chip tone={s.tone}>{SUPPLY_WORD[s.tone]}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel className="lg:col-span-7" title="Mission timeline" subtitle="Progress to Mars and the flight log">
          <PhaseStrip day={Math.round(day * 10) / 10} />
          <p className={`mt-4 ${LABEL}`}>Flight log, Earth time</p>
          <FlightLog entries={flightLog(m)} />
        </Panel>
      </div>
    </div>
  );
}
