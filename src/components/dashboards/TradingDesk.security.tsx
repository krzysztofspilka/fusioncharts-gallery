import { memo, useCallback, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive, LiveChart, Panel, StatusBadge, TimeSeriesChart } from "@/components/dashboards/kit";
import { dailySource, EXPIRIES, INTRADAY_WINDOW, intradayFeeds, intradaySource, smileSource, type IntradayData } from "@/components/dashboards/TradingDesk.charts";
import { computeStats, market, realised, rows, schema, security, securityIndex } from "@/components/dashboards/TradingDesk.data";
import type { Desk } from "@/components/dashboards/TradingDesk.engine";
import { Flash, Key, useDesk, useDeskRead, useHover, usePhasedTick } from "@/components/dashboards/TradingDesk.hooks";
import { bp, COLORS, day, dirClass, LABEL, move, pct, px } from "@/components/dashboards/TradingDesk.theme";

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
      <div className="grid grid-cols-[3.6rem_minmax(0,1fr)_4rem_3.6rem] gap-1.5 px-2 pb-1 font-mono text-[11px] uppercase tracking-[0.08em] text-dim">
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
          "grid h-8 w-full grid-cols-[3.6rem_minmax(0,1fr)_4rem_3.6rem] items-center gap-1.5 rounded-md border px-2 text-left font-mono text-xs tabular-nums transition-colors",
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

/* Daily chart with a live quote ---------------------------------------------------------- */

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

export const ChartPanel = memo(function ChartPanel({ symbol, mode, narrow, onRange }: { symbol: string; mode: ChartMode; narrow: boolean; onRange: (r: Range) => void }) {
  const s = security(symbol);
  const today = useDeskRead((d) => d.day, 1000, (d) => d.day);
  const m = market(symbol, today);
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
  const build = useCallback(async () => dailySource(s, m, await makeDataTable(rows(m.bars), schema(s)), mode, narrow), [s, m, mode, narrow]);
  return (
    <section aria-label="Daily chart" className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">
            <span className="font-mono">{s.label}</span> {s.name}
          </h3>
          <p className={cn(LABEL, "mt-0.5")}>Real daily closes, {s.source}</p>
        </div>
        <Quote symbol={symbol} />
      </header>
      <TimeSeriesChart
        label={`${s.label} real daily closes with daily changes, moving averages and Bollinger Bands, to ${day(m.bars[m.bars.length - 1].t)}`}
        className="h-[400px] sm:h-[440px]"
        mountKey={`${mode}-${narrow ? "n" : "w"}`}
        dataKey={`${symbol}-${today}`}
        build={build}
        throttle={1000}
        events={events}
        interactive
      />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-xs text-muted sm:px-5" aria-label="Chart key">
        {narrow && <Key color={c.today} label="Close" />}
        {narrow && <Key color={c.sma20} label="SMA 20" />}
        {narrow && <Key color={c.sma50} label="SMA 50" />}
        {narrow && <Key color={c.band} label="Bands" dashed />}
        <Key color={c.fed} label="Fed rate move" square />
      </ul>
    </section>
  );
});

/* Selected range and today's figures --------------------------------------------------- */

export const RangePanel = memo(function RangePanel({ symbol, range }: { symbol: string; range: Range }) {
  const today = useDeskRead((d) => d.day, 2000, (d) => d.day);
  const m = market(symbol, today);
  const s = security(symbol);
  const stats = useMemo(() => computeStats(s, m.bars, range?.start ?? null, range?.end ?? null), [s, m, range]);
  const vol = useMemo(() => realised(s, today), [s, today]);
  const q = useDeskRead((d) => d.quote(symbol), 2000, (d) => d.version, symbol, 500);
  const at = Math.min(100, Math.max(0, ((q.last - stats.low52) / Math.max(1e-6, stats.high52 - stats.low52)) * 100));
  const yieldy = s.kind === "yield";
  const amount = (v: number) => (yieldy ? bp(v) : pct(v / 100));
  const fromHigh = yieldy ? bp((q.last - stats.high52) * 100) : pct(q.last / stats.high52 - 1);
  return (
    <Panel title="Selected range" subtitle={`${stats.days} trading days`} className="h-full">
      <p className="-mt-1 text-xs text-muted tabular-nums">
        {day(stats.from)} to {day(stats.to)}
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-x-2">
        <Stat label="Change" value={amount(stats.change)} className={dirClass(stats.change)} />
        <Stat label="Vol" value={yieldy ? `${Math.round(stats.volatility)} bp` : pct(stats.volatility / 100, false)} />
        <Stat label="Drawdown" value={amount(stats.drawdown)} className={dirClass(stats.drawdown)} />
      </dl>
      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className={LABEL}>52 weeks</p>
          <p className="font-mono text-[11px] text-dim tabular-nums">{fromHigh} from high</p>
        </div>
        <div className="relative mt-3 h-1.5 rounded-full bg-surface2" aria-hidden="true">
          <div className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-brand/40 transition-transform duration-500" style={{ transform: `scaleX(${at / 100})` }} />
          <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-brand" style={{ left: `${at}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[11px] text-muted tabular-nums">
          <span>{px(s, stats.low52)}</span>
          <span>{px(s, stats.high52)}</span>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 font-mono text-xs tabular-nums">
        <Row label="Prior" value={px(s, q.prevClose)} />
        <Row label="Average" value={px(s, q.avg)} />
        <Row label="Low" value={px(s, q.low)} />
        <Row label="High" value={px(s, q.high)} />
        <Row label="Move" value={`${Math.abs(q.move).toFixed(1)}×`} />
        <Row label="1M vol" value={yieldy ? `${Math.round(vol[0] * 100)} bp` : `${vol[0].toFixed(1)}%`} />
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
      aside={
        <p className={cn("shrink-0 font-mono text-sm tabular-nums", dirClass(q.change))}>
          {px(s, q.last)} <span className="text-xs">{move(s, q.change)}</span>
        </p>
      }
    >
      <div {...hover}>
        <LiveChart
          packs={WIDGETS}
          type="realtimeline"
          label={`${s.label} over the last hour on a model path between real closes, with the day's average and the prior close dashed`}
          className="h-[250px]"
          version={version}
          build={build}
          onReady={onReady}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Intraday key">
          <Key color={c.today} label={s.kind === "yield" ? "Yield" : "Price"} />
          <Key color={c.vwap} label="Day average" dashed />
          <Key color={c.text} label="Prior close" dashed />
        </ul>
        <p className="font-mono text-[11px] text-dim tabular-nums">
          Range {q.low.toFixed(s.digits)} to {q.high.toFixed(s.digits)}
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
    <Panel title="Option volatility" subtitle={`${security(symbol).label}, model smile on real realised vol`} className="h-full">
      <div {...hover}>
        <LiveChart
          packs={CHARTS}
          type="msspline"
          label={`Model volatility smile for ${security(symbol).label} at one, three and six months, by strike as a share of spot, set from real realised volatility`}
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
