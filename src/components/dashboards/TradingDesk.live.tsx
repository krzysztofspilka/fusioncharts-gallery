"use client";

import { memo, useCallback, useRef } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive, LiveChart, Panel } from "@/components/dashboards/kit";
import { askAt, bidAt, type Book } from "@/components/dashboards/TradingDesk.book";
import { depthSource } from "@/components/dashboards/TradingDesk.charts";
import type { Desk } from "@/components/dashboards/TradingDesk.engine";
import { useDesk, useDeskRead, useHover, usePhasedTick } from "@/components/dashboards/TradingDesk.hooks";
import { COLORS, DOWN, money, num, shares, UP } from "@/components/dashboards/TradingDesk.theme";

const PACKS: Pack[] = ["charts"];
const LADDER = 6;
const TAPE_ROWS = 12;

const bookKey = (d: Desk) => (d.book ? `${d.epoch}|${d.book.symbol}|${d.book.printId}|${d.book.bid}|${d.book.ask}` : "");
const HEAD = "grid px-2 font-mono text-[11px] uppercase tracking-[0.1em] text-dim";

export const Ladder = memo(function Ladder() {
  const book = useDeskRead((d) => d.book, 1000, bookKey);
  if (!book) return null;
  const asks = book.asks.slice(0, LADDER).map((size, i) => ({ price: askAt(book, i), size })).reverse();
  const bids = book.bids.slice(0, LADDER).map((size, i) => ({ price: bidAt(book, i), size }));
  const max = Math.max(...asks.map((l) => l.size), ...bids.map((l) => l.size));
  const spread = askAt(book, 0) - bidAt(book, 0);
  return (
    <Panel title="Order book" subtitle={`${book.symbol}, best six levels`} className="h-full">
      <div className={cn(HEAD, "grid-cols-2")}>
        <span>Price</span>
        <span className="text-right">Size</span>
      </div>
      <ul className="mt-1 space-y-px" aria-label="Offers to sell, best last">
        {asks.map((l) => (
          <LadderRow key={`a${l.price}`} price={l.price} size={l.size} max={max} side="ask" />
        ))}
      </ul>
      <div className="my-1.5 flex items-baseline justify-between rounded-lg bg-surface2 px-2 py-1.5">
        <span className={cn("font-mono text-base tabular-nums", book.lastSide === "buy" ? UP : DOWN)}>
          <span aria-hidden="true">{book.lastSide === "buy" ? "▲ " : "▼ "}</span>
          {money(book.last)}
        </span>
        <span className="font-mono text-[11px] text-dim tabular-nums">Spread {money(spread)}</span>
      </div>
      <ul className="space-y-px" aria-label="Bids to buy, best first">
        {bids.map((l) => (
          <LadderRow key={`b${l.price}`} price={l.price} size={l.size} max={max} side="bid" />
        ))}
      </ul>
    </Panel>
  );
});

const LadderRow = memo(function LadderRow({ price, size, max, side }: { price: number; size: number; max: number; side: "bid" | "ask" }) {
  return (
    <li className="relative grid h-6 grid-cols-2 items-center px-2 font-mono text-xs tabular-nums">
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0.5 right-0 w-full origin-right rounded-sm opacity-15 transition-transform duration-500 ease-out",
          side === "bid" ? "bg-[#1fae6a] [[data-theme=dark]_&]:bg-[#3dd68c]" : "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]",
        )}
        style={{ transform: `scaleX(${size / max})` }}
      />
      <span className={cn("relative", side === "bid" ? UP : DOWN)}>{price.toFixed(2)}</span>
      <span className="relative text-right text-ink">{num(size, 0)}</span>
    </li>
  );
});

export const Depth = memo(function Depth({ mode }: { mode: ChartMode }) {
  const desk = useDesk();
  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef("");
  const [hover, hovering] = useHover();
  const split = useDeskRead(
    (d) => {
      const b = d.book;
      if (!b) return { symbol: "", bid: 0.5 };
      const bid = b.bids.reduce((a, x) => a + x, 0);
      const ask = b.asks.reduce((a, x) => a + x, 0);
      return { symbol: b.symbol, bid: bid / (bid + ask) };
    },
    2000,
    bookKey,
    "",
    500,
  );
  const c = COLORS[mode];
  const DEPTH_MS = 2000;

  const build = () => {
    shown.current = bookKey(desk);
    return desk.book ? depthSource(desk.book, mode) : {};
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);
  usePhasedTick(() => {
    const ch = chart.current;
    const b: Book | null = desk.book;
    if (!alive(ch) || !b || hovering.current) return;
    const k = bookKey(desk);
    if (k === shown.current) return;
    shown.current = k;
    ch.setJSONData(depthSource(b, mode));
  }, DEPTH_MS, 500);

  return (
    <Panel
      title="Market depth"
      subtitle={`${split.symbol}, all waiting orders`}
      className="h-full"
      aside={
        <p className="font-mono text-[11px] tabular-nums">
          <span className={UP}>{Math.round(split.bid * 100)}% bid</span>
          <span aria-hidden="true" className="mx-2 inline-block h-3 w-px bg-line align-middle" />
          <span className={DOWN}>{Math.round((1 - split.bid) * 100)}% ask</span>
        </p>
      }
    >
      <div className="h-1.5 overflow-hidden rounded-full" style={{ background: c.bear, opacity: 0.85 }} aria-hidden="true">
        <div className="h-full w-full origin-left transition-transform duration-700 ease-out" style={{ transform: `scaleX(${split.bid})`, background: c.bull }} />
      </div>
      <div {...hover} className="mt-3">
        <LiveChart
          packs={PACKS}
          type="msarea"
          label={`${split.symbol} simulated cumulative bid and ask depth either side of the mid price`}
          className="h-[300px]"
          version={mode}
          build={build}
          onReady={onReady}
        />
      </div>
    </Panel>
  );
});

const TapeRow = memo(function TapeRow({ time, price, size, buy, block }: { time: string; price: number; size: number; buy: boolean; block: boolean }) {
  return (
    <li className={cn("grid h-6 grid-cols-3 items-center rounded-sm px-2 font-mono text-xs tabular-nums", block && "bg-surface2")}>
      <span className="text-dim">{time}</span>
      <span className={cn("text-right", buy ? UP : DOWN)}>{price.toFixed(2)}</span>
      <span className={cn("text-right", block ? "font-semibold text-ink" : "text-muted")}>{shares(size)}</span>
    </li>
  );
});

export const Tape = memo(function Tape({ symbol }: { symbol: string }) {
  const book = useDeskRead((d) => d.book, 1000, bookKey);
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol);
  if (!book) return null;
  const rows = book.tape.slice(0, TAPE_ROWS);
  return (
    <Panel title="Time and sales" subtitle={`${book.symbol}, every trade`} className="h-full">
      <div className={cn(HEAD, "grid-cols-3")}>
        <span>Time</span>
        <span className="text-right">Price</span>
        <span className="text-right">Size</span>
      </div>
      {/* Older trades fade by position, in CSS, so a new trade only renders its own row. */}
      <ol className="mt-1 space-y-px [&>li:nth-child(n+5)]:opacity-85 [&>li:nth-child(n+8)]:opacity-70 [&>li:nth-child(n+11)]:opacity-55" aria-label="Latest trades, newest first">
        {rows.map((p) => (
          <TapeRow key={p.id} time={p.time} price={p.price} size={p.size} buy={p.side === "buy"} block={p.size >= book.base * 1.2} />
        ))}
      </ol>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 font-mono text-[11px] text-dim tabular-nums">
        <span>Day volume</span>
        <span className="text-ink">{shares(q.volume)}</span>
      </div>
    </Panel>
  );
});
