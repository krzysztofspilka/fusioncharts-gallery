"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { buildMarkets, computeStats, rows, SCHEMA, sparkPath, type Market } from "@/components/dashboards/TradingDesk.data";
import { LiveDesk } from "@/components/dashboards/TradingDesk.live";
import { COLORS, day, FONT, LABEL, money, pct } from "@/components/dashboards/TradingDesk.theme";

const MARKETS = buildMarkets();
const SUMMARY = MARKETS.map((m) => ({
  market: m,
  stats: computeStats(m.bars, null, null),
  spark: sparkPath(m.bars, 64, 22),
  rising: m.bars[m.bars.length - 1].c >= m.bars[m.bars.length - 120].c,
}));
const PACKS: Pack[] = ["timeseries"];

type Range = { start: number; end: number } | null;

function dataSource(market: Market, table: unknown, mode: ChartMode) {
  const c = COLORS[mode];
  const text = { "font-family": FONT, fill: c.text };
  const marker = (color: string) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": { fill: color, stroke: color },
    "marker-box:hover": { fill: color, stroke: c.strong },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.35 },
    "marker-line:hover": { stroke: color, opacity: 0.8 },
    text: { ...text, fill: c.strong },
    "text:hover": { ...text, fill: c.strong },
  });
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: [c.sma20, c.sma50, c.band, c.band, c.volume].join(","),
      canvasHeightProportion: "3:1",
      multiCanvasTooltip: 1,
      style: {
        background: { fill: c.surface },
        canvas: { fill: c.surface, stroke: c.grid, "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 1, style: { text: { ...text, "font-size": 12, "font-weight": "normal" } } },
    yAxis: [
      {
        plot: [
          {
            value: { open: "Open", high: "High", low: "Low", close: "Close" },
            type: "candlestick",
            style: {
              bull: { fill: c.bull, stroke: c.bull },
              bear: { fill: c.bear, stroke: c.bear },
            },
          },
          { value: "SMA 20", type: "line", style: { line: { "stroke-width": 1.5 } } },
          { value: "SMA 50", type: "line", style: { line: { "stroke-width": 1.5 } } },
          { value: "Upper band", type: "line", style: { line: { "stroke-width": 1, "stroke-dasharray": "4 3" } } },
          { value: "Lower band", type: "line", style: { line: { "stroke-width": 1, "stroke-dasharray": "4 3" } } },
        ],
        title: "Price",
        format: { prefix: "$" },
        style: { title: text, "tick-text": text },
      },
      {
        plot: [{ value: "Volume", type: "column", style: { column: { opacity: 0.7 } } }],
        title: "Volume",
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Date",
      style: { "tick-text": text },
      timemarker: market.events.map((e) => ({
        start: e.date,
        timeFormat: "%Y-%m-%d",
        label: `${e.title}{br}${e.detail}`,
        style: marker(e.kind === "earnings" ? c.earnings : c.dividend),
      })),
    },
    navigator: {
      enabled: 1,
      scrollbar: {
        style: {
          track: { fill: c.track },
          scroller: { fill: c.scroller },
          button: { fill: c.track },
          arrow: { fill: c.text },
          grip: { fill: c.text },
        },
      },
      window: {
        style: {
          handle: { fill: c.scroller },
          "handle-grip": { fill: c.text },
          mask: { fill: c.brand, opacity: 0.08, stroke: c.brand, "stroke-width": 1 },
        },
      },
    },
    crossline: { style: { line: { stroke: c.brand, opacity: 0.5 } } },
    extensions: {
      standardrangeselector: {
        enabled: 1,
        style: {
          "button-text": { ...text, "font-size": 12 },
          "button-text:hover": { fill: c.strong },
          "button-text:active": { fill: c.brand, "font-weight": 600 },
          separator: { stroke: c.grid },
        },
      },
      customrangeselector: { enabled: "0" },
    },
    tooltip: {
      outputTimeFormat: { day: "%a, %b %-d, %Y" },
      style: {
        container: { "background-color": c.tipBg, border: `1px solid ${c.tipBorder}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: c.tipText },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: c.tipHead, padding: "0 0 4px" },
      },
    },
  };
}

interface Snapshot {
  market: Market;
  mode: ChartMode;
  table: unknown;
}

const PriceChart = memo(function PriceChart({ market, mode, onRange }: { market: Market; mode: ChartMode; onRange: (r: Range) => void }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);

  useEffect(() => {
    let active = true;
    makeDataTable(rows(market.bars), SCHEMA).then((table) => active && setSnap({ market, mode, table }));
    return () => {
      active = false;
    };
  }, [market, mode]);

  const ds = useMemo(() => (snap ? dataSource(snap.market, snap.table, snap.mode) : null), [snap]);
  const events = useMemo(
    () => ({
      selectionChange: (event: { data?: unknown }) => {
        const d = event.data as { start?: number; end?: number } | undefined;
        if (d && typeof d.start === "number" && typeof d.end === "number") onRange({ start: d.start, end: d.end });
      },
    }),
    [onRange],
  );

  if (!snap || !ds) return <Pulse />;
  return (
    <FusionRender
      key={snap.mode}
      packs={PACKS}
      fallback={<Pulse />}
      type="timeseries"
      width="100%"
      height="100%"
      dataFormat="json"
      dataSource={ds}
      events={events}
    />
  );
});

function Pulse() {
  return <div className="h-full w-full animate-pulse bg-surface2/60" />;
}

export default function TradingDesk() {
  const { mode } = useTheme();
  const [symbol, setSymbol] = useState(MARKETS[0].symbol);
  const [range, setRange] = useState<Range>(null);
  const market = MARKETS.find((m) => m.symbol === symbol) ?? MARKETS[0];
  const stats = useMemo(() => computeStats(market.bars, range?.start ?? null, range?.end ?? null), [market, range]);
  const onRange = useCallback((r: Range) => setRange(r), []);
  const c = COLORS[mode];
  const up = stats.change >= 0;

  const pick = (s: string) => {
    setSymbol(s);
    setRange(null);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]">
      <section aria-label="Watchlist" className="flex flex-col rounded-2xl border border-line bg-surface lg:col-start-2 lg:row-start-2">
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <p className={LABEL}>Watchlist</p>
          <p className={LABEL}>Simulated</p>
        </div>
        <div className="relative border-t border-line lg:min-h-[260px] lg:flex-1">
          <ul className="h-[300px] overflow-y-auto overscroll-contain px-2 py-2 lg:absolute lg:inset-0 lg:h-auto">
            {SUMMARY.map(({ market: m, stats: s, spark, rising }) => {
              const active = m.symbol === symbol;
              const color = rising ? c.bull : c.bear;
              return (
                <li key={m.symbol}>
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-label={`${m.symbol} ${m.name}`}
                    onClick={() => pick(m.symbol)}
                    className={`grid w-full grid-cols-[minmax(0,1fr)_64px_72px] items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition ${
                      active ? "border-brand bg-brand/10" : "border-transparent hover:bg-surface2"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-[13px] font-semibold leading-tight text-ink">{m.symbol}</span>
                      <span className="block truncate text-[11px] leading-tight text-dim">{m.sector}</span>
                    </span>
                    <svg viewBox="0 0 64 22" className="h-[22px] w-16" aria-hidden="true">
                      <path d={spark} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
                    </svg>
                    <span className="text-right">
                      <span className="block font-mono text-[13px] leading-tight text-ink tabular-nums">{s.last.toFixed(2)}</span>
                      <span className="block font-mono text-[11px] leading-tight tabular-nums" style={{ color: s.change >= 0 ? c.bull : c.bear }}>
                        {pct(s.changePct)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-label="Price chart" className="overflow-hidden rounded-2xl border border-line bg-surface lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className={LABEL}>
              {market.symbol}, {market.name}, {market.profile}
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
              <span className="text-3xl font-light tracking-tight text-ink tabular-nums">{money(stats.last)}</span>
              <span className="font-mono text-sm tabular-nums" style={{ color: up ? c.bull : c.bear }}>
                {up ? "+" : "−"}
                {Math.abs(stats.change).toFixed(2)} ({pct(stats.changePct)})
              </span>
              <span className="font-mono text-[11px] text-dim">Close {day(market.bars[market.bars.length - 1].t)}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Key color={c.earnings} label="Earnings" />
            <Key color={c.dividend} label="Dividend" />
          </div>
        </header>
        <div role="img" aria-label={`${market.symbol} simulated daily price and volume`} className="h-[520px] sm:h-[600px]">
          <PriceChart market={market} mode={mode} onRange={onRange} />
        </div>
      </section>

      <section aria-label="Risk" className="rounded-2xl border border-line bg-surface p-4 lg:col-start-2 lg:row-start-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={LABEL}>Selected range</p>
          <p className="font-mono text-[11px] text-dim tabular-nums">{stats.days} days</p>
        </div>
        <p className="mt-1 text-sm text-muted tabular-nums">
          {day(stats.from)} – {day(stats.to)}
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-x-3">
          <Stat label="Return" value={pct(stats.periodReturn)} color={stats.periodReturn >= 0 ? c.bull : c.bear} />
          <Stat label="Vol" value={pct(stats.volatility, false)} />
          <Stat label="Drawdown" value={pct(stats.drawdown)} color={c.bear} />
        </dl>
        <div className="my-4 border-t border-line" />
        <div className="flex items-baseline justify-between gap-3">
          <p className={LABEL}>52 weeks</p>
          <p className="font-mono text-[11px] text-dim tabular-nums">{pct(stats.fromHigh)} from high</p>
        </div>
        <Track low={stats.low52} high={stats.high52} last={stats.last} />
        <div className="mt-2 flex justify-between font-mono text-xs text-muted tabular-nums">
          <span>{money(stats.low52)}</span>
          <span>{money(stats.high52)}</span>
        </div>
      </section>

      <LiveDesk key={market.symbol} market={market} mode={mode} />
    </div>
  );
}

function Key({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: color }} />
      {label}
    </span>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 text-xl font-light tracking-tight text-ink tabular-nums" style={color ? { color } : undefined}>
        {value}
      </dd>
    </div>
  );
}

function Track({ low, high, last }: { low: number; high: number; last: number }) {
  const at = Math.min(100, Math.max(0, ((last - low) / Math.max(0.01, high - low)) * 100));
  return (
    <div className="relative mt-4 h-1.5 rounded-full bg-surface2" aria-hidden="true">
      <div className="absolute inset-y-0 left-0 rounded-full bg-brand/40" style={{ width: `${at}%` }} />
      <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-brand" style={{ left: `${at}%` }} />
    </div>
  );
}
