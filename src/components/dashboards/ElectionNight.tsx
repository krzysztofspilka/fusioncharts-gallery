"use client";

import { useTick } from "@/components/dashboards/kit";
import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState, type RefCallback } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { mapSource, needleSource, NEUTRAL, PARTIES, partyColor, raceSource, shade } from "@/components/dashboards/ElectionNight.charts";
import { Battleground, Card, Dot, PathsPanel, Ticker } from "@/components/dashboards/ElectionNight.panels";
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
const SPEEDS = [1, 2, 4];
const MAP_PACKS: Pack[] = ["maps"];
const CHART_PACKS: Pack[] = ["charts"];
const GAUGE_PACKS: Pack[] = ["widgets"];
const HOURS = [0, 120, 240, 360];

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

  return (
    <div className="flex flex-col gap-4">
      <Controls
        minute={minute}
        end={election.end}
        playing={playing}
        over={over}
        speed={speed}
        onToggle={() => dispatch({ type: "toggle" })}
        onSpeed={(s) => dispatch({ type: "speed", speed: s })}
        onSeek={(m) => dispatch({ type: "seek", minute: m })}
        onNew={() => dispatch({ type: "new" })}
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-surface" aria-label="Race to 270">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3 px-4 pt-4 sm:px-5">
          <PartyScore party={0} ev={tally.ev[0]} states={tally.states[0]} chance={odds[0]} mode={mode} align="left" />
          <div className="pb-1 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{MAJORITY} to win</p>
            <p className="mt-1 text-sm tabular-nums text-ink">
              {tally.states[0] + tally.states[1]}
              <span className="text-dim"> of 51 called</span>
            </p>
            <p className="text-xs tabular-nums text-muted">{tally.ev[2]} EV open</p>
          </div>
          <PartyScore party={1} ev={tally.ev[1]} states={tally.states[1]} chance={odds[1]} mode={mode} align="right" />
        </div>
        <div className="h-[58px] px-4 sm:px-5" role="img" aria-label={`Race to ${MAJORITY}: ${PARTIES[0].short} ${tally.ev[0]}, ${PARTIES[1].short} ${tally.ev[1]}, ${tally.ev[2]} uncalled`}>
          <RaceBar dataSource={raceData} />
        </div>
        <Banner winner={winner} whatIf={whatIf} tally={tally} clinchAt={election.clinch && called > election.clinch.index ? election.clinch.at : null} mode={mode} open={tally.ev[2]} />
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card
          className="lg:col-span-8"
          title="Electoral map"
          subtitle={whatIf ? `What-if, ${flips.size} ${flips.size === 1 ? "state" : "states"} changed` : "Click a state to flip it"}
          aside={
            whatIf ? (
              <button
                type="button"
                onClick={() => dispatch({ type: "reset" })}
                aria-label="Reset to results"
                className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
              >
                Reset<span className="hidden sm:inline"> to results</span>
              </button>
            ) : (
              <span className="shrink-0 rounded-md border border-line px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Simulated</span>
            )
          }
        >
          <div
            ref={mapBox}
            className="h-[230px] sm:h-[400px] lg:h-auto lg:min-h-[440px] lg:flex-1"
            role="img"
            aria-label="Map of the United States coloured by projected winner in each state"
          >
            {mapHeight > 0 && <UsMap dataSource={mapData} events={mapEvents} height={mapHeight} />}
          </div>
          <Legend mode={mode} />
          <div className="mt-3 border-t border-line pt-3 text-xs text-dim">
            <p>Simulated result with fictional parties.</p>
            <p>Electoral votes follow the 2020 apportionment.</p>
          </div>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card title="Chance of winning" subtitle="3,000 simulated finishes">
            <Needle summit={odds[1] * 100} mode={mode} />
            <div className="mt-1 flex items-end justify-between">
              <Odds party={0} value={odds[0]} mode={mode} />
              <p className="pb-1 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Tie {(odds[2] * 100).toFixed(1)}%</p>
              <Odds party={1} value={odds[1]} mode={mode} align="right" />
            </div>
          </Card>
          <Ticker election={election} called={called} mode={mode} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col lg:col-span-5">
          <Battleground election={election} minute={minute} picks={picks} overrides={overrides} mode={mode} />
        </div>
        <div className="flex flex-col lg:col-span-7">
          <PathsPanel paths={paths} tally={tally} mode={mode} />
        </div>
      </div>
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
      <p className="mt-1 text-4xl font-light tabular-nums tracking-tight text-ink sm:text-5xl">{ev}</p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
        {states} states
        <span className="hidden sm:inline">, {formatChance(chance)} chance</span>
      </p>
    </div>
  );
}

function Banner({
  winner,
  whatIf,
  tally,
  clinchAt,
  mode,
  open,
}: {
  winner: Party | null;
  whatIf: boolean;
  tally: { ev: [number, number, number] };
  clinchAt: number | null;
  mode: ChartMode;
  open: number;
}) {
  if (winner === null) {
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-sm sm:px-5">
        <span className="font-medium text-ink">{whatIf ? "Your scenario has no winner yet" : "No projection yet"}</span>
        <span className="text-muted">{open} electoral votes still open</span>
      </div>
    );
  }
  const color = partyColor(winner, mode);
  return (
    <div
      className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm transition-colors duration-500 sm:px-5"
      style={{ backgroundColor: `${color}1f`, borderColor: color, boxShadow: `inset 4px 0 0 ${color}` }}
      role="status"
    >
      <span className="flex items-baseline gap-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{whatIf ? "In your scenario" : "Projected winner"}</span>
        <span className="text-lg font-semibold tracking-tight text-ink">{PARTIES[winner].name}</span>
      </span>
      <span className="text-muted">
        {whatIf || clinchAt === null ? `Reaches ${tally.ev[winner]} electoral votes` : `Crossed ${MAJORITY} at ${clock(clinchAt)} ET`}
      </span>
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

function Controls({
  minute,
  end,
  playing,
  over,
  speed,
  onToggle,
  onSpeed,
  onSeek,
  onNew,
}: {
  minute: number;
  end: number;
  playing: boolean;
  over: boolean;
  speed: number;
  onToggle: () => void;
  onSpeed: (speed: number) => void;
  onSeek: (minute: number) => void;
  onNew: () => void;
}) {
  const span = end - START;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4" aria-label="Replay controls">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex w-[6.5rem] items-center justify-center gap-2 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand2"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? "Pause" : over ? "Replay" : "Play"}
        </button>
        <div className="inline-flex rounded-lg border border-line p-0.5" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSpeed(s)}
              aria-pressed={speed === s}
              aria-label={`${s}x speed`}
              className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${speed === s ? "bg-surface2 text-ink" : "text-muted hover:text-ink"}`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <p className="w-[5.5rem] shrink-0 text-lg font-light tabular-nums tracking-tight text-ink">{clock(minute)}</p>
        <div className="relative min-w-0 flex-1 pb-4">
          <input
            type="range"
            min={START}
            max={end}
            step={1}
            value={Math.round(minute)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Election night timeline"
            aria-valuetext={`${clock(minute)} Eastern`}
            className="w-full accent-[#6d4bff]"
          />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-3" aria-hidden="true">
            {HOURS.filter((h) => h <= end).map((h) => (
              <span key={h} className="absolute -translate-x-1/2 font-mono text-[10px] text-dim" style={{ left: `${((h - START) / span) * 100}%` }}>
                {clock(h).replace(":00", "")}
              </span>
            ))}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onNew}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
      >
        <ShuffleIcon />
        New election
      </button>
    </section>
  );
}

// The kit's PlayPause uses the CONTROL button style and exports no bare glyphs, so these stay for the brand Play button.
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
