import { memo, useCallback, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive, LiveChart, Panel, StatusBadge, TimeSeriesChart, useAlone } from "@/components/dashboards/kit";
import { EXPIRIES, INTRADAY_WINDOW, intradayFeeds, intradaySource, smileSource, weeklySource, type IntradayData } from "@/components/dashboards/TradingDesk.charts";
import { fedMoves, security, securityIndex, WEEK_SCHEMA, weekRows, weeks } from "@/components/dashboards/TradingDesk.data";
import type { Desk } from "@/components/dashboards/TradingDesk.engine";
import { Flash, Key, useDesk, useDeskRead, useHover, usePhasedTick } from "@/components/dashboards/TradingDesk.hooks";
import { bp, COLORS, day, dirClass, LABEL, move, pct, px } from "@/components/dashboards/TradingDesk.theme";

const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];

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
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" className={cn("h-5 w-full", up ? "text-[#1fae6a] dark:text-[#3dd68c]" : "text-[#e5384c] dark:text-[#ff5d6c]")} aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
});

export const Watchlist = memo(function Watchlist({ symbol, onPick }: { symbol: string; onPick: (s: string) => void }) {
  const rows = useDeskRead(
    (d) =>
      d.quotes().map((q, i) => ({
        symbol: q.symbol,
        last: q.last,
        change: q.change,
        spark: sparkPoints(d.pathP[i]),
      })),
    1000,
  );
  return (
    <Panel title="Watchlist" subtitle="Real closes, model path" className="h-full" bodyClassName="min-h-0">
      <div className="grid grid-cols-[4.2rem_minmax(0,1fr)_4.4rem_3.8rem] gap-1.5 px-2 pb-1 text-note text-muted">
        <span>Code</span>
        <span aria-hidden="true" />
        <span className="text-right">Last</span>
        <span className="text-right">Chg</span>
      </div>
      <div className="relative h-[320px] xl:h-auto xl:min-h-0 xl:flex-1">
        <ul className="h-full overflow-y-auto overscroll-contain xl:absolute xl:inset-0">
          {rows.map((r) => (
            <WatchRow key={r.symbol} {...r} on={r.symbol === symbol} onPick={onPick} />
          ))}
        </ul>
      </div>
    </Panel>
  );
});

const WatchRow = memo(function WatchRow({ symbol, last, change, spark, on, onPick }: { symbol: string; last: number; change: number; spark: string; on: boolean; onPick: (s: string) => void }) {
  const s = security(symbol);
  return (
    <li>
      <button
        type="button"
        aria-pressed={on}
        title={s.name}
        onClick={() => onPick(symbol)}
        className={cn(
          "grid h-8 w-full grid-cols-[4.2rem_minmax(0,1fr)_4.4rem_3.8rem] items-center gap-1.5 rounded-md border px-2 text-left font-mono text-note tabular-nums transition-colors",
          on ? "border-brand/60 bg-brand/10" : "border-transparent hover:bg-surface2",
        )}
      >
        <span className="truncate font-semibold text-ink">
          {s.label}
          <span className="sr-only">, {s.name},</span>
        </span>
        <Spark points={spark} up={change >= 0} />
        <Flash value={last} className="text-right text-ink">
          {last.toFixed(s.digits)}
        </Flash>
        <span className={cn("text-right", dirClass(change))}>{s.kind === "yield" ? bp(change) : pct(change / 100, true, s.kind === "fx" ? 2 : 1)}</span>
      </button>
    </li>
  );
});

/* Price chart with a live quote ---------------------------------------------------------- */

const Quote = memo(function Quote({ symbol }: { symbol: string }) {
  const s = security(symbol);
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol);
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <Flash value={q.last} className="text-2xl font-light tracking-tight text-ink tabular-nums">
        {px(s, q.last, s.digits + (s.kind === "yield" ? 1 : 0))}
      </Flash>
      <span className={cn("font-mono text-sm tabular-nums", dirClass(q.change))}>{move(s, q.change)} today</span>
    </div>
  );
});

export const ChartPanel = memo(function ChartPanel({ symbol, mode, narrow }: { symbol: string; mode: ChartMode; narrow: boolean }) {
  const s = security(symbol);
  const today = useDeskRead((d) => d.day, 1000, (d) => d.day);
  const alone = useAlone();
  const c = COLORS[mode];
  const build = useCallback(async () => {
    // On Home the chart is lower, and shows fewer weeks, so the candles stay large.
    const list = weeks(symbol, today).slice(alone ? -64 : 0);
    return weeklySource(s, list, fedMoves(today), await makeDataTable(weekRows(list), WEEK_SCHEMA), mode, narrow, alone);
  }, [s, symbol, today, mode, narrow, alone]);
  return (
    <section aria-label="Price chart" className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-[0.9375rem] font-semibold text-ink">
            <span className="font-mono">{s.label}</span> {s.name}
          </h3>
          <p className={cn(LABEL, "mt-0.5")}>Weekly candles of real daily closes, {s.source}</p>
        </div>
        <Quote symbol={symbol} />
      </header>
      <TimeSeriesChart
        label={`${s.label} in weekly candles of real daily closes since ${day(Date.parse(`${weeks(symbol, today)[0].date}T12:00:00Z`))}, with Bollinger Bands, the RSI and the MACD`}
        className="h-[420px] sm:h-[540px]"
        mountKey={`${mode}-${narrow ? "n" : "w"}`}
        dataKey={`${symbol}-${today}`}
        build={build}
        throttle={1000}
        interactive
      />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-note text-muted sm:px-5" aria-label="Chart key">
        <Key color={c.bull} label="Week up" square />
        <Key color={c.bear} label="Week down" square />
        <Key color={c.band} label="Bollinger Bands" square />
        <Key color={c.sma20} label="20-week average" />
        <li className="inline-flex items-center gap-1.5">
          <span className="font-semibold text-ink" aria-hidden="true">
            F
          </span>
          Fed rate move
        </li>
      </ul>
    </section>
  );
});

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
  const chart = useRef<FusionChartInstance | null>(null);
  const fed = useRef(0);
  const [hover, hovering] = useHover();
  const version = `${mode}-${narrow ? "n" : "w"}-${symbol}-${epoch}-${rebuild}`;

  const build = () => {
    const data = intradayOf(desk, symbol);
    fed.current = data.price.length;
    chart.current = null;
    return intradaySource(security(symbol), data, mode, narrow);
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
    for (const msg of intradayFeeds(security(symbol), data, fed.current, mode)) ch.feedData(msg);
    fed.current = data.price.length;
  }, 1000, 0);

  const s = security(symbol);
  return (
    <Panel
      title="Intraday"
      subtitle={`${s.label}, last hour, model path`}
      className="h-full"
    >
      <div {...hover}>
        <LiveChart
          packs={WIDGETS}
          type="realtimeline"
          label={`${s.label} over the last hour on a model path between real closes, with the day's average and the prior close dashed`}
          className="h-[250px] xl:h-[400px]"
          version={version}
          build={build}
          onReady={onReady}
        />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Intraday key">
        <Key color={c.today} label={s.kind === "yield" ? "Yield" : "Price"} />
        <Key color={c.vwap} label="Day average" dashed />
        <Key color={c.text} label="Prior close" dashed />
      </ul>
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
  const keyOf = (d: Desk) => `${symbol}|${d.day}|${Math.round(d.stress * 10)}`;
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
    <Panel
      title="Option volatility"
      subtitle={`${security(symbol).label}, model smile on real realized vol`}
      className="h-full"
      aside={<StatusBadge status={inverted ? "watch" : "normal"} label={inverted ? "Inverted" : "Upward"} />}
    >
      <div {...hover}>
        <LiveChart
          packs={CHARTS}
          type="msspline"
          label={`Model volatility smile for ${security(symbol).label} at one, three and six months, by strike as a share of spot, set from real realized volatility`}
          className="h-[260px]"
          version={`${mode}-${narrow ? "n" : "w"}-${symbol}`}
          build={build}
          onReady={onReady}
        />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-note text-muted" aria-label="Expiry key">
        {EXPIRIES.map((e, i) => (
          <Key key={e} color={colors[i]} label={e} />
        ))}
      </ul>
    </Panel>
  );
});
