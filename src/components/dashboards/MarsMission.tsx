import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import { CONTROL, fmtInt, LiveChart, Panel, PlayPause, Segmented, StatusBar, toneHex, useNarrow, useSimulation, type Status, type Tone } from "@/components/dashboards/kit";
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
  type Ship,
} from "@/components/dashboards/MarsMission.sim";
import {
  co2Feed,
  co2Source,
  doseSource,
  drivesSource,
  jezeroFeed,
  jezeroSource,
  lightSource,
  radFeed,
  radSource,
  SERIES,
  sparkSource,
  supplySource,
  type Supply,
} from "@/components/dashboards/MarsMission.charts";
import { CrewCard, Decision, FlightLog, Key, KeyList, LABEL, LightPath, MessageTable, PhaseStrip, Reading, SolScrubber } from "@/components/dashboards/MarsMission.parts";
import {
  baseFor,
  earthDate,
  FIRST_SOL,
  hourLabel,
  LAST_SOL,
  MARATHON_SOL,
  OPEN_STEP,
  positionOf,
  solNumber,
  solView,
  type Metric,
} from "@/components/dashboards/MarsMission.jezero";

const PACKS: Pack[] = ["charts", "widgets"];
const STREAMS = { co2: co2Feed, rad: radFeed } as const;
/** A running scenario keeps its button marked, in the kit's selected style. */
const ACTIVE = "border-brand2 bg-control-selected text-ink disabled:cursor-default disabled:opacity-100";
const STATUS_OF: Record<Tone, Status> = { ok: "normal", warn: "watch", bad: "critical", info: "normal" };

interface Slot {
  chart: FusionChartInstance;
  /** False until FusionCharts finishes the first render. Updating before that throws. */
  ready: boolean;
  /** False while the chart is scrolled out of view. It then skips updates and catches up when it is back. */
  seen: boolean;
  fed: number;
  key: string;
  version: string;
}

const METRICS: { value: Metric; label: string }[] = [
  { value: "air", label: "Air" },
  { value: "pa", label: "Pressure" },
];
/** A temperature with a true minus sign. */
const degrees = (v: number) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;

const avg = (values: number[]) => values.reduce((a, v) => a + v, 0) / values.length;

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
  return { tone: "ok", title: "Cruise, all systems nominal", detail: `Day ${Math.floor(day)} of ${ARRIVAL_DAY}, ${(ARRIVAL_DAY - day).toFixed(1)} days to Mars orbit` };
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
  // The Jezero replay runs on the mission tick. `base` places it, so the sol slider only has to move `base`.
  const [base, setBase] = useState(OPEN_STEP);
  const [metric, setMetric] = useState<Metric>("air");
  const slots = useRef<Record<string, Slot>>({});
  const watcher = useRef<IntersectionObserver | null>(null);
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
  const stormDose = avg(tele.crew.map((v) => v.event));
  const radHigh = m.history.some((s) => s.habitat > RAD_ALARM * 0.6) ? "hi" : "lo";
  const doseKey = tele.crew.map((v) => `${v.mission.toFixed(1)}:${v.event.toFixed(2)}`).join(",");
  const supplyKey = `${supplies.map((s) => `${s.days.toFixed(0)}${s.tone}`).join(",")}|${daysLeft.toFixed(1)}`;
  const lightKey = String(Math.floor(day * 4));
  const pos = positionOf(base, m.tick);
  const jz = solView(pos);
  const jezeroKey = `${metric}|${base}`;

  useEffect(() => {
    const live = (name: string) => {
      const s = slots.current[name];
      return s && s.ready && s.seen && s.version === version ? s : null;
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
    const rebuild = { co2: () => co2Source(m.history, mode, narrow), rad: () => radSource(m.history, mode, narrow, radHigh === "hi") };
    for (const name of ["co2", "rad"] as const) {
      const s = live(name);
      if (!s) continue;
      // Back in view after a long while: one redraw beats feeding every missed sample.
      if (lastTick - s.fed > 8) s.chart.setJSONData(rebuild[name]());
      else for (const sample of m.history) if (sample.tick > s.fed) s.chart.feedData(STREAMS[name](sample, narrow));
      s.fed = lastTick;
    }
    const jezero = live("jezero");
    if (jezero && (jezero.key !== jezeroKey || pos - jezero.fed > 8)) {
      jezero.chart.setJSONData(jezeroSource(pos, metric, mode));
      jezero.key = jezeroKey;
    } else if (jezero) for (let k = jezero.fed + 1; k <= pos; k++) jezero.chart.feedData(jezeroFeed(k, metric));
    if (jezero) jezero.fed = pos;
    redraw("drives", String(jz.sol), () => drivesSource(jz.sol, mode, narrow));
    // Heart rates redraw every two seconds: eight sparklines a second kept the page busy for little gain.
    if (m.tick % 4 === 0) tele.crew.forEach((v, i) => redraw(`hr-${i}`, String(m.tick), () => sparkSource(v.hrHist, mode)));
    redraw("dose", doseKey, () => doseSource(tele, mode, narrow));
    redraw("supply", supplyKey, () => supplySource(supplies, daysLeft, mode));
    redraw("light", lightKey, () => lightSource(day, mode, narrow));
  });

  useEffect(() => () => watcher.current?.disconnect(), []);

  const register = useCallback((name: string, chart: FusionChartInstance, meta: Pick<Slot, "fed" | "key" | "version">) => {
    const slot: Slot = { chart, ready: false, seen: true, ...meta };
    const boxOf = (c: FusionChartInstance) => (c as { options?: { containerElement?: Element } }).options?.containerElement;
    const old = slots.current[name] && boxOf(slots.current[name].chart);
    if (old) watcher.current?.unobserve(old);
    slots.current[name] = slot;
    chart.addEventListener?.("renderComplete", () => {
      slot.ready = true;
    });
    const box = boxOf(chart);
    if (!box || typeof IntersectionObserver === "undefined") return;
    watcher.current ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) for (const s of Object.values(slots.current)) if (boxOf(s.chart) === e.target) s.seen = e.isIntersecting;
      },
      { rootMargin: "120px 0px" },
    );
    watcher.current.observe(box);
  }, []);

  /** Props for a LiveChart that registers its instance so ticks can update it. */
  const chart = (name: string, build: () => object, key = "", fed = lastTick) => ({
    packs: PACKS,
    version,
    build,
    onChart: (instance: FusionChartInstance) => register(name, instance, { fed, key, version }),
  });

  const start = (fn: (x: Mission) => Mission) => {
    setM(fn);
    setRunning(true);
  };
  const choose = (choice: Choice) => setM((x) => decide(x, choice));
  const reset = () => {
    setM(createMission());
    setBase(OPEN_STEP);
    setEpoch((e) => e + 1);
    setRunning(true);
  };

  const head = headline(m, tele);
  const ask = decisionFacts(m, tele);
  const outcome = outcomeOf(m, tele);
  const co2Tone: Tone | null = tele.co2 >= CO2_ALARM ? "bad" : tele.co2 >= CO2_CAUTION ? "warn" : null;
  const radTone: Tone | null = habitat >= RAD_ALARM ? "bad" : habitat >= 200 ? "warn" : null;
  const inFlight = m.messages
    .filter((x) => x.sent <= m.tick && x.arrive > m.tick)
    .sort((a, b) => a.arrive - b.arrive)
    .map((msg, i) => ({ n: i + 1, msg }));
  const sheltered = tele.crew.filter((v) => v.activity === "Storm shelter").length;
  const building = tele.crew.some((v) => v.activity === "Building shelter");
  const shelterText = sheltered === CREW.length ? "Sealed" : building ? "Building" : tele.allClear !== null ? "Open" : "Not in use";
  const protonText =
    m.onset === null ? "None" : tele.allClear !== null ? "Over" : tele.tick < m.onset ? `Due ${clock(m.onset)}` : tele.proton > 0 ? "Passing" : "Due";
  const scrubberText = tele.scrubber ? (tele.fault !== null ? "Repaired" : "Running") : "Stopped";
  const repairLeft = tele.fault !== null && !tele.scrubber ? (tele.fault + REPAIR_TICKS - tele.tick) * DT : 0;
  const busy = !canStart(m);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        status={STATUS_OF[head.tone]}
        title={head.title}
        detail={head.detail}
        meta={`Earth ${clock(m.tick)}, data ${(lt / 60).toFixed(1)} min old`}
        label="Mission status"
      >
        <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
        <button type="button" onClick={reset} title="Start the mission and the Jezero replay again" className={CONTROL}>
          Reset
        </button>
        <button
          type="button"
          onClick={() => start(startStorm)}
          disabled={busy}
          aria-pressed={m.scenario === "storm" && busy}
          title="Start a solar flare: protons reach the ship and you decide when to shelter the crew"
          className={cn(CONTROL, m.scenario === "storm" && busy && ACTIVE)}
        >
          Solar flare
        </button>
        <button
          type="button"
          onClick={() => start(startScrubber)}
          disabled={busy}
          aria-pressed={m.scenario === "scrubber" && busy}
          title="Stop the CO2 scrubber and decide how the crew holds CO2 until the repair"
          className={cn(CONTROL, m.scenario === "scrubber" && busy && ACTIVE)}
        >
          Scrubber fault
        </button>
      </StatusBar>

      {m.scenario !== "nominal" && <Decision m={m} onDecide={choose} outcome={outcome} facts={ask.facts} question={ask.question} />}

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-12" title="Crew vitals" simulated>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Crew">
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

        <Panel className="xl:col-span-7" title="Comms with Earth" simulated value={(lt / 60).toFixed(2)} unit="min one way">
          <LightPath messages={inFlight} tick={m.tick} distance={`${distanceAu(earthDay).toFixed(3)} AU, ${fmtInt(distanceAu(earthDay) * 149.6)} million km`} />
          <MessageTable rows={inFlight} tick={m.tick} />
        </Panel>

        <Panel className="xl:col-span-5" title="Light time to Earth" subtitle="Minutes, across the mission" simulated>
          <LiveChart
            type="msline"
            label="Line chart of one-way and round-trip light time between Earth and the ship across the mission, with today and Mars orbit insertion marked"
            className="h-[240px] w-full"
            {...chart("light", () => lightSource(day, mode, narrow), lightKey)}
          />
          <KeyList label="Light time key" className="mt-2">
            <Key line color={SERIES.purple[mode]} label="One way" />
            <Key line color={SERIES.teal[mode]} label="Round trip" />
            <Key dashed color={mode === "dark" ? "#868ea1" : "#646b7f"} label="Projected" />
          </KeyList>
        </Panel>

        <Panel
          className="xl:col-span-12"
          title="Jezero crater, the landing site"
          subtitle={`Perseverance rover, sols ${FIRST_SOL}–${LAST_SOL}`}
          value={jz.air === null ? "No reading" : degrees(jz.air)}
          unit={jz.air === null ? undefined : "°C air now"}
        >
          <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-7">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className={LABEL}>{metric === "air" ? "Air temperature" : "Surface pressure"} by Mars hour, last three sols</p>
                <Segmented label="Jezero reading" options={METRICS} value={metric} onChange={setMetric} />
              </div>
              <LiveChart
                type="realtimeline"
                label="Live line chart of Perseverance's air temperature or surface pressure at Jezero crater for each Mars hour over the last three sols"
                className="h-[240px] w-full"
                {...chart("jezero", () => jezeroSource(pos, metric, mode), jezeroKey, pos)}
              />
            </div>
            <div className="min-w-0 xl:col-span-5">
              <p className={`mb-2 flex h-8 items-center pointer-coarse:h-10 ${LABEL}`}>Drive per sol and odometer</p>
              <LiveChart
                type="mscombidy2d"
                label="Column chart of metres Perseverance drove on each sol, with its odometer in kilometres as a line and a marker where it passed marathon distance"
                className="h-[240px] w-full"
                {...chart("drives", () => drivesSource(jz.sol, mode, narrow), String(jz.sol))}
              />
              <KeyList label="Drive key" className="mt-2">
                <Key color={SERIES.teal[mode]} label="Drive" />
                <Key color={SERIES.purple[mode]} label="This sol" />
                <Key line color={SERIES.blue[mode]} label="Odometer" />
              </KeyList>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-3">
            <Reading label="Sol" value={String(solNumber(jz.sol))} note={`${earthDate(jz.sol)}, ${hourLabel(jz.hour)} local`} />
            <Reading
              label="Low and high"
              value={jz.low === null && jz.high === null ? "None" : `${jz.low === null ? "–" : degrees(jz.low)} / ${jz.high === null ? "–" : degrees(jz.high)}`}
              unit={jz.low === null && jz.high === null ? undefined : "°C"}
              note={jz.low === null && jz.high === null ? "MEDA off this sol" : jz.low === null || jz.high === null ? "Part of the sol missing" : "Air, this sol"}
            />
            <Reading
              label="Odometer"
              value={(jz.odometer / 1000).toFixed(2)}
              unit="km"
              tone={solNumber(jz.sol) === MARATHON_SOL ? "info" : null}
              note={solNumber(jz.sol) === MARATHON_SOL ? "Marathon distance passed" : jz.marathon ? "Past a marathon" : `${fmtInt(42_195 - jz.odometer)} m to a marathon`}
            />
          </dl>
          <SolScrubber sol={jz.sol} first={FIRST_SOL} last={LAST_SOL} label={`Sol ${solNumber(jz.sol)}, ${earthDate(jz.sol)}`} onSeek={(sol) => setBase(baseFor(sol, m.tick))} />
        </Panel>

        <Panel className="xl:col-span-7" title="Radiation" subtitle="Dose rate, last hour" simulated value={fmtInt(habitat)} unit="µSv/h" tone={radTone}>
          <LiveChart
            type="realtimeline"
            label="Live line chart of radiation dose rate in the habitat and the average the crew receives, in microsieverts per hour"
            className="h-[240px] w-full"
            {...chart("rad", () => radSource(m.history, mode, narrow, radHigh === "hi"), radHigh)}
          />
          <KeyList label="Radiation key" className="mt-2">
            <Key line color={SERIES.blue[mode]} label="Habitat" />
            <Key line color={SERIES.purple[mode]} label="Crew average" />
          </KeyList>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Storm dose" value={stormDose.toFixed(2)} unit="mSv" note="Each, on average" tone={stormDose > 5 ? "warn" : null} />
            <Reading label="Storm shelter" value={shelterText} tone={building ? "warn" : null} />
            <Reading label="Protons" value={protonText} tone={m.onset !== null && tele.allClear === null ? "warn" : null} />
          </dl>
        </Panel>

        <Panel className="xl:col-span-5" title="Crew dose against limits" subtitle={`Career dose, limit ${CAREER_LIMIT} mSv`} simulated>
          <LiveChart
            type="stackedbar2d"
            label="Stacked bar chart of each crew member's career radiation dose against the 600 mSv career limit"
            className="h-[280px] w-full"
            {...chart("dose", () => doseSource(tele, mode, narrow), doseKey)}
          />
          <KeyList label="Dose key" className="mt-2">
            <Key color={SERIES.quiet[mode]} label="Before this mission" />
            <Key color={SERIES.purple[mode]} label="This mission" />
            <Key color={SERIES.pink[mode]} label="Solar storm" />
          </KeyList>
        </Panel>

        <Panel className="xl:col-span-7" title="Life support" subtitle="Cabin CO2, last hour" simulated value={fmtInt(tele.co2)} unit="ppm" tone={co2Tone}>
          <LiveChart
            type="realtimearea"
            label="Live area chart of cabin CO2 in parts per million over the last hour, with caution and alarm lines"
            className="h-[240px] w-full"
            {...chart("co2", () => co2Source(m.history, mode, narrow))}
          />
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading
              label="Primary scrubber"
              value={scrubberText}
              tone={tele.scrubber ? null : "warn"}
              note={tele.scrubber ? (tele.fault !== null ? "Back in service" : "Removing CO2") : `Repair in ${span(repairLeft)}`}
            />
            <Reading label="Backup canisters" value={String(Math.floor(tele.canisters))} unit="left" tone={tele.backup ? "info" : null} note={tele.backup ? "In use" : "Standby"} />
            <Reading label="Oxygen" value={tele.ppo2.toFixed(1)} unit="kPa" note="Partial pressure" />
          </dl>
        </Panel>

        <Panel className="xl:col-span-5" title="Consumables" subtitle="Days of supply" simulated>
          <LiveChart
            type="bar2d"
            label="Bar chart of days of supply left for each consumable at the current rate of use, against days to Mars and the reserve"
            className="h-[200px] w-full"
            {...chart("supply", () => supplySource(supplies, daysLeft, mode), supplyKey)}
          />
          <KeyList label="Consumables key" className="mt-2">
            <Key dashed color={mode === "dark" ? "#e8ebf2" : "#14161d"} label={`Mars in ${daysLeft.toFixed(0)} d`} />
            <Key dashed color={toneHex("warn", mode)} label={`Reserve ${RESERVE_DAYS} d more`} />
          </KeyList>
        </Panel>

        <Panel className="xl:col-span-12" title="Mission timeline" simulated>
          <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-5">
              <PhaseStrip day={Math.round(day * 10) / 10} />
            </div>
            <div className="min-w-0 xl:col-span-7">
              <p className={LABEL}>Flight log, Earth time</p>
              <FlightLog entries={flightLog(m)} />
            </div>
          </div>
        </Panel>
      </div>

      <p className="text-[13px] text-muted">
        Real data: Perseverance weather from the{" "}
        <a href="https://pds-atmospheres.nmsu.edu/PDS/data/PDS4/Mars2020/mars2020_meda/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          NASA PDS
        </a>{" "}
        and drives from{" "}
        <a href="https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_waypoints.json" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          NASA JPL
        </a>
        . The ship Meridian and its crew are simulated.
      </p>
    </div>
  );
}
