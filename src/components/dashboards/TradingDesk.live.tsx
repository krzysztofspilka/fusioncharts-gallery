import { memo } from "react";
import { cn } from "@/lib/cn";
import { Panel } from "@/components/dashboards/kit";
import { askAt, bidAt } from "@/components/dashboards/TradingDesk.book";
import { security } from "@/components/dashboards/TradingDesk.data";
import type { Desk } from "@/components/dashboards/TradingDesk.engine";
import { useDeskRead } from "@/components/dashboards/TradingDesk.hooks";
import { DOWN, px, units, UP } from "@/components/dashboards/TradingDesk.theme";

const LADDER = 6;

const bookKey = (d: Desk) => (d.book ? `${d.epoch}|${d.book.symbol}|${d.book.printId}|${d.book.bid}|${d.book.ask}` : "");
const HEAD = "grid px-2 text-[13px] text-muted";

export const Ladder = memo(function Ladder() {
  const book = useDeskRead((d) => d.book, 1000, bookKey);
  if (!book) return null;
  const asks = book.asks.slice(0, LADDER).map((size, i) => ({ price: askAt(book, i), size })).reverse();
  const bids = book.bids.slice(0, LADDER).map((size, i) => ({ price: bidAt(book, i), size }));
  const max = Math.max(...asks.map((l) => l.size), ...bids.map((l) => l.size));
  const s = security(book.symbol);
  const spread = Math.round((askAt(book, 0) - bidAt(book, 0)) / book.tick);
  return (
    <Panel title="Order book" subtitle={`${s.label}, best six levels`} simulated className="h-full">
      <div className={cn(HEAD, "grid-cols-2")}>
        <span>Price</span>
        <span className="text-right">Size</span>
      </div>
      <ul className="mt-1 space-y-px" aria-label="Offers to sell, best last">
        {asks.map((l) => (
          <LadderRow key={`a${l.price}`} price={l.price} digits={book.digits} size={l.size} max={max} side="ask" />
        ))}
      </ul>
      <div className="my-1.5 flex items-baseline justify-between rounded-lg bg-surface2 px-2 py-1.5">
        <span className={cn("font-mono text-base tabular-nums", book.lastSide === "buy" ? UP : DOWN)}>
          <span aria-hidden="true">{book.lastSide === "buy" ? "▲ " : "▼ "}</span>
          {px(s, book.last)}
        </span>
        <span className="text-[13px] text-muted tabular-nums">
          Spread {spread} {spread === 1 ? "tick" : "ticks"}
        </span>
      </div>
      <ul className="space-y-px" aria-label="Bids to buy, best first">
        {bids.map((l) => (
          <LadderRow key={`b${l.price}`} price={l.price} digits={book.digits} size={l.size} max={max} side="bid" />
        ))}
      </ul>
    </Panel>
  );
});

const LadderRow = memo(function LadderRow({ price, digits, size, max, side }: { price: number; digits: number; size: number; max: number; side: "bid" | "ask" }) {
  return (
    <li className="relative grid h-7 grid-cols-2 items-center px-2 font-mono text-[13px] tabular-nums">
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0.5 right-0 w-full origin-right rounded-sm opacity-15 transition-transform duration-500 ease-out",
          side === "bid" ? "bg-[#1fae6a] dark:bg-[#3dd68c]" : "bg-[#e5384c] dark:bg-[#ff5d6c]",
        )}
        style={{ transform: `scaleX(${size / max})` }}
      />
      <span className={cn("relative", side === "bid" ? UP : DOWN)}>{price.toFixed(digits)}</span>
      <span className="relative text-right text-ink">{units(size)}</span>
    </li>
  );
});
