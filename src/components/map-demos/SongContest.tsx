"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { CONTROL, KpiGrid, KpiTile, LiveChart, Panel, Segmented, TransportBar, useNarrow, usePusher, useReducedMotion, useScenario, useTick, useWidth, type Speed } from "@/components/dashboards/kit";
import { ACTS, COUNTRIES } from "./SongContest.data";
import { fitMap } from "./SongContest.geo";
import { ACT_OF, getContest, IS_FINALIST, N, pointsLeft, scoresAt, standings, stillInIt, type Direction, type View } from "./SongContest.sim";
import { chordSource, fmt, JURY, mostTwelves, possessive, progressionSeries, progressionSource, scoreboardSource, TELE, type Phase } from "./SongContest.charts";
import { BlocKey, LABEL, MapKey, NowCard, SeriesKey, VoteMap, VotingProgress, type MapView } from "./SongContest.parts";

const BAR_PACKS: Pack[] = ["charts"];
const CHORD_PACKS: Pack[] = ["powercharts"];
const TICK_MS = 100;
/** A vote every three seconds at 1×. */
const STEP_SECONDS = 3;
const SCENARIO_SECONDS = 60;
/** The flights need about a second to read; faster than that the map just shows where the points landed. */
const MIN_ANIMATED_STEP = 0.9;

const ct = getContest();
const END = ct.steps.length - 1;
const MAX_T = END + 0.99;
/** The page opens a third of the way through the juries, with the map already lit, and plays on. */
const START_T = 13.45;
const COUNTRY_MENU = COUNTRIES.map((c, i) => [i, c.name] as [number, string]).sort((a, b) => a[1].localeCompare(b[1]));

/**
 * The scenario's pace: the juries at speed, a pause on the jury result, the televote reveals at
 * a second each, then the last two reveals and the winner in slow motion.
 * Each segment is [progress from, progress to, step from, step to].
 */
const SEGMENTS: [number, number, number, number][] = [
  [0, 0.03, 0, 1],
  [0.03, 0.33, 1, ct.juryEnd],
  [0.33, 0.39, ct.juryEnd, ct.juryEnd + 1],
  [0.39, 0.79, ct.juryEnd + 1, ct.lastReveal - 1],
  [0.79, 0.86, ct.lastReveal - 1, ct.lastReveal],
  [0.86, 0.93, ct.lastReveal, END],
  [0.93, 1, END, END + 1],
];

function scenarioT(progress: number): { t: number; stepSeconds: number } {
  const p = Math.min(1, Math.max(0, progress));
  for (const [p0, p1, t0, t1] of SEGMENTS) {
    if (p < p1 || p1 === 1) {
      const f = (p - p0) / (p1 - p0);
      return { t: Math.min(MAX_T, t0 + f * (t1 - t0) * 0.999), stepSeconds: ((p1 - p0) * SCENARIO_SECONDS) / (t1 - t0) };
    }
  }
  return { t: MAX_T, stepSeconds: Infinity };
}

const phaseOf = (frac: number): Phase => (frac < 0.4 ? "pre" : frac < 0.8 ? "landed" : "faded");

function stamp(step: number): string {
  const s = ct.steps[step];
  if (s.kind === "jury") return `Jury ${step} of ${N}`;
  if (s.kind === "tele") return `Televote ${step - ct.juryEnd} of ${ACTS.length}`;
  if (s.kind === "break") return "Jury result";
  return s.kind === "final" ? "Result" : "Voting opens";
}

function headline(step: number): { title: string; detail: string } {
  const s = ct.steps[step];
  const sc = scoresAt(ct, step, "both");
  const order = standings(ct, step, "both");
  const lead = order[0];
  const second = order[1];
  const name = (c: number) => COUNTRIES[c].name;
  const gap = sc[lead] - sc[second];
  const leadLine = () => {
    if (sc[lead] === 0) return "No points yet";
    if (gap === 0) return `${name(lead)} and ${name(second)} are level on ${sc[lead]} points`;
    const before = step > 1 ? standings(ct, step - 1, "both")[0] : null;
    if (before !== null && before !== lead) return `${name(lead)} takes the lead with ${sc[lead]} points, ${gap} ahead of ${name(second)}`;
    return `${name(lead)} leads with ${sc[lead]} points, ${gap} ahead of ${name(second)}`;
  };
  switch (s.kind) {
    case "start":
      return { title: "Voting opens", detail: `${N} juries give their points first, then the televote is revealed` };
    case "jury":
      return { title: `${possessive(name(s.voter))} jury gives 12 points to ${name(ct.jury[s.voter].indexOf(12))}`, detail: leadLine() };
    case "break":
      return { title: `${name(lead)} leads by ${gap} points after the juries`, detail: "The televote totals come next, from the lowest to the highest" };
    case "tele": {
      const next = ct.steps[step + 1];
      let detail = leadLine();
      if (next?.kind === "tele" && step + 1 === ct.lastReveal) {
        const f = next.finalist;
        detail = f === lead ? `${name(f)} leads into the last reveal` : `One reveal left. ${name(f)} needs ${sc[lead] - sc[f] + 1} points to win`;
      }
      return { title: `Televote: ${ct.teleTotal[s.finalist]} points for ${name(s.finalist)}`, detail };
    }
    case "final": {
      const act = ACT_OF[lead];
      return { title: `${name(lead)} wins with ${sc[lead]} points`, detail: act ? `${possessive(act.artist)} “${act.song}” beats ${name(second)} by ${gap} points` : `${gap} points ahead of ${name(second)}` };
    }
  }
}

export default function SongContest() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [view, setView] = useState<View>("both");
  const [sel, setSel] = useState<number | null>(null);
  const [dir, setDir] = useState<Direction>("received");

  /* Time: model steps. The transport's own clock, or the scenario's while it runs. */
  // The page plays on arrival, unless the reader prefers less motion: then it waits on the jury result.
  const [calm] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const first = calm ? ct.juryEnd + 0.45 : START_T;
  const exact = useRef(first);
  const [t, setT] = useState(first);
  const [playing, setPlaying] = useState(!calm);
  const [speed, setSpeed] = useState<Speed>(1);
  const scenario = useScenario(SCENARIO_SECONDS, TICK_MS);

  const jump = useCallback((v: number) => {
    const next = Math.max(0, Math.min(MAX_T, v));
    exact.current = next;
    setT(Math.floor(next * 20) / 20);
  }, []);

  useTick(
    () => {
      const next = Math.min(MAX_T, exact.current + (speed * TICK_MS) / 1000 / STEP_SECONDS);
      exact.current = next;
      const q = Math.floor(next * 20) / 20;
      setT((p) => (p === q ? p : q));
      if (next >= MAX_T) setPlaying(false);
    },
    TICK_MS,
    playing && !scenario.playing,
  );

  const sc = scenario.playing ? scenarioT(scenario.progress) : null;
  const tNow = sc ? sc.t : scenario.done ? MAX_T : t;
  const step = Math.min(END, Math.floor(tNow));
  const stepSeconds = sc ? sc.stepSeconds : playing ? STEP_SECONDS / speed : Infinity;
  const animated = !reduced && (scenario.playing || playing) && stepSeconds >= MIN_ANIMATED_STEP && Number.isFinite(stepSeconds);
  const kind = ct.steps[step].kind;
  const phase: Phase = animated ? phaseOf(tNow - step) : kind === "final" ? "faded" : "landed";
  const flightMs = animated ? Math.min(1400, stepSeconds * 1000 * 0.4) : null;
  const isPlaying = scenario.playing || playing;

  /* Selection: follow one country's votes. */
  const select = useCallback((c: number) => {
    setSel((prev) => (prev === c ? null : c));
    setDir(IS_FINALIST[c] ? "received" : "gave");
  }, []);
  const clear = useCallback(() => setSel(null), []);

  /* Map layout: the map and the card side by side when there is room, stacked otherwise. */
  const [bodyRef, bodyW] = useWidth<HTMLDivElement>();
  const snapped = Math.floor(bodyW / 8) * 8;
  const side = !narrow && snapped >= 760;
  const card = side ? Math.max(290, Math.min(420, snapped - 860)) : 0;
  const fit = snapped > 0 ? fitMap(side ? snapped - card - 16 : snapped, narrow ? 1000 : snapped >= 1100 ? 720 : 600) : null;

  const mapView: MapView = { ct, step, phase, view, mode, narrow, sel, dir, flightMs };

  /* Linked charts. */
  const chartKey = `${step}|${view}|${sel}|${mode}|${narrow}`;
  const latest = useRef({ step, view, sel, mode, narrow });
  useEffect(() => {
    latest.current = { step, view, sel, mode, narrow };
  });
  // The linked charts stay mounted through a theme change and are restyled with setJSONData, like the map:
  // a remount while the pointer has just left a chart trips FusionCharts' 20 ms cross-line timer. Only a phone layout rebuilds them.
  const version = narrow ? "narrow" : "wide";

  const board = usePusher();
  useEffect(() => {
    board.push(chartKey, () => {
      const l = latest.current;
      return scoreboardSource(ct, l.step, l.view, l.sel, l.mode, l.narrow);
    });
  }, [chartKey, board]);
  const onBoardReady = useCallback((chart: FusionChartInstance) => board.attach(chart), [board]);
  const boardRows = useRef<number[]>([]);
  useEffect(() => {
    boardRows.current = standings(ct, step, view);
  });
  const boardEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
        const c = typeof i === "number" ? boardRows.current[i] : undefined;
        if (c !== undefined) select(c);
      },
    }),
    [select],
  );

  const progress = usePusher();
  const progressKey = `${step}|${view}|${mode}|${narrow}`;
  useEffect(() => {
    progress.push(progressKey, () => {
      const l = latest.current;
      return progressionSource(ct, l.step, l.view, l.mode, l.narrow);
    });
  }, [progressKey, progress]);
  const onProgressReady = useCallback((chart: FusionChartInstance) => progress.attach(chart), [progress]);

  const chord = usePusher();
  const chordData = useMemo(() => chordSource(ct, step, view, mode, narrow), [step, view, mode, narrow]);
  const hasTwelves = chordData.links.length > 0;
  const chordKey = `${chordData.links.length}|${view}|${mode}|${narrow}`;
  const chordRef = useRef(chordData);
  useEffect(() => {
    chordRef.current = chordData;
  });
  useEffect(() => {
    if (hasTwelves) chord.push(chordKey, () => chordRef.current);
    else chord.attach(null);
  }, [chordKey, hasTwelves, chord]);
  const onChordReady = useCallback((chart: FusionChartInstance) => chord.attach(chart), [chord]);

  /* Transport. */
  const stopScenarioAt = (v: number) => {
    scenario.stop();
    jump(v);
  };
  const onPlayPause = () => {
    if (scenario.playing) {
      stopScenarioAt(tNow);
      setPlaying(false);
      return;
    }
    if (scenario.done) {
      stopScenarioAt(0);
      setPlaying(true);
      return;
    }
    if (!playing && exact.current >= MAX_T - 0.01) jump(0);
    setPlaying((p) => !p);
  };
  const onScrub = (v: number) => {
    if (scenario.playing || scenario.done) scenario.stop();
    jump(v + 0.45);
  };
  const onSpeed = (s: Speed) => {
    setSpeed(s);
    if (scenario.playing) {
      stopScenarioAt(tNow);
      setPlaying(true);
    }
  };
  const stepBy = (d: number) => {
    if (scenario.playing || scenario.done) scenario.stop();
    setPlaying(false);
    jump(Math.max(0, Math.min(END, step + d)) + 0.45);
  };
  const runScenario = () => {
    setSel(null);
    setView("both");
    setPlaying(false);
    scenario.play();
  };

  /* Header numbers, in the chosen view. */
  const head = headline(step);
  const scores = scoresAt(ct, step, view);
  const order = standings(ct, step, view);
  const lead = order[0];
  const second = order[1];
  const juries = ct.juryStep.filter((s) => s <= step).length;
  const revealed = ct.teleStep.filter((s) => s >= 0 && s <= step).length;
  const left = pointsLeft(ct, step, view);
  const contenders = stillInIt(ct, step, view);
  const twelves = mostTwelves(ct, step, view);
  const viewWord = view === "both" ? "Jury and televote" : view === "jury" ? "Juries only" : "Televote only";

  const mapLabel = "Map of Europe. Countries are shaded by their points so far and each finalist's capital shows its score. Lines carry each vote from the voting country to the countries it gives points to.";

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Europe votes"
        subtitle={sel === null ? "Click a country to follow its votes" : `Following ${COUNTRIES[sel].name}`}
        aside={
          <label className="flex items-center gap-2">
            <span className={LABEL}>Follow</span>
            <select
              value={sel === null ? "" : String(sel)}
              onChange={(e) => {
                if (e.target.value === "") clear();
                else select(Number(e.target.value));
              }}
              className={cn(CONTROL, "pr-2")}
              aria-label="Follow a country's votes"
            >
              <option value="">The live vote</option>
              {COUNTRY_MENU.map(([i, name]) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <div ref={bodyRef} className={cn("flex w-full gap-4", side ? "flex-row items-start" : "flex-col")}>
          {fit ? <VoteMap view={mapView} fit={fit} onSelect={select} label={mapLabel} /> : <div className="h-[260px] w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
          <NowCard
            ct={ct}
            step={step}
            view={view}
            sel={sel}
            dir={dir}
            mode={mode}
            animate={animated}
            onDir={setDir}
            onClear={clear}
            className={side ? "min-h-0 flex-1 self-stretch" : "w-full"}
          />
        </div>
        <MapKey mode={mode} selected={sel !== null} className="mt-3" />
      </Panel>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-stretch">
        <TransportBar
          className="min-w-0 flex-1"
          playing={isPlaying}
          onPlayPause={onPlayPause}
          speed={speed}
          onSpeed={onSpeed}
          position={step}
          max={END}
          onScrub={onScrub}
          stamp={stamp(step)}
          scenario={{ playing: scenario.playing, progress: scenario.progress, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: () => stopScenarioAt(tNow), label: "Run the final reveal" }}
        />
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-2" role="group" aria-label="Step through the votes">
          <button type="button" className={CONTROL} onClick={() => stepBy(-1)} disabled={step <= 0}>
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9.5 3.5 5 8l4.5 4.5" />
            </svg>
            Previous vote
          </button>
          <button type="button" className={CONTROL} onClick={() => stepBy(1)} disabled={step >= END}>
            Next vote
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6.5 3.5 11 8l-4.5 4.5" />
            </svg>
          </button>
        </div>
      </div>

      <section aria-label="Voting status" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-ink">{head.title}</p>
          <p className="text-sm text-muted">{head.detail}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Pill>Simulated</Pill>
            <Pill>Fictional contest</Pill>
            <span className="font-mono text-sm tabular-nums text-ink">{stamp(step)}</span>
          </div>
        </div>
        <div className="flex flex-col items-start gap-1.5 lg:items-end">
          <span className={LABEL}>Points shown</span>
          <Segmented
            label="Points shown"
            value={view}
            onChange={setView}
            options={[
              { value: "jury", label: "Jury" },
              { value: "tele", label: "Televote" },
              { value: "both", label: "Both" },
            ]}
          />
        </div>
      </section>

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile label="Leader" value={scores[lead] > 0 ? COUNTRIES[lead].name : "None yet"} note={scores[lead] > 0 ? `${fmt(scores[lead])} points` : viewWord} />
        <KpiTile label="Lead" value={String(scores[lead] - scores[second])} unit="points" note={scores[lead] > 0 ? `Over ${COUNTRIES[second].name}` : "No points yet"} />
        <KpiTile label="Juries in" value={String(juries)} unit={`of ${N}`} note={juries === N ? "All juries have voted" : `${N - juries} still to vote`} />
        <KpiTile label="Televote out" value={String(revealed)} unit={`of ${ACTS.length}`} note={revealed === 0 ? "Revealed after the juries" : "Lowest total first"} />
        <KpiTile label="Points left" value={fmt(left)} note={viewWord} />
        <KpiTile label="Can still win" value={String(contenders)} unit={contenders === 1 ? "act" : "acts"} note={twelves ? `Most 12s: ${COUNTRIES[twelves.c].name}, ${twelves.n}` : "No 12s yet"} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-5" title="Scoreboard" subtitle="Re-sorted after every vote">
          <VotingProgress ct={ct} step={step} />
          <LiveChart
            packs={BAR_PACKS}
            type="stackedbar2d"
            label={`Scoreboard of all ${ACTS.length} finalists, sorted by points. ${COUNTRIES[lead].name} is first with ${scores[lead]} points.`}
            className={cn("w-full", narrow ? "h-[560px]" : "h-[640px] xl:h-[780px]")}
            version={version}
            interactive
            events={boardEvents}
            build={() => scoreboardSource(ct, latest.current.step, latest.current.view, latest.current.sel, mode, narrow)}
            onReady={onBoardReady}
          />
          <SeriesKey
            items={[
              ...(view !== "tele" ? [{ label: "Juries", color: JURY[mode] }] : []),
              ...(view !== "jury" ? [{ label: "Televote", color: TELE[mode] }] : []),
            ]}
          />
        </Panel>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          <Panel title="Race for the lead" subtitle="Top 5 across the voting order">
            <LiveChart
              packs={BAR_PACKS}
              type="msline"
              label={`Line chart of the points of the current top five across the voting order, up to ${stamp(step).toLowerCase()}`}
              className="h-[300px] w-full sm:h-[380px]"
              version={version}
              build={() => progressionSource(ct, latest.current.step, latest.current.view, mode, narrow)}
              onReady={onProgressReady}
            />
            <SeriesKey items={progressionSeries(ct, step, view, mode).map(({ c, color }) => ({ label: COUNTRIES[c].name, color }))} />
          </Panel>
          <Panel title="Who gave 12 points to whom" subtitle="Each ribbon joins a voter and its 12">
            {hasTwelves ? (
              <LiveChart
                packs={CHORD_PACKS}
                type="chord"
                label={`Chord diagram of the ${chordData.links.length} sets of 12 points given so far, grouped by voting bloc`}
                className="h-[340px] w-full sm:h-[360px]"
                version={`${version}-chord`}
                build={() => chordRef.current}
                onReady={onChordReady}
              />
            ) : (
              <p className="grid h-[340px] place-items-center rounded-lg border border-dashed border-line text-sm text-muted">No 12 points given yet</p>
            )}
            <BlocKey mode={mode} />
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Pill({ children }: { children: ReactNode }) {
  return <span className="rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">{children}</span>;
}
