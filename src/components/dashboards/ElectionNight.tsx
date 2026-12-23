import { CONTROL, Panel, Segmented, StatusBar, useTick } from "@/components/dashboards/kit";
import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState, type RefCallback } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { mapSource, needleSource, NEUTRAL, PARTIES, partyColor, raceSource, shade } from "@/components/dashboards/ElectionNight.charts";
import { Battleground, Dot, PathsPanel, Ticker } from "@/components/dashboards/ElectionNight.panels";
import {
  calledCount,
  chances,
  CLOSE_TIMES,
  clock,
  cyclePick,
  MAJORITY,
  MINUTES_PER_SECOND,
  pathsTo270,
  picksFor,
  simulate,
  START,
  tallyOf,
  type Overrides,
  type Party,
} from "@/components/dashboards/ElectionNight.sim";

const FIRST_SEED = 2028;
const TICK_MS = 100;
const SPEEDS = [1, 2, 4].map((s) => ({ value: String(s), label: `${s}×` }));
const MAP_PACKS: Pack[] = ["maps"];
const CHART_PACKS: Pack[] = ["charts"];
const GAUGE_PACKS: Pack[] = ["widgets"];

interface Night {
  seed: number;
  minute: number;
  playing: boolean;
  speed: number;
  overrides: Overrides;
}

type Action =
  | { type: "tick" }
  | { type: "toggle" }
  | { type: "speed"; speed: number }
  | { type: "seek"; minute: number }
  | { type: "new" }
  | { type: "flip"; id: string }
  | { type: "reset" };

function reduce(night: Night, action: Action): Night {
  const end = simulate(night.seed).end;
  switch (action.type) {
    case "tick": {
      const minute = Math.min(end, night.minute + (MINUTES_PER_SECOND * night.speed * TICK_MS) / 1000);
      return { ...night, minute, playing: minute < end };
    }
    case "toggle":
      if (night.playing) return { ...night, playing: false };
      return night.minute >= end ? { ...night, minute: START, playing: true, overrides: {} } : { ...night, playing: true };
    case "speed":
      return { ...night, speed: action.speed };
    case "seek":
      return { ...night, minute: Math.max(START, Math.min(end, action.minute)) };
    case "new":
      return { ...night, seed: night.seed + 1, minute: START, playing: true, overrides: {} };
    case "flip": {
      const election = simulate(night.seed);
      const state = election.byId[action.id];
      if (!state) return night;
      const actual = state.at <= night.minute ? state.winner : null;
      const current = action.id in night.overrides ? night.overrides[action.id] : actual;
      const next = actual === null ? cyclePick(current) : current === actual ? (actual === 0 ? 1 : 0) : actual;
      const overrides = { ...night.overrides };
      if (next === actual) delete overrides[action.id];
      else overrides[action.id] = next;
      return { ...night, overrides, playing: false };
    }
    case "reset":
      return { ...night, overrides: {} };
  }
}

export default function ElectionNight() {
  const { mode } = useTheme();
  const [night, dispatch] = useReducer(reduce, { seed: FIRST_SEED, minute: START, playing: true, speed: 1, overrides: {} });
  const { seed, minute, playing, speed, overrides } = night;

  useTick(() => dispatch({ type: "tick" }), TICK_MS, playing);

  const election = useMemo(() => simulate(seed), [seed]);
  const called = calledCount(election, minute);
  const closedThrough = CLOSE_TIMES.filter((t) => t <= minute).at(-1) ?? -Infinity;
  const bucket = Math.floor(minute / 4);

  const picks = useMemo(() => picksFor(election, called, overrides), [election, called, overrides]);
  const tally = useMemo(() => tallyOf(election, picks), [election, picks]);
  const paths = useMemo(() => pathsTo270(election, picks, tally), [election, picks, tally]);
  const odds = useMemo(() => chances(election, bucket * 4, picks), [election, bucket, picks]);
  const flips = useMemo(() => new Set(Object.keys(overrides)), [overrides]);
  const whatIf = flips.size > 0;

  const [mapBox, mapHeight] = useBoxHeight();
  const [labelled, setLabelled] = useState(false);
  const mapEvents = useMemo(
    () => ({
      entityClick: (_event: unknown, args?: unknown) => {
        const id = (args as { id?: string } | undefined)?.id;
        if (id) dispatch({ type: "flip", id: id.toUpperCase() });
      },
      rendered: () => setLabelled(true),
    }),
    [],
  );

  const mapData = useMemo(
    () => mapSource(election, picks, flips, closedThrough, mode, labelled),
    [election, picks, flips, closedThrough, mode, labelled],
  );
  const raceData = useMemo(() => raceSource(tally, mode), [tally, mode]);

  const winner: Party | null = tally.ev[0] >= MAJORITY ? 0 : tally.ev[1] >= MAJORITY ? 1 : null;
  const over = minute >= election.end;

  const clinchAt = election.clinch && called > election.clinch.index ? election.clinch.at : null;
  const head = headline(winner, whatIf, tally, clinchAt, called);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar label="Election status" status={winner === null ? "watch" : "normal"} title={head.title} detail={head.detail} meta={`${clock(minute)} ET`}>
        <button type="button" onClick={() => dispatch({ type: "toggle" })} aria-pressed={!playing} className={CONTROL}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? "Pause" : over ? "Replay" : "Play"}
        </button>
        <Segmented label="Speed" options={SPEEDS} value={String(speed)} onChange={(s) => dispatch({ type: "speed", speed: Number(s) })} />
        <button type="button" onClick={() => dispatch({ type: "new" })} className={CONTROL}>
          <ShuffleIcon />
          New election
        </button>
      </StatusBar>

      <section className="rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5" aria-label="Race to 270">
        <div className="grid grid-cols-2 items-center gap-x-5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <PartyScore party={0} ev={tally.ev[0]} states={tally.states[0]} chance={odds[0]} mode={mode} align="left" />
          <div className="order-last col-span-2 min-w-0 sm:order-none sm:col-span-1">
            <p className="mb-1 text-center text-xs font-medium text-ink">{MAJORITY} to win</p>
            <div className="h-10" role="img" aria-label={`Race to ${MAJORITY}: ${PARTIES[0].short} ${tally.ev[0]}, ${PARTIES[1].short} ${tally.ev[1]}, ${tally.ev[2]} uncalled`}>
              <RaceBar dataSource={raceData} />
            </div>
            <Timeline minute={minute} end={election.end} onSeek={(m) => dispatch({ type: "seek", minute: m })} />
          </div>
          <PartyScore party={1} ev={tally.ev[1]} states={tally.states[1]} chance={odds[1]} mode={mode} align="right" />
        </div>
      </section>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Electoral map"
          subtitle={whatIf ? `What-if, ${flips.size} ${flips.size === 1 ? "state" : "states"} changed` : "Click a state to flip it"}
          aside={
            whatIf ? (
              <button type="button" onClick={() => dispatch({ type: "reset" })} aria-label="Reset to results" className={CONTROL}>
                Reset<span className="hidden sm:inline"> to results</span>
              </button>
            ) : undefined
          }
        >
          <div
            ref={mapBox}
            className="h-[280px] sm:h-[400px] xl:h-auto xl:min-h-[440px] xl:flex-1"
            role="img"
            aria-label="Map of the United States coloured by projected winner in each state"
          >
            {mapHeight > 0 && <UsMap dataSource={mapData} events={mapEvents} height={mapHeight} />}
          </div>
          <Legend mode={mode} />
        </Panel>

        <div className="flex flex-col gap-4 sm:gap-5 xl:col-span-4">
          <Panel title="Chance of winning" subtitle="3,000 simulated finishes">
            <Needle summit={odds[1] * 100} mode={mode} />
            <div className="mt-1 flex items-end justify-between">
              <Odds party={0} value={odds[0]} mode={mode} />
              <p className="pb-1 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Tie {(odds[2] * 100).toFixed(1)}%</p>
              <Odds party={1} value={odds[1]} mode={mode} align="right" />
            </div>
          </Panel>
          <Ticker election={election} called={called} mode={mode} />
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <div className="flex flex-col xl:col-span-5">
          <Battleground election={election} minute={minute} picks={picks} overrides={overrides} mode={mode} />
        </div>
        <div className="flex flex-col xl:col-span-7">
          <PathsPanel paths={paths} tally={tally} mode={mode} />
        </div>
      </div>

      <p className="text-xs text-dim">A simulated result with fictional parties. Electoral votes follow the 2020 apportionment.</p>
    </div>
  );
}

function headline(winner: Party | null, whatIf: boolean, tally: { ev: [number, number, number] }, clinchAt: number | null, called: number): { title: string; detail: string } {
  if (winner === null) {
    return { title: whatIf ? "Your scenario has no winner yet" : "No projection yet", detail: `${called} of 51 called, ${tally.ev[2]} electoral votes open` };
  }
  const name = PARTIES[winner].name;
  if (whatIf) return { title: `${name} wins your scenario`, detail: `Reaches ${tally.ev[winner]} electoral votes` };
  return { title: `${name} projected to win`, detail: clinchAt === null ? `Reaches ${tally.ev[winner]} electoral votes` : `Crossed ${MAJORITY} at ${clock(clinchAt)} ET` };
}

function Timeline({ minute, end, onSeek }: { minute: number; end: number; onSeek: (minute: number) => void }) {
  return (
    <div className="mt-1 flex items-center gap-3 font-mono text-[11px] tabular-nums text-dim">
      <span aria-hidden="true">{clock(START).replace(":00", "")}</span>
      <input
        type="range"
        min={START}
        max={end}
        step={1}
        value={Math.round(minute)}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Election night timeline"
        aria-valuetext={`${clock(minute)} Eastern`}
        className="h-8 min-w-0 flex-1 cursor-pointer accent-brand pointer-coarse:h-10"
      />
      <span aria-hidden="true">{clock(end).replace(":00", "")}</span>
    </div>
  );
}

function useBoxHeight(): [RefCallback<HTMLDivElement>, number] {
  const [height, setHeight] = useState(0);
  const ref = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setHeight(Math.round(entry.contentRect.height)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, height];
}

const UsMap = memo(function UsMap({ dataSource, events, height }: { dataSource: object; events: FusionRenderProps["events"]; height: number }) {
  return (
    <FusionRender
      packs={MAP_PACKS}
      map="usa"
      type="maps/usa"
      width="100%"
      height={height}
      dataFormat="json"
      dataSource={dataSource}
      events={events}
    />
  );
});

const RaceBar = memo(function RaceBar({ dataSource }: { dataSource: object }) {
  return <FusionRender packs={CHART_PACKS} type="stackedbar2d" width="100%" height="100%" dataFormat="json" dataSource={dataSource} />;
});

function Needle({ summit, mode }: { summit: number; mode: ChartMode }) {
  const chart = useRef<FusionChartInstance | null>(null);
  const keep = useCallback((c: FusionChartInstance) => {
    chart.current = c;
  }, []);
  useEffect(() => {
    chart.current?.feedData?.(`&value=${summit.toFixed(1)}`);
  }, [summit]);
  return (
    <div className="h-[150px]" role="img" aria-label={`Needle showing ${PARTIES[1].short} chance of ${Math.round(summit)} percent`}>
      <NeedleChart key={mode} summit={summit} mode={mode} onChart={keep} />
    </div>
  );
}

const NeedleChart = memo(
  function NeedleChart({ summit, mode, onChart }: { summit: number; mode: ChartMode; onChart: (c: FusionChartInstance) => void }) {
    const [dataSource] = useState(() => needleSource(summit, mode));
    return <FusionRender packs={GAUGE_PACKS} type="angulargauge" width="100%" height="100%" dataFormat="json" dataSource={dataSource} onRender={onChart} />;
  },
  () => true,
);

function Odds({ party, value, mode, align = "left" }: { party: Party; value: number; mode: ChartMode; align?: "left" | "right" }) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className={`flex items-center gap-1.5 text-xs text-muted ${align === "right" ? "justify-end" : ""}`}>
        <Dot color={partyColor(party, mode)} className="size-2" />
        {PARTIES[party].short}
      </p>
      <p className="text-2xl font-light tabular-nums tracking-tight text-ink">{formatChance(value)}</p>
    </div>
  );
}

function formatChance(p: number): string {
  if (p >= 0.995 && p < 1) return ">99%";
  if (p > 0 && p < 0.005) return "<1%";
  return `${Math.round(p * 100)}%`;
}

function PartyScore({
  party,
  ev,
  states,
  chance,
  mode,
  align,
}: {
  party: Party;
  ev: number;
  states: number;
  chance: number;
  mode: ChartMode;
  align: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className={`flex items-center gap-2 text-sm font-medium text-ink ${align === "right" ? "justify-end" : ""}`}>
        <Dot color={partyColor(party, mode)} />
        <span className="sm:hidden">{PARTIES[party].short}</span>
        <span className="hidden sm:inline">{PARTIES[party].name}</span>
      </p>
      <p className="mt-1.5 text-4xl font-light leading-none tabular-nums tracking-tight text-ink">{ev}</p>
      <p className="mt-1.5 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
        {states} {states === 1 ? "state" : "states"}
        <span className="hidden sm:inline">, {formatChance(chance)} chance</span>
      </p>
    </div>
  );
}

function Legend({ mode }: { mode: ChartMode }) {
  const tiers = ["Safe", "Likely", "Lean"] as const;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
      {([0, 1] as const).map((party) => (
        <span key={party} className="flex items-center gap-2">
          <span className="font-medium text-ink">{PARTIES[party].short}</span>
          {tiers.map((tier) => (
            <span key={tier} className="flex items-center gap-1">
              <Dot color={shade(party, tier, mode)} />
              {tier}
            </span>
          ))}
        </span>
      ))}
      <span className="flex items-center gap-1">
        <Dot color={NEUTRAL.counting[mode]} />
        Counting
      </span>
      <span className="flex items-center gap-1">
        <Dot color={NEUTRAL.open[mode]} className="size-2.5 ring-1 ring-line-strong ring-inset" />
        Polls open
      </span>
      <span className="flex items-center gap-1">
        <Dot color="transparent" className="size-2.5 ring-2 ring-ink ring-inset" />
        Your pick
      </span>
    </div>
  );
}

// The kit's PlayPause says Resume, not Play or Replay, and exports no bare glyphs, so these stay for the Play button.
function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
    </svg>
  );
}

function ShuffleIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 4.5h2.5c2.5 0 3.5 7 6 7H14M2 11.5h2.5c1 0 1.7-1 2.3-2.2M10.5 4.5H14M12 2.5l2 2-2 2M12 9.5l2 2-2 2" />
    </svg>
  );
}
