"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { Badge, CONTROL, LiveChart, Panel, TransportBar, useNarrow, useReducedMotion, useSimulation } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { barKey, barSource, candleRows, gaugeFeed, gaugeSource, nextLine, PHASE_WORD } from "./FollowTheSun.charts";
import { sunAt } from "./FollowTheSun.geo";
import { WorldMap } from "./FollowTheSun.map";
import { CandleChart, LABEL, lower, MapLegend, NowButton, PhaseIcon, SessionBoard, SPEEDS } from "./FollowTheSun.parts";
import {
  countdown,
  countryStates,
  createClock,
  dayLabel,
  marketsAt,
  pulseLevels,
  SCENARIO_SECONDS,
  startRun,
  step,
  TICK_MS,
  utcStamp,
  windowDay,
  windowStart,
  type MarketPhase,
  type MarketStatus,
} from "./FollowTheSun.sim";

const BAR_PACKS: Pack[] = ["charts"];
const GAUGE_PACKS: Pack[] = ["widgets"];

/** The market at the front of the trading day: the latest to open that is still in session, or else the last to close. */
function frontOfDay(ms: MarketStatus[]): string {
  const live = ms.filter((m) => m.phase === "open" || m.phase === "lunch");
  if (live.length) return live.reduce((a, b) => (b.session.parts[0][0] > a.session.parts[0][0] ? b : a)).ex.id;
  const end = (m: MarketStatus) => m.session.parts[m.session.parts.length - 1][1];
  return ms.reduce((a, b) => (end(b) > end(a) ? b : a)).ex.id;
}

function soonest(ms: MarketStatus[], kinds: string[]): MarketStatus | null {
  let best: MarketStatus | null = null;
  for (const m of ms) if (kinds.includes(m.next.kind) && (!best || m.next.at < best.next.at)) best = m;
  return best;
}

const COUNTS: { phase: MarketPhase; label: string; of: MarketPhase[] }[] = [
  { phase: "open", label: "Trading", of: ["open"] },
  { phase: "lunch", label: "Lunch break", of: ["lunch"] },
  { phase: "closed", label: "Closed", of: ["pre", "post", "closed"] },
];

const deg = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(0)}° ${v >= 0 ? pos : neg}`;

export default function FollowTheSun() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [clock, setClock] = useSimulation(() => createClock(Date.now()), step, TICK_MS);
  const [pick, setPick] = useState<string | null>(null);

  const markets = useMemo(() => marketsAt(clock.t, clock.selloff), [clock.t, clock.selloff]);
  const states = useMemo(() => countryStates(clock.t), [clock.t]);
  const pulses = useMemo(() => pulseLevels(clock), [clock]);
  const open = markets.filter((m) => m.phase === "open").length;
  const selected = pick ?? frontOfDay(markets);
  const market = markets.find((m) => m.ex.id === selected) ?? markets[0];
  const seconds = clock.speed === "1" && !clock.run;
  const running = !!clock.run;
  const day = windowDay(clock.t);
  const position = Math.round((clock.t - windowStart(day)) / 60_000);
  const nextOpen = soonest(markets, ["open"]);
  const nextClose = soonest(markets, ["close"]);
  const sun = sunAt(clock.t);
  const selloffShown = markets.some((m) => m.selloff);

  const onPick = useCallback((id: string) => setPick(id), []);

  /* charts pushed from the clock */
  const chartVersion = `${mode}-${narrow}`;
  const bar = useRef<FusionChartInstance | null>(null);
  const barDrawn = useRef({ key: "", at: 0 });
  const gauge = useRef<FusionChartInstance | null>(null);
  const gaugeDrawn = useRef(-1);

  useEffect(() => {
    bar.current = null;
    gauge.current = null;
  }, [chartVersion]);

  useEffect(() => {
    const c = bar.current;
    if (!c || c.disposed) return;
    const key = barKey(markets);
    const now = performance.now();
    if (key === barDrawn.current.key || now - barDrawn.current.at < 700) return;
    barDrawn.current = { key, at: now };
    c.setJSONData(barSource(markets, mode, narrow));
  }, [markets, mode, narrow]);

  useEffect(() => {
    const c = gauge.current;
    if (!c || c.disposed || gaugeDrawn.current === open) return;
    gaugeDrawn.current = open;
    c.feedData(gaugeFeed(open));
  }, [open]);

  const rows = useMemo(() => candleRows(market), [market]);
  const candleKey = `${market.ex.id}|${market.session.day}|${market.selloff}|${Math.floor(market.done)}`;

  const mapLabel = `World map of local business hours under the day and night band. ${open} of 12 stock exchanges are trading.`;

  return (
    <div className="grid gap-4">
      <Panel
        title="Business hours and daylight"
        subtitle="Hover a country for its local time"
        aside={selloffShown ? <Badge tone="bad">Simulated sell-off day</Badge> : undefined}
      >
        <WorldMap view={{ mode, narrow, states, markets, selected, t: clock.t, seconds, pulses }} onPick={onPick} label={mapLabel} />
        <MapLegend mode={mode} />
      </Panel>

      <TransportBar
        playing={clock.playing}
        onPlayPause={() => setClock((c) => ({ ...c, playing: !c.playing }))}
        speed={clock.speed}
        speeds={SPEEDS}
        onSpeed={(speed) => setClock((c) => ({ ...c, speed }))}
        extra={<NowButton onClick={() => setClock((c) => ({ ...c, t: Math.floor(Date.now() / 1000) * 1000, run: null, selloff: null, pulses: {} }))} />}
        position={position}
        max={1440}
        onScrub={(minute) => setClock((c) => ({ ...c, t: windowStart(windowDay(c.t)) + minute * 60_000, run: null }))}
        stamp={utcStamp(clock.t, seconds)}
        scrubLabel="Time of the trading day"
        scenario={{
          playing: running,
          progress: clock.run ? clock.run.elapsed / 60 : 0,
          duration: SCENARIO_SECONDS,
          onPlay: () => setClock(startRun),
          onStop: () => setClock((c) => ({ ...c, run: null, selloff: null })),
        }}
      />

      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0">
          <p className="text-2xl font-light tracking-tight text-ink sm:text-3xl">
            <span className="tabular-nums">{open}</span> of 12 exchanges trading
          </p>
          <p className="mt-1 text-sm text-muted">{utcStamp(clock.t, seconds)}</p>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {nextOpen && (
            <div>
              <dt className={LABEL}>Next open</dt>
              <dd className="mt-0.5 text-ink">
                {nextOpen.ex.city} <span className="font-mono text-xs tabular-nums text-muted">in {countdown(nextOpen.next.at - clock.t, seconds)}</span>
              </dd>
            </div>
          )}
          {nextClose && (
            <div>
              <dt className={LABEL}>Next close</dt>
              <dd className="mt-0.5 text-ink">
                {nextClose.ex.city} <span className="font-mono text-xs tabular-nums text-muted">in {countdown(nextClose.next.at - clock.t, seconds)}</span>
              </dd>
            </div>
          )}
          <div>
            <dt className={LABEL}>Sun overhead</dt>
            <dd className="mt-0.5 font-mono text-xs tabular-nums leading-5 text-ink">
              {deg(sun.lat, "N", "S")}, {deg(sun.lon, "E", "W")}
            </dd>
          </div>
        </dl>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title="Markets open now" value={String(open)} unit="of 12" className="lg:col-span-4">
          <LiveChart
            packs={GAUGE_PACKS}
            type="angulargauge"
            label={`Gauge of exchanges trading now: ${open} of 12`}
            className="h-[150px]"
            version={chartVersion}
            build={() => {
              gaugeDrawn.current = open;
              const src = gaugeSource(open, mode);
              return reduced ? { ...src, chart: { ...src.chart, animation: "0" } } : src;
            }}
            onReady={(c) => {
              gauge.current = c;
            }}
          />
          <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-line pt-3">
            {COUNTS.map(({ phase, label, of }) => (
              <div key={phase} className="min-w-0">
                <dt className="flex items-center gap-1.5 text-[11px] text-muted">
                  <PhaseIcon phase={phase} />
                  {label}
                </dt>
                <dd className="mt-0.5 text-lg font-light tabular-nums leading-tight text-ink">{markets.filter((m) => of.includes(m.phase)).length}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Exchanges" subtitle="Click one for its intraday chart" className="lg:col-span-8">
          <SessionBoard markets={markets} selected={selected} t={clock.t} seconds={seconds} onPick={onPick} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title="Today's index move" subtitle="Latest session against the previous close, simulated" className="lg:col-span-5">
          <LiveChart
            packs={BAR_PACKS}
            type="bar2d"
            label="Bar chart of simulated index moves, one bar per exchange"
            className="h-[340px]"
            version={chartVersion}
            build={() => {
              barDrawn.current = { key: barKey(markets), at: performance.now() };
              return barSource(markets, mode, narrow);
            }}
            onReady={(c) => {
              bar.current = c;
            }}
          />
        </Panel>

        <Panel
          title={`${market.ex.city} intraday`}
          subtitle="Simulated index, five-minute candles"
          className="lg:col-span-7"
          aside={
            pick ? (
              <button type="button" className={CONTROL} onClick={() => setPick(null)}>
                Follow the open
              </button>
            ) : (
              <Badge tone="info">Following the open</Badge>
            )
          }
        >
          <p className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <PhaseIcon phase={market.phase} />
            <span className="text-ink">{PHASE_WORD[market.phase]}</span>
            <span>{lower(nextLine(market, clock.t, seconds))}</span>
            <span className="text-dim">Session of {dayLabel(market.session.day)}</span>
          </p>
          {rows.length ? (
            <CandleChart
              market={market}
              mode={mode}
              refresh={candleKey}
              rows={rows}
              label={`Simulated five-minute candles for ${market.ex.city}, session of ${dayLabel(market.session.day)}`}
              className="h-[300px]"
            />
          ) : (
            <p className="grid h-[300px] place-items-center rounded-xl border border-dashed border-line text-sm text-muted">No session yet</p>
          )}
        </Panel>
      </div>
      <p className="text-xs text-dim">
        Exchange names and session hours are real. Every index figure is simulated for the demo and is not market data.
      </p>
    </div>
  );
}

