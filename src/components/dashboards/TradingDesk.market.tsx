"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive, LiveChart, Panel, Segmented, StatusBadge, useReducedMotion } from "@/components/dashboards/kit";
import { clockLabel } from "@/components/dashboards/TradingDesk.book";
import { curveSource, MAP_RANGE, mapSource, type MapTile } from "@/components/dashboards/TradingDesk.charts";
import { GROUPS, SECURITIES, SYMBOLS } from "@/components/dashboards/TradingDesk.data";
import type { Desk, NewsItem } from "@/components/dashboards/TradingDesk.engine";
import { Flash, Key, useDesk, useDeskRead, useHover, usePhasedTick } from "@/components/dashboards/TradingDesk.hooks";
import { bp, COLORS, dirClass, DOWN, LABEL, num, pct, UP } from "@/components/dashboards/TradingDesk.theme";
import { CURRENCIES, CURVE_CLOSE, CURVE_MONTH, FX_CLOSE, INDICES, TEN_YEAR, TWO_YEAR, type Region } from "@/components/dashboards/TradingDesk.world";

const TREE: Pack[] = ["treemap"];
const CHARTS: Pack[] = ["charts"];

/* Sector map ----------------------------------------------------------------------------- */

function tilesOf(d: Desk): MapTile[] {
  return d.quotes().map((q, i) => ({ symbol: q.symbol, name: SECURITIES[i].name, group: SECURITIES[i].group, cap: SECURITIES[i].cap, last: q.last, changePct: q.changePct }));
}
const mapKey = (d: Desk) => d.quotes().map((q) => Math.round(q.changePct * 500)).join(",");

/** Finds a ticker in whatever a FusionCharts event carries. */
function symbolIn(args: unknown): string | null {
  if (!args || typeof args !== "object") return null;
  for (const v of Object.values(args as Record<string, unknown>)) {
    if (typeof v !== "string") continue;
    const m = /^([A-Z]{4})\b/.exec(v);
    if (m && SYMBOLS.includes(m[1])) return m[1];
  }
  return null;
}

export const SectorMap = memo(function SectorMap({ symbol, mode, narrow, onPick }: { symbol: string; mode: ChartMode; narrow: boolean; onPick: (s: string) => void }) {
  const desk = useDesk();
  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef("");
  const [hover, hovering] = useHover();
  const view = useRef({ symbol, mode, narrow });
  const c = COLORS[mode];

  const draw = useCallback(
    (force: boolean) => {
      const ch = chart.current;
      if (!alive(ch) || hovering.current) return;
      const v = view.current;
      const k = `${mapKey(desk)}|${v.symbol}|${v.mode}|${v.narrow}`;
      if (!force && k === shown.current) return;
      shown.current = k;
      ch.setJSONData(mapSource(tilesOf(desk), GROUPS, v.symbol, v.mode, v.narrow));
    },
    [desk, hovering],
  );

  // The map stays mounted: a remounted treemap can throw from a delayed job. Theme, size and selection restyle it in place.
  useEffect(() => {
    view.current = { symbol, mode, narrow };
    draw(false);
  }, [symbol, mode, narrow, draw]);
  usePhasedTick(() => draw(false), 4000, 500);

  const build = () => {
    shown.current = `${mapKey(desk)}|${symbol}|${mode}|${narrow}`;
    return mapSource(tilesOf(desk), GROUPS, symbol, mode, narrow);
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);
  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const s = symbolIn(args);
        if (s) onPick(s);
      },
      // A click selects a security. It should not zoom the map into a sector.
      beforeDrillDown: (e) => (e as unknown as { preventDefault?: () => void }).preventDefault?.(),
    }),
    [onPick],
  );

  return (
    <Panel title="Sector map" subtitle="Bigger tiles are bigger companies" className="h-full">
      {/* The treemap keeps an empty band for its drill-down toolbar and the root title. Neither is used here, so it is cropped. */}
      <div {...hover} className="overflow-hidden">
        <LiveChart
          packs={TREE}
          type="treemap"
          label="Treemap of the desk's securities grouped by sector, sized by market value and coloured by today's move. Select a tile to open that security"
          className="-mt-[64px] h-[440px] sm:h-[400px]"
          version="map"
          build={build}
          onReady={onReady}
          events={events}
          interactive
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
        <span className="font-mono tabular-nums">{pct(-MAP_RANGE / 100, true, 0)} or lower</span>
        <span aria-hidden="true" className="h-2 w-28 rounded-sm" style={{ background: `linear-gradient(90deg, ${c.heatLow}, ${c.heatMid}, ${c.heatHigh})` }} />
        <span className="font-mono tabular-nums">{pct(MAP_RANGE / 100, true, 0)} or higher</span>
        <span className="ml-auto">Select a tile to open it</span>
      </div>
    </Panel>
  );
});

/* Market movers ----------------------------------------------------------------------------- */

type MoverView = "up" | "down" | "active";
const MOVER_VIEWS: { value: MoverView; label: string }[] = [
  { value: "up", label: "Gainers" },
  { value: "down", label: "Losers" },
  { value: "active", label: "Active" },
];

export const Movers = memo(function Movers({ onPick }: { onPick: (s: string) => void }) {
  const [view, setView] = useState<MoverView>("up");
  const quotes = useDeskRead((d) => d.quotes(), 2000, undefined, "", 500);
  const rows = useMemo(() => {
    const list = quotes.map((q, i) => ({ ...q, name: SECURITIES[i].name }));
    if (view === "up") list.sort((a, b) => b.changePct - a.changePct);
    else if (view === "down") list.sort((a, b) => a.changePct - b.changePct);
    else list.sort((a, b) => b.relVolume - a.relVolume);
    return list.slice(0, 7);
  }, [quotes, view]);
  const max = Math.max(0.001, ...rows.map((r) => (view === "active" ? r.relVolume : Math.abs(r.changePct))));
  return (
    <Panel title="Market movers" subtitle="Desk universe, today" className="h-full" aside={<Segmented label="Movers" options={MOVER_VIEWS} value={view} onChange={setView} />}>
      <ol className="space-y-1">
        {rows.map((r) => {
          const size = view === "active" ? r.relVolume : Math.abs(r.changePct);
          return (
            <li key={r.symbol}>
              <button type="button" onClick={() => onPick(r.symbol)} className="grid w-full grid-cols-[3.4rem_minmax(0,1fr)_4.4rem] items-center gap-2 rounded-md px-2 py-1.5 text-left transition hover:bg-surface2">
                <span className="font-mono text-xs font-semibold text-ink">{r.symbol}</span>
                <span className="min-w-0">
                  <span className="block truncate text-xs text-muted">{r.name}</span>
                  <span className="mt-1 block h-1 rounded-full bg-surface2" aria-hidden="true">
                    <span
                      className={cn(
                        "block h-full w-full origin-left rounded-full transition-transform duration-500",
                        view === "active" ? "bg-brand/70" : r.changePct >= 0 ? "bg-[#1fae6a] [[data-theme=dark]_&]:bg-[#3dd68c]" : "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]",
                      )}
                      style={{ transform: `scaleX(${size / max})` }}
                    />
                  </span>
                </span>
                <span className={cn("text-right font-mono text-xs tabular-nums", view === "active" ? "text-ink" : dirClass(r.changePct))}>
                  {view === "active" ? `${r.relVolume.toFixed(1)}×` : pct(r.changePct, true, 2)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-auto pt-3 text-xs text-dim">{view === "active" ? "Volume against a normal day at this hour" : "Change since yesterday's close"}</p>
    </Panel>
  );
});

/* World indices ----------------------------------------------------------------------------- */

const REGIONS: Region[] = ["Americas", "Europe", "Asia Pacific"];

export const WorldIndices = memo(function WorldIndices() {
  const levels = useDeskRead((d) => INDICES.map((_, j) => d.indexLevel(j)), 1000, undefined, "", 500);
  return (
    <Panel title="World indices" subtitle="Index futures, live" className="h-full">
      <div className="grid grid-cols-[minmax(0,1fr)_4.8rem_3.8rem] gap-2 px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-dim">
        <span>Index</span>
        <span className="text-right">Last</span>
        <span className="text-right">Chg</span>
      </div>
      {REGIONS.map((region) => (
        <div key={region} className="mt-2">
          <p className="px-2 text-[11px] font-medium text-muted">{region}</p>
          <ul className="mt-0.5">
            {INDICES.map((x, j) => (x.region === region ? <IndexRow key={x.code} name={x.name} level={Number(levels[j].toFixed(x.digits))} digits={x.digits} close={x.close} /> : null))}
          </ul>
        </div>
      ))}
    </Panel>
  );
});

const IndexRow = memo(function IndexRow({ name, level, digits, close }: { name: string; level: number; digits: number; close: number }) {
  const chg = level / close - 1;
  return (
    <li className="grid h-7 grid-cols-[minmax(0,1fr)_4.8rem_3.8rem] items-center gap-2 rounded-md px-2 text-xs odd:bg-surface2/40">
      <span className="truncate text-ink">{name}</span>
      <Flash value={level} className="text-right font-mono text-ink tabular-nums">
        {num(level, digits)}
      </Flash>
      <span className={cn("text-right font-mono tabular-nums", dirClass(chg))}>{pct(chg, true, 2)}</span>
    </li>
  );
});

/* News ---------------------------------------------------------------------------------------- */

const SENTIMENT: Record<number, { glyph: string; word: string; tone: string }> = {
  1: { glyph: "▲", word: "Positive", tone: UP },
  0: { glyph: "●", word: "Neutral", tone: "text-dim" },
  [-1]: { glyph: "▼", word: "Negative", tone: DOWN },
};

export type NewsScope = "all" | "one";

export const News = memo(function News({ symbol, scope, onScope, onPick }: { symbol: string; scope: NewsScope; onScope: (s: NewsScope) => void; onPick: (s: string) => void }) {
  const desk = useDesk();
  const [mountedAt] = useState(() => desk.news[0]?.id ?? 0);
  const feed = useDeskRead((d) => ({ items: d.news.slice(0, 30), clock: d.clock }), 1000, (d) => `${d.epoch}|${d.newsVersion}`);
  const news = feed.items;
  const shown = scope === "all" ? news : news.filter((n) => n.tags.includes(symbol));
  return (
    <Panel
      title="News"
      subtitle="Headlines tagged by ticker"
      className="h-full"
      aside={
        <Segmented
          label="News scope"
          options={[
            { value: "all", label: "All" },
            { value: "one", label: symbol },
          ]}
          value={scope}
          onChange={onScope}
        />
      }
    >
      <ol className="h-[360px] space-y-1 overflow-y-auto overscroll-contain pr-1" aria-label="Headlines, newest first">
        {shown.length === 0 && <li className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">No headlines for {symbol} today</li>}
        {shown.map((n) => (
          <NewsRow key={n.id} item={n} fresh={n.id > mountedAt && feed.clock - n.t <= 30} onPick={onPick} />
        ))}
      </ol>
    </Panel>
  );
});

const NewsRow = memo(function NewsRow({ item, fresh, onPick }: { item: NewsItem; fresh: boolean; onPick: (s: string) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const reduced = useReducedMotion();
  const [isFresh] = useState(fresh);
  useEffect(() => {
    if (isFresh && !reduced) ref.current?.animate([{ backgroundColor: "rgba(138,108,255,0.22)" }, { backgroundColor: "rgba(138,108,255,0)" }], { duration: 1500, easing: "ease-out" });
  }, [isFresh, reduced]);
  const s = SENTIMENT[item.sentiment];
  return (
    <li ref={ref} className={cn("rounded-lg border-l-2 px-2.5 py-2", item.breaking ? "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]" : "border-transparent")}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-dim">
        <span className="tabular-nums">{clockLabel(item.t).slice(0, 5)}</span>
        <span>{item.source}</span>
        {item.breaking && <span className="font-sans font-semibold uppercase tracking-[0.08em] text-[#bb1f35] [[data-theme=dark]_&]:text-[#ff5d6c]">Breaking</span>}
        <span className={cn("ml-auto inline-flex items-center gap-1 font-sans", s.tone)}>
          <span aria-hidden="true" className="text-[9px]">
            {s.glyph}
          </span>
          {s.word}
        </span>
      </div>
      <p className="mt-0.5 text-sm leading-5 text-ink">{item.text}</p>
      <div className="mt-1 flex flex-wrap gap-1">
        {item.tags.map((t) =>
          SYMBOLS.includes(t) ? (
            <button key={t} type="button" onClick={() => onPick(t)} className="rounded border border-line px-1.5 font-mono text-[11px] text-ink transition hover:border-brand">
              {t}
            </button>
          ) : (
            <span key={t} className="rounded bg-surface2 px-1.5 font-mono text-[11px] text-muted">
              {t}
            </span>
          ),
        )}
      </div>
    </li>
  );
});

/* Economic calendar ----------------------------------------------------------------------------- */

export const Calendar = memo(function Calendar() {
  const rows = useDeskRead((d) => d.calendar(), 1000, (d) => `${d.epoch}|${d.decision}|${Math.floor(d.clock / 60)}`, "", 500);
  return (
    <Panel title="Economic calendar" subtitle="Today, local time" className="h-full">
      <div className="grid grid-cols-[2.4rem_minmax(0,1fr)_4rem_3.2rem] gap-1.5 px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-dim">
        <span>Time</span>
        <span>Event</span>
        <span className="text-right">Actual</span>
        <span className="text-right">Fcst</span>
      </div>
      <ol className="mt-1 space-y-px">
        {rows.map((r) => (
          <li
            key={r.id}
            className={cn(
              "grid min-h-8 grid-cols-[2.4rem_minmax(0,1fr)_4rem_3.2rem] items-center gap-1.5 rounded-md px-2 py-1 text-xs",
              r.state === "next" && "bg-brand/10",
              r.state === "surprise" && "bg-[#e5384c]/10 [[data-theme=dark]_&]:bg-[#ff5d6c]/12",
            )}
          >
            <span className={cn("font-mono tabular-nums", r.state === "done" ? "text-dim" : "text-ink")}>{r.time}</span>
            <span className="min-w-0">
              <span className={cn("block leading-4", r.state === "done" ? "text-muted" : "text-ink")}>
                <span className="mr-1.5 font-mono text-[11px] text-dim">{r.region}</span>
                {r.name}
              </span>
              <span className="mt-0.5 flex items-center gap-1.5">
                <span className="inline-flex gap-0.5" aria-label={`Impact ${["low", "medium", "high"][r.impact - 1]}`} role="img">
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={cn("h-1.5 w-2.5 rounded-sm", n <= r.impact ? "bg-[#e08e0b] [[data-theme=dark]_&]:bg-[#f5a623]" : "bg-surface2")} />
                  ))}
                </span>
                {r.state === "surprise" && <StatusBadge status="critical" label="Surprise" className="py-0" />}
              </span>
            </span>
            <span className={cn("text-right font-mono tabular-nums", r.state === "next" || r.state === "later" ? "text-dim" : "text-ink", r.state === "surprise" && "font-semibold")}>{r.actual || "–"}</span>
            <span className="text-right font-mono text-dim tabular-nums">{r.forecast || "–"}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
});

/* Yield curve ------------------------------------------------------------------------------- */

export const YieldCurve = memo(function YieldCurve({ mode, narrow }: { mode: ChartMode; narrow: boolean }) {
  const desk = useDesk();
  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef("");
  const [hover, hovering] = useHover();
  const key = (d: Desk) =>
    d
      .curve()
      .map((v) => Math.round(v * 100))
      .join(",");
  const now = useDeskRead((d) => d.curve(), 2000, key, "", 500);
  const c = COLORS[mode];

  const build = () => {
    shown.current = key(desk);
    return curveSource(desk.curve(), CURVE_MONTH, mode, narrow);
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);
  usePhasedTick(() => {
    const ch = chart.current;
    if (!alive(ch) || hovering.current) return;
    const k = key(desk);
    if (k === shown.current) return;
    shown.current = k;
    ch.setJSONData(curveSource(desk.curve(), CURVE_MONTH, mode, narrow));
  }, 2000, 500);

  const y2 = now[TWO_YEAR];
  const y10 = now[TEN_YEAR];
  const spread = (y10 - y2) * 100;
  return (
    <Panel title="Yield curve" subtitle="Today against a month ago" className="h-full">
      <div {...hover}>
        <LiveChart
          packs={CHARTS}
          type="mscombidy2d"
          label="Government yield curve from three months to thirty years, today against one month ago, with the change in basis points as columns"
          className="h-[230px]"
          version={`${mode}-${narrow ? "n" : "w"}`}
          build={build}
          onReady={onReady}
        />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Curve key">
        <Key color={c.today} label="Today" />
        <Key color={c.month} label="A month ago" dashed />
        <Key color={c.change} label="Change, bp" square />
      </ul>
      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
        <Yield label="2-year" value={`${y2.toFixed(2)}%`} change={(y2 - CURVE_CLOSE[TWO_YEAR]) * 100} />
        <Yield label="10-year" value={`${y10.toFixed(2)}%`} change={(y10 - CURVE_CLOSE[TEN_YEAR]) * 100} />
        <Yield label="2s10s" value={bp(spread).replace("+", "")} change={spread - (CURVE_CLOSE[TEN_YEAR] - CURVE_CLOSE[TWO_YEAR]) * 100} />
      </dl>
    </Panel>
  );
});

function Yield({ label, value, change }: { label: string; value: string; change: number }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-0.5 font-mono text-sm text-ink tabular-nums">{value}</dd>
      <dd className={cn("font-mono text-[11px] tabular-nums", Math.round(change) === 0 ? "text-dim" : "text-muted")}>{bp(change)} today</dd>
    </div>
  );
}

/* Currency matrix ---------------------------------------------------------------------------- */

function rateText(v: number): string {
  return v >= 50 ? v.toFixed(2) : v >= 5 ? v.toFixed(3) : v.toFixed(4);
}

export const FxMatrix = memo(function FxMatrix({ mode }: { mode: ChartMode }) {
  const usd = useDeskRead((d) => d.fxRates(), 2000, undefined, "", 500);
  const c = COLORS[mode];
  const open = CURRENCIES.map((k) => FX_CLOSE[k]);
  // Quote each pair the way the market does: the euro, pound and Australian dollar against the dollar, the dollar against the yen and franc.
  let biggest = { label: "", chg: 0 };
  for (let r = 1; r < CURRENCIES.length; r += 1) {
    const k = CURRENCIES[r];
    const base = k === "JPY" || k === "CHF";
    const chg = base ? open[r] / usd[r] - 1 : usd[r] / open[r] - 1;
    if (Math.abs(chg) > Math.abs(biggest.chg)) biggest = { label: base ? `USD/${k}` : `${k}/USD`, chg };
  }
  return (
    <Panel title="Currency matrix" subtitle="One unit of the row, in the column" className="h-full">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-separate border-spacing-0.5 font-mono text-[11px] tabular-nums tracking-tight lg:text-[10.5px] xl:text-[11px]">
          <thead>
            <tr>
              <th scope="col" className="w-9">
                <span className="sr-only">Base</span>
              </th>
              {CURRENCIES.map((k) => (
                <th key={k} scope="col" className="pb-1 text-right font-normal text-dim">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CURRENCIES.map((row, r) => (
              <tr key={row}>
                <th scope="row" className="pr-1 text-left font-semibold text-ink">
                  {row}
                </th>
                {CURRENCIES.map((col, k) => {
                  if (r === k)
                    return (
                      <td key={col} className="rounded-sm bg-surface2/50 py-1.5 text-right text-dim">
                        <span className="sr-only">Same currency</span>
                      </td>
                    );
                  const rate = usd[r] / usd[k];
                  const chg = rate / (open[r] / open[k]) - 1;
                  const a = Math.min(1, Math.abs(chg) / 0.012);
                  return (
                    <td
                      key={col}
                      title={`${row}/${col} ${pct(chg, true, 2)} today`}
                      className="rounded-sm px-0.5 py-1.5 text-right text-ink"
                      style={{ background: `color-mix(in srgb, ${chg >= 0 ? c.bull : c.bear} ${Math.round(a * 38)}%, transparent)` }}
                    >
                      {rateText(rate)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-auto pt-3 text-xs text-muted">
        Tint shows how the row currency moved today. Biggest move <span className="font-mono text-ink">{biggest.label}</span>{" "}
        <span className={cn("font-mono", dirClass(biggest.chg))}>{pct(biggest.chg, true, 2)}</span>
      </p>
    </Panel>
  );
});

