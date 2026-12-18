/** The live order book for the security on screen. Pure functions: each step returns a new book. */

export interface Print {
  id: number;
  time: string;
  price: number;
  size: number;
  side: "buy" | "sell";
}

export interface Book {
  symbol: string;
  /** Tick size in cents. */
  cents: number;
  /** Best bid and best ask, in ticks. */
  bid: number;
  ask: number;
  /** Size waiting at each level, best first. */
  bids: number[];
  asks: number[];
  base: number;
  last: number;
  lastSide: "buy" | "sell";
  tape: Print[];
  printId: number;
  clock: number;
}

export interface BookDrive {
  /** The model price the book follows. */
  anchor: number;
  /** Simulated clock in seconds since midnight. */
  clock: number;
  /** 1 is normal. Higher widens the spread and thins the levels. */
  thin: number;
  /** 1 is normal. Higher means more and bigger trades. */
  activity: number;
}

export const DEPTH = 20;
const TAPE = 24;

function tickCents(price: number): number {
  if (price < 25) return 1;
  if (price < 60) return 2;
  if (price < 150) return 5;
  return 10;
}

export function clockLabel(seconds: number): string {
  const s = Math.floor(seconds);
  return [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

export const bidAt = (b: Book, i: number) => ((b.bid - i) * b.cents) / 100;
export const askAt = (b: Book, i: number) => ((b.ask + i) * b.cents) / 100;
export const bestBid = (b: Book) => bidAt(b, 0);
export const bestAsk = (b: Book) => askAt(b, 0);

function level(base: number, i: number, thin: number, z: () => number): number {
  return Math.max(100, Math.round((base * (0.55 + 0.09 * i) * Math.exp(z() * 0.35)) / thin / 100) * 100);
}

export function openBook(symbol: string, price: number, volume: number, clock: number, z: () => number): Book {
  const cents = tickCents(price);
  const bid = Math.floor((price * 100) / cents);
  const base = Math.max(200, Math.round(volume / 4000 / 100) * 100);
  return {
    symbol,
    cents,
    bid,
    ask: bid + 1,
    bids: Array.from({ length: DEPTH }, (_, i) => level(base, i, 1, z)),
    asks: Array.from({ length: DEPTH }, (_, i) => level(base, i, 1, z)),
    base,
    last: price,
    lastSide: "buy",
    tape: [],
    printId: 0,
    clock,
  };
}

export function stepBook(prev: Book, drive: BookDrive, rand: () => number, z: () => number): Book {
  const { cents, base } = prev;
  let bids = prev.bids.slice();
  let asks = prev.asks.slice();
  let bid = prev.bid;
  let ask = prev.ask;
  let last = prev.last;
  let lastSide = prev.lastSide;
  let printId = prev.printId;
  const anchor = (drive.anchor * 100) / cents;

  // In a fast market the model can run several ticks away from the book. Re-centre the book on it.
  const away = Math.round(anchor - (bid + ask) / 2);
  if (Math.abs(away) > 2) {
    const shift = away - Math.sign(away);
    bid += shift;
    ask += shift;
    bids = bids.map((_, i) => level(base, i, drive.thin, z));
    asks = asks.map((_, i) => level(base, i, drive.thin, z));
  }

  // Thin markets quote a wider spread.
  const gap = Math.max(1, Math.round(drive.thin));
  while (ask - bid < gap) {
    ask += 1;
    asks.shift();
    asks.push(level(base, DEPTH - 1, drive.thin, z));
  }
  if (ask - bid > gap) {
    ask -= 1;
    asks.unshift(level(base, 0, drive.thin, z) / 2);
    asks.pop();
  }

  const prints: Print[] = [];
  const count = Math.min(6, 1 + Math.floor(rand() * 3 * drive.activity));
  for (let k = 0; k < count; k += 1) {
    const lean = Math.max(-0.4, Math.min(0.4, (anchor - (bid + ask) / 2) * 0.3));
    const side: "buy" | "sell" = rand() < 0.5 + lean ? "buy" : "sell";
    const size = Math.max(10, Math.round((base * 0.45 * Math.sqrt(drive.activity) * Math.exp(z() * 0.8)) / 10) * 10);
    const at = side === "buy" ? (ask * cents) / 100 : (bid * cents) / 100;
    if (side === "buy") {
      asks[0] -= size;
      if (asks[0] <= 0) {
        asks.shift();
        asks.push(level(base, DEPTH - 1, drive.thin, z));
        ask += 1;
        if (ask - bid > gap) {
          bid += 1;
          bids.unshift(level(base, 0, drive.thin, z) / 2);
          bids.pop();
        }
      }
    } else {
      bids[0] -= size;
      if (bids[0] <= 0) {
        bids.shift();
        bids.push(level(base, DEPTH - 1, drive.thin, z));
        bid -= 1;
        if (ask - bid > gap) {
          ask -= 1;
          asks.unshift(level(base, 0, drive.thin, z) / 2);
          asks.pop();
        }
      }
    }
    printId += 1;
    last = at;
    lastSide = side;
    const time = prev.clock + ((drive.clock - prev.clock) * (k + 1)) / count;
    prints.push({ id: printId, time: clockLabel(time), price: at, size, side });
  }

  const settle = (sizes: number[]) =>
    sizes.map((s, i) => {
      const target = (base * (0.55 + 0.09 * i)) / drive.thin;
      return Math.max(100, Math.round((s + (target - s) * 0.12) * Math.exp(z() * 0.1)));
    });

  return {
    symbol: prev.symbol,
    cents,
    bid,
    ask,
    bids: settle(bids),
    asks: settle(asks),
    base,
    last,
    lastSide,
    tape: [...prints.reverse(), ...prev.tape].slice(0, TAPE),
    printId,
    clock: drive.clock,
  };
}
