import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  CONTROL,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBar,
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
import {
  clockText,
  COMPANY,
  createSim,
  dayText,
  ENGINEERS,
  isoDay,
  msOf,
  PAYMENTS,
  POLICY_DAY,
  SCENARIO_DAYS,
  SCENARIO_S,
  stepSim,
  storyClock,
  TEAMS,
  TICK_MS,
} from "@/components/dashboards/EngineeringProductivity.sim";
import {
  alertsAt,
  bubbles,
  compare,
  completeDay,
  engineersOf,
  gridRows,
  HERO_DAYS,
  heroRows,
  kpiSeries,
  metricsAt,
  ORG,
  rhythm,
  safetySeries,
  scopeKey,
  scopeName,
  type HeroRow,
  type KpiPoint,
  type Scope,
} from "@/components/dashboards/EngineeringProductivity.metrics";
import { timesheetSource, WORK } from "@/components/dashboards/EngineeringProductivity.timesheet";
import {
  bubbleGroups,
  bubbleSource,
  C,
  CFR_BANDS,
  DORA_BANDS,
  gridSource,
  heroMarkers,
  heroSource,
  NO_DATA,
  RHYTHM_AFTER,
  RHYTHM_WORK,
  rhythmSource,
  safetySource,
  type HeroMarker,
} from "@/components/dashboards/EngineeringProductivity.charts";
import { BandKey, CompareTable, DrillPath, Key, Note, Ramp, Reading, ReplayBar, ScopeSelect, TimeChart } from "@/components/dashboards/EngineeringProductivity.parts";

const POWER: Pack[] = ["powercharts"];
const CHARTS: Pack[] = ["charts"];
const GANTT: Pack[] = ["gantt"];

const REPLAY_DAYS = 56;

interface Slot {
  chart: FusionChartInstance;
  key: string;
}

interface Spec {
  key: string;
  make: () => object;
}

type TimeInstance = FusionChartInstance & { setTimeSelection?: (r: { start: number; end: number }) => void };

const sign = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");

function delta(prev: number | null, now: number | null, kind: "rel" | "pt" | "abs", upGood: boolean | undefined, unit = "", digits = 1): Delta | undefined {
  if (prev === null || now === null) return undefined;
  const d = kind === "rel" ? (prev > 0 ? (now - prev) / prev : 0) * 100 : kind === "pt" ? (now - prev) * 100 : now - prev;
  const r = Number(d.toFixed(kind === "rel" ? 0 : digits));
  // Non-breaking spaces keep a value and its unit together in a narrow tile.
  const text = kind === "rel" ? `${sign(r)}${Math.abs(r).toFixed(0)}%` : kind === "pt" ? `${sign(r)}${Math.abs(r).toFixed(digits)}\u00a0pt` : `${sign(r)}${Math.abs(r).toFixed(digits)}${unit.replace(" ", "\u00a0")}`;
  const flat = r === 0;
  return { text, direction: flat ? "flat" : r > 0 ? "up" : "down", good: upGood === undefined || flat ? undefined : r > 0 ? upGood : !upGood };
}

function hoursValue(h: number | null): { value: string; unit: string } {
  if (h === null) return { value: "–", unit: "" };
  if (h < 1) return { value: String(Math.round(h * 60)), unit: "min" };
  return { value: h < 10 ? h.toFixed(1) : String(Math.round(h)), unit: "h" };
}

const pctText = (v: number | null, digits = 1) => (v === null ? "–" : (v * 100).toFixed(digits));

export default function EngineeringProductivity() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [range, setRange] = useState<TimeRange>("live");
  const [scope, setScope] = useState<Scope>(ORG);
  const [compareOn, setCompareOn] = useState(false);
  const [rolloutPick, setRolloutPick] = useState<number | null>(null);
  const [replay, setReplay] = useState({ cursor: 0, playing: false });
  const [epoch, setEpoch] = useState(0);
  const scenario = useScenario(SCENARIO_S);
  const elapsed = useRef<number | null>(null);
  const [sim, setSim] = useSimulation(
    () => createSim({ firstRun: true }),
    (s) => stepSim(s, elapsed.current),
    TICK_MS,
  );

  useEffect(() => {
    elapsed.current = scenario.playing ? scenario.elapsed : null;
  });

  const replayFrom = Math.max((sim.day0 + 35) * 24, sim.t - REPLAY_DAYS * 24);
  const viewT = range === "replay" ? Math.min(sim.t, Math.max(replayFrom, replay.cursor)) : sim.t;
  const today = Math.floor(viewT / 24);
  const dayT = today * 24;
  const sk = scopeKey(scope);
  const iso = useCallback((day: number) => isoDay(sim, day), [sim]);
  const version = `${mode}-${narrow ? "n" : "w"}`;

  /* Model at the moment on screen ----------------------------------------------------------- */

  const kpi = useMemo(() => kpiSeries(sim, scope, range, viewT), [sim, scope, range, viewT]);
  const grid = useMemo(() => gridRows(sim, scope, viewT), [sim, scope, viewT]);
  // Daily panels only read finished days, so they are worked out once a day.
  const daily = useMemo(
    () => ({
      bubble: bubbles(sim, scope, dayT),
      safety: safetySeries(sim, scope, dayT),
      rhythm: rhythm(sim, scope, dayT),
    }),
    [sim.id, sk, dayT], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const rail = alertsAt(sim, viewT);
  const storyDay = storyClock(sim, viewT);
  const pay = storyDay !== null ? metricsAt(sim, { kind: "team", team: PAYMENTS }, viewT - 168, viewT) : null;
  const pay0 = storyDay !== null && sim.story ? metricsAt(sim, { kind: "team", team: PAYMENTS }, sim.story.startT - 168, sim.story.startT) : null;

  /* Compare before and after ------------------------------------------------------------------ */

  const rollouts = sim.events.filter((e) => e.kind === "rollout" && e.day - 28 >= sim.day0 && today - e.day >= 7);
  const rolloutDay = rollouts.some((r) => r.day === rolloutPick) ? (rolloutPick as number) : (rollouts[rollouts.length - 1]?.day ?? null);
  const cmp = compareOn && rolloutDay !== null ? compare(sim, scope, rolloutDay, viewT) : null;

  /* Charts --------------------------------------------------------------------------------------- */

  const slots = useRef<Record<string, Slot | undefined>>({});
  const built = useRef<Record<string, string>>({});
  const drop = useCallback(
    (name: string) => () => {
      slots.current[name] = undefined;
    },
    [],
  );
  const ready = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      slots.current[name] = { chart, key: built.current[name] ?? "" };
    },
    [],
  );

  const gridSig = grid.map((r) => r.bands.join("") + (scope.kind === "org" ? "" : r.m.perDay.toFixed(1) + (r.m.lead ?? 0).toFixed(0) + (r.m.cfr ?? 0).toFixed(2) + (r.m.recover ?? 0).toFixed(1) + (r.m.rework ?? 0).toFixed(3))).join("|");
  const safetyRows = daily.safety.map((r) => ({ label: dayText(sim, r.day), human: r.human, agent: r.agent }));
  const specs: Record<string, Spec> = {
    grid: { key: `${version}|${sk}|${gridSig}`, make: () => gridSource(grid, scope.kind === "org", mode, narrow) },
    bubble: { key: `${version}|${sk}|${dayT}`, make: () => bubbleSource(daily.bubble.points, daily.bubble.fit, scope.kind !== "org", mode, narrow) },
    safety: { key: `${version}|${sk}|${dayT}`, make: () => safetySource(safetyRows, mode, narrow) },
    rhythm: { key: `${version}|${sk}|${dayT}`, make: () => rhythmSource(daily.rhythm.grid, mode, narrow) },
  };
  /** The build a LiveChart uses when it mounts. It records the key it was built with, so the first update is not a redraw. */
  const mount = (name: string) => {
    built.current[name] = specs[name].key;
    return specs[name].make();
  };

  /* DORA trends (FusionTime) ------------------------------------------------------------------ */

  const heroEnd = completeDay(viewT);
  const heroFrom = heroEnd - HERO_DAYS + 1;
  const markers: HeroMarker[] = heroMarkers(sim.events, scope, iso, mode, narrow).filter((m) => m.start >= iso(heroFrom) && m.start <= iso(heroEnd));
  if (cmp) {
    markers.push({ start: iso(cmp.before.from), end: iso(cmp.before.to), label: "Before", color: C.before[mode], band: true });
    markers.push({ start: iso(cmp.after.from), end: iso(cmp.after.to), label: "After", color: C.window[mode], band: true });
  }
  const markerKey = markers.map((m) => `${m.start}${m.end ?? ""}${m.label}`).join("|");
  const heroVersion = `${version}|${sk}|${sim.id}|${markerKey}|${epoch}`;
  const hero = useRef<{ chart: TimeInstance; fed: number } | null>(null);
  // The failure-rate panel keeps its 15% watch line in view, and grows when the data climbs past it.
  const cfrCeil = useRef(20);
  const ceilFor = (rows: HeroRow[]) => Math.max(20, Math.ceil(Math.max(0, ...rows.map((r) => r[3] ?? 0)) / 5) * 5 + 5);

  // Runs after every render: each chart is redrawn only when its key moves, and the trend gets its new days.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    for (const [name, spec] of Object.entries(specs)) {
      const slot = slots.current[name];
      if (!slot || slot.key === spec.key) continue;
      slot.chart.setJSONData(spec.make());
      slot.key = spec.key;
    }
    const h = hero.current;
    if (h) {
      if (heroEnd < h.fed) setEpoch((e) => e + 1);
      else if (heroEnd > h.fed) {
        const rows = heroRows(sim, scope, h.fed + 1, heroEnd, iso);
        if (rows.some((r) => (r[3] ?? 0) > cfrCeil.current)) setEpoch((e) => e + 1);
        else {
          (h.chart.feedData as unknown as (rows: unknown[]) => void)(rows);
          h.fed = heroEnd;
          h.chart.setTimeSelection?.({ start: msOf(sim, heroFrom * 24), end: msOf(sim, heroEnd * 24) });
        }
      }
    }
  });

  /* Clicks ------------------------------------------------------------------------------------------ */

  const gridRef = useRef(grid);
  const bubbleRef = useRef(daily.bubble.points);
  useEffect(() => {
    gridRef.current = grid;
    bubbleRef.current = daily.bubble.points;
  });
  const heroBox = useRef<HTMLDivElement>(null);

  const gridEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { rowId?: string } | undefined;
        const row = gridRef.current[Number(a?.rowId?.slice(1))];
        if (row) setScope(row.child.scope);
      },
    }),
    [],
  );
  const bubbleEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { datasetIndex?: number; dataIndex?: number } | undefined;
        if (typeof a?.datasetIndex !== "number" || typeof a.dataIndex !== "number") return;
        const p = bubbleGroups(bubbleRef.current)[a.datasetIndex]?.[a.dataIndex];
        if (!p) return;
        setScope({ kind: "team", team: p.team });
        heroBox.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      },
    }),
    [reduced],
  );

  /* Controls ---------------------------------------------------------------------------------------- */

  const simT = useRef(sim.t);
  useEffect(() => {
    simT.current = sim.t;
  });
  useTick(
    () =>
      setReplay((p) => {
        const cursor = Math.min(simT.current, p.cursor + 12);
        return { cursor, playing: cursor < simT.current };
      }),
    500,
    range === "replay" && replay.playing,
  );

  const changeRange = (r: TimeRange) => {
    if (r === "replay") setReplay({ cursor: replayFrom, playing: true });
    setRange(r);
  };
  const play = () => {
    setRange("live");
    setScope({ kind: "team", team: PAYMENTS });
    setCompareOn(false);
    setSim((s) => createSim({ epochMs: s.epochMs, endT: s.t, story: true }));
    scenario.play();
  };
  const stop = () => {
    scenario.stop();
    setSim((s) => createSim({ epochMs: s.epochMs, endT: s.t }));
  };
  const toggleReplay = () =>
    setReplay((p) => {
      if (p.playing) return { ...p, playing: false };
      return { cursor: sim.t - p.cursor < 6 ? replayFrom : p.cursor, playing: true };
    });

  /* Header ------------------------------------------------------------------------------------------- */

  const worst: Status = rail.open[0]?.status ?? "normal";
  const head = (() => {
    if (storyDay !== null && pay && pay0 && (scenario.playing || storyDay < SCENARIO_DAYS)) {
      const up = pay0.perDay > 0 ? Math.round(((pay.perDay - pay0.perDay) / pay0.perDay) * 100) : 0;
      const code = pay.lines[0] + pay.lines[1] + pay.lines[2];
      const ai = code > 0 ? Math.round(((pay.lines[1] + pay.lines[2]) / code) * 100) : 0;
      if (storyDay < 4) return { title: "Payments starts a coding agent pilot", detail: "The agent opens its own PRs from today" };
      if (storyDay < 14) return { title: "Payments ships faster with the agent", detail: `${up > 0 ? `Deploys are up ${up}%` : "Deploys hold steady"}, and AI writes ${ai}% of its code` };
      if (storyDay < POLICY_DAY) return { title: "Payments merges agent PRs without review", detail: `${pctText(pay.noRevAgent)}% of its agent PRs skipped review this week` };
      if (storyDay < POLICY_DAY + 5) return { title: "Review policy changed for Payments", detail: "Agent PRs now need a human approval to merge" };
      return { title: "Payments settles under the new policy", detail: `Change failure rate is now ${pctText(pay.cfr)}%` };
    }
    if (rail.open.length === 0) return { title: `All ${TEAMS.length} teams within their limits`, detail: "Delivery and review are inside every limit" };
    return {
      title: `${rail.open.length} ${rail.open.length === 1 ? "alert" : "alerts"} open across ${TEAMS.length} teams`,
      detail: rail.open[0].title,
    };
  })();
  /** A tile note that only shows when the KPI row is wide enough to keep it on the same line as the change. */
  const wide = (text: string) => <span className="hidden @[60rem]:inline">{text}</span>;

  /* KPI tiles ---------------------------------------------------------------------------------------------- */

  const now = kpi.now;
  const prev = kpi.prev;
  const hourly = range === "1h";
  const weekly = range === "live" || range === "replay";
  const deploysValue = (k: KpiPoint) => (hourly ? k.m.deploys : k.m.perDay);
  const cfrStatus: Status = weekly && (now.m.cfr ?? 0) > 0.15 ? "watch" : "normal";
  const leadV = hoursValue(now.m.lead);
  const recV = hoursValue(now.m.recover);
  const windowNote = weekly ? "7-day average" : hourly ? "Last hour" : "Last 24 h";

  /* Panels ------------------------------------------------------------------------------------------------- */

  const railItems: Alert[] = [...rail.open, ...rail.resolved].slice(0, 9).map((a) => ({ id: a.id, status: a.status, time: clockText(sim, a.start), title: a.title, detail: a.detail }));
  const selectAlert = (id: string) => {
    const a = [...rail.open, ...rail.resolved].find((x) => x.id === id);
    if (a) setScope({ kind: "team", team: a.team });
  };
  const scopeLabel = scopeName(scope);
  const level = scope.kind === "org" ? `All ${TEAMS.length} teams` : scope.kind === "group" ? `${scopeLabel} teams` : `${TEAMS[scope.team].name} repositories`;
  const agentNoRev = daily.safety[daily.safety.length - 1]?.agent ?? null;
  const fit = daily.bubble.fit;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <StatusBar label="Engineering status" status={worst} title={head.title} detail={head.detail}>
        <ScopeSelect scope={scope} onScope={setScope} />
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={scenario.playing} progress={scenario.progress} duration={SCENARIO_S} onPlay={play} onStop={stop} />
      </StatusBar>
      {range === "replay" && (
        <ReplayBar cursor={viewT} from={replayFrom} to={sim.t} playing={replay.playing} label={clockText(sim, viewT)} onToggle={toggleReplay} onSeek={(t) => setReplay({ cursor: t, playing: false })} />
      )}
      {scope.kind !== "org" && (
        <DrillPath
          scope={scope}
          onScope={setScope}
          aside={
            <p className="text-note text-muted">
              <span className="tabular-nums text-ink">{fmtInt(engineersOf(scope))}</span> engineers
            </p>
          }
        />
      )}

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="Deploys"
          value={hourly ? fmtInt(now.m.deploys) : now.m.perDay >= 10 ? fmtInt(now.m.perDay) : now.m.perDay.toFixed(1)}
          unit={hourly ? "/ h" : "/ day"}
          delta={delta(deploysValue(prev), deploysValue(now), "rel", true)}
          note={wide(windowNote)}
        />
        <KpiTile label="Lead time" value={leadV.value} unit={leadV.unit} delta={delta(prev.m.lead, now.m.lead, "abs", false, " h")} note={wide("Median")} />
        <KpiTile
          label="Failure rate"
          value={pctText(now.m.cfr)}
          unit={now.m.cfr === null ? undefined : "%"}
          delta={delta(prev.m.cfr, now.m.cfr, "pt", false)}
          status={cfrStatus}
          note={cfrStatus === "watch" ? "Above 15%" : wide("Limit 15%")}
        />
        <KpiTile label="Recovery time" value={recV.value} unit={recV.unit} delta={delta(prev.m.recover, now.m.recover, "abs", false, " h")} note={wide("Median")} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="DORA trends"
          subtitle={`${scopeLabel}, rolling 7 days to ${dayText(sim, Math.floor(viewT / 24))}`}
          aside={
            <button type="button" onClick={() => setCompareOn((v) => !v)} aria-pressed={compareOn} className={cn(CONTROL, compareOn && "border-brand2 bg-control-selected")} disabled={rollouts.length === 0}>
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <rect x="1.5" y="3" width="5.5" height="10" rx="1" />
                <rect x="9" y="3" width="5.5" height="10" rx="1" />
              </svg>
              Compare rollout
            </button>
          }
        >
          <div ref={heroBox} className="scroll-mt-6">
            <TimeChart
              version={heroVersion}
              label={`Time series of the five DORA metrics for ${scopeLabel} over 26 weeks, one panel each, with release and policy markers`}
              className="h-[560px] w-full sm:h-[600px] xl:h-[720px]"
              rows={() => {
                const rows = heroRows(sim, scope, heroFrom, heroEnd, iso);
                cfrCeil.current = ceilFor(rows);
                return { rows, at: heroEnd };
              }}
              build={(table) => heroSource(table, markers, { from: iso(heroFrom), to: iso(heroEnd) }, cfrCeil.current, mode, narrow)}
              onChart={() => {
                hero.current = null;
              }}
              onReady={(chart, at) => {
                hero.current = { chart: chart as TimeInstance, fed: at };
              }}
            />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
            {!narrow && <Key color={C.release[mode]} label="Release" line />}
            <Key color={C.policy[mode]} label="Policy change" line />
            <Key color={C.rollout[mode]} label="AI rollout" line />
            <Key color={mode === "dark" ? "#f5a623" : "#e08e0b"} label="Failure rate watch line" line dashed />
          </ul>
          {compareOn && (
            <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3">
              {rollouts.length > 1 && (
                <Segmented
                  label="Rollout to compare"
                  options={rollouts.map((r) => ({ value: String(r.day), label: r.team === null ? "Assistant rollout" : "Agent pilot" }))}
                  value={String(rolloutDay)}
                  onChange={(v) => setRolloutPick(Number(v))}
                />
              )}
              {cmp ? (
                <>
                  <p className="text-note text-muted">
                    Before is the 4 weeks to {dayText(sim, cmp.before.to)}. After is {dayText(sim, cmp.after.from)} to {dayText(sim, cmp.after.to)}. Both are marked on the chart
                  </p>
                  <CompareTable
                    before={cmp.before.m}
                    after={cmp.after.m}
                    beforeLabel={`Before, ${dayText(sim, cmp.before.from)} to ${dayText(sim, cmp.before.to)}`}
                    afterLabel={`After, ${dayText(sim, cmp.after.from)} to ${dayText(sim, cmp.after.to)}`}
                  />
                </>
              ) : (
                <p className="text-sm text-muted">Not enough history after this rollout yet</p>
              )}
            </div>
          )}
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Team DORA grid" subtitle={`${level}, last 7 days, hourly`}>
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label={`Heat map of DORA performance, Elite to Low, for each of ${level.toLowerCase()} on five metrics. Click a row to open it`}
            className="h-[880px] w-full"
            version="grid"
            build={() => mount("grid")}
            onChart={drop("grid")}
            onReady={ready("grid")}
            events={gridEvents}
          />
          <BandKey
            bands={[...DORA_BANDS].reverse().map((b) => ({ ...b, label: scope.kind === "org" ? `${b.label.slice(0, 1)} ${b.label}` : b.label })).concat(NO_DATA)}
            mode={mode}
            label="DORA performance colors"
            className="mt-2"
          />
          {narrow && <Note>Dep is deploys a day. Rec is recovery time. Rew is rework rate</Note>}
        </Panel>

        <Panel className="xl:col-span-4" title="Alerts" subtitle="All teams, open first" bodyClassName="relative min-h-[240px]">
          <div className="max-h-[440px] overflow-y-auto pr-1 xl:absolute xl:inset-0 xl:max-h-none" tabIndex={0} aria-label="Alert list">
            <AlertRail alerts={railItems} onSelect={selectAlert} empty="No alerts open" />
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-8" title="AI against outcomes" subtitle="Each bubble is a team, click one for its history">
          <LiveChart
            packs={CHARTS}
            type="bubble"
            interactive
            label="Bubble chart of each team's AI-assisted share of PRs against PR cycle time. Bubble size is PR volume and color is change failure rate. Click a bubble for that team's DORA history"
            className="h-[300px] w-full"
            version={version}
            build={() => mount("bubble")}
            onChart={drop("bubble")}
            onReady={ready("bubble")}
            events={bubbleEvents}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Change failure rate colors">
            {CFR_BANDS.map((b) => (
              <Key key={b.label} color={b.color[mode]} label={b.label} />
            ))}
            <Key color={mode === "dark" ? "#9098aa" : "#5a6175"} label="Trend" line dashed />
          </ul>
          {fit && <Note>Each 10 points of AI share goes with {fit.b >= 0 ? "+" : "−"}{Math.abs(fit.b * 10).toFixed(1)} h of cycle time</Note>}
        </Panel>

        <Panel
          className="xl:col-span-6"
          title="Review safety net"
          subtitle="Merged without review, rolling 7 days, daily"
          aside={<Reading label="Agent PRs" value={agentNoRev === null ? "–" : agentNoRev.toFixed(1)} unit="%" color={C.agent[mode]} status={(agentNoRev ?? 0) > 5 ? "critical" : "normal"} />}
        >
          <LiveChart
            packs={CHARTS}
            type="msline"
            label="Line chart of the share of PRs merged without review over eight weeks, for human and agent authors, with the 5% limit for agent PRs"
            className="h-[300px] w-full"
            version={version}
            build={() => mount("safety")}
            onChart={drop("safety")}
            onReady={ready("safety")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
            <Key color={C.human[mode]} label="Human PRs" line />
            <Key color={C.agent[mode]} label="Agent PRs" line />
            <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label="Agent limit 5%" line dashed />
          </ul>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-6"
          title="Commit rhythm"
          subtitle="Last 4 weeks by weekday and hour, daily"
          aside={<Reading label="After hours" value={(daily.rhythm.share * 100).toFixed(1)} unit="%" />}
        >
          <LiveChart
            packs={POWER}
            type="heatmap"
            label="Heat map of commits by weekday and hour over the last four weeks. After-hours cells use an amber scale"
            className="h-[250px] w-full"
            version="rhythm"
            build={() => mount("rhythm")}
            onChart={drop("rhythm")}
            onReady={ready("rhythm")}
          />
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5">
            <Ramp bands={RHYTHM_WORK} mode={mode} from="Working hours" to="busy" />
            <Ramp bands={RHYTHM_AFTER} mode={mode} from="After hours" to="busy" />
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-12" title="Team timesheet" subtitle="Payments team, one day. What is still planned is paler" simulated>
          <LiveChart
            packs={GANTT}
            type="gantt"
            label="Timesheet of seven people on the Payments team from 8 AM to 6 PM. Colored bars show what each of them works on, hour by hour"
            className="h-[440px] w-full"
            version={`timesheet-${mode}-${narrow}`}
            interactive
            build={() => timesheetSource(mode, narrow)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Chart key">
            {Object.values(WORK).map(({ label, color }) => (
              <Key key={label} color={color} label={label} />
            ))}
          </ul>
        </Panel>
      </div>

      <p className="text-note text-muted">
        {COMPANY} engineering is simulated, and all names and figures are fictional. Magnitudes follow public DORA research for a {fmtInt(ENGINEERS)}-engineer organization.
      </p>
    </div>
  );
}

