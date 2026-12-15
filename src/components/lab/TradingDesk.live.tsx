"use client";

import { useEffect, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { bestAsk, bestBid, DEPTH, openBook, price, stepBook, type Book } from "@/components/lab/TradingDesk.book";
import type { Market } from "@/components/lab/TradingDesk.data";
import { COLORS, LABEL, money, shares } from "@/components/lab/TradingDesk.theme";

const PACKS: Pack[] = ["charts"];
const LADDER = 6;
const TAPE_ROWS = 11;
const TICK_MS = 900;

type Palette = Record<string, string>;

function cumulative(sizes: number[]): number[] {
  let sum = 0;
  return sizes.map((s) => (sum += s));
}

export function LiveDesk({ market, mode }: { market: Market; mode: ChartMode }) {
  const [book, setBook] = useState<Book>(() => openBook(market));
  const [paused, setPaused] = useState(false);
  const c = COLORS[mode];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setBook((b) => stepBook(b)), TICK_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:col-span-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
      <Ladder book={book} c={c} paused={paused} onToggle={() => setPaused((p) => !p)} />
      <Depth book={book} mode={mode} symbol={market.symbol} />
      <Tape book={book} c={c} />
    </div>
  );
}

function Ladder({ book, c, paused, onToggle }: { book: Book; c: Palette; paused: boolean; onToggle: () => void }) {
  const asks = book.asks.slice(0, LADDER).map((size, i) => ({ price: price(book, 1 + i), size })).reverse();
  const bids = book.bids.slice(0, LADDER).map((size, i) => ({ price: price(book, -i), size }));
  const max = Math.max(...asks.map((l) => l.size), ...bids.map((l) => l.size));
  const spread = bestAsk(book) - bestBid(book);

  return (
    <section aria-label="Order book" className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className={LABEL}>Order book</p>
        <button
          type="button"
          onClick={onToggle}
          aria-label={paused ? "Resume live feed" : "Pause live feed"}
          className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted transition hover:text-ink"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${paused ? "bg-dim" : "animate-pulse"}`} style={paused ? undefined : { background: c.bull }} />
          {paused ? "Paused" : "Live"}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-dim">
        <span>Price</span>
        <span className="text-right">Size</span>
      </div>
      <ul className="mt-1 space-y-px">
        {asks.map((l) => (
          <LadderRow key={`a${l.price}`} price={l.price} size={l.size} max={max} color={c.bear} />
        ))}
      </ul>
      <div className="my-1.5 flex items-baseline justify-between rounded-lg bg-surface2 px-2 py-1.5">
        <span className="font-mono text-base tabular-nums" style={{ color: book.lastSide === "buy" ? c.bull : c.bear }}>
          {book.lastSide === "buy" ? "▲" : "▼"} {money(book.last)}
        </span>
        <span className="font-mono text-[11px] text-dim tabular-nums">Spread {money(spread)}</span>
      </div>
      <ul className="space-y-px">
        {bids.map((l) => (
          <LadderRow key={`b${l.price}`} price={l.price} size={l.size} max={max} color={c.bull} />
        ))}
      </ul>
    </section>
  );
}

function LadderRow({ price: p, size, max, color }: { price: number; size: number; max: number; color: string }) {
  return (
    <li className="relative grid h-6 grid-cols-2 items-center px-2 font-mono text-xs tabular-nums">
      <span
        className="absolute inset-y-0.5 right-0 rounded-sm transition-[width] duration-700 ease-out"
        style={{ width: `${(size / max) * 100}%`, background: color, opacity: 0.14 }}
        aria-hidden="true"
      />
      <span className="relative" style={{ color }}>
        {p.toFixed(2)}
      </span>
      <span className="relative text-right text-ink">{size.toLocaleString("en-US")}</span>
    </li>
  );
}

function Depth({ book, mode, symbol }: { book: Book; mode: ChartMode; symbol: string }) {
  const c = COLORS[mode];
  const dataSource = useMemo(() => {
    const cumBids = cumulative(book.bids);
    const cumAsks = cumulative(book.asks);
    const shown = (level: number) => (level === 4 || level === 14 ? "1" : "0");
    const bidCats = Array.from({ length: DEPTH }, (_, i) => ({ label: money(price(book, -(DEPTH - 1 - i))), showLabel: shown(DEPTH - 1 - i) }));
    const askCats = Array.from({ length: DEPTH }, (_, i) => ({ label: money(price(book, 1 + i)), showLabel: shown(i) }));
    const mid = (bestBid(book) + bestAsk(book)) / 2;
    const blank = Array.from({ length: DEPTH }, () => ({ value: "" }));
    return {
      chart: {
        ...chartSkin(mode),
        animation: "0",
        showLegend: "0",
        drawAnchors: "0",
        paletteColors: `${c.bull},${c.bear}`,
        plotFillAlpha: "22",
        showPlotBorder: "1",
        plotBorderThickness: "2",
        plotBorderAlpha: "100",
        numDivLines: "3",
        yAxisValuesStep: "1",
        chartTopMargin: "12",
        chartBottomMargin: "34",
        chartLeftMargin: "4",
        chartRightMargin: "12",
        plotToolText: "<b>$seriesName</b>{br}$label{br}$value shares",
        drawCrossLine: "0",
        labelDisplay: "none",
        showVLineLabelBorder: "0",
        vLineLabelBgAlpha: "0",
        vLineLabelColor: c.text,
      },
      categories: [{ category: [...bidCats, { vline: "true", linePosition: "0.5", label: `Mid ${money(mid)}`, labelPosition: "0", labelHAlign: "center", showLabelBackground: "0", color: c.text, alpha: "60", dashed: "1", thickness: "1" }, ...askCats] }],
      dataset: [
        { seriesname: "Bids", color: c.bull, plotBorderColor: c.bull, data: [...cumBids.slice().reverse().map((v) => ({ value: String(v) })), ...blank] },
        { seriesname: "Asks", color: c.bear, plotBorderColor: c.bear, data: [...blank, ...cumAsks.map((v) => ({ value: String(v) }))] },
      ],
    };
  }, [book, mode, c]);

  const bidDepth = book.bids.reduce((a, b) => a + b, 0);
  const askDepth = book.asks.reduce((a, b) => a + b, 0);
  const imbalance = bidDepth / (bidDepth + askDepth);

  return (
    <section aria-label="Market depth" className="rounded-2xl border border-line bg-surface p-4 md:col-span-2 md:row-start-2 xl:col-span-1 xl:row-start-auto">
      <div className="flex items-center justify-between">
        <p className={LABEL}>Market depth</p>
        <p className="font-mono text-[11px] text-dim tabular-nums">
          <span style={{ color: c.bull }}>{Math.round(imbalance * 100)}% bid</span>
          <span aria-hidden="true" className="mx-2 inline-block h-3 w-px bg-line align-middle" />
          <span style={{ color: c.bear }}>{Math.round((1 - imbalance) * 100)}% ask</span>
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: c.bear, opacity: 0.85 }} aria-hidden="true">
        <div className="h-full transition-[width] duration-700 ease-out" style={{ width: `${imbalance * 100}%`, background: c.bull }} />
      </div>
      <div role="img" aria-label={`${symbol} simulated cumulative bid and ask depth`} className="mt-3 h-[300px] md:h-[340px]">
        <FusionRender key={mode} packs={PACKS} type="msarea" width="100%" height="100%" dataFormat="json" dataSource={dataSource} />
      </div>
    </section>
  );
}

function Tape({ book, c }: { book: Book; c: Palette }) {
  const vwap = book.volume ? book.notional / book.volume : book.last;
  const rows = book.tape.slice(0, TAPE_ROWS);
  return (
    <section aria-label="Time and sales" className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className={LABEL}>Time and sales</p>
        <p className="font-mono text-[11px] text-dim tabular-nums">VWAP {money(vwap)}</p>
      </div>
      <div className="mt-3 grid grid-cols-[1fr_1fr_1fr] px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-dim">
        <span>Time</span>
        <span className="text-right">Price</span>
        <span className="text-right">Size</span>
      </div>
      <ol className="mt-1 space-y-px" aria-live="off">
        {rows.map((p, i) => {
          const block = p.size >= book.base * 1.2;
          return (
            <li
              key={p.id}
              className={`grid h-6 grid-cols-[1fr_1fr_1fr] items-center rounded-sm px-2 font-mono text-xs tabular-nums ${block ? "bg-surface2" : ""}`}
              style={{ opacity: 1 - (i / TAPE_ROWS) * 0.45 }}
            >
              <span className="text-dim">{p.time}</span>
              <span className="text-right" style={{ color: p.side === "buy" ? c.bull : c.bear }}>
                {p.price.toFixed(2)}
              </span>
              <span className={`text-right ${block ? "font-semibold text-ink" : "text-muted"}`}>{shares(p.size)}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 font-mono text-[11px] text-dim tabular-nums">
        <span>Session volume</span>
        <span className="text-ink">{shares(book.volume)}</span>
      </div>
    </section>
  );
}
