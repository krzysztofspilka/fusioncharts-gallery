"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { CONTROL, KpiGrid, KpiTile, LiveChart, Panel, StatusIcon, TransportBar, useNarrow, useReducedMotion, useSimulation, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import { SPLIT_MAPS } from "./SalesTerritories.data";
import { assignmentCsv, bulletMax, bulletSource, gaugeFeed, gaugeSource, scoreStatus, workloadSource } from "./SalesTerritories.charts";
import { TerritoryMap } from "./SalesTerritories.map";
import { bandStatus, ChangeLog, LABEL, MapKey, PersonIcon, RepPicker, SELECT, TerritoryTable } from "./SalesTerritories.parts";
import {
  ACCOUNTS,
  CAPACITY,
  MAX_REPS,
  NEW_TERRITORY,
  SPLIT_CODES,
  STATE_CODES,
  STATE_UNITS,
  TERRITORIES,
  TICK_MS,
  UNITS,
  assignState,
  assignUnit,
  autoBalance,
  bandText,
  entry,
  fmtM,
  hoursText,
  initModel,
  isSplit,
  metrics as metricsOf,
  planScore,
  pushEntries,
  scoreParts,
  scenarioEntries,
  scenarioProgress,
  SCENARIO_SECONDS,
  scoreDetail,
  stateName,
  stateShares,
  step,
  type Model,
  type SplitCode,
  type TerritoryStat,
} from "./SalesTerritories.sim";

const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];

const usable = (c: FusionChartInstance | null | undefined): c is FusionChartInstance => !!c && !c.disposed;

const firstName = (t: number) => TERRITORIES[t].rep.split(" ")[0];

function statusOf(level: number, watch: number, critical: number): Status {
  return level >= critical ? "critical" : level >= watch ? "watch" : "normal";
}

/** States of a territory as short codes; a split state it only partly holds is marked. */
function stateCodes(s: TerritoryStat, owner: number[]): { code: string; part: boolean }[] {
  return s.states.map((code) => ({ code, part: isSplit(code) && STATE_UNITS[code].some((i) => owner[i] !== s.t) }));
}

export default function SalesTerritories() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [m, setM] = useSimulation(initModel, step, TICK_MS);
  const [pick, setPick] = useState(0);
  const [drill, setDrill] = useState<SplitCode | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [kbState, setKbState] = useState("NV");
  const [kbCounty, setKbCounty] = useState<number | null>(null);

  const last = m.history.length - 1;
  const current = m.history[m.pos];
  const plan = current.plan;
  const metrics = useMemo(() => metricsOf(plan), [plan]);
  const selected = pick < plan.reps ? pick : 0;
  const def = TERRITORIES[selected];

  /* Edits. */
  const edit = useCallback((build: (s: Model) => Model) => {
    setNote(null);
    setM((s) => build(s));
  }, [setM]);

  const giveState = useCallback(
    (code: string, t: number) => {
      const cur = m.history[m.pos].plan;
      const shares = stateShares(cur, code);
      if (shares.length === 1 && shares[0].t === t) {
        setNote(`${stateName(code)} is already with ${TERRITORIES[t].rep}`);
        return;
      }
      const next = assignState(cur, code, t);
      const from = shares.length > 1 ? "Split state" : `From ${TERRITORIES[shares[0].t].name}`;
      const e = entry(next, isSplit(code) ? "county" : "state", isSplit(code) ? `All of ${stateName(code)} to ${TERRITORIES[t].name}` : `${stateName(code)} to ${TERRITORIES[t].name}`, `${from}. ${scoreDetail(planScore(cur), planScore(next))}`);
      edit((s) => pushEntries(s, [e], false));
    },
    [m.history, m.pos, edit],
  );

  const giveUnit = useCallback(
    (unit: number, t: number) => {
      const cur = m.history[m.pos].plan;
      const u = UNITS[unit];
      const was = cur.owner[unit];
      if (was === t) {
        setNote(`${u.name} is already with ${TERRITORIES[t].rep}`);
        return;
      }
      const next = assignUnit(cur, unit, t);
      const e = entry(next, "county", `${u.name} to ${TERRITORIES[t].name}`, `${stateName(u.state)}, from ${TERRITORIES[was].name}. ${scoreDetail(planScore(cur), planScore(next))}`);
      edit((s) => pushEntries(s, [e], false));
    },
    [m.history, m.pos, edit],
  );

  const onState = useCallback(
    (code: string) => {
      if (!STATE_UNITS[code]) return;
      if (isSplit(code)) {
        setDrill(code);
        setKbCounty(null);
        return;
      }
      giveState(code, selected);
    },
    [giveState, selected],
  );
  const onCounty = useCallback((unit: number) => giveUnit(unit, selected), [giveUnit, selected]);
  const onRep = useCallback((t: number) => setPick(t), []);

  const undo = () => edit((s) => ({ ...s, pos: Math.max(0, s.pos - 1), acc: 0, playing: false, scenario: null }));
  const redo = () => edit((s) => ({ ...s, pos: Math.min(s.history.length - 1, s.pos + 1), acc: 0, playing: false, scenario: null }));
  const jump = (i: number) => edit((s) => ({ ...s, pos: i, acc: 0, playing: false, scenario: null }));

  const runAuto = () => {
    const moves = autoBalance(plan);
    if (!moves.length) {
      setNote("No single state move improves the balance now");
      return;
    }
    let prev = planScore(plan);
    const entries = moves.map((mv) => {
      const s = planScore(mv.plan);
      const e = entry(mv.plan, "auto", `${stateName(mv.state)} to ${TERRITORIES[mv.to].name}`, `Auto-balance, from ${TERRITORIES[mv.from].name}. ${scoreDetail(prev, s)}`);
      prev = s;
      return e;
    });
    setDrill(null);
    edit((s) => pushEntries(s, entries, true));
  };

  const addRep = () => {
    if (plan.reps >= MAX_REPS) return;
    const next = { ...plan, reps: MAX_REPS };
    const d = TERRITORIES[NEW_TERRITORY];
    edit((s) => pushEntries(s, [entry(next, "join", `${d.rep} joins`, `${d.name}, based in ${d.base.city}. ${scoreDetail(planScore(plan), planScore(next))}`)], false));
    setPick(NEW_TERRITORY);
  };

  const runScenario = () => {
    const start = initModel().history[0];
    const rest = scenarioEntries();
    setNote(null);
    setDrill(null);
    setPick(NEW_TERRITORY);
    setM((s) => ({ ...s, history: [start, ...rest], pos: 0, acc: 0, playing: true, speed: 1, scenario: { from: 0, to: rest.length } }));
  };
  const stopScenario = () => setM((s) => ({ ...s, scenario: null, playing: false }));

  const playPause = () =>
    setM((s) => {
      if (s.playing) return { ...s, playing: false };
      // Play at the end of the history replays it from the start.
      if (s.pos >= s.history.length - 1 && s.history.length > 1) return { ...s, pos: 0, acc: 0, playing: true };
      return { ...s, playing: true };
    });
  const scrub = (v: number) => setM((s) => ({ ...s, pos: Math.max(0, Math.min(s.history.length - 1, v)), acc: 0, scenario: null }));

  /* Export. */
  const exportCsv = () => {
    const blob = new Blob([assignmentCsv(plan)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "territory-assignments.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* Linked charts, updated through their instances. */
  const chartVersion = `${mode}`;
  const target = metrics.target;
  const max = bulletMax(target, metrics);
  const bullets = useRef<(FusionChartInstance | null)[]>([]);
  const bulletDrawn = useRef<string[]>([]);
  const bulletKey = (s: TerritoryStat) => `${s.potential.toFixed(2)}|${target.toFixed(2)}|${max}`;
  useEffect(() => {
    bullets.current = [];
    bulletDrawn.current = [];
  }, [chartVersion]);
  useEffect(() => {
    for (const s of metrics.stats) {
      const c = bullets.current[s.t];
      if (!usable(c)) continue;
      const key = bulletKey(s);
      if (bulletDrawn.current[s.t] === key) continue;
      bulletDrawn.current[s.t] = key;
      c.setJSONData(bulletSource(s, target, max, mode));
    }
  });

  const work = useRef<FusionChartInstance | null>(null);
  const workDrawn = useRef("");
  const workKey = `${metrics.reps}|${metrics.stats.map((s) => `${s.accounts}:${Math.round(s.visits)}`).join(",")}`;
  useEffect(() => {
    work.current = null;
  }, [chartVersion, narrow]);
  useEffect(() => {
    const c = work.current;
    if (!usable(c) || workDrawn.current === workKey) return;
    workDrawn.current = workKey;
    c.setJSONData(workloadSource(metrics, mode, narrow));
  });

  const gauge = useRef<FusionChartInstance | null>(null);
  const gaugeDrawn = useRef(-1);
  useEffect(() => {
    gauge.current = null;
  }, [chartVersion]);
  useEffect(() => {
    const c = gauge.current;
    if (!usable(c) || gaugeDrawn.current === metrics.score) return;
    gaugeDrawn.current = metrics.score;
    c.feedData(gaugeFeed(metrics.score));
  });

  /* Headline numbers. */
  const scoreBand = scoreStatus(metrics.score);
  const spark = m.history.slice(Math.max(0, m.pos - 11), m.pos + 1).map((e) => e.score);
  const active = metrics.stats.filter((s) => s.units.length);
  const biggest = active.reduce((a, b) => (b.potential > a.potential ? b : a), active[0]);
  const farthest = active.reduce<TerritoryStat | null>((a, b) => (b.farthest && (!a?.farthest || b.farthest.hours > a.farthest.hours) ? b : a), null);
  const busiest = active.reduce((a, b) => (b.visits > a.visits ? b : a), active[0]);
  const perRep = active.reduce((s, x) => s + x.visits, 0) / metrics.reps;

  const lost = scoreParts(plan);
  const parts: [string, number][] = [
    ["Potential gaps", lost.potential],
    ["Visit gaps", lost.visits],
    ["Long drives", lost.reach],
  ];

  const scenarioOn = m.scenario !== null;
  const progress = scenarioProgress(m);

  const mapLabel = [
    `Map of the United States coloured by ${metrics.reps} sales territories`,
    `${ACCOUNTS.length} key accounts sized by revenue`,
    "Dashed lines run from each rep to their farthest account",
    `Balance score ${metrics.score} of 100`,
  ].join(". ");

  const drillShares = drill ? stateShares(plan, drill) : [];
  const drillUnits = drill ? STATE_UNITS[drill] : [];
  const kbCountyValue = kbCounty !== null && drillUnits.includes(kbCounty) ? kbCounty : (drillUnits[0] ?? 0);

  const stamp = last === 0 ? "Starting plan" : m.pos === 0 ? `Start of ${last} edits` : `Edit ${m.pos} of ${last}`;

  const transport = (
    <TransportBar
      playing={m.playing}
      onPlayPause={playPause}
      speed={m.speed}
      onSpeed={(speed) => setM((s) => ({ ...s, speed }))}
      position={m.pos}
      max={Math.max(1, last)}
      onScrub={scrub}
      stamp={stamp}
      scenario={{ playing: scenarioOn, progress, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: stopScenario, label: "Run scenario" }}
    />
  );

  return (
    <div className="space-y-4">
      <Panel
        title={drill ? `${SPLIT_MAPS[drill].name} by county` : "Territory map"}
        subtitle="Larkfield Instruments, fiscal 2027 plan"
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={CONTROL} onClick={undo} disabled={m.pos === 0}>
              Undo
            </button>
            <button type="button" className={CONTROL} onClick={redo} disabled={m.pos >= last}>
              Redo
            </button>
            <button type="button" className={CONTROL} onClick={runAuto}>
              Auto-balance
            </button>
            <label className="inline-flex items-center">
              <span className="sr-only">Open a split state by county</span>
              <select className={SELECT} value={drill ?? "US"} onChange={(e) => setDrill(e.target.value === "US" ? null : (e.target.value as SplitCode))}>
                <option value="US">United States</option>
                {SPLIT_CODES.map((c) => (
                  <option key={c} value={c}>
                    {SPLIT_MAPS[c].name} counties
                  </option>
                ))}
              </select>
            </label>
            {drill && (
              <button type="button" className={CONTROL} onClick={() => setDrill(null)}>
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                  <path d="M9.5 3.5 5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to US map
              </button>
            )}
          </div>
        }
      >
        <TerritoryMap view={{ plan, metrics, selected, mode, narrow }} drill={drill} onState={onState} onCounty={onCounty} onRep={onRep} label={mapLabel} />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="flex min-w-0 items-center gap-2 text-sm text-ink">
            <PersonIcon color={TERRITORIES[selected].ink[mode]} size={18} />
            <span className="min-w-0">
              {drill ? `Click a county to give it to ${def.rep}` : `Click a state to give it to ${def.rep}`}
              {drill ? (
                <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                  {drillShares.map((x) => (
                    <span key={x.t} className="inline-flex items-center gap-1">
                      <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: TERRITORIES[x.t].fill[mode] }} aria-hidden="true" />
                      {TERRITORIES[x.t].name} {Math.round(x.share * 100)}%
                    </span>
                  ))}
                </span>
              ) : (
                <span className="block text-xs text-muted">Texas and California open by county</span>
              )}
            </span>
          </p>
          {drill && (
            <button type="button" className={CONTROL} onClick={() => giveState(drill, selected)}>
              All of {SPLIT_MAPS[drill].name} to {firstName(selected)}
            </button>
          )}
        </div>

        <div className="mt-3 border-t border-line pt-3">
          <p className={cn(LABEL, "mb-2")}>Reps, pick one to assign</p>
          <RepPicker metrics={metrics} selected={selected} onSelect={setPick} mode={mode} onAdd={addRep} canAdd={plan.reps < MAX_REPS && !scenarioOn} />
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-line pt-3">
          <MapKey mode={mode} split={!drill} />
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (drill) giveUnit(kbCountyValue, selected);
              else onState(kbState);
            }}
          >
            {drill ? (
              <label className="inline-flex items-center gap-2">
                <span className="text-xs text-muted">County</span>
                <select className={SELECT} value={kbCountyValue} onChange={(e) => setKbCounty(Number(e.target.value))}>
                  {drillUnits.map((i) => (
                    <option key={i} value={i}>
                      {UNITS[i].name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="inline-flex items-center gap-2">
                <span className="text-xs text-muted">State</span>
                <select className={SELECT} value={kbState} onChange={(e) => setKbState(e.target.value)}>
                  {STATE_CODES.map((c) => (
                    <option key={c} value={c}>
                      {stateName(c)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button type="submit" className={CONTROL}>
              {!drill && isSplit(kbState) ? "Open counties" : `Give to ${firstName(selected)}`}
            </button>
          </form>
        </div>
        <p className="mt-2 min-h-5 text-xs text-muted" aria-live="polite">
          {note ?? (m.pos > 0 ? `${current.title}. ${current.detail}` : "")}
        </p>
      </Panel>

      {transport}

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile label="Balance score" value={String(metrics.score)} unit="of 100" spark={spark} status={scoreBand[2]} note={scoreBand[3]} />
        <KpiTile label="In target band" value={`${metrics.inBand} of ${metrics.reps}`} status={metrics.inBand === metrics.reps ? "normal" : metrics.inBand * 2 >= metrics.reps ? "watch" : "critical"} note="Within 10% of target" />
        <KpiTile label="Target per rep" value={fmtM(target)} note={`${fmtM(metrics.total, 0)} in total`} />
        <KpiTile label="Largest territory" value={fmtM(biggest.potential)} status={statusOf(biggest.off, 0.1, 0.25)} note={`${TERRITORIES[biggest.t].name}, ${bandText(biggest.off, biggest.band).toLowerCase()}`} />
        <KpiTile
          label="Longest drive"
          value={farthest?.farthest ? hoursText(farthest.farthest.hours) : "None"}
          status={farthest?.farthest ? statusOf(farthest.farthest.hours, 10, 14) : undefined}
          note={farthest?.farthest ? `${firstName(farthest.t)} to ${ACCOUNTS[farthest.farthest.account].city}` : undefined}
        />
        <KpiTile
          label="Visits a rep"
          value={String(Math.round(perRep))}
          unit="a month"
          status={statusOf(busiest.visits, CAPACITY * 0.95, CAPACITY * 1.1)}
          note={busiest.visits > CAPACITY ? `${TERRITORIES[busiest.t].name} over capacity` : `Capacity ${CAPACITY} each`}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title="Balance score" subtitle="Higher is fairer" value={String(metrics.score)} unit="of 100" className="lg:col-span-4">
          <LiveChart
            packs={WIDGETS}
            type="angulargauge"
            label={`Gauge of the plan's balance score: ${metrics.score} of 100, ${scoreBand[3].toLowerCase()}`}
            className="h-[190px] w-full"
            version={chartVersion}
            build={() => {
              gaugeDrawn.current = metrics.score;
              return gaugeSource(metrics.score, mode, reduced);
            }}
            onReady={(c) => {
              gauge.current = c;
            }}
          />
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
            <StatusIcon status={scoreBand[2]} className="mt-0.5" />
            <span>
              <span className="text-ink">{scoreBand[3]}.</span> 100 means every territory has the same potential and workload, all within a day&apos;s drive
            </span>
          </p>
          <div className="mt-4 border-t border-line pt-3">
            <p className={LABEL}>Points lost to</p>
            <dl className="mt-2 space-y-2">
              {parts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-xs">
                  <dt className="text-muted">{label}</dt>
                  <dd className="h-1.5 overflow-hidden rounded-full bg-surface2" aria-hidden="true">
                    <span className="block h-full rounded-full bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]" style={{ width: `${Math.min(100, (value / 25) * 100)}%` }} />
                  </dd>
                  <dd className="text-right font-mono tabular-nums text-ink">{value >= 0.5 ? `\u2212${Math.round(value)}` : "0"}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Panel>

        <Panel title="Potential against target" subtitle={`Target ${fmtM(target)}, band 10% either side`} className="lg:col-span-8">
          <ul className="flex flex-col gap-1" aria-label="Revenue potential of each territory against the target band">
            {metrics.stats.map((s) => (
              <li key={TERRITORIES[s.t].id} className="grid grid-cols-[8.5rem_1fr] items-center gap-x-3 sm:grid-cols-[11rem_1fr]">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-xs font-medium text-ink">
                    <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: TERRITORIES[s.t].fill[mode] }} aria-hidden="true" />
                    {TERRITORIES[s.t].name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                    <StatusIcon status={bandStatus(s.band)} className="size-3" />
                    <span className="tabular-nums">{s.units.length ? fmtM(s.potential) : ""}</span> {bandText(s.off, s.band).toLowerCase()}
                  </p>
                </div>
                <LiveChart
                  packs={WIDGETS}
                  type="hbullet"
                  label={`${TERRITORIES[s.t].name}: ${fmtM(s.potential)} of potential against a ${fmtM(target)} target, ${bandText(s.off, s.band).toLowerCase()}`}
                  className="h-[46px] w-full"
                  version={chartVersion}
                  build={() => {
                    bulletDrawn.current[s.t] = bulletKey(s);
                    return bulletSource(s, target, max, mode);
                  }}
                  onReady={(c) => {
                    bullets.current[s.t] = c;
                  }}
                />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Accounts and visits" subtitle="Key accounts and visits a month per territory" className="lg:col-span-7">
          <LiveChart
            packs={CHARTS}
            type="msbar2d"
            label="Grouped bar chart of key accounts and monthly visits for each territory, with each rep's capacity of 80 visits a month"
            className="h-[400px] w-full"
            version={`${chartVersion}-${narrow}`}
            build={() => {
              workDrawn.current = workKey;
              return workloadSource(metrics, mode, narrow);
            }}
            onReady={(c) => {
              work.current = c;
            }}
          />
        </Panel>

        <Panel title="Plan history" subtitle={`${last} ${last === 1 ? "edit" : "edits"}, click one to go back`} className="lg:col-span-5">
          <div className="max-h-[400px] overflow-y-auto pr-1" tabIndex={0} role="region" aria-label="Plan history list">
            <ChangeLog history={m.history} pos={m.pos} onJump={jump} />
          </div>
        </Panel>

        <Panel
          title="Assignment table"
          subtitle="Every territory in the plan on screen"
          className="lg:col-span-12"
          aside={
            <button type="button" className={CONTROL} onClick={exportCsv}>
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13.5h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Export CSV
            </button>
          }
        >
          <TerritoryTable
            metrics={metrics}
            mode={mode}
            states={(s) =>
              stateCodes(s, plan.owner).map(({ code, part }) => (
                <span key={code} className={cn("inline-block rounded px-1 py-px font-mono text-[11px]", part ? "border border-dashed border-line-strong text-muted" : "bg-surface2 text-ink")} title={stateName(code)}>
                  {code}
                  {part && <span className="sr-only"> (part)</span>}
                </span>
              ))
            }
          />
          <p className="mt-3 text-xs text-muted">Dashed codes are states split by county</p>
        </Panel>
      </div>
      <p className="text-xs text-dim">The company and its sales data are fictional. State borders and county shapes are real.</p>
    </div>
  );
}
