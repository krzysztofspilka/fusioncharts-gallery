import { rng } from "@/lib/data";
import { gaussian, type Market } from "@/components/dashboards/TradingDesk.data";

interface Print {
  id: number;
  time: string;
  price: number;
  size: number;
  side: "buy" | "sell";
}

export interface Book {
  seed: number;
  tick: number;
  clock: number;
  cents: number;
  bid: number;
  bids: number[];
  asks: number[];
  base: number;
  last: number;
  lastSide: "buy" | "sell";
  tape: Print[];
  volume: number;
  notional: number;
  printId: number;
}

export const DEPTH = 20;
const TAPE = 40;
const OPEN_CLOCK = 10 * 3600 + 30 * 60;

function tickCents(price: number): number {
  if (price < 25) return 1;
  if (price < 60) return 2;
  if (price < 150) return 5;
  return 10;
}

function clockLabel(seconds: number): string {
  const h = Math.floor(seconds / 3600) % 24;
  const m = Math.floor(seconds / 60) % 60;
  const s = seconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function levelSize(base: number, i: number, z: () => number): number {
  return Math.max(100, Math.round((base * (0.55 + 0.09 * i) * Math.exp(z() * 0.35)) / 100) * 100);
}

export const price = (book: Book, ticks: number) => ((book.bid + ticks) * book.cents) / 100;
export const bestAsk = (book: Book) => price(book, 1);
export const bestBid = (book: Book) => price(book, 0);

export function stepBook(prev: Book): Book {
  const rand = rng(prev.seed * 131 + prev.tick * 7919);
  const z = gaussian(rand);
  const bids = prev.bids.slice();
  const asks = prev.asks.slice();
  let bid = prev.bid;
  let clock = prev.clock;
  let last = prev.last;
  let lastSide = prev.lastSide;
  let volume = prev.volume;
  let notional = prev.notional;
  let printId = prev.printId;
  const prints: Print[] = [];
  const count = 1 + Math.floor(rand() * 3);

  for (let k = 0; k < count; k += 1) {
    clock += 1 + Math.floor(rand() * 3);
    const lean = lastSide === "buy" ? 0.06 : -0.06;
    const side: "buy" | "sell" = rand() < 0.5 + lean ? "buy" : "sell";
    const size = Math.max(10, Math.round((prev.base * 0.45 * Math.exp(z() * 0.8)) / 10) * 10);
    const at = side === "buy" ? ((bid + 1) * prev.cents) / 100 : (bid * prev.cents) / 100;
    if (side === "buy") {
      asks[0] -= size;
      if (asks[0] <= 0) {
        asks.shift();
        asks.push(levelSize(prev.base, DEPTH - 1, z));
        bids.unshift(levelSize(prev.base, 0, z) * 0.5);
        bids.pop();
        bid += 1;
      }
    } else {
      bids[0] -= size;
      if (bids[0] <= 0) {
        bids.shift();
        bids.push(levelSize(prev.base, DEPTH - 1, z));
        asks.unshift(levelSize(prev.base, 0, z) * 0.5);
        asks.pop();
        bid -= 1;
      }
    }
    printId += 1;
    volume += size;
    notional += size * at;
    last = at;
    lastSide = side;
    prints.push({ id: printId, time: clockLabel(clock), price: at, size, side });
  }

  const settle = (sizes: number[]) =>
    sizes.map((s, i) => {
      const target = prev.base * (0.55 + 0.09 * i);
      return Math.max(100, Math.round((s + (target - s) * 0.12) * Math.exp(z() * 0.1)));
    });

  return {
    seed: prev.seed,
    tick: prev.tick + 1,
    clock,
    cents: prev.cents,
    bid,
    bids: settle(bids),
    asks: settle(asks),
    base: prev.base,
    last,
    lastSide,
    tape: [...prints.reverse(), ...prev.tape].slice(0, TAPE),
    volume,
    notional,
    printId,
  };
}

export function openBook(market: Market): Book {
  const close = market.bars[market.bars.length - 1].c;
  const cents = tickCents(close);
  const z = gaussian(rng(market.seed + 17));
  const base = Math.max(200, Math.round(market.volume / 4000 / 100) * 100);
  let book: Book = {
    seed: market.seed,
    tick: 0,
    clock: OPEN_CLOCK,
    cents,
    bid: Math.floor((close * 100) / cents),
    bids: Array.from({ length: DEPTH }, (_, i) => levelSize(base, i, z)),
    asks: Array.from({ length: DEPTH }, (_, i) => levelSize(base, i, z)),
    base,
    last: close,
    lastSide: "buy",
    tape: [],
    volume: 0,
    notional: 0,
    printId: 0,
  };
  for (let i = 0; i < 18; i += 1) book = stepBook(book);
  return book;
}
