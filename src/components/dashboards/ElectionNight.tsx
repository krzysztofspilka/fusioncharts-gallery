import { CONTROL, Panel, Segmented, StatusBar, useTick } from "@/components/dashboards/kit";
import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState, type RefCallback } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { mapSource, needleSource, NEUTRAL, PARTIES, partyColor, raceSource, shade, TIER_LABEL } from "@/components/dashboards/ElectionNight.charts";
import { Closest, Dot, PathsPanel, Ticker } from "@/components/dashboards/ElectionNight.panels";
import {
  BY_ID,
  CLINCH,
  clock,
  CONTESTS,
  cyclePick,
  END,
  LENGTH_S,
  MAJORITY,
  minuteAt,
  pathsTo270,
  picksFor,
  popularVote,
  secondAt,
  shownAt,
  START,
  STATES,
  tallyOf,
  type Overrides,
  type Party,
  type Tally,
} from "@/components/dashboards/ElectionNight.model";

const TICK_MS = 100;
const SPEEDS = [1, 2, 4].map((s) => ({ value: String(s), label: `${s}×` }));
const MAP_PACKS: Pack[] = ["maps"];
const CHART_PACKS: Pack[] = ["charts"];
const GAUGE_PACKS: Pack[] = ["widgets"];

interface Night {
  /** Seconds into the replay at 1×. */
  s: number;
  playing: boolean;
  speed: number;
  overrides: Overrides;
}

type Action =
  | { type: "tick" }
  | { type: "toggle" }
  | { type: "speed"; speed: number }
  | { type: "seek"; minute: number }
  | { type: "end" }
  | { type: "flip"; id: string }
  | { type: "reset" };

function reduce(night: Night, action: Action): Night {
  switch (action.type) {
    case "tick": {
      const s = Math.min(LENGTH_S, night.s + (night.speed * TICK_MS) / 1000);
      return { ...night, s, playing: s < LENGTH_S };
    }
    case "toggle":
      if (night.playing) return { ...night, playing: false };
      return night.s >= LENGTH_S ? { ...night, s: 0, playing: true, overrides: {} } : { ...night, playing: true };
    case "speed":
      return { ...night, speed: action.speed };
    case "seek":
      return { ...night, s: secondAt(Math.max(START, Math.min(END, action.minute))) };
    case "end":
      return { ...night, s: LENGTH_S, playing: false };
    case "flip": {
      const contest = BY_ID[action.id];
      if (!contest) return night;
      const shown = shownAt(night.s);
      const actual = CONTESTS.indexOf(contest) < shown ? contest.winner : null;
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
  const [night, dispatch] = useReducer(reduce, { s: 0, playing: true, speed: 1, overrides: {} });
  const { s, playing, speed, overrides } = night;

  useTick(() => dispatch({ type: "tick" }), TICK_MS, playing);

  const minute = minuteAt(s);
  const shown = shownAt(s);
  const ended = s >= LENGTH_S;

  const picks = useMemo(() => picksFor(shown, overrides), [shown, overrides]);
  const tally = useMemo(() => tallyOf(picks), [picks]);
  const paths = useMemo(() => pathsTo270(picks, tally), [picks, tally]);
  const votes = useMemo(() => popularVote(shown), [shown]);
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

  const mapData = useMemo(() => mapSource(picks, flips, mode, labelled), [picks, flips, mode, labelled]);
  const raceData = useMemo(() => raceSource(tally, mode), [tally, mode]);
  const head = headline(tally, whatIf, shown === CONTESTS.length);
  const counted = votes[0] + votes[1];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar label="Election status" status={head.reached ? "normal" : "watch"} title={head.title} detail={head.detail} meta={`${clock(minute)} ET`}>
        <button type="button" onClick={() => dispatch({ type: "toggle" })} aria-pressed={!playing} className={CONTROL}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? "Pause" : ended ? "Replay" : "Play"}
        </button>
        <Segmented label="Speed" options={SPEEDS} value={String(speed)} onChange={(v) => dispatch({ type: "speed", speed: Number(v) })} />
        <button type="button" onClick={() => dispatch({ type: "end" })} disabled={ended} className={CONTROL}>
          <SkipIcon />
          Final result
        </button>
      </StatusBar>

      <section className="rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5" aria-label="Race to 270">
        <div className="grid grid-cols-2 items-center gap-x-5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <PartyScore party={0} ev={tally.ev[0]} states={tally.states[0]} mode={mode} align="left" />
          <div className="order-last col-span-2 min-w-0 sm:order-none sm:col-span-1">
            <p className="mb-1 text-center text-xs font-medium text-ink">{MAJORITY} to win</p>
            <div
              className="h-10"
              role="img"
              aria-label={`Race to ${MAJORITY}: ${PARTIES[0].short} ${tally.ev[0]}, ${PARTIES[1].short} ${tally.ev[1]}, ${tally.ev[2]} with no result yet`}
            >
              <RaceBar dataSource={raceData} />
            </div>
            <Timeline minute={minute} onSeek={(m) => dispatch({ type: "seek", minute: m })} />
          </div>
          <PartyScore party={1} ev={tally.ev[1]} states={tally.states[1]} mode={mode} align="right" />
        </div>
      </section>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Electoral map"
          subtitle={whatIf ? `What-if, ${flips.size} ${flips.size === 1 ? "state" : "states"} changed` : "Real data replay, 5 November 2024"}
          aside={
            whatIf ? (
              <button type="button" onClick={() => dispatch({ type: "reset" })} aria-label="Reset to results" className={CONTROL}>
                Reset<span className="hidden sm:inline"> to results</span>
              </button>
            ) : (
              <span className="hidden text-xs text-dim sm:inline">Click a state to flip it</span>
            )
          }
        >
          <div
            ref={mapBox}
            className="h-[280px] sm:h-[400px] xl:h-auto xl:min-h-[440px] xl:flex-1"
            role="img"
            aria-label="Map of the United States coloured by each state's certified winner"
          >
            {mapHeight > 0 && <UsMap dataSource={mapData} events={mapEvents} height={mapHeight} />}
          </div>
          <Legend mode={mode} />
        </Panel>

        <div className="flex flex-col gap-4 sm:gap-5 xl:col-span-4">
          <Panel title="Popular vote" subtitle="Two-candidate share so far">
            <Needle share={counted > 0 ? (votes[1] / counted) * 100 : 50} mode={mode} />
            <div className="mt-1 flex items-end justify-between gap-2">
              <Votes party={0} votes={votes} mode={mode} />
              <p className="pb-1 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
                {counted > 0 ? `Gap ${millions(Math.abs(votes[0] - votes[1]))}` : "No votes yet"}
              </p>
              <Votes party={1} votes={votes} mode={mode} align="right" />
            </div>
          </Panel>
          <Ticker shown={shown} mode={mode} />
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <div className="flex flex-col xl:col-span-5">
          <Closest shown={shown} overrides={overrides} mode={mode} />
        </div>
        <div className="flex flex-col xl:col-span-7">
          <PathsPanel paths={paths} tally={tally} mode={mode} />
        </div>
      </div>

      <p className="text-xs text-dim">
        Certified results from the FEC and the Clerk of the House, checked against state certificates at the National Archives. Poll closing times
        from PBS NewsHour and CBS News. Each state shows its certified count the moment its last polls close, not when it was counted.
      </p>
    </div>
  );
}

function headline(tally: Tally, whatIf: boolean, over: boolean): { title: string; detail: string; reached: boolean } {
  const winner: Party | null = tally.ev[0] >= MAJORITY ? 0 : tally.ev[1] >= MAJORITY ? 1 : null;
  const decided = tally.states[0] + tally.states[1];
  if (winner === null) {
    const title = whatIf ? "Your scenario has no winner yet" : decided === 0 ? "Polls are still open" : `No one at ${MAJORITY} yet`;
    return { title, detail: `${decided} of ${STATES.length} states in, ${tally.ev[2]} electoral votes open`, reached: false };
  }
  const name = PARTIES[winner].short;
  const other = tally.ev[winner === 0 ? 1 : 0];
  if (whatIf) return { title: `${name} wins your scenario`, detail: `${tally.ev[winner]} to ${other} electoral votes`, reached: true };
  if (over) return { title: `${name} wins ${tally.ev[winner]} to ${other}`, detail: "Certified result, all 538 electoral votes", reached: true };
  return {
    title: `${name} passes ${MAJORITY}`,
    detail: CLINCH ? `With the ${clock(CLINCH.close)} ET poll closings` : `${tally.ev[winner]} electoral votes`,
    reached: true,
  };
}

function Timeline({ minute, onSeek }: { minute: number; onSeek: (minute: number) => void }) {
  return (
    <div className="mt-1 flex items-center gap-3 font-mono text-[11px] tabular-nums text-dim">
      <span aria-hidden="true">{clock(START)}</span>
      <input
        type="range"
        min={START}
        max={END}
        step={1}
        value={Math.round(minute)}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Election night timeline"
        aria-valuetext={`${clock(minute)} Eastern`}
        className="h-8 min-w-0 flex-1 cursor-pointer accent-brand pointer-coarse:h-10"
      />
      <span aria-hidden="true">{clock(END)}</span>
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

function Needle({ share, mode }: { share: number; mode: ChartMode }) {
  const chart = useRef<FusionChartInstance | null>(null);
  const keep = useCallback((c: FusionChartInstance) => {
    chart.current = c;
  }, []);
  useEffect(() => {
    chart.current?.feedData?.(`&value=${share.toFixed(2)}`);
  }, [share]);
  return (
    <div className="h-[150px]" role="img" aria-label={`Needle showing ${PARTIES[1].short} at ${share.toFixed(1)} percent of the two-candidate vote`}>
      <NeedleChart key={mode} share={share} mode={mode} onChart={keep} />
    </div>
  );
}

const NeedleChart = memo(
  function NeedleChart({ share, mode, onChart }: { share: number; mode: ChartMode; onChart: (c: FusionChartInstance) => void }) {
    const [dataSource] = useState(() => needleSource(share, mode));
    return <FusionRender packs={GAUGE_PACKS} type="angulargauge" width="100%" height="100%" dataFormat="json" dataSource={dataSource} onRender={onChart} />;
  },
  () => true,
);

const millions = (v: number) => `${(v / 1e6).toFixed(v >= 1e7 ? 1 : 2)}M`;

function Votes({ party, votes, mode, align = "left" }: { party: Party; votes: [number, number]; mode: ChartMode; align?: "left" | "right" }) {
  const sum = votes[0] + votes[1];
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className={`flex items-center gap-1.5 text-xs text-muted ${align === "right" ? "justify-end" : ""}`}>
        <Dot color={partyColor(party, mode)} className="size-2" />
        {PARTIES[party].short}
      </p>
      <p className="text-2xl font-light tabular-nums tracking-tight text-ink">{sum ? `${((votes[party] / sum) * 100).toFixed(1)}%` : "–"}</p>
      <p className="font-mono text-[11px] tabular-nums text-dim">{millions(votes[party])} votes</p>
    </div>
  );
}

function PartyScore({ party, ev, states, mode, align }: { party: Party; ev: number; states: number; mode: ChartMode; align: "left" | "right" }) {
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
        <span className="hidden sm:inline">, {PARTIES[party].party}</span>
      </p>
    </div>
  );
}

function Legend({ mode }: { mode: ChartMode }) {
  const tiers = ["Wide", "Clear", "Narrow"] as const;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
      {([0, 1] as const).map((party) => (
        <span key={party} className="flex items-center gap-2">
          <span className="font-medium text-ink">{PARTIES[party].short}</span>
          {tiers.map((tier) => (
            <span key={tier} className="flex items-center gap-1">
              <Dot color={shade(party, tier, mode)} />
              {TIER_LABEL[tier]}
            </span>
          ))}
        </span>
      ))}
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

function SkipIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M2.5 3.3v9.4a.7.7 0 0 0 1.1.6l6.6-4.7a.7.7 0 0 0 0-1.2L3.6 2.7a.7.7 0 0 0-1.1.6Z" />
      <rect x="11" y="2.5" width="2.5" height="11" rx="1" />
    </svg>
  );
}
