import { BIG_MOVE, DAY_START, DEPTH_STEP, REAL, SIZE_USD, SLOT_OFFSET, SLOT_S, SLOTS } from "@/components/dashboards/CryptoTrading.real";

/**
 * A practice account on one real day of trading. The market is data: every price and trade comes from
 * CryptoTrading.real.ts and never changes. The model is the account on top of it, so its whole state is a position in
 * the day plus what the reader owns, and every chart can be worked out from the two.
 */

export type CoinId = keyof typeof REAL;

export interface Coin {
  id: CoinId;
  name: string;
  /** The name inside a sentence. */
  noun: string;
  /** What trades on the ledger under that name, for the price chart. */
  traded: string;
  /** What one coin is called, after an amount. */
  unit: string;
  /** Decimals its price shows. */
  digits: number;
}

export const COINS: Coin[] = [
  { id: "bitcoin", name: "Bitcoin", noun: "bitcoin", traded: "Wrapped bitcoin on Ethereum", unit: "BTC", digits: 0 },
  { id: "ether", name: "Ether", noun: "ether", traded: "Ether on Ethereum", unit: "ETH", digits: 2 },
  { id: "gold", name: "Gold", noun: "gold", traded: "Gold token on Ethereum, per ounce", unit: "oz", digits: 2 },
];
export const coinOf = (id: CoinId): Coin => COINS.find((c) => c.id === id) ?? COINS[0];

export const LAST_SLOT = SLOTS - 1;
/** Slots in five minutes, one candle. */
export const CANDLE = 300 / SLOT_S;
/** Slots in fifteen minutes, one bar of the day. */
export const QUARTER = 900 / SLOT_S;
export const QUARTERS = SLOTS / QUARTER;

/** What the practice account starts the day with. */
export const START_CASH = 10_000;
/** The practice fee on every order, buy or sell. */
export const FEE = 0.01;
const MIN_ORDER = 10;

/* The market ----------------------------------------------------------------------------------- */

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const DIGIT = new Map([...DIGITS].map((c, i) => [c, i]));

/** Reads base64 VLQ, the encoding of the strings in CryptoTrading.real.ts. */
function vlq(text: string): number[] {
  const out: number[] = [];
  let value = 0;
  let shift = 0;
  for (const c of text) {
    const digit = DIGIT.get(c) ?? 0;
    value |= (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
      continue;
    }
    out.push(value & 1 ? -(value >>> 1) : value >>> 1);
    value = 0;
    shift = 0;
  }
  return out;
}

export interface Trade {
  slot: number;
  /** Dollars, always above 0. */
  usd: number;
  buy: boolean;
  price: number;
}

interface Market {
  /** The price at the end of each block. */
  prices: Float64Array;
  trades: Trade[];
  /** Index of the first trade at or after each slot, with one extra entry for the end of the day. */
  from: Int32Array;
}

function openMarket(id: CoinId): Market {
  const real = REAL[id];
  const prices = new Float64Array(SLOTS);
  let ticks = 0;
  vlq(real.prices).forEach((d, i) => {
    ticks += d;
    prices[i] = ticks * real.tick;
  });
  const packed = vlq(real.tape);
  const trades: Trade[] = [];
  let slot = 0;
  for (let i = 0; i < packed.length; i += 3) {
    slot += packed[i];
    const size = packed[i + 1] * SIZE_USD;
    trades.push({ slot, usd: Math.abs(size), buy: size > 0, price: prices[slot] * (1 + packed[i + 2] / 10_000) });
  }
  const from = new Int32Array(SLOTS + 1);
  let t = 0;
  for (let s = 0; s <= SLOTS; s++) {
    while (t < trades.length && trades[t].slot < s) t += 1;
    from[s] = t;
  }
  return { prices, trades, from };
}

const MARKETS: Record<CoinId, Market> = { bitcoin: openMarket("bitcoin"), ether: openMarket("ether"), gold: openMarket("gold") };

const inDay = (slot: number) => Math.max(0, Math.min(LAST_SLOT, slot));
export const priceAt = (coin: CoinId, slot: number) => MARKETS[coin].prices[inDay(slot)];
/** The price's change since midnight, as a share. */
export const dayMove = (coin: CoinId, slot: number) => priceAt(coin, slot) / priceAt(coin, 0) - 1;
/** The average price over the fifteen minutes up to a slot. */
export function averagePrice(coin: CoinId, slot: number): number {
  const from = Math.max(0, inDay(slot) - QUARTER + 1);
  let sum = 0;
  for (let i = from; i <= inDay(slot); i++) sum += MARKETS[coin].prices[i];
  return sum / (inDay(slot) - from + 1);
}
/** The price's change over the last fifteen minutes, as a share. */
const quarterMove = (coin: CoinId, slot: number) => priceAt(coin, slot) / priceAt(coin, slot - QUARTER) - 1;

/** Trades from slot `a` to slot `b`, both included. */
export function tradesIn(coin: CoinId, a: number, b: number): Trade[] {
  const m = MARKETS[coin];
  return m.trades.slice(m.from[inDay(a)], m.from[Math.min(SLOTS, inDay(b) + 1)]);
}

export interface Candle {
  slot: number;
  open: number;
  high: number;
  low: number;
  close: number;
  /** Dollars traded. */
  volume: number;
}

/** The newest `count` five-minute candles at `slot`. The last one is still forming. */
export function candlesAt(coin: CoinId, slot: number, count: number): Candle[] {
  const { prices } = MARKETS[coin];
  const last = Math.floor(slot / CANDLE);
  const out: Candle[] = [];
  for (let c = Math.max(0, last - count + 1); c <= last; c++) {
    const a = c * CANDLE;
    const b = Math.min(slot, a + CANDLE - 1);
    const open = prices[Math.max(0, a - 1)];
    let high = open;
    let low = open;
    for (let i = a; i <= b; i++) {
      if (prices[i] > high) high = prices[i];
      if (prices[i] < low) low = prices[i];
    }
    let volume = 0;
    for (const t of tradesIn(coin, a, b)) volume += t.usd;
    out.push({ slot: a, open, high, low, close: prices[b], volume });
  }
  return out;
}

/* Depth: what a trade does to the price ----------------------------------------------------------- */

/** The pools' liquidity at a price. Beyond the prices the day reached, the nearest reading stands in. */
function liquidity(coin: CoinId, step: number): number {
  const { depth, depthFrom } = REAL[coin];
  return depth[Math.max(0, Math.min(depth.length - 1, step - depthFrom))];
}

const stepOf = (price: number) => Math.round(Math.log(price) / DEPTH_STEP);
/** The upper edge of a price step. */
const topOf = (step: number) => Math.exp((step + 0.5) * DEPTH_STEP);

/**
 * Trades against the pools from `price` until `amount` is used up: dollars when buying, coins when selling. Returns what
 * comes out, coins or dollars, and the price it leaves behind. Pool liquidity L turns dollars into price as L × Δ√price.
 */
function sweep(coin: CoinId, price: number, buy: boolean, amount: number): { out: number; end: number } {
  let root = Math.sqrt(price);
  let step = stepOf(price);
  let left = amount;
  let out = 0;
  for (let n = 0; n < 400 && left > 0; n++) {
    const l = liquidity(coin, step);
    if (buy) {
      const edge = Math.sqrt(topOf(step));
      const next = Math.min(edge, root + left / l);
      out += l * (1 / root - 1 / next);
      left = next < edge ? 0 : left - l * (next - root);
      root = next;
      step += 1;
    } else {
      const edge = Math.sqrt(topOf(step - 1));
      const next = Math.max(edge, 1 / (1 / root + left / l));
      out += l * (root - next);
      left = next > edge ? 0 : left - l * (1 / next - 1 / root);
      root = next;
      step -= 1;
    }
  }
  return { out, end: root * root };
}

/** Dollars it takes to move the price from `from` to `to`, in either direction. */
export function costToMove(coin: CoinId, from: number, to: number): number {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  let cost = 0;
  let at = low;
  for (let step = stepOf(low); at < high; step++) {
    const next = Math.min(high, topOf(step));
    if (next > at) cost += liquidity(coin, step) * (Math.sqrt(next) - Math.sqrt(at));
    at = Math.max(at, next);
  }
  return cost;
}

export type Side = "buy" | "sell";

export interface Quote {
  /** Coins bought or sold. */
  qty: number;
  /** Average price per coin, before the fee. */
  price: number;
  fee: number;
  /** Dollars lost because the order moves the price. */
  impact: number;
  /** Dollars taken from cash for a buy, or paid into it for a sale, after the fee. */
  usd: number;
}

/** What an order gets at a slot: `amount` is dollars for a buy, fee included, and coins for a sale. */
export function quote(coin: CoinId, slot: number, side: Side, amount: number): Quote {
  const mid = priceAt(coin, slot);
  if (side === "buy") {
    const fee = amount * FEE;
    const net = amount - fee;
    const qty = sweep(coin, mid, true, net).out;
    return { qty, price: qty ? net / qty : mid, fee, impact: Math.max(0, net - qty * mid), usd: amount };
  }
  const gross = sweep(coin, mid, false, amount).out;
  const fee = gross * FEE;
  return { qty: amount, price: amount ? gross / amount : mid, fee, impact: Math.max(0, amount * mid - gross), usd: gross - fee };
}

/* The practice account -------------------------------------------------------------------------- */

export interface Order {
  id: number;
  coin: CoinId;
  side: Side;
  /** Dollars for a buy, fee included. Coins for a sale. */
  amount: number;
  /** The price to wait for, or null to trade in the next block. */
  limit: number | null;
}

export interface Fill extends Quote {
  id: number;
  slot: number;
  coin: CoinId;
  side: Side;
}

interface PriceAlert {
  id: number;
  coin: CoinId;
  price: number;
  /** True to wait for a rise to the price, false for a fall. */
  above: boolean;
  /** The slot the price got there, or null while it waits. */
  reached: number | null;
}

interface Notice {
  slot: number;
  /** What happened, as it reads after the time. */
  text: string;
}

export interface Sim {
  slot: number;
  cash: number;
  held: Record<CoinId, number>;
  /** What the coins still held cost to buy, fees included. */
  paid: Record<CoinId, number>;
  /** What the market has added or taken away through each coin. */
  market: Record<CoinId, number>;
  /** Fees and price impact so far. */
  costs: number;
  orders: Order[];
  /** Newest first. */
  fills: Fill[];
  alerts: PriceAlert[];
  /** The account's value at the end of each finished quarter hour. */
  worth: number[];
  notice: Notice | null;
  seq: number;
  /** Goes up whenever something happens to the account, so its panels redraw at once. */
  event: number;
}

export const accountValue = (sim: Sim) => COINS.reduce((sum, c) => sum + sim.held[c.id] * priceAt(c.id, sim.slot), sim.cash);
/** Cash that no waiting order has set aside. */
export const freeCash = (sim: Sim) => sim.orders.reduce((left, o) => (o.side === "buy" ? left - o.amount : left), sim.cash);
/** Coins that no waiting order has set aside. */
export const freeCoins = (sim: Sim, coin: CoinId) => sim.orders.reduce((left, o) => (o.side === "sell" && o.coin === coin ? left - o.amount : left), sim.held[coin]);
/** What the account would leave the reader with if every coin were sold in this block. */
export const cashOut = (sim: Sim) => COINS.reduce((sum, c) => sum + (sim.held[c.id] > 0 ? quote(c.id, sim.slot, "sell", sim.held[c.id]).usd : 0), sim.cash);

/** Why an order can't be placed, or null when it can. */
export function refusal(sim: Sim, order: Omit<Order, "id">): string | null {
  const c = coinOf(order.coin);
  if (sim.slot >= LAST_SLOT) return "The day is over. Start it again to trade";
  if (!(order.amount > 0)) return "Enter an amount";
  if (order.limit !== null && !(order.limit > 0)) return "Enter a price to wait for";
  if (order.side === "buy") {
    if (order.amount < MIN_ORDER) return `The smallest order is $${MIN_ORDER}`;
    if (order.amount > freeCash(sim) + 0.005) return "That is more than your cash to spend";
  } else {
    if (order.amount * priceAt(order.coin, sim.slot) < MIN_ORDER) return `The smallest order is $${MIN_ORDER}`;
    if (order.amount > freeCoins(sim, order.coin) * (1 + 1e-9)) return `That is more than the ${c.noun} you can sell`;
  }
  return null;
}

/** Adds an order. It trades in the next block, or waits for its price. */
export function place(sim: Sim, order: Omit<Order, "id">): Sim {
  if (refusal(sim, order)) return sim;
  return { ...sim, orders: [...sim.orders, { ...order, id: sim.seq }], seq: sim.seq + 1, event: sim.event + 1 };
}

export const cancel = (sim: Sim, id: number): Sim => ({ ...sim, orders: sim.orders.filter((o) => o.id !== id), event: sim.event + 1 });

export function addAlert(sim: Sim, coin: CoinId, price: number): Sim {
  const alert: PriceAlert = { id: sim.seq, coin, price, above: price >= priceAt(coin, sim.slot), reached: null };
  return { ...sim, alerts: [alert, ...sim.alerts], seq: sim.seq + 1, event: sim.event + 1 };
}

export const removeAlert = (sim: Sim, id: number): Sim => ({ ...sim, alerts: sim.alerts.filter((a) => a.id !== id), event: sim.event + 1 });

const whole = (n: number) => Math.round(n).toLocaleString("en-US");

function fill(sim: Sim, order: Order): void {
  const { coin, side } = order;
  // The sale of everything held leaves nothing behind, whatever rounding did on the way.
  const amount = side === "sell" ? Math.min(order.amount, sim.held[coin]) : Math.min(order.amount, sim.cash);
  const q = quote(coin, sim.slot, side, amount);
  if (side === "buy") {
    sim.cash -= q.usd;
    sim.paid = { ...sim.paid, [coin]: sim.paid[coin] + q.usd };
    sim.held = { ...sim.held, [coin]: sim.held[coin] + q.qty };
  } else {
    const share = sim.held[coin] ? q.qty / sim.held[coin] : 1;
    sim.cash += q.usd;
    sim.paid = { ...sim.paid, [coin]: sim.paid[coin] * (1 - share) };
    sim.held = { ...sim.held, [coin]: share > 1 - 1e-9 ? 0 : sim.held[coin] - q.qty };
  }
  sim.costs += q.fee + q.impact;
  sim.fills = [{ ...q, id: order.id, slot: sim.slot, coin, side }, ...sim.fills];
  sim.orders = sim.orders.filter((o) => o.id !== order.id);
  sim.notice = { slot: sim.slot, text: side === "buy" ? `bought $${whole(q.usd)} of ${coinOf(coin).noun}` : `sold ${coinOf(coin).noun} for $${whole(q.usd)}` };
  sim.event += 1;
}

const isDue = (order: Order, price: number) => order.limit === null || (order.side === "buy" ? price <= order.limit : price >= order.limit);

/** Moves a draft on by one block: prices first, then orders, then alerts. */
function block(sim: Sim): void {
  if ((sim.slot + 1) % QUARTER === 0) sim.worth = [...sim.worth, accountValue(sim)];
  sim.slot += 1;
  const market = { ...sim.market };
  for (const { id } of COINS) market[id] += sim.held[id] * (priceAt(id, sim.slot) - priceAt(id, sim.slot - 1));
  sim.market = market;
  for (const order of sim.orders) if (isDue(order, priceAt(order.coin, sim.slot))) fill(sim, order);
  if (sim.alerts.some((a) => reaches(a, sim.slot))) {
    sim.alerts = sim.alerts.map((a) => {
      if (!reaches(a, sim.slot)) return a;
      sim.notice = { slot: sim.slot, text: `${coinOf(a.coin).noun} reached $${a.price.toLocaleString("en-US")}` };
      sim.event += 1;
      return { ...a, reached: sim.slot };
    });
  }
}

const reaches = (a: PriceAlert, slot: number) => a.reached === null && (a.above ? priceAt(a.coin, slot) >= a.price : priceAt(a.coin, slot) <= a.price);

/** The state `blocks` later. The day ends at midnight, and the account stands still from there. */
export function advance(sim: Sim, blocks: number): Sim {
  const n = Math.min(blocks, LAST_SLOT - sim.slot);
  if (n <= 0) return sim;
  const draft = { ...sim };
  for (let i = 0; i < n; i++) block(draft);
  return draft;
}

/** What the practice account did before the reader arrived, by slot. */
const SCRIPT: { slot: number; act: (sim: Sim) => Sim }[] = [
  { slot: 24, act: (s) => place(s, { coin: "bitcoin", side: "buy", amount: 3500, limit: null }) },
  { slot: 26, act: (s) => place(s, { coin: "ether", side: "buy", amount: 2500, limit: null }) },
  { slot: 28, act: (s) => place(s, { coin: "gold", side: "buy", amount: 1500, limit: null }) },
  { slot: 30, act: (s) => addAlert(s, "bitcoin", 44_800) },
  { slot: 1500, act: (s) => place(s, { coin: "ether", side: "buy", amount: 500, limit: 1455 }) },
  { slot: 3600, act: (s) => addAlert(addAlert(s, "ether", 1550), "bitcoin", 46_000) },
  { slot: 3610, act: (s) => place(s, { coin: "ether", side: "sell", amount: 0.6, limit: 1560 }) },
];

const zero = (): Record<CoinId, number> => ({ bitcoin: 0, ether: 0, gold: 0 });

/** The practice account at a slot, from $10,000 at midnight. */
export function createSim(slot: number): Sim {
  let sim: Sim = { slot: 0, cash: START_CASH, held: zero(), paid: zero(), market: zero(), costs: 0, orders: [], fills: [], alerts: [], worth: [], notice: null, seq: 1, event: 0 };
  for (const { slot: at, act } of SCRIPT) if (at < slot) sim = act(advance(sim, at - sim.slot));
  return { ...advance(sim, slot - sim.slot), notice: null };
}

/* What the panels read ------------------------------------------------------------------------- */

/** The page opens at 19:40, on a calm evening half an hour before the biggest move of the day. */
export const OPEN_SLOT = slotAt(19, 40);
/** The scripted stretch: from just before bitcoin's biggest two hours to the first fall after them. */
export const STORY = { from: BIG_MOVE - 6, to: BIG_MOVE + 714 };

function slotAt(hour: number, minute: number): number {
  return (hour * 3600 + minute * 60) / SLOT_S;
}

/** Seconds since midnight, UTC, at a slot. */
const secondsAt = (slot: number) => SLOT_OFFSET + slot * SLOT_S;
export function clockAt(slot: number): string {
  const s = secondsAt(slot);
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`;
}
export const DAY_NAME = new Date(DAY_START * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export type Mood = "steady" | "up" | "down" | "rising" | "falling";
/** How the price has behaved over the last fifteen minutes. */
export function moodOf(coin: CoinId, slot: number): Mood {
  const move = quarterMove(coin, slot);
  if (move >= 0.009) return "rising";
  if (move <= -0.009) return "falling";
  return move >= 0.002 ? "up" : move <= -0.002 ? "down" : "steady";
}

/** Average price paid for the coins still held, fees included, or null with none. */
export const averagePaid = (sim: Sim, coin: CoinId) => (sim.held[coin] > 0 ? sim.paid[coin] / sim.held[coin] : null);
