import { memo, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { FULL_TIME, minuteLabel, PERIOD_END, phase, ratingAt, replayMatch, scoreAt, type Side } from "@/components/dashboards/MatchDay.engine";
import { MATCH } from "@/components/dashboards/MatchDay.real";
import { defence, network, playerStats, radar, teamStats, touchZones } from "@/components/dashboards/MatchDay.stats";
import { defenceSource, momentumSource, networkSource, pitchHeight, radarSource, ratingSource, shotMapSource, SIDE_COLOR, SIDE_INK, touchSource } from "@/components/dashboards/MatchDay.pitch";
import { CompareList, LABEL, Lineup, RatingBadge, scorers, Timeline, TopRated, useWidth } from "@/components/dashboards/MatchDay.panels";
import { CONTROL, Panel, Segmented, useTick } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";

const PACKS: Pack[] = ["charts", "powercharts"];
const SPEEDS = [1, 2, 4].map((s) => ({ value: String(s), label: `${s}×` }));
/** One tick per minute of play, 0.75 s each at 1×, so the 144 minutes play in under two minutes. */
const MS_PER_MINUTE = 750;
/** The heavier pitch charts move every five minutes of play, which is enough to see the shape change. */
const SHAPE_EVERY = 5;
/** The momentum and rating lines move every three minutes of play. */
const TREND_EVERY = 3;

const SOURCES = {
  fifa: "https://www.fifa.com/en/match-centre/match/17/285023/289292/400021543",
  espn: "https://www.espn.com/soccer/match/_/gameId/760517",
  sky: "https://www.skysports.com/football/spain-vs-argentina/stats/549869",
};
const LINK = "underline decoration-dotted underline-offset-2 hover:text-ink";

/** A chart that redraws only when its data or size changes, not on every tick of the clock. */
const Chart = memo(FusionRender);

/** The match is the same on every visit, so it is worked out once. */
const MATCH_REPLAY = replayMatch();

/** Moments worth jumping to, from the real events. */
const MOMENTS: { tick: number; label: string }[] = [
  { tick: 0, label: "Kick-off" },
  { tick: PERIOD_END[0], label: "Half-time" },
  ...MATCH_REPLAY.cards.filter((c) => c.red).map((c) => ({ tick: c.minute, label: `Red card, ${minuteLabel(c.minute)}` })),
  { tick: PERIOD_END[1] + 1, label: "Extra time" },
  ...MATCH_REPLAY.shots.filter((s) => s.outcome === "Goal").map((s) => ({ tick: s.minute, label: `Goal, ${s.label}` })),
  { tick: FULL_TIME, label: "Full time" },
].sort((a, b) => a.tick - b.tick);

type FcEvent = { sender: FusionChartInstance; data?: unknown };

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  const match = MATCH_REPLAY;
  const [clock, setClock] = useState(() => (prefersReducedMotion() ? FULL_TIME : 0));
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [speed, setSpeed] = useState(1);
  const [selected, setSelected] = useState("0-19");
  const [teamView, setTeamView] = useState<Side>(0);
  const minute = Math.min(FULL_TIME, Math.floor(clock));
  const running = playing && clock < FULL_TIME;
  // Slower views follow the clock in steps, so a tick redraws only what changed.
  const shape = minute >= FULL_TIME ? FULL_TIME : minute - (minute % SHAPE_EVERY);
  const step = minute >= FULL_TIME ? FULL_TIME : minute - (minute % TREND_EVERY);
  /** The shot map only changes when a shot is taken, so it follows the minute of the latest one. */
  const lastShot = match.shots.reduce((m, s) => (s.minute <= minute ? s.minute : m), 0);
  const lastEvent = match.timeline.reduce((m, e) => (e.minute <= minute ? Math.max(m, e.minute) : m), 0);

  const [shotRef, shotW] = useWidth();
  const [netRef, netW] = useWidth();
  const [defRef, defW] = useWidth();
  const [touchRef, touchW] = useWidth();

  useTick(() => setClock((c) => Math.min(FULL_TIME, Math.floor(c) + 1)), MS_PER_MINUTE / speed, running);

  const score = scoreAt(match, minute);
  const stats = useMemo(() => teamStats(match, minute), [match, minute]);
  const net = useMemo(() => network(match, teamView, shape), [match, teamView, shape]);
  const def = useMemo(() => defence(match, teamView, shape), [match, teamView, shape]);
  const player = match.players[selected];
  const pStats = useMemo(() => playerStats(match, selected, minute), [match, selected, minute]);
  const rating = ratingAt(match, selected, minute);
  const cards = match.cards.filter((c) => c.player === selected && c.minute <= minute);

  const shot = useMemo(() => (shotW ? shotMapSource(mode, match, lastShot, shotW, pitchHeight(shotW), selected) : null), [mode, match, lastShot, shotW, selected]);
  const netData = useMemo(() => (netW ? networkSource(mode, match, teamView, net, netW, pitchHeight(netW), selected) : null), [mode, match, teamView, net, netW, selected]);
  const defData = useMemo(() => (defW ? defenceSource(mode, match, teamView, def, defW, pitchHeight(defW)) : null), [mode, match, teamView, def, defW]);
  const touchData = useMemo(() => (touchW ? touchSource(mode, touchZones(match, selected, shape), player.side, touchW, pitchHeight(touchW)) : null), [mode, match, selected, shape, player.side, touchW]);
  const momentum = useMemo(() => momentumSource(mode, match, step), [mode, match, step]);
  const ratingData = useMemo(() => ratingSource(mode, match.ratings[selected], step, player.side), [mode, match, selected, step, player.side]);
  const radarData = useMemo(() => radarSource(mode, player.side, radar(match, selected, shape), player.name), [mode, match, selected, shape, player.side, player.name]);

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

  const passPct = pStats.passes ? Math.round((pStats.passesOk / pStats.passes) * 100) : 0;
  const team = match.teams[player.side];
  const cardText = cards.length ? cards.map((c) => (c.red ? `Red ${minuteLabel(c.minute)}` : `Yellow ${minuteLabel(c.minute)}`)).join(", ") : "None";

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <section className="rounded-2xl border border-line bg-surface" aria-label="Scoreboard">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 py-3 sm:gap-6 sm:px-5">
          {([0, 1] as Side[]).map((side) => {
            const goals = scorers(match, side, minute);
            return (
              <div key={side} className={`flex min-w-0 items-center gap-3 ${side === 1 ? "order-3 flex-row-reverse text-right" : ""}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg font-mono text-xs font-semibold" style={{ background: SIDE_COLOR[side], color: SIDE_INK[side] }}>
                  {match.teams[side].short}
                </span>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-base font-semibold text-ink">{match.teams[side].name}</p>
                  <p className="truncate text-xs text-muted">{goals.length ? goals.join(", ") : side === 0 ? "World Cup final" : MATCH.venue}</p>
                </div>
              </div>
            );
          })}
          <div className="order-2 flex flex-col items-center">
            <p className="text-4xl font-light leading-none tabular-nums tracking-tight text-ink" aria-live="polite">
              {score[0]}
              <span className="px-2 text-dim">–</span>
              {score[1]}
            </p>
            <p className="mt-1.5 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
              {running && <span className="size-1.5 rounded-full bg-[#e0475b]" aria-hidden />}
              <span className="tabular-nums text-ink">{minuteLabel(minute)}</span>
              <span>{phase(minute)}</span>
            </p>
          </div>
        </div>
        {score[0] + score[1] > 0 && (
          <div className="grid grid-cols-2 gap-3 px-4 pb-3 text-[11px] text-muted sm:hidden">
            {([0, 1] as Side[]).map((side) => (
              <p key={side} className={`truncate ${side === 1 ? "text-right" : ""}`}>
                {scorers(match, side, minute).join(", ")}
              </p>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
          <button type="button" onClick={toggle} aria-pressed={!running && clock < FULL_TIME} className={CONTROL}>
            {running ? <PauseIcon /> : <PlayIcon />}
            {clock >= FULL_TIME ? "Replay" : running ? "Pause" : "Play"}
          </button>
          <Segmented label="Playback speed" options={SPEEDS} value={String(speed)} onChange={(s) => setSpeed(Number(s))} />
          <label className="flex min-w-40 flex-1 items-center gap-3 px-1">
            <span className="sr-only">Match minute</span>
            <input
              type="range"
              min={0}
              max={FULL_TIME}
              step={1}
              value={minute}
              aria-valuetext={`${minuteLabel(minute)}, ${phase(minute)}`}
              onChange={(e) => setClock(Number(e.target.value))}
              className="h-8 w-full cursor-pointer accent-brand pointer-coarse:h-10"
            />
            <span className="w-12 text-right font-mono text-xs tabular-nums text-muted">{minuteLabel(minute)}</span>
          </label>
          <select aria-label="Jump to a moment" value="" onChange={(e) => e.target.value !== "" && setClock(Number(e.target.value))} className={cn(CONTROL, "max-w-[180px]")}>
            <option value="">Jump to</option>
            {MOMENTS.map((m) => (
              <option key={`${m.tick}-${m.label}`} value={m.tick}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel title="Live player ratings" subtitle="Real line-ups, simulated ratings" aside={<p className="text-xs text-muted">Click a player for the spotlight</p>}>
          <Lineup mode={mode} match={match} minute={minute} selected={selected} onSelect={setSelected} />
          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            <h4 className={LABEL}>Top rated right now</h4>
            <TopRated match={match} minute={minute} selected={selected} onSelect={setSelected} />
          </div>
          <div className="mt-auto pt-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-muted">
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
          </div>
        </Panel>

        <Panel title="Player spotlight" subtitle={`${player.group}, ${team.name}`}>
          <div className="flex items-center gap-3" aria-live="polite">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg font-mono text-sm font-semibold" style={{ background: SIDE_COLOR[player.side], color: SIDE_INK[player.side] }}>
              {player.number}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-ink">{player.name}</p>
              <p className="truncate text-xs text-muted">{minute < player.on ? `On the bench until ${minuteLabel(player.on)}` : `${pStats.minutes}' played`}</p>
            </div>
            <RatingBadge value={rating} large />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat label="Shots" value={String(pStats.shots)} sub={`${pStats.onTarget} on target`} />
            <Stat label="Goals" value={String(pStats.goals)} sub={`${pStats.assists} ${pStats.assists === 1 ? "assist" : "assists"}`} />
            <Stat label="Cards" value={cards.length ? String(cards.length) : "0"} sub={cardText} />
          </div>
          <h4 className={`mt-3 ${LABEL}`}>Simulated detail</h4>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat label="Passes" value={`${pStats.passesOk}/${pStats.passes}`} sub={`${passPct}% accurate`} />
            <Stat label="Duels won" value={`${pStats.duelsWon}/${pStats.duels}`} sub={`${pStats.tackles} tackles won`} />
            <Stat label="Touches" value={String(pStats.touches)} sub={`${pStats.keyPasses} key passes`} />
          </div>
          <h4 className={`mt-4 border-t border-line pt-4 ${LABEL}`}>Rating over time, simulated</h4>
          <div role="img" aria-label={`${player.name} simulated rating by minute`} className="h-[130px]">
            <Chart key={`${mode}-rating`} packs={PACKS} type="msline" width="100%" height="100%" dataFormat="json" dataSource={ratingData} />
          </div>
          <div className="mt-3 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2">
              <h4 className={LABEL}>Touches, simulated</h4>
              <div ref={touchRef} role="img" aria-label={`${player.name} simulated touch heatmap`} style={{ height: touchW ? pitchHeight(touchW) : 150 }}>
                {touchData && <Chart key={`${mode}-touch`} packs={PACKS} type="heatmap" width={String(touchW)} height={String(pitchHeight(touchW))} dataFormat="json" dataSource={touchData} />}
              </div>
              <p className="text-[11px] text-muted">{team.name} attack to the right.</p>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <h4 className={LABEL}>Against the average {player.group.toLowerCase()}</h4>
              <div role="img" aria-label={`${player.name} simulated radar against the positional average`} className="h-[190px]">
                <Chart key={`${mode}-radar`} packs={PACKS} type="radar" width="100%" height="100%" dataFormat="json" dataSource={radarData} />
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel
        title="Team shape"
        subtitle={`${match.teams[teamView].name}, simulated from the real line-ups`}
        aside={<Segmented label="Team" options={match.teams.map((t, i) => ({ value: String(i), label: t.name }))} value={String(teamView)} onChange={(v) => setTeamView(Number(v) as Side)} />}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-ink">Passing network</h4>
              <p className="text-xs text-muted">{net.passes} completed passes</p>
            </div>
            <div ref={netRef} role="img" aria-label={`${match.teams[teamView].name} simulated passing network`} style={{ height: netW ? pitchHeight(netW) : 220 }}>
              {netData && <Chart key={`${mode}-net`} packs={PACKS} type="dragnode" width={String(netW)} height={String(pitchHeight(netW))} dataFormat="json" dataSource={netData} events={nodeEvents} />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Verticality" value={`${Math.round(net.verticality)}%`} sub="Passes aimed forward" />
              <Stat label="Median height" value={`${Math.round(net.medianHeight)}m`} sub="Where passes start" />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-ink">Defensive actions</h4>
              <p className="text-xs text-muted">{def.actions} actions</p>
            </div>
            <div ref={defRef} role="img" aria-label={`${match.teams[teamView].name} simulated defensive action heatmap`} style={{ height: defW ? pitchHeight(defW) : 220 }}>
              {defData && <Chart key={`${mode}-def`} packs={PACKS} type="heatmap" width={String(defW)} height={String(pitchHeight(defW))} dataFormat="json" dataSource={defData} />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Compactness" value={`${Math.round(def.compactness)}%`} sub="Area the outfield covers" />
              <Stat label="Defensive line" value={`${Math.round(def.line)}m`} sub="Average defender action" />
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel title="Shot map" subtitle="Real shots, positions approximate" value={`${stats[0].onTarget} – ${stats[1].onTarget}`} unit="on target">
          <div ref={shotRef} role="img" aria-label={`Shot map at ${minuteLabel(minute)}`} style={{ height: shotW ? pitchHeight(shotW) : 240 }}>
            {shot && <Chart key={`${mode}-shots`} packs={PACKS} type="bubble" width={String(shotW)} height={String(pitchHeight(shotW))} dataFormat="json" dataSource={shot.dataSource} events={shotEvents} />}
          </div>
        </Panel>
        <Panel
          title="Top stats"
          subtitle="Head to head, official totals at full time"
          aside={
            <p className="flex gap-3 font-mono text-xs text-muted">
              {([0, 1] as Side[]).map((side) => (
                <span key={side} className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-sm" style={{ background: SIDE_COLOR[side] }} aria-hidden />
                  {match.teams[side].short}
                </span>
              ))}
            </p>
          }
        >
          <CompareList stats={stats} />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel
          title="Attack momentum"
          subtitle="From real shots and corners"
          aside={
            <p className="flex flex-col items-end gap-0.5 text-xs text-muted">
              {([0, 1] as Side[]).map((side) => (
                <span key={side} className="inline-flex items-center gap-1.5">
                  <span style={{ color: SIDE_COLOR[side] }} aria-hidden>
                    {side === 0 ? "▲" : "▼"}
                  </span>
                  {match.teams[side].name}
                  <span className="sr-only">{side === 0 ? " above the line" : " below the line"}</span>
                </span>
              ))}
            </p>
          }
        >
          <div role="img" aria-label="Attack momentum by minute, from real shots and corners" className="h-60">
            <Chart key={`${mode}-momentum`} packs={PACKS} type="column2d" width="100%" height="100%" dataFormat="json" dataSource={momentum} />
          </div>
        </Panel>
        <Panel title="Timeline" subtitle="Every key moment">
          <Timeline match={match} minute={lastEvent} onSelect={setSelected} />
        </Panel>
      </div>

      <p className="text-xs text-dim">
        Real match replay, the 2026 World Cup final, Spain 1–0 Argentina after extra time. Events:{" "}
        <a className={LINK} href={SOURCES.fifa}>
          FIFA
        </a>{" "}
        and{" "}
        <a className={LINK} href={SOURCES.espn}>
          ESPN
        </a>
        . Team totals: ESPN and{" "}
        <a className={LINK} href={SOURCES.sky}>
          Sky Sports
        </a>
        . Player detail and shot positions are simulated.
      </p>
    </div>
  );
}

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
