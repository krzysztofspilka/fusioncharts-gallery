import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";
import { bestAsk, bestBid, openBook, stepBook, type Book } from "@/components/dashboards/TradingDesk.book";
import {
  changeOf,
  closeAt,
  correlations,
  DATES,
  dailySigma,
  decisionOn,
  FIRST_DAY,
  gaussian,
  LAST_DAY,
  meetings,
  MONTH_DAYS,
  rangeBefore,
  rangeText,
  realised,
  SECURITIES,
  securityIndex,
  SYMBOLS,
  TENOR_SYMBOL,
  tenorAt,
  TENORS,
  TIMES,
  type FedMove,
  type Security,
} from "@/components/dashboards/TradingDesk.data";
import { CLOSE_S, CURRENCIES, DECISION_FADE, DECISION_JUMP, DECISION_S, FX_SOURCE, OPEN_S, SCENARIO_LEAD, SCENARIO_S, type Sentiment } from "@/components/dashboards/TradingDesk.world";

/**
 * The desk's market model. Each session replays one real day: every instrument starts at the day before's real
 * close and ends exactly on the day's real close. The path in between is a seeded model, a Brownian bridge sized
 * by the instrument's usual daily move, with a jump after a Fed decision. The order book, the desk's positions
 * and its P&L are simulated on top. One driver steps the model on the shared clock; every panel reads what it
 * needs at its own pace, so a tick never re-renders the whole dashboard.
 */

/** Real milliseconds per step, and simulated seconds per step: the session runs ten times faster than real time. */
export const STEP_MS = 500;
const STEP_S = 5;
/** Simulated seconds between intraday samples. */
const SAMPLE_S = 15;
/** Simulated seconds between KPI sparkline points. */
const KPI_S = 30;
const KPI_POINTS = 60;
const DAY_S = CLOSE_S - OPEN_S;
const START_S = 13 * 3600 + 20 * 60;
const SEED = 114;
/** Warm-up runs in bigger steps: three normal steps at a time. */
const WARM_K = SAMPLE_S / STEP_S;

/** Value at risk limit for the simulated book. */
export const VAR_LIMIT = 900_000;
const LOSS_WATCH = -300_000;
const LOSS_CRITICAL = -600_000;
/** Held instruments raise an alert when they move this many usual days. */
const MOVE_ALERT = 2;

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

export interface NewsItem {
  id: number;
  t: number;
  text: string;
  source: string;
  tags: string[];
  sentiment: Sentiment;
  breaking: boolean;
}

export interface DeskAlert {
  id: string;
  t: number;
  status: Status;
  title: string;
  detail: string;
  symbol?: string;
  panel?: string;
}

export interface Fill {
  id: number;
  t: number;
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  price: number;
}

export interface Order {
  id: number;
  t: number;
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  limit: number;
}

/** A position, with its average cost and P&L kept twice: since it was opened, and since yesterday's close. */
interface Position {
  qty: number;
  avg: number;
  realised: number;
  dayAvg: number;
  dayRealised: number;
}

export interface Quote {
  symbol: string;
  last: number;
  prevClose: number;
  /** Change since the day before's close: percent, or basis points for a yield. */
  change: number;
  /** The change in usual days: 1 is a typical day's move. */
  move: number;
  open: number;
  high: number;
  low: number;
  /** Average of today's path so far. */
  avg: number;
  bid: number;
  ask: number;
}

export interface PositionRow {
  symbol: string;
  label: string;
  qty: number;
  avg: number;
  last: number;
  value: number;
  dayPnl: number;
  totalPnl: number;
  change: number;
}

export interface Risk {
  gross: number;
  usd: number;
  energy: number;
  var95: number;
  dayPnl: number;
  totalPnl: number;
}

export interface OrderTicket {
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  type: "market" | "limit";
  limit?: number;
}

export interface OrderResult {
  ok: boolean;
  text: string;
}

export interface Marker {
  t: number;
  label: string;
}

/** Where the desk starts each day: size in the instrument's unit, and cost against the day before's close. */
const BOOK: { symbol: string; qty: number; cost: number }[] = [
  { symbol: "EURUSD", qty: 20_000_000, cost: 0.995 },
  { symbol: "USDJPY", qty: -15_000_000, cost: 1.004 },
  { symbol: "GBPUSD", qty: 8_000_000, cost: 1.002 },
  { symbol: "AUDUSD", qty: -10_000_000, cost: 0.998 },
  { symbol: "USDCAD", qty: 12_000_000, cost: 0.997 },
  { symbol: "USDMXN", qty: 5_000_000, cost: 0.99 },
  { symbol: "BRENT", qty: -60_000, cost: 1.03 },
  { symbol: "WTI", qty: 40_000, cost: 0.98 },
  { symbol: "NATGAS", qty: 1_000_000, cost: 0.95 },
];

/**
 * The model's lines: every instrument, then the curve's other tenors. A line moves in log terms for prices and in
 * points for yields. `group` and `lean` tie lines that move together.
 */
interface Line {
  symbol: string;
  log: boolean;
  group: "usd" | "rates" | "oil" | "gas";
  lean: number;
  close: (day: number) => number;
}

const TAIL_TENORS = TENORS.filter((t) => !TENOR_SYMBOL[t]);
const LINES: Line[] = [
  ...SECURITIES.map((s) => ({
    symbol: s.symbol,
    log: s.kind !== "yield",
    group: s.group === "Currencies" ? ("usd" as const) : s.group === "Rates" ? ("rates" as const) : s.symbol === "NATGAS" ? ("gas" as const) : ("oil" as const),
    lean: s.group === "Currencies" ? s.lean : 1,
    close: (day: number) => closeAt(s.symbol, day),
  })),
  ...TAIL_TENORS.map((t) => ({ symbol: `T${t}`, log: false, group: "rates" as const, lean: 1, close: (day: number) => tenorAt(t, day) })),
];
const N = SECURITIES.length;
const TENOR_LINE = TENORS.map((t) => (TENOR_SYMBOL[t] ? SYMBOLS.indexOf(TENOR_SYMBOL[t] as string) : LINES.findIndex((l) => l.symbol === `T${t}`)));
const RHO: Record<Line["group"], number> = { usd: 0.6, rates: 0.92, oil: 0.9, gas: 0 };
const GROUP_KEYS: Line["group"][] = ["usd", "rates", "oil", "gas"];
const TRADABLE = SECURITIES.map((s, i) => (s.tradable ? i : -1)).filter((i) => i >= 0);
const KEY = { y2: SYMBOLS.indexOf("UST2Y"), y10: SYMBOLS.indexOf("UST10Y"), eur: SYMBOLS.indexOf("EURUSD"), brent: SYMBOLS.indexOf("BRENT") };

/** Dollar P&L of `qty` units when the price moves from `from` to `to`. */
function pnlOf(s: Security, qty: number, from: number, to: number): number {
  return s.perUsd ? (qty * (to - from)) / to : qty * (to - from);
}

/** Dollar value of `qty` units, the exposure value at risk scales. */
function exposure(s: Security, qty: number, price: number): number {
  return s.perUsd ? qty : qty * price;
}

/** A fill against a running average cost: returns the new size, average and realised P&L. */
function apply(s: Security, qty: number, avg: number, realised: number, signed: number, price: number): [number, number, number] {
  if (qty === 0 || Math.sign(qty) === Math.sign(signed)) return [qty + signed, (avg * Math.abs(qty) + price * Math.abs(signed)) / (Math.abs(qty) + Math.abs(signed)), realised];
  const closing = Math.min(Math.abs(signed), Math.abs(qty));
  const next = qty + signed;
  const gain = pnlOf(s, closing * Math.sign(qty), avg, price);
  return [next, next !== 0 && Math.sign(next) !== Math.sign(qty) ? price : avg, realised + gain];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** A kept day as "Dec 9". */
export const shortDate = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;

export class Desk {
  epoch = 0;
  version = 0;
  clock = START_S;
  /** The replayed day, as an index into `DATES`. */
  day = FIRST_DAY;
  /** Seconds into the decision replay, or null when it is not running. */
  scenario: number | null = null;
  /** The day's Fed decision, if it is a meeting day, and whether it is out yet. */
  decision: FedMove | null = null;
  decided = false;
  newsVersion = 0;
  alertVersion = 0;
  tradeVersion = 0;
  /** The instrument the book and the ticket follow. Always tradable. */
  active = 0;
  book: Book | null = null;
  news: NewsItem[] = [];
  alerts: DeskAlert[] = [];
  markers: Marker[] = [];
  fills: Fill[] = [];
  orders: Order[] = [];
  /** Intraday values and the day's running average for every instrument, one sample every `SAMPLE_S` from the open. */
  pathP: number[][] = [];
  pathV: number[][] = [];
  kpiPath: { y2: number[]; y10: number[]; eur: number[]; brent: number[]; pnl: number[] } = { y2: [], y10: [], eur: [], brent: [], pnl: [] };
  /** 1 is a normal market. It rises after a decision and falls in the quiet before one. */
  stress = 1;

  private rand: () => number = Math.random;
  private z: () => number = Math.random;
  private bookRand: () => number = Math.random;
  private bookZ: () => number = Math.random;
  private x: number[] = [];
  private target: number[] = [];
  private sigma: number[] = [];
  private last: number[] = [];
  private prevClose: number[] = [];
  private open: number[] = [];
  private high: number[] = [];
  private low: number[] = [];
  private sumP: number[] = [];
  private sumN = 0;
  private corr: number[][] = [];
  private positions = new Map<number, Position>();
  private fired = new Map<string, number>();
  private moved: number[] = [];
  private ids = 0;
  private warm = false;

  constructor(seed = SEED) {
    this.reset(FIRST_DAY, seed, START_S);
  }

  get date(): string {
    return DATES[this.day];
  }

  /* Session ----------------------------------------------------------------------------- */

  private reset(day: number, seed: number, start: number): void {
    this.epoch += 1;
    this.day = day;
    this.rand = rng(seed + day * 13);
    this.z = gaussian(this.rand);
    this.clock = OPEN_S;
    this.scenario = null;
    this.decision = decisionOn(DATES[day]);
    this.decided = false;
    this.stress = 1;
    const toModel = (l: Line, v: number) => (l.log ? Math.log(v) : v);
    this.prevClose = LINES.map((l) => l.close(day - 1));
    this.x = LINES.map((l, i) => toModel(l, this.prevClose[i]));
    this.target = LINES.map((l) => toModel(l, l.close(day)));
    this.sigma = LINES.map((_, i) => (i < N ? dailySigma(SECURITIES[i], day) : 0.05));
    this.last = LINES.map((_, i) => this.valueOf(i));
    this.open = this.last.slice();
    this.high = this.last.slice();
    this.low = this.last.slice();
    this.sumP = this.last.slice();
    this.sumN = 1;
    this.corr = correlations(
      TRADABLE.map((i) => SECURITIES[i]),
      day,
    );
    this.pathP = this.last.slice(0, N).map((p) => [p]);
    this.pathV = this.last.slice(0, N).map((p) => [p]);
    this.kpiPath = { y2: [], y10: [], eur: [], brent: [], pnl: [] };
    this.news = [];
    this.alerts = [];
    this.markers = [];
    this.fills = [];
    this.orders = [];
    this.fired = new Map();
    this.moved = new Array<number>(N).fill(0);
    this.positions = new Map(
      BOOK.map((b) => {
        const i = securityIndex(b.symbol);
        const pc = this.prevClose[i];
        return [i, { qty: b.qty, avg: round(pc * b.cost, SECURITIES[i].digits), realised: 0, dayAvg: pc, dayRealised: 0 }];
      }),
    );
    this.warm = true;
    this.morning();
    while (this.clock + SAMPLE_S <= start) this.advance(WARM_K);
    while (this.clock < start) this.advance(1);
    // Anything already true at the start is part of the morning, not news: mark it without raising alerts.
    this.checkAlerts();
    this.warm = false;
    this.openActive(this.active);
    this.newsVersion += 1;
    this.alertVersion += 1;
    this.tradeVersion += 1;
    this.version += 1;
  }

  /** Advances the model by one step. Called by the dashboard's driver on the shared clock. */
  step(): void {
    if (this.scenario !== null) {
      this.scenario = Math.min(SCENARIO_S, this.scenario + STEP_MS / 1000);
      if (this.scenario >= SCENARIO_S) this.stopScenario();
    }
    if (this.clock >= CLOSE_S) {
      // The day has closed on its real values. Replay the next one, or start the replay again.
      const next = this.day >= LAST_DAY ? FIRST_DAY : this.day + 1;
      this.reset(next, SEED + this.epoch, START_S);
      return;
    }
    this.advance(1);
  }

  /** Replays the replay's Fed decision from just before 14:00. */
  startScenario(): void {
    let day = FIRST_DAY;
    for (let d = FIRST_DAY; d <= LAST_DAY; d += 1)
      if (decisionOn(DATES[d])) {
        day = d;
        break;
      }
    this.reset(day, SEED, DECISION_S - SCENARIO_LEAD);
    this.scenario = 0;
    this.version += 1;
  }

  stopScenario(): void {
    if (this.scenario === null) return;
    this.scenario = null;
    this.version += 1;
  }

  setActive(symbol: string): void {
    const i = securityIndex(symbol);
    if (i < 0 || i === this.active || !SECURITIES[i].tradable) return;
    this.active = i;
    this.openActive(i);
    this.version += 1;
  }

  private openActive(i: number): void {
    const s = SECURITIES[i];
    this.bookRand = rng(i * 131 + this.epoch * 7 + 3);
    this.bookZ = gaussian(this.bookRand);
    let book = openBook(s.symbol, this.last[i], s, this.clock - 60, this.bookZ);
    for (let k = 0; k < 12; k += 1) book = stepBook(book, { anchor: this.last[i], clock: this.clock - 60 + (k + 1) * 5, thin: 1, activity: 1 }, this.bookRand, this.bookZ);
    this.book = book;
  }

  /* Model -------------------------------------------------------------------------------- */

  private valueOf(i: number): number {
    const v = LINES[i].log ? Math.exp(this.x[i]) : this.x[i];
    return round(v, i < N ? SECURITIES[i].digits + (SECURITIES[i].kind === "yield" ? 1 : 0) : 3);
  }

  /** How stirred the market is: busy after a decision, quiet in the twenty minutes before one. */
  private stressAt(clock: number): number {
    if (!this.decision) return 1;
    if (clock >= DECISION_S) return 1 + 1.8 * Math.exp(-(clock - DECISION_S) / DECISION_FADE);
    return clock >= DECISION_S - 1200 ? 0.7 : 1;
  }

  /** Moves the model on by `k` steps. The warm-up uses bigger steps with noise scaled to match. */
  private advance(k: number): void {
    const z = this.z;
    const dt = STEP_S * k;
    const left = CLOSE_S - this.clock;
    const before = this.clock;

    if (this.decision && !this.decided && before + dt >= DECISION_S) this.decide();
    this.clock += dt;
    this.stress = this.stressAt(this.clock);

    // A decision moves most of what is left of the day's move within a few minutes.
    const since = this.clock - DECISION_S;
    const jump = this.decision && since >= 0 && since < 180 ? 1 - (1 - DECISION_JUMP) ** (dt / 180) : 0;
    const common = Object.fromEntries(GROUP_KEYS.map((g) => [g, z()])) as Record<Line["group"], number>;
    for (let i = 0; i < LINES.length; i += 1) {
      const l = LINES[i];
      if (left <= dt) {
        this.x[i] = this.target[i];
      } else {
        const gap = this.target[i] - this.x[i];
        const rho = RHO[l.group];
        const noise = rho * l.lean * common[l.group] + Math.sqrt(1 - rho * rho) * z();
        const spread = this.sigma[i] * Math.sqrt((dt * (left - dt)) / left / DAY_S) * this.stress;
        this.x[i] += (gap * dt) / left + gap * jump + spread * noise;
      }
      if (i !== this.active || !this.book) this.last[i] = this.valueOf(i);
    }

    if (!this.warm && this.book) {
      const a = this.active;
      const thin = 1 + (this.stress > 1 ? (this.stress - 1) * 0.9 : 0);
      const activity = this.stress > 1 ? 1 + (this.stress - 1) * 1.8 : this.stress;
      this.book = stepBook(this.book, { anchor: this.valueOf(a), clock: this.clock, thin, activity }, this.bookRand, this.bookZ);
      this.last[a] = this.book.last;
    }
    for (let i = 0; i < LINES.length; i += 1) {
      if (this.last[i] > this.high[i]) this.high[i] = this.last[i];
      if (this.last[i] < this.low[i]) this.low[i] = this.last[i];
      this.sumP[i] += this.last[i] * k;
    }
    this.sumN += k;

    const sinceOpen = this.clock - OPEN_S;
    if (sinceOpen % SAMPLE_S === 0) {
      for (let i = 0; i < N; i += 1) {
        this.pathP[i].push(this.last[i]);
        this.pathV[i].push(round(this.sumP[i] / this.sumN, SECURITIES[i].digits + 1));
      }
    }
    if (sinceOpen % KPI_S === 0) {
      // New arrays rather than pushes, so a reader can tell by reference whether a sparkline changed.
      const p = this.kpiPath;
      const add = (arr: number[], v: number) => [...arr.slice(-(KPI_POINTS - 1)), v];
      this.kpiPath = {
        y2: add(p.y2, this.last[KEY.y2]),
        y10: add(p.y10, this.last[KEY.y10]),
        eur: add(p.eur, this.last[KEY.eur]),
        brent: add(p.brent, this.last[KEY.brent]),
        pnl: add(p.pnl, this.risk().dayPnl),
      };
    }

    this.moveNews();
    if (!this.warm) {
      this.workOrders();
      this.checkAlerts();
    }
    this.version += 1;
  }

  private decide(): void {
    const d = this.decision;
    if (!d) return;
    this.decided = true;
    const before = rangeBefore(d.date);
    const label = d.change > 0 ? "Fed hike" : d.change < 0 ? "Fed cut" : "Fed holds";
    this.markers.push({ t: DECISION_S, label });
    const size = Math.abs(d.change) === 25 ? "a quarter point" : `${Math.abs(d.change)} bp`;
    const text = d.change > 0 ? `Fed raises rates by ${size} to ${rangeText(d.low, d.high)}` : d.change < 0 ? `Fed cuts rates by ${size} to ${rangeText(d.low, d.high)}` : `Fed holds rates at ${rangeText(d.low, d.high)}`;
    this.alert({ id: "decision", status: d.change === 0 ? "normal" : "watch", title: text, detail: d.change === 0 ? "No change" : `Was ${rangeText(before.low, before.high)}`, panel: "calendar" });
    this.pushNews({ text, source: "Federal Reserve", tags: ["FED", "UST2Y"], sentiment: 0, breaking: true }, DECISION_S);
  }

  /** The morning's notes: the day before's real closes, and the decision if one is due. */
  private morning(): void {
    const prev = DATES[this.day - 1];
    const on = `on ${WEEKDAYS[new Date(TIMES[this.day - 1]).getDay()]}`;
    const say = (i: number) => {
      const s = SECURITIES[i];
      const c = closeAt(s.symbol, this.day - 1);
      const chg = changeOf(s, c, closeAt(s.symbol, this.day - 2));
      const value = s.kind === "yield" ? `${c.toFixed(2)}%` : s.kind === "price" ? `$${c.toFixed(2)}` : c.toFixed(s.digits);
      this.pushNews({ text: `${s.name} closed at ${value} ${on}`, source: s.source, tags: [s.symbol], sentiment: chg > 0 ? 1 : chg < 0 ? -1 : 0 }, OPEN_S);
    };
    say(KEY.brent);
    say(KEY.eur);
    say(KEY.y10);
    const r = rangeBefore(DATES[this.day]);
    if (this.decision) {
      this.pushNews({ text: "Fed decision due at 14:00", source: "Federal Reserve", tags: ["FED"], sentiment: 0 }, OPEN_S);
      this.morningAlert("fed", "Fed decision at 14:00", `Target range ${rangeText(r.low, r.high)}`, "calendar");
    }
    const y10 = closeAt("UST10Y", this.day - 1);
    this.morningAlert("close", `Closes for ${shortDate(prev)} are in`, `Ten-year ${y10.toFixed(2)}%, Brent $${closeAt("BRENT", this.day - 1).toFixed(2)}`, "world");
  }

  private morningAlert(id: string, title: string, detail: string, panel: string): void {
    this.ids += 1;
    this.alerts.unshift({ id: `${id}-${this.ids}`, t: 8.5 * 3600, status: "normal", title, detail, panel });
  }

  /** A headline the first time an instrument has moved one, two or three usual days. */
  private moveNews(): void {
    for (let i = 0; i < N; i += 1) {
      const s = SECURITIES[i];
      const chg = changeOf(s, this.last[i], this.prevClose[i]);
      const size = Math.abs(this.moveOf(i));
      const level = size >= 3 ? 3 : size >= 2 ? 2 : size >= 1.2 ? 1 : 0;
      if (level <= this.moved[i]) continue;
      this.moved[i] = level;
      const what = s.kind === "yield" ? `${s.label} yield` : s.name;
      const amount = s.kind === "yield" ? `${Math.abs(Math.round(chg))} bp` : `${Math.abs(chg).toFixed(1)}%`;
      this.pushNews({ text: `${what} ${chg >= 0 ? "up" : "down"} ${amount} on the day`, source: "Desk note", tags: [s.symbol], sentiment: chg > 0 ? 1 : -1, breaking: level === 3 });
    }
  }

  private pushNews(h: { text: string; source: string; tags: string[]; sentiment: Sentiment; breaking?: boolean }, t = this.clock): void {
    this.ids += 1;
    this.news.unshift({ id: this.ids, t, text: h.text, source: h.source, tags: h.tags, sentiment: h.sentiment, breaking: !!h.breaking });
    if (this.news.length > 40) this.news.pop();
    this.newsVersion += 1;
  }

  private alert(a: Omit<DeskAlert, "t" | "id"> & { id: string }): void {
    if (this.warm) return;
    this.ids += 1;
    this.alerts.unshift({ ...a, id: `${a.id}-${this.ids}`, t: this.clock });
    if (this.alerts.length > 40) this.alerts.pop();
    this.alertVersion += 1;
  }

  /** Raises an alert when a rule reaches a higher level than it last fired at. Drops back once it clears. */
  private rule(key: string, level: number, clear: boolean, make: (level: number) => Omit<DeskAlert, "t" | "id">): void {
    const was = this.fired.get(key) ?? 0;
    if (level > was) {
      this.fired.set(key, level);
      this.alert({ id: key, ...make(level) });
    } else if (clear && was > 0 && level === 0) this.fired.set(key, 0);
  }

  private checkAlerts(): void {
    const y2 = (this.last[KEY.y2] - this.prevClose[KEY.y2]) * 100;
    const a2 = Math.abs(y2);
    this.rule("y2", a2 >= 15 ? 2 : a2 >= 8 ? 1 : 0, a2 < 5, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `Two-year yield ${y2 >= 0 ? "up" : "down"} ${Math.round(a2)} bp today`,
      detail: `Now ${this.last[KEY.y2].toFixed(3)}%`,
      symbol: "UST2Y",
    }));
    const eur = (this.last[KEY.eur] / this.prevClose[KEY.eur] - 1) * 100;
    const ae = Math.abs(eur);
    this.rule("eur", ae >= 1.2 ? 2 : ae >= 0.6 ? 1 : 0, ae < 0.4, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `Euro ${eur >= 0 ? "up" : "down"} ${ae.toFixed(1)}% against the dollar`,
      detail: `EUR/USD at ${this.last[KEY.eur].toFixed(4)}`,
      symbol: "EURUSD",
    }));
    const oil = (this.last[KEY.brent] / this.prevClose[KEY.brent] - 1) * 100;
    const ao = Math.abs(oil);
    this.rule("oil", ao >= 6 ? 2 : ao >= 3 ? 1 : 0, ao < 2, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `Brent ${oil >= 0 ? "up" : "down"} ${ao.toFixed(1)}% today`,
      detail: `At $${this.last[KEY.brent].toFixed(2)} a barrel`,
      symbol: "BRENT",
    }));
    const r = this.risk();
    this.rule("pnl", r.dayPnl <= LOSS_CRITICAL ? 2 : r.dayPnl <= LOSS_WATCH ? 1 : 0, r.dayPnl > LOSS_WATCH / 2, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `Desk loss past ${compactMoney(Math.abs(l === 2 ? LOSS_CRITICAL : LOSS_WATCH))}`,
      detail: `Day P&L ${signedMoney(r.dayPnl)}`,
      panel: "blotter",
    }));
    this.rule("var", r.var95 >= VAR_LIMIT ? 2 : r.var95 >= VAR_LIMIT * 0.8 ? 1 : 0, r.var95 < VAR_LIMIT * 0.7, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: l === 2 ? "Value at risk over its limit" : "Value at risk near its limit",
      detail: `${compactMoney(r.var95)} against a ${compactMoney(VAR_LIMIT)} limit`,
      panel: "blotter",
    }));
    const term = this.atmTerm(this.active);
    this.rule("term", term[0] > term[2] + 0.5 ? 1 : 0, term[0] < term[2], () => ({
      status: "watch",
      title: "Volatility curve inverted",
      detail: `One-month ${term[0].toFixed(1)}% above six-month ${term[2].toFixed(1)}%`,
      panel: "vol",
    }));
    for (const [i, p] of this.positions) {
      if (p.qty === 0) continue;
      const s = SECURITIES[i];
      const m = this.moveOf(i);
      this.rule(`move-${s.symbol}`, Math.abs(m) >= MOVE_ALERT ? 1 : 0, false, () => ({
        status: "watch",
        title: `${s.label} ${m >= 0 ? "up" : "down"} ${Math.abs(m).toFixed(1)} usual days`,
        detail: `${s.name} at ${this.last[i].toFixed(s.digits)}`,
        symbol: s.symbol,
      }));
    }
  }

  /** Today's move in usual days. */
  private moveOf(i: number): number {
    const s = SECURITIES[i];
    const d = s.kind === "yield" ? this.last[i] - this.prevClose[i] : Math.log(this.last[i] / this.prevClose[i]);
    return d / this.sigma[i];
  }

  /* Orders -------------------------------------------------------------------------------- */

  private quoteSides(i: number): { bid: number; ask: number } {
    if (i === this.active && this.book) return { bid: bestBid(this.book), ask: bestAsk(this.book) };
    const s = SECURITIES[i];
    const p = this.last[i];
    const half = Math.max(s.tick, round(p * 0.00004 * Math.max(1, this.stress), s.digits));
    return { bid: round(p - half, s.digits), ask: round(p + half, s.digits) };
  }

  place(o: OrderTicket): OrderResult {
    const i = securityIndex(o.symbol);
    if (i < 0) return { ok: false, text: "Unknown instrument" };
    const s = SECURITIES[i];
    if (!s.tradable) return { ok: false, text: `${s.label} is for watching. Trade currencies or energy` };
    const qty = Math.floor(o.qty);
    if (!(qty > 0)) return { ok: false, text: "Enter a quantity above zero" };
    if (qty > s.max) return { ok: false, text: `Quantity is over the ${s.max.toLocaleString("en-US")} limit` };
    const { bid, ask } = this.quoteSides(i);
    if (o.type === "limit") {
      const limit = o.limit ?? NaN;
      if (!(limit > 0)) return { ok: false, text: "Enter a limit price" };
      const marketable = o.side === "buy" ? ask <= limit : bid >= limit;
      if (!marketable) {
        this.ids += 1;
        this.orders.unshift({ id: this.ids, t: this.clock, symbol: o.symbol, side: o.side, qty, limit: round(limit, s.digits) });
        this.tradeVersion += 1;
        return { ok: true, text: `Limit order working: ${o.side} ${qty.toLocaleString("en-US")} ${s.label} at ${limit.toFixed(s.digits)}` };
      }
    }
    // Big orders walk the book a little.
    const spread = Math.max(s.tick, ask - bid);
    const slip = spread * Math.floor(qty / (s.lot * 4));
    const price = round(o.side === "buy" ? ask + slip : bid - slip, s.digits);
    this.fill(i, o.side, qty, price);
    return { ok: true, text: `${o.side === "buy" ? "Bought" : "Sold"} ${qty.toLocaleString("en-US")} ${s.label} at ${price.toFixed(s.digits)}` };
  }

  cancel(id: number): void {
    const before = this.orders.length;
    this.orders = this.orders.filter((o) => o.id !== id);
    if (this.orders.length !== before) this.tradeVersion += 1;
  }

  private workOrders(): void {
    if (!this.orders.length) return;
    const keep: Order[] = [];
    for (const o of this.orders) {
      const i = securityIndex(o.symbol);
      const { bid, ask } = this.quoteSides(i);
      if (o.side === "buy" ? ask <= o.limit : bid >= o.limit) this.fill(i, o.side, o.qty, o.limit);
      else keep.push(o);
    }
    if (keep.length !== this.orders.length) {
      this.orders = keep;
      this.tradeVersion += 1;
    }
  }

  private fill(i: number, side: "buy" | "sell", qty: number, price: number): void {
    const s = SECURITIES[i];
    const signed = side === "buy" ? qty : -qty;
    const p = this.positions.get(i) ?? { qty: 0, avg: price, realised: 0, dayAvg: price, dayRealised: 0 };
    const [nq, avg, realised] = apply(s, p.qty, p.avg, p.realised, signed, price);
    const [, dayAvg, dayRealised] = apply(s, p.qty, p.dayAvg, p.dayRealised, signed, price);
    this.positions.set(i, { qty: nq, avg, realised, dayAvg, dayRealised });
    this.ids += 1;
    this.fills.unshift({ id: this.ids, t: this.clock, symbol: s.symbol, side, qty, price });
    if (this.fills.length > 20) this.fills.pop();
    this.tradeVersion += 1;
    this.alert({ id: "fill", status: "normal", title: `${side === "buy" ? "Bought" : "Sold"} ${qty.toLocaleString("en-US")} ${s.label}`, detail: `Filled at ${price.toFixed(s.digits)}`, symbol: s.symbol, panel: "blotter" });
  }

  /* Reads ---------------------------------------------------------------------------------- */

  quote(symbol: string): Quote {
    const i = Math.max(0, securityIndex(symbol));
    const s = SECURITIES[i];
    const last = this.last[i];
    const pc = this.prevClose[i];
    const { bid, ask } = this.quoteSides(i);
    return {
      symbol: s.symbol,
      last,
      prevClose: pc,
      change: changeOf(s, last, pc),
      move: this.moveOf(i),
      open: this.open[i],
      high: this.high[i],
      low: this.low[i],
      avg: this.sumP[i] / this.sumN,
      bid,
      ask,
    };
  }

  quotes(): Quote[] {
    return SYMBOLS.map((s) => this.quote(s));
  }

  yieldAt(k: number): number {
    return this.last[TENOR_LINE[k]];
  }

  curve(): number[] {
    return TENORS.map((_, k) => round(this.yieldAt(k), 3));
  }

  /** The real curve a month of business days before the replayed day. */
  curveMonth(): number[] {
    return TENORS.map((t) => tenorAt(t, this.day - MONTH_DAYS));
  }

  /** The real curve at the day before's close. */
  curvePrev(): number[] {
    return TENORS.map((t) => tenorAt(t, this.day - 1));
  }

  /** Dollars per unit of each currency, now and at the day before's close. */
  fxRates(prev = false): number[] {
    return CURRENCIES.map((c) => {
      if (c === "USD") return 1;
      const { symbol, invert } = FX_SOURCE[c];
      const i = securityIndex(symbol);
      const v = prev ? this.prevClose[i] : this.last[i];
      return invert ? 1 / v : v;
    });
  }

  /** At-the-money volatility in percent for one, three and six months: real realised volatility, stirred by the day. */
  atmTerm(i: number): number[] {
    const r = realised(SECURITIES[i], this.day);
    const stir = 1 + 0.35 * (this.stress - 1);
    return [r[0] * stir ** 1.1, r[1] * stir ** 0.7, r[2] * stir ** 0.4];
  }

  /** A model smile across strikes from 80% to 120% of spot, for each expiry. */
  smile(symbol: string): number[][] {
    const i = Math.max(0, securityIndex(symbol));
    const stir = Math.sqrt(1 + 0.35 * (this.stress - 1));
    const atm = this.atmTerm(i);
    const skew = [0.35, 0.25, 0.18];
    const curve = [1.6, 1.1, 0.75];
    return atm.map((a, e) =>
      [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2].map((m) => {
        const k = 1 - m;
        return Math.round(a * (1 + skew[e] * stir * k + curve[e] * k * k) * 10) / 10;
      }),
    );
  }

  positionRows(): PositionRow[] {
    const rows: PositionRow[] = [];
    for (const [i, p] of this.positions) {
      if (p.qty === 0 && p.realised === 0) continue;
      const s = SECURITIES[i];
      const last = this.last[i];
      rows.push({
        symbol: s.symbol,
        label: s.label,
        qty: p.qty,
        avg: p.avg,
        last,
        value: exposure(s, p.qty, last),
        dayPnl: pnlOf(s, p.qty, p.dayAvg, last) + p.dayRealised,
        totalPnl: pnlOf(s, p.qty, p.avg, last) + p.realised,
        change: changeOf(s, last, this.prevClose[i]),
      });
    }
    return rows.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  }

  risk(): Risk {
    let gross = 0;
    let usd = 0;
    let energy = 0;
    let dayPnl = 0;
    let totalPnl = 0;
    const e = TRADABLE.map(() => 0);
    for (const [i, p] of this.positions) {
      const s = SECURITIES[i];
      const last = this.last[i];
      const v = exposure(s, p.qty, last);
      gross += Math.abs(v);
      if (s.group === "Currencies") usd += s.perUsd ? p.qty : -p.qty * last;
      else energy += v;
      dayPnl += pnlOf(s, p.qty, p.dayAvg, last) + p.dayRealised;
      totalPnl += pnlOf(s, p.qty, p.avg, last) + p.realised;
      e[TRADABLE.indexOf(i)] = v * this.sigma[i];
    }
    let variance = 0;
    for (let a = 0; a < e.length; a += 1) for (let b = 0; b < e.length; b += 1) variance += e[a] * e[b] * (this.corr[a]?.[b] ?? (a === b ? 1 : 0));
    const var95 = 1.65 * Math.sqrt(Math.max(0, variance)) * (1 + 0.3 * Math.max(0, this.stress - 1));
    return { gross, usd, energy, var95, dayPnl, totalPnl };
  }

  /** Header line: what is happening right now. */
  headline(): { status: Status; title: string; detail: string } {
    const y2 = this.last[KEY.y2];
    const y2chg = (y2 - this.prevClose[KEY.y2]) * 100;
    const d = this.decision;
    if (d && !this.decided) {
      const r = rangeBefore(d.date);
      const mins = Math.max(0, Math.ceil((DECISION_S - this.clock) / 60));
      return { status: "normal", title: "Fed decision due at 14:00", detail: `Target ${rangeText(r.low, r.high)}, out in ${mins} min` };
    }
    const bp = `${y2chg >= 0 ? "+" : "−"}${Math.abs(Math.round(y2chg))} bp`;
    if (d) {
      const title = d.change > 0 ? `Fed raises rates to ${rangeText(d.low, d.high)}` : d.change < 0 ? `Fed cuts rates to ${rangeText(d.low, d.high)}` : `Fed holds at ${rangeText(d.low, d.high)}`;
      return { status: this.stress > 1.6 ? "watch" : "normal", title, detail: `Two-year at ${y2.toFixed(2)}%, ${bp} on the day` };
    }
    let top = 0;
    for (let i = 1; i < N; i += 1) if (Math.abs(this.moveOf(i)) > Math.abs(this.moveOf(top))) top = i;
    const s = SECURITIES[top];
    const chg = changeOf(s, this.last[top], this.prevClose[top]);
    const amount = s.kind === "yield" ? `${chg >= 0 ? "+" : "−"}${Math.abs(Math.round(chg))} bp` : `${chg >= 0 ? "+" : "−"}${Math.abs(chg).toFixed(1)}%`;
    return { status: Math.abs(this.moveOf(top)) >= 3 ? "watch" : "normal", title: `Replaying ${WEEKDAYS[new Date(TIMES[this.day]).getDay()]}, ${shortDate(this.date)}`, detail: `Biggest move ${s.label}, ${amount} on the day` };
  }

  /** The year's Fed decisions, with the replayed day's marked. */
  calendar(): { id: string; time: string; name: string; range: string; actual: string; change: string; state: "done" | "next" | "later" | "now" }[] {
    let nextFound = false;
    return meetings().map((m) => {
      const today = m.date === this.date;
      let state: "done" | "next" | "later" | "now" = m.date < this.date || (today && this.decided) ? "done" : "later";
      if (today && this.decided) state = "now";
      if (state === "later" && !nextFound) {
        nextFound = true;
        state = "next";
      }
      const out = state === "later" || state === "next";
      const mins = Math.ceil((DECISION_S - this.clock) / 60);
      return {
        id: m.date,
        time: shortDate(m.date),
        name: m.change > 0 ? `Raised ${m.change} bp` : m.change < 0 ? `Cut ${-m.change} bp` : "Held",
        range: rangeText(m.low, m.high),
        actual: out && today && mins <= 90 ? `${Math.max(1, mins)} min` : "",
        change: out ? "" : m.change === 0 ? "Hold" : `${m.change > 0 ? "+" : "−"}${Math.abs(m.change)} bp`,
        state,
      };
    });
  }

  /** Intraday sample index of a simulated time. */
  static sampleAt(t: number): number {
    return Math.round((t - OPEN_S) / SAMPLE_S);
  }
}

export function signedMoney(v: number): string {
  return `${v < 0 ? "−" : "+"}${compactMoney(Math.abs(v))}`;
}

export function compactMoney(v: number): string {
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${sign}$${Math.round(a / 1e3)}K`;
  return `${sign}$${Math.round(a)}`;
}
