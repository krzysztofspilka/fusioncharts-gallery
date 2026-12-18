"use client";

import { memo, useCallback, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive, LiveChart, Panel, StatusBadge, TimeSeriesChart } from "@/components/dashboards/kit";
import { dailySource, EXPIRIES, INTRADAY_WINDOW, intradayFeeds, intradaySource, smileSource, type IntradayData } from "@/components/dashboards/TradingDesk.charts";
import { computeStats, market, rows, SCHEMA, SECURITIES, securityIndex } from "@/components/dashboards/TradingDesk.data";
import type { Desk } from "@/components/dashboards/TradingDesk.engine";
import { Flash, Key, useDesk, useDeskRead, useHover, usePhasedTick } from "@/components/dashboards/TradingDesk.hooks";
import { COLORS, day, dirClass, LABEL, money, pct, shares, signed } from "@/components/dashboards/TradingDesk.theme";

const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];

export type Range = { start: number; end: number } | null;

/* Watchlist ----------------------------------------------------------------------------- */

/** Today's path as SVG points. It only changes when a new sample lands, so most ticks leave it alone. */
function sparkPoints(path: number[], points = 40): string {
  const n = Math.min(points, path.length);
  if (n < 2) return "";
  const step = (path.length - 1) / (n - 1);
  const values = Array.from({ length: n }, (_, i) => path[Math.round(i * step)]);
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const span = hi - lo || 1;
  return values.map((v, i) => `${((i / (n - 1)) * 100).toFixed(1)},${(19 - ((v - lo) / span) * 18).toFixed(1)}`).join(" ");
}

/** A tiny trend line, plain SVG. */
const Spark = memo(function Spark({ points, up }: { points: string; up: boolean }) {
  if (!points) return <span />;
  return (
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" className={cn("h-5 w-full", up ? "text-[#1fae6a] [[data-theme=dark]_&]:text-[#3dd68c]" : "text-[#e5384c] [[data-theme=dark]_&]:text-[#ff5d6c]")} aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
});

export const Watchlist = memo(function Watchlist({ symbol, onPick }: { symbol: string; onPick: (s: string) => void }) {
  const rows = useDeskRead(
    (d) =>
      d.quotes().map((q, i) => ({
        symbol: q.symbol,
        name: SECURITIES[i].name,
        last: q.last,
        changePct: q.changePct,
        spark: sparkPoints(d.pathP[i]),
      })),
    1000,
  );
  return (
    <Panel title="Watchlist" subtitle="Today" className="h-full" bodyClassName="min-h-0">
      <div className="grid grid-cols-[2.9rem_minmax(0,1fr)_3.6rem_3.1rem] gap-1.5 px-2 pb-1 font-mono text-[11px] uppercase tracking-[0.08em] text-dim">
        <span>Ticker</span>
        <span aria-hidden="true" />
        <span className="text-right">Last</span>
        <span className="text-right">Chg</span>
      </div>
      <div className="relative h-[320px] lg:h-auto lg:min-h-0 lg:flex-1">
        <ul className="h-full overflow-y-auto overscroll-contain lg:absolute lg:inset-0">
          {rows.map((r) => (
            <WatchRow key={r.symbol} {...r} on={r.symbol === symbol} onPick={onPick} />
          ))}
        </ul>
      </div>
    </Panel>
  );
});

const WatchRow = memo(function WatchRow({ symbol, name, last, changePct, spark, on, onPick }: { symbol: string; name: string; last: number; changePct: number; spark: string; on: boolean; onPick: (s: string) => void }) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${symbol}, ${name}, ${money(last)}, ${pct(changePct, true, 2)}`}
        onClick={() => onPick(symbol)}
        className={cn(
          "grid h-8 w-full grid-cols-[2.9rem_minmax(0,1fr)_3.6rem_3.1rem] items-center gap-1.5 rounded-md border px-2 text-left font-mono text-xs tabular-nums transition-colors",
          on ? "border-brand/60 bg-brand/10" : "border-transparent hover:bg-surface2",
        )}
      >
        <span className="font-semibold text-ink">{symbol}</span>
        <Spark points={spark} up={changePct >= 0} />
        <Flash value={last} className="text-right text-ink">
          {last.toFixed(2)}
        </Flash>
        <span className={cn("text-right", dirClass(changePct))}>{pct(changePct)}</span>
      </button>
    </li>
  );
});

/* Daily chart with a live quote ---------------------------------------------------------- */

const Quote = memo(function Quote({ symbol }: { symbol: string }) {
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol);
  const spread = q.ask - q.bid;
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <Flash value={q.last} className="text-3xl font-light tracking-tight text-ink tabular-nums">
        {money(q.last)}
      </Flash>
      <span className={cn("font-mono text-sm tabular-nums", dirClass(q.change))}>
        {signed(q.change)} ({pct(q.changePct, true, 2)})
      </span>
      <span className="font-mono text-xs text-muted tabular-nums">
        Bid {q.bid.toFixed(2)} <span className="text-dim">/</span> Ask {q.ask.toFixed(2)}
        <span className="ml-2 text-dim">Spread {spread.toFixed(2)}</span>
      </span>
    </div>
  );
});

export const ChartPanel = memo(function ChartPanel({ symbol, mode, narrow, onRange }: { symbol: string; mode: ChartMode; narrow: boolean; onRange: (r: Range) => void }) {
  const s = SECURITIES[Math.max(0, securityIndex(symbol))];
  const m = market(symbol);
  const c = COLORS[mode];
  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      selectionChange: (event) => {
        const d = event.data as { start?: number; end?: number } | undefined;
        if (d && typeof d.start === "number" && typeof d.end === "number") onRange({ start: d.start, end: d.end });
      },
    }),
    [onRange],
  );
  const build = useCallback(async () => dailySource(m, await makeDataTable(rows(m.bars), SCHEMA), mode, narrow), [m, mode, narrow]);
  return (
    <section aria-label="Daily chart" className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">
            <span className="font-mono">{s.symbol}</span> {s.name}
          </h3>
          <p className={cn(LABEL, "mt-0.5")}>
            {s.sector}, {s.profile.toLowerCase()}
          </p>
          <div className="mt-2">
            <Quote symbol={symbol} />
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
          {narrow && <Key color={c.sma20} label="SMA 20" />}
          {narrow && <Key color={c.sma50} label="SMA 50" />}
          {narrow && <Key color={c.band} label="Bands" dashed />}
          <Key color={c.earnings} label="Earnings" square />
          <Key color={c.dividend} label="Dividend" square />
        </ul>
      </header>
      <TimeSeriesChart
        label={`${symbol} simulated daily candles with volume, moving averages and Bollinger Bands, to ${day(m.bars[m.bars.length - 1].t)}`}
        className="h-[420px] sm:h-[500px]"
        mountKey={`${mode}-${narrow ? "n" : "w"}`}
        dataKey={symbol}
        build={build}
        throttle={1000}
        events={events}
        interactive
      />
    </section>
  );
});

/* Selected range and today's figures --------------------------------------------------- */

export const RangePanel = memo(function RangePanel({ symbol, range }: { symbol: string; range: Range }) {
  const m = market(symbol);
  const s = SECURITIES[Math.max(0, securityIndex(symbol))];
  const stats = useMemo(() => computeStats(m.bars, range?.start ?? null, range?.end ?? null), [m, range]);
  const q = useDeskRead((d) => d.quote(symbol), 2000, (d) => d.version, symbol, 500);
  const at = Math.min(100, Math.max(0, ((q.last - stats.low52) / Math.max(0.01, stats.high52 - stats.low52)) * 100));
  return (
    <Panel title="Selected range" subtitle={`${stats.days} trading days`} className="h-full">
      <p className="-mt-1 text-xs text-muted tabular-nums">
        {day(stats.from)} to {day(stats.to)}
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-x-2">
        <Stat label="Return" value={pct(stats.periodReturn)} className={dirClass(stats.periodReturn)} />
        <Stat label="Vol" value={pct(stats.volatility, false)} />
        <Stat label="Drawdown" value={pct(stats.drawdown)} className={dirClass(stats.drawdown)} />
      </dl>
      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className={LABEL}>52 weeks</p>
          <p className="font-mono text-[11px] text-dim tabular-nums">{pct(q.last / stats.high52 - 1)} from high</p>
        </div>
        <div className="relative mt-3 h-1.5 rounded-full bg-surface2" aria-hidden="true">
          <div className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-brand/40 transition-transform duration-500" style={{ transform: `scaleX(${at / 100})` }} />
          <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-brand" style={{ left: `${at}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[11px] text-muted tabular-nums">
          <span>{money(stats.low52)}</span>
          <span>{money(stats.high52)}</span>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 font-mono text-xs tabular-nums">
        <Row label="Open" value={money(q.open)} />
        <Row label="VWAP" value={money(q.vwap)} />
        <Row label="Low" value={money(q.low)} />
        <Row label="High" value={money(q.high)} />
        <Row label="Volume" value={shares(q.volume)} />
        <Row label="Vs usual" value={`${q.relVolume.toFixed(1)}×`} />
        <Row label="Beta" value={s.beta.toFixed(2)} />
        <Row label="Value" value={`$${s.cap}B`} />
      </dl>
    </Panel>
  );
});

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className={cn("mt-1 truncate text-lg font-light tracking-tight text-ink tabular-nums", className)}>{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-dim">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </div>
  );
}

/* Intraday --------------------------------------------------------------------------------- */

function intradayOf(d: Desk, symbol: string): IntradayData {
  const i = Math.max(0, securityIndex(symbol));
  return { price: d.pathP[i], vwap: d.pathV[i], prevClose: d.quote(symbol).prevClose, markers: d.markers };
}

export const IntradayPanel = memo(function IntradayPanel({ symbol, mode, narrow }: { symbol: string; mode: ChartMode; narrow: boolean }) {
  const desk = useDesk();
  const c = COLORS[mode];
  const [rebuild, setRebuild] = useState(0);
  const epoch = useDeskRead((d) => d.epoch, 1000, (d) => d.epoch);
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol);
  const chart = useRef<FusionChartInstance | null>(null);
  const fed = useRef(0);
  const [hover, hovering] = useHover();
  const version = `${mode}-${narrow ? "n" : "w"}-${symbol}-${epoch}-${rebuild}`;

  const build = () => {
    const data = intradayOf(desk, symbol);
    fed.current = data.price.length;
    chart.current = null;
    return intradaySource(data, mode, narrow);
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);

  usePhasedTick(() => {
    const ch = chart.current;
    if (!alive(ch) || hovering.current) return;
    const data = intradayOf(desk, symbol);
    if (data.price.length - fed.current > INTRADAY_WINDOW / 4 || data.price.length < fed.current) {
      setRebuild((n) => n + 1);
      return;
    }
    for (const msg of intradayFeeds(data, fed.current, mode)) ch.feedData(msg);
    fed.current = data.price.length;
  }, 1000, 0);

  const s = SECURITIES[Math.max(0, securityIndex(symbol))];
  return (
    <Panel
      title="Intraday"
      subtitle={`${s.symbol}, last hour`}
      className="h-full"
      aside={
        <p className={cn("shrink-0 font-mono text-sm tabular-nums", dirClass(q.change))}>
          {money(q.last)} <span className="text-xs">{pct(q.changePct, true, 2)}</span>
        </p>
      }
    >
      <div {...hover}>
        <LiveChart
          packs={WIDGETS}
          type="realtimeline"
          label={`${symbol} live price and volume-weighted average price over the last hour, with yesterday's close dashed`}
          className="h-[250px]"
          version={version}
          build={build}
          onReady={onReady}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Intraday key">
          <Key color={c.today} label="Price" />
          <Key color={c.vwap} label="VWAP" dashed />
          <Key color={c.text} label="Prior close" dashed />
        </ul>
        <p className="font-mono text-[11px] text-dim tabular-nums">
          Range {q.low.toFixed(2)} to {q.high.toFixed(2)}
        </p>
      </div>
    </Panel>
  );
});

/* Option volatility ----------------------------------------------------------------------- */

export const VolPanel = memo(function VolPanel({ symbol, mode, narrow }: { symbol: string; mode: ChartMode; narrow: boolean }) {
  const desk = useDesk();
  const c = COLORS[mode];
  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef("");
  const [hover, hovering] = useHover();
  const keyOf = (d: Desk) => `${symbol}|${Math.round(d.vix * 4)}`;
  const term = useDeskRead((d) => d.atmTerm(Math.max(0, securityIndex(symbol))), 4000, keyOf, symbol, 500);
  const inverted = term[0] > term[2];

  const build = () => {
    shown.current = keyOf(desk);
    return smileSource(desk.smile(symbol), mode, narrow);
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);
  const push = () => {
    const ch = chart.current;
    if (!alive(ch) || hovering.current) return;
    const k = keyOf(desk);
    if (k === shown.current) return;
    shown.current = k;
    ch.setJSONData(smileSource(desk.smile(symbol), mode, narrow));
  };
  usePhasedTick(push, 4000, 500);

  const colors = [c.e1, c.e2, c.e3];
  return (
    <Panel title="Option volatility" subtitle={`${symbol}, implied, by strike`} className="h-full">
      <div {...hover}>
        <LiveChart
          packs={CHARTS}
          type="msspline"
          label={`Implied volatility smile for ${symbol} options at one, three and six months, by strike as a share of the spot price`}
          className="h-[220px]"
          version={`${mode}-${narrow ? "n" : "w"}-${symbol}`}
          build={build}
          onReady={onReady}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-label="Expiry key">
          {EXPIRIES.map((e, i) => (
            <Key key={e} color={colors[i]} label={e} />
          ))}
        </ul>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
        <dl className="grid flex-1 grid-cols-3 gap-2">
          {["1M", "3M", "6M"].map((label, i) => (
            <div key={label}>
              <dt className={LABEL}>{label} ATM</dt>
              <dd className="mt-0.5 font-mono text-sm text-ink tabular-nums">{term[i].toFixed(1)}%</dd>
            </div>
          ))}
        </dl>
        <StatusBadge status={inverted ? "watch" : "normal"} label={inverted ? "Inverted" : "Upward"} />
      </div>
    </Panel>
  );
});
