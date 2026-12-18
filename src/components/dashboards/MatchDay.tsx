"use client";

import { useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { FULL_TIME, ratingAt, scoreAt, simulate, type Side, type Tactic } from "@/components/dashboards/MatchDay.engine";
import { defence, network, playerStats, radar, teamStats, touchZones } from "@/components/dashboards/MatchDay.stats";
import { defenceSource, momentumSource, networkSource, pitchHeight, radarSource, ratingSource, shotMapSource, SIDE_COLOR, touchSource } from "@/components/dashboards/MatchDay.pitch";
import { CARD, CompareList, LABEL, Lineup, RatingBadge, scorers, Timeline, TopRated, useWidth } from "@/components/dashboards/MatchDay.panels";
import { useTick } from "@/components/dashboards/kit";

const PACKS: Pack[] = ["charts", "powercharts"];
const SPEEDS = [1, 2, 4];
/** One tick per match minute, two minutes a second at 1×. Every view is keyed to the whole minute, so finer ticks would re-render the page without changing it. */
const MS_PER_MINUTE = 500;
const BUTTON = "rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink";
const TACTICS: { id: Tactic; label: string }[] = [
  { id: "press", label: "High press" },
  { id: "block", label: "Low block" },
];

type FcEvent = { sender: FusionChartInstance; data?: unknown };

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function status(minute: number): string {
  if (minute === 0) return "Kick-off";
  if (minute < 45) return "First half";
  if (minute === 45) return "Half-time";
  if (minute < FULL_TIME) return "Second half";
  return "Full time";
}

// Not the kit's Segmented: a pressed-button group that also takes numeric values, with no surface fill.
function Segmented<T extends string | number>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${value === o.id ? "bg-surface2 text-ink" : "text-muted hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-surface2 px-3 py-2">
      <span className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-dim">{label}</span>
      <span className="truncate font-mono text-sm tabular-nums text-ink">{value}</span>
      {sub && <span className="truncate text-[11px] text-muted">{sub}</span>}
    </div>
  );
}

export default function MatchDay() {
  const { mode } = useTheme();
  const [seed, setSeed] = useState(1);
  const [tactic, setTactic] = useState<Tactic>("press");
  const match = useMemo(() => simulate(seed, tactic), [seed, tactic]);
  const [clock, setClock] = useState(() => (prefersReducedMotion() ? FULL_TIME : 0));
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [speed, setSpeed] = useState(1);
  const [selected, setSelected] = useState("0-10");
  const [teamView, setTeamView] = useState<Side>(0);
  const minute = Math.min(FULL_TIME, Math.floor(clock));
  const running = playing && clock < FULL_TIME;

  const [shotRef, shotW] = useWidth();
  const [netRef, netW] = useWidth();
  const [defRef, defW] = useWidth();
  const [touchRef, touchW] = useWidth();

  useTick(() => setClock((c) => Math.min(FULL_TIME, Math.floor(c) + 1)), MS_PER_MINUTE / speed, running);

  const score = scoreAt(match, minute);
  const stats = useMemo(() => teamStats(match, minute), [match, minute]);
  const net = useMemo(() => network(match, teamView, minute), [match, teamView, minute]);
  const def = useMemo(() => defence(match, teamView, minute), [match, teamView, minute]);
  const player = match.players[selected];
  const pStats = useMemo(() => playerStats(match, selected, minute), [match, selected, minute]);
  const rating = ratingAt(match, selected, minute);

  const shot = useMemo(() => (shotW ? shotMapSource(mode, match, minute, shotW, pitchHeight(shotW), selected) : null), [mode, match, minute, shotW, selected]);
  const netData = useMemo(() => (netW ? networkSource(mode, match, teamView, net, netW, pitchHeight(netW), selected) : null), [mode, match, teamView, net, netW, selected]);
  const defData = useMemo(() => (defW ? defenceSource(mode, match, teamView, def, defW, pitchHeight(defW)) : null), [mode, match, teamView, def, defW]);
  const touchData = useMemo(() => (touchW ? touchSource(mode, touchZones(match, selected, minute), player.side, touchW, pitchHeight(touchW)) : null), [mode, match, selected, minute, player.side, touchW]);
  const momentum = useMemo(() => momentumSource(mode, match, minute), [mode, match, minute]);
  const ratingData = useMemo(() => ratingSource(mode, match.ratings[selected], minute, player.side), [mode, match, selected, minute, player.side]);
  const radarData = useMemo(() => radarSource(mode, player.side, radar(match, selected, minute), player.name), [mode, match, selected, minute, player.side, player.name]);

  const lookup = shot?.lookup;
  const shotEvents = useMemo(
    () => ({
      dataplotClick: (_e: FcEvent, args?: unknown) => {
        const a = args as { datasetIndex?: number; dataIndex?: number } | undefined;
        const id = lookup?.[a?.datasetIndex ?? -1]?.[a?.dataIndex ?? -1];
        if (id) setSelected(id);
      },
    }),
    [lookup],
  );
  const nodeEvents = useMemo(
    () => ({
      dataplotClick: (_e: FcEvent, args?: unknown) => {
        const a = args as { id?: string; nodeId?: string } | undefined;
        const id = a?.id ?? a?.nodeId;
        if (id && id.includes("-")) setSelected(id);
      },
    }),
    [],
  );

  const toggle = () => {
    if (clock >= FULL_TIME) {
      setClock(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const newMatch = () => {
    setSeed((s) => s + 1);
    setClock(0);
    setPlaying(true);
  };

  const passPct = pStats.passes ? Math.round((pStats.passesOk / pStats.passes) * 100) : 0;
  const team = match.teams[player.side];

  return (
    <div className="flex flex-col gap-4">
      <section className={CARD} aria-label="Scoreboard">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 p-4 sm:gap-6 sm:p-6">
          {([0, 1] as Side[]).map((side) => (
            <div key={side} className={`flex min-w-0 flex-col gap-1.5 ${side === 1 ? "order-3 items-end text-right" : ""}`}>
              <div className={`flex min-w-0 items-center gap-3 ${side === 1 ? "flex-row-reverse" : ""}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg font-mono text-xs font-semibold text-white sm:size-12" style={{ background: SIDE_COLOR[side] }}>
                  {match.teams[side].short}
                </span>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-base font-semibold text-ink sm:text-xl">{match.teams[side].name}</p>
                  <p className="text-xs text-muted">
                    {match.teams[side].formation}, {side === 0 ? TACTICS.find((t) => t.id === tactic)?.label : "Possession"}
                  </p>
                </div>
              </div>
              <ul className="hidden flex-col gap-0.5 text-xs text-muted sm:flex">
                {scorers(match, side, minute).map((s) => (
                  <li key={s} className="truncate">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="order-2 flex flex-col items-center gap-1">
            <p className="text-4xl font-light tabular-nums tracking-tight text-ink sm:text-6xl" aria-live="polite">
              {score[0]}
              <span className="px-2 text-dim sm:px-3">–</span>
              {score[1]}
            </p>
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
              {running && <span className="size-1.5 animate-pulse rounded-full bg-[#e0475b]" aria-hidden />}
              <span className="tabular-nums text-ink">{minute}&apos;</span>
              <span>{status(minute)}</span>
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 px-4 pb-3 text-[11px] text-muted sm:hidden">
          {([0, 1] as Side[]).map((side) => (
            <ul key={side} className={`flex flex-col gap-0.5 ${side === 1 ? "text-right" : ""}`}>
              {scorers(match, side, minute).map((s) => (
                <li key={s} className="truncate">
                  {s}
                </li>
              ))}
            </ul>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-line p-4 sm:px-6">
          <button type="button" onClick={toggle} className="w-24 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand2">
            {clock >= FULL_TIME ? "Replay" : running ? "Pause" : "Play"}
          </button>
          <Segmented label="Playback speed" options={SPEEDS.map((s) => ({ id: s, label: `${s}×` }))} value={speed} onChange={setSpeed} />
          <label className="flex min-w-[160px] flex-1 items-center gap-3">
            <span className="sr-only">Match minute</span>
            <input type="range" min={0} max={FULL_TIME} step={1} value={minute} onChange={(e) => setClock(Number(e.target.value))} className="w-full accent-[#6d4bff]" />
            <span className="w-8 text-right font-mono text-xs tabular-nums text-muted">{minute}&apos;</span>
          </label>
          <button type="button" onClick={newMatch} className={BUTTON}>
            New match
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-6">
          <p className="text-sm text-muted">
            <span className="font-medium text-ink">{match.teams[0].name} game plan</span>, the match re-simulates live.
          </p>
          <Segmented label={`${match.teams[0].name} game plan`} options={TACTICS} value={tactic} onChange={(t) => setTactic(t === tactic ? TACTICS[0].id : t)} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className={`${CARD} flex min-w-0 flex-col`} aria-labelledby="lineup-title">
          <header className="flex flex-wrap items-end justify-between gap-2 border-b border-line p-4 sm:px-5">
            <div>
              <h2 id="lineup-title" className={LABEL}>
                Lineups
              </h2>
              <p className="mt-1.5 text-base font-semibold text-ink">Live player ratings</p>
            </div>
            <p className="text-xs text-muted">Click a player for the spotlight.</p>
          </header>
          <div className="p-3 sm:p-4">
            <Lineup mode={mode} match={match} minute={minute} selected={selected} onSelect={setSelected} />
          </div>
          <div className="flex flex-col gap-2 border-t border-line p-4 sm:px-5">
            <h3 className={LABEL}>Top rated right now</h3>
            <TopRated match={match} minute={minute} selected={selected} onSelect={setSelected} />
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-xs text-muted sm:px-5">
            {[
              { label: "8.0+", value: 8 },
              { label: "7.0+", value: 7 },
              { label: "6.0+", value: 6 },
              { label: "Under 6", value: 5 },
            ].map((b) => (
              <span key={b.label} className="flex items-center gap-1.5">
                <RatingBadge value={b.value} />
                {b.label}
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-[3px] bg-dim" aria-hidden />
              Substitute
            </span>
          </div>
        </section>

        <section className={`${CARD} flex min-w-0 flex-col`} aria-labelledby="spotlight-title" aria-live="polite">
          <header className="flex items-center gap-3 border-b border-line p-4 sm:px-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg font-mono text-sm font-semibold text-white" style={{ background: SIDE_COLOR[player.side] }}>
              {player.number}
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="spotlight-title" className={LABEL}>
                Player spotlight
              </h2>
              <p className="truncate text-base font-semibold text-ink">{player.name}</p>
              <p className="truncate text-xs text-muted">
                {player.pos}, {team.name}, {pStats.minutes}&apos; played
              </p>
            </div>
            <RatingBadge value={rating} large />
          </header>
          <div className="grid grid-cols-3 gap-2 p-4 sm:px-5">
            <Stat label="Passes" value={`${pStats.passesOk}/${pStats.passes}`} sub={`${passPct}% accurate`} />
            <Stat label="Key passes" value={String(pStats.keyPasses)} sub={`${pStats.assists} assists`} />
            <Stat label="Duels won" value={`${pStats.duelsWon}/${pStats.duels}`} sub={`${pStats.tackles} tackles won`} />
            <Stat label="Touches" value={String(pStats.touches)} sub={`${pStats.progressive} progressive`} />
            <Stat label="Defending" value={String(pStats.defActions)} sub={`${pStats.interceptions} interceptions`} />
            <Stat label="Shots" value={String(pStats.shots)} sub={`${pStats.goals} goals, ${pStats.xg.toFixed(2)} xG`} />
          </div>
          <div className="border-t border-line px-4 pt-3 sm:px-5">
            <h3 className={LABEL}>Rating over time</h3>
          </div>
          <div role="img" aria-label={`${player.name} rating by minute`} className="h-[130px] px-2">
            <FusionRender key={`${mode}-rating`} packs={PACKS} type="msline" width="100%" height="100%" dataFormat="json" dataSource={ratingData} />
          </div>
          <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2 sm:p-4">
            <div className="flex min-w-0 flex-col gap-2">
              <h3 className={LABEL}>Touches</h3>
              <div ref={touchRef} role="img" aria-label={`${player.name} touch heatmap`} style={{ height: touchW ? pitchHeight(touchW) : 150 }}>
                {touchData && <FusionRender key={`${mode}-touch`} packs={PACKS} type="heatmap" width={String(touchW)} height={String(pitchHeight(touchW))} dataFormat="json" dataSource={touchData} />}
              </div>
              <p className="text-[11px] text-muted">{team.name} attack to the right.</p>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <h3 className={LABEL}>Against the {player.pos} average</h3>
              <div role="img" aria-label={`${player.name} radar against the positional average`} className="h-[190px]">
                <FusionRender key={`${mode}-radar`} packs={PACKS} type="radar" width="100%" height="100%" dataFormat="json" dataSource={radarData} />
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className={CARD} aria-labelledby="team-title">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line p-4 sm:px-5">
          <div>
            <h2 id="team-title" className={LABEL}>
              Team shape
            </h2>
            <p className="mt-1.5 text-base font-semibold text-ink">How {match.teams[teamView].name} play</p>
          </div>
          <Segmented label="Team" options={match.teams.map((t, i) => ({ id: i as Side, label: t.name }))} value={teamView} onChange={setTeamView} />
        </header>
        <div className="grid gap-4 p-3 sm:p-4 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Passing network</h3>
              <p className="text-xs text-muted">{net.passes} completed passes</p>
            </div>
            <div ref={netRef} role="img" aria-label={`${match.teams[teamView].name} passing network`} style={{ height: netW ? pitchHeight(netW) : 220 }}>
              {netData && <FusionRender key={`${mode}-net`} packs={PACKS} type="dragnode" width={String(netW)} height={String(pitchHeight(netW))} dataFormat="json" dataSource={netData} events={nodeEvents} />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Verticality" value={`${Math.round(net.verticality)}%`} sub="Passes aimed forward" />
              <Stat label="Median height" value={`${Math.round(net.medianHeight)}m`} sub="Where passes start" />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Defensive actions</h3>
              <p className="text-xs text-muted">{def.actions} actions</p>
            </div>
            <div ref={defRef} role="img" aria-label={`${match.teams[teamView].name} defensive action heatmap`} style={{ height: defW ? pitchHeight(defW) : 220 }}>
              {defData && <FusionRender key={`${mode}-def`} packs={PACKS} type="heatmap" width={String(defW)} height={String(pitchHeight(defW))} dataFormat="json" dataSource={defData} />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Compactness" value={`${Math.round(def.compactness)}%`} sub="Area the outfield covers" />
              <Stat label="Defensive line" value={`${Math.round(def.line)}m`} sub="Average defender action" />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className={`${CARD} flex min-w-0 flex-col`} aria-labelledby="shots-title">
          <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line p-4 sm:px-5">
            <div>
              <h2 id="shots-title" className={LABEL}>
                Shot map
              </h2>
              <p className="mt-1.5 text-base font-semibold text-ink">
                xG {stats[0].xg.toFixed(2)} – {stats[1].xg.toFixed(2)}
              </p>
            </div>
            <p className="text-xs text-muted">Size is chance quality. Goals are solid.</p>
          </header>
          <div className="p-3 sm:p-4">
            <div ref={shotRef} role="img" aria-label={`Shot map at minute ${minute}`} style={{ height: shotW ? pitchHeight(shotW) : 240 }}>
              {shot && <FusionRender key={`${mode}-shots`} packs={PACKS} type="bubble" width={String(shotW)} height={String(pitchHeight(shotW))} dataFormat="json" dataSource={shot.dataSource} events={shotEvents} />}
            </div>
          </div>
        </section>
        <section className={`${CARD} flex min-w-0 flex-col`} aria-labelledby="compare-title">
          <header className="flex items-end justify-between gap-3 border-b border-line p-4 sm:px-5">
            <div>
              <h2 id="compare-title" className={LABEL}>
                Top stats
              </h2>
              <p className="mt-1.5 text-base font-semibold text-ink">Head to head</p>
            </div>
            <p className="flex gap-3 font-mono text-xs">
              <span style={{ color: SIDE_COLOR[0] }}>{match.teams[0].short}</span>
              <span style={{ color: SIDE_COLOR[1] }}>{match.teams[1].short}</span>
            </p>
          </header>
          <CompareList stats={stats} />
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className={`${CARD} flex min-w-0 flex-col`} aria-labelledby="momentum-title">
          <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line p-4 sm:px-5">
            <div>
              <h2 id="momentum-title" className={LABEL}>
                Attack momentum
              </h2>
              <p className="mt-1.5 text-base font-semibold text-ink">Expected threat by minute</p>
            </div>
            <p className="text-right text-xs text-muted">
              <span style={{ color: SIDE_COLOR[0] }}>▲ {match.teams[0].name}</span>
              <br />
              <span style={{ color: SIDE_COLOR[1] }}>▼ {match.teams[1].name}</span>
            </p>
          </header>
          <div role="img" aria-label="Attack momentum by minute" className="h-[240px] p-2 sm:p-3">
            <FusionRender key={`${mode}-momentum`} packs={PACKS} type="column2d" width="100%" height="100%" dataFormat="json" dataSource={momentum} />
          </div>
        </section>
        <section className={`${CARD} flex min-w-0 flex-col`} aria-labelledby="timeline-title">
          <header className="border-b border-line p-4 sm:px-5">
            <h2 id="timeline-title" className={LABEL}>
              Timeline
            </h2>
            <p className="mt-1.5 text-base font-semibold text-ink">Every key moment</p>
          </header>
          <Timeline match={match} minute={minute} onSelect={setSelected} />
        </section>
      </div>

      <p className="text-xs text-dim">Simulated match between fictional clubs. Replays in about 45 seconds at 1×.</p>
    </div>
  );
}
