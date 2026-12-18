import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";
import { bestAsk, bestBid, clockLabel, openBook, stepBook, type Book } from "@/components/dashboards/TradingDesk.book";
import { gaussian, GROUPS, market, SECURITIES, securityIndex, SYMBOLS, type Group } from "@/components/dashboards/TradingDesk.data";
import {
  CALENDAR,
  CALM,
  CLOSE_S,
  COMPANY_NEWS,
  CURRENCIES,
  CURVE_CLOSE,
  CURVE_SHOCK,
  DECISION_S,
  FX_CLOSE,
  FX_SHOCK,
  INDICES,
  MACRO_NEWS,
  OPEN_S,
  PHASES,
  POLICY,
  SCENARIO_DECISION,
  SCENARIO_LEAD,
  SCENARIO_S,
  SCRIPT,
  shockAt,
  SLOPE,
  TEN_YEAR,
  TWO_YEAR,
  type Sentiment,
  type Shock,
} from "@/components/dashboards/TradingDesk.world";

/**
 * The desk's market model. One driver steps it on the shared clock; every panel reads what it needs
 * at its own pace, so a tick never re-renders the whole dashboard.
 */

/** Real milliseconds per step, and simulated seconds per step: the session runs ten times faster than real time. */
export const STEP_MS = 500;
export const STEP_S = 5;
/** Simulated seconds between intraday samples. */
export const SAMPLE_S = 15;
/** Simulated seconds between KPI sparkline points. */
const KPI_S = 30;
const KPI_POINTS = 60;
const STEPS_PER_DAY = (CLOSE_S - OPEN_S) / STEP_S;
const START_S = 13 * 3600 + 20 * 60;
const SEED = 114;
const SCENARIO_SEED = 71;

export const VBASE = 14.2;
const SIG_M = 0.00016;
const SIG_SECTOR = 0.00012;
const SIG_FX = 0.00009;
const SIG_INDEX = 0.0001;
const MARKET_DAILY = 0.011;
export const VAR_LIMIT = 650_000;
/** Held names raise an alert when they move this much in a day. */
const MOVE_ALERT = 0.06;
const LOSS_WATCH = -300_000;
const LOSS_CRITICAL = -600_000;
/** Warm-up runs in bigger steps: three normal steps at a time. */
const WARM_K = SAMPLE_S / STEP_S;

const round2 = (n: number) => Math.round(n * 100) / 100;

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

interface Position {
  qty: number;
  avg: number;
  openQty: number;
  cash: number;
  realised: number;
}

export interface Quote {
  symbol: string;
  last: number;
  prevClose: number;
  change: number;
  changePct: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  /** Day volume against a normal day at this time. */
  relVolume: number;
  vwap: number;
  bid: number;
  ask: number;
}

export interface PositionRow {
  symbol: string;
  name: string;
  qty: number;
  avg: number;
  last: number;
  value: number;
  dayPnl: number;
  totalPnl: number;
  changePct: number;
}

export interface Risk {
  gross: number;
  net: number;
  betaNet: number;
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

/** Where the desk starts each session: dollar value at yesterday's close, and cost against that close. */
const BOOK: { symbol: string; value: number; cost: number }[] = [
  { symbol: "QBYT", value: 4_500_000, cost: 0.88 },
  { symbol: "NOVA", value: 4_000_000, cost: 0.94 },
  { symbol: "MRDX", value: 3_800_000, cost: 0.97 },
  { symbol: "VYNT", value: 3_200_000, cost: 1.03 },
  { symbol: "ZENT", value: 2_600_000, cost: 0.91 },
  { symbol: "LUXA", value: 2_000_000, cost: 0.95 },
  { symbol: "FJRD", value: 1_800_000, cost: 1.01 },
  { symbol: "VRDA", value: -3_800_000, cost: 1.02 },
  { symbol: "CLRA", value: -2_600_000, cost: 1.06 },
];

/** The morning's notes, already in the alert rail when the session opens. */
const MORNING: DeskAlert[] = [
  { id: "retail", t: 8.5 * 3600, status: "normal", title: "Retail sales beat forecasts", detail: "Up 0.4% in the month against 0.3% expected", panel: "calendar" },
  { id: "sentiment", t: 10 * 3600, status: "normal", title: "Consumer sentiment above forecast", detail: "71.2 against 70.5 expected", panel: "calendar" },
  { id: "auction", t: 13 * 3600, status: "normal", title: "10-year auction sold at 4.19%", detail: "Up from 4.11% at the last sale", panel: "curve" },
];

const GROUP_INDEX = new Map<Group, number>(GROUPS.map((g, i) => [g, i]));
const N = SECURITIES.length;

export class Desk {
  epoch = 0;
  version = 0;
  clock = START_S;
  /** Seconds into the scenario, or null when it is not running. */
  scenario: number | null = null;
  decision: "pending" | "hold" | "hike" = "pending";
  newsVersion = 0;
  alertVersion = 0;
  tradeVersion = 0;
  active = 0;
  book: Book | null = null;
  news: NewsItem[] = [];
  alerts: DeskAlert[] = [];
  markers: Marker[] = [];
  fills: Fill[] = [];
  orders: Order[] = [];
  /** Intraday prices and VWAP for every security, one sample every `SAMPLE_S` from the open. */
  pathP: number[][] = [];
  pathV: number[][] = [];
  kpiPath: { eq: number[]; vix: number[]; y2: number[]; y10: number[]; eur: number[]; pnl: number[] } = { eq: [], vix: [], y2: [], y10: [], eur: [], pnl: [] };
  vix = VBASE;
  /** Vol index at the open, for the day's change. */
  vixOpen = VBASE;

  private rand: () => number = Math.random;
  private z: () => number = Math.random;
  private bookRand: () => number = Math.random;
  private bookZ: () => number = Math.random;
  private shock: Shock = CALM;
  private m = 0;
  private vb = VBASE;
  private rLevel = 0;
  private rSlope = 0;
  private fx: number[] = [];
  private sector: number[] = [];
  private logP: number[] = [];
  private last: number[] = [];
  private prevClose: number[] = [];
  private open: number[] = [];
  private high: number[] = [];
  private low: number[] = [];
  private dayVol: number[] = [];
  private vwapN: number[] = [];
  private vwapD: number[] = [];
  private idx: number[] = [];
  private positions = new Map<number, Position>();
  private fired = new Map<string, number>();
  private ids = 0;
  private warm = false;

  constructor(seed = SEED) {
    this.reset(seed, START_S);
  }

  /* Session ----------------------------------------------------------------------------- */

  private reset(seed: number, start: number): void {
    this.epoch += 1;
    this.rand = rng(seed);
    this.z = gaussian(this.rand);
    this.clock = OPEN_S;
    this.scenario = null;
    this.decision = "pending";
    this.shock = CALM;
    this.m = this.z() * 0.002;
    this.vb = VBASE + this.z() * 0.4;
    this.vix = this.vb;
    this.vixOpen = this.vb;
    this.rLevel = this.z() * 1.5;
    this.rSlope = this.z() * 0.8;
    this.fx = CURRENCIES.map((c, i) => Math.log(FX_CLOSE[c]) + (i === 0 ? 0 : this.z() * 0.001));
    this.sector = GROUPS.map(() => this.z() * 0.002);
    this.prevClose = SYMBOLS.map((s) => market(s).bars[market(s).bars.length - 1].c);
    this.logP = SECURITIES.map((s, i) => Math.log(this.prevClose[i]) + s.beta * this.m + this.sector[GROUP_INDEX.get(s.group) ?? 0] + this.z() * s.vol * 0.4);
    this.last = this.logP.map((l) => round2(Math.exp(l)));
    this.open = this.last.slice();
    this.high = this.last.slice();
    this.low = this.last.slice();
    this.dayVol = SECURITIES.map((s) => s.volume * 0.012);
    this.vwapN = this.last.map((p, i) => p * this.dayVol[i]);
    this.vwapD = this.dayVol.slice();
    this.idx = INDICES.map((x, i) => Math.log(x.close) + (i === 0 ? this.m : x.beta * this.m + this.z() * 0.002));
    this.pathP = this.last.map((p) => [p]);
    this.pathV = this.last.map((p) => [p]);
    this.kpiPath = { eq: [], vix: [], y2: [], y10: [], eur: [], pnl: [] };
    this.news = [];
    this.alerts = [];
    this.markers = [];
    this.fills = [];
    this.orders = [];
    this.fired = new Map();
    this.positions = new Map(
      BOOK.map((b) => {
        const i = securityIndex(b.symbol);
        const pc = this.prevClose[i];
        const qty = Math.round(b.value / pc / 100) * 100;
        return [i, { qty, avg: round2(pc * b.cost), openQty: qty, cash: 0, realised: 0 }];
      }),
    );
    this.warm = true;
    while (this.clock + SAMPLE_S <= start) this.advance(WARM_K);
    while (this.clock < start) this.advance(1);
    // Anything already true at the start is part of the morning, not news: mark it without raising alerts.
    this.checkAlerts();
    this.warm = false;
    for (const m of MORNING) {
      this.ids += 1;
      this.alerts.unshift({ ...m, id: `${m.id}-${this.ids}` });
    }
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
    if (this.clock >= CLOSE_S - STEP_S) {
      // The simulated session has run to the close. Start the afternoon again.
      this.reset(SEED + this.epoch, START_S);
      return;
    }
    this.advance(1);
  }

  startScenario(seed = SCENARIO_SEED): void {
    this.reset(seed, DECISION_S - SCENARIO_LEAD);
    this.scenario = 0;
    this.version += 1;
  }

  stopScenario(): void {
    if (this.scenario === null) return;
    this.scenario = null;
    // Levels stay where the shock left them; only the extra turbulence fades.
    this.shock = { ...this.shock, thin: 1, act: 1 };
    this.version += 1;
  }

  setActive(symbol: string): void {
    const i = securityIndex(symbol);
    if (i < 0 || i === this.active) return;
    this.active = i;
    this.openActive(i);
    this.version += 1;
  }

  private openActive(i: number): void {
    const s = SECURITIES[i];
    this.bookRand = rng(s.seed * 31 + this.epoch * 7);
    this.bookZ = gaussian(this.bookRand);
    let book = openBook(s.symbol, this.last[i], s.volume, this.clock - 60, this.bookZ);
    for (let k = 0; k < 12; k += 1) book = stepBook(book, { anchor: this.last[i], clock: this.clock - 60 + (k + 1) * 5, thin: 1, activity: 1 }, this.bookRand, this.bookZ);
    this.book = book;
  }

  /* Model -------------------------------------------------------------------------------- */

  /** Moves the model on by `k` steps. The warm-up uses bigger steps with noise scaled to match. */
  private advance(k: number): void {
    const z = this.z;
    const r = Math.sqrt(k);
    const before = this.shock;
    const now = this.scenario !== null ? shockAt(this.scenario) : this.shock;
    this.shock = now;
    const dEq = now.eq - before.eq;
    const dRate = now.rate - before.rate;
    const dUsd = now.usd - before.usd;
    let bump = 0;

    if (this.decision === "pending") {
      if (this.scenario !== null && this.scenario >= SCENARIO_DECISION) this.decide("hike");
      else if (this.scenario === null && this.clock + STEP_S * k >= DECISION_S) {
        this.decide("hold");
        bump = 0.0015;
        this.rLevel -= 1.5;
      }
    }

    this.clock += STEP_S * k;
    const vm = this.vix / VBASE;
    const dmNoise = SIG_M * z() * vm * r;
    const dm = dmNoise + dEq + bump;
    this.m += dm;
    this.vb += 0.003 * k * (VBASE - this.vb) - 60 * dmNoise + 0.025 * z() * r;
    this.vix = Math.max(9, this.vb + now.vol);

    const dLevel = 0.08 * z() * Math.sqrt(vm) * r;
    const dSlope = 0.04 * z() * r;
    this.rLevel += dLevel;
    this.rSlope += dSlope;
    const dy2 = dLevel + dSlope * SLOPE[TWO_YEAR] + dRate * CURVE_SHOCK[TWO_YEAR];

    for (let c = 1; c < CURRENCIES.length; c += 1) this.fx[c] += SIG_FX * z() * vm * r + dUsd * FX_SHOCK[CURRENCIES[c]];
    const dSector = GROUPS.map(() => SIG_SECTOR * z() * vm * r);
    for (let g = 0; g < GROUPS.length; g += 1) this.sector[g] += dSector[g];

    for (let i = 0; i < N; i += 1) {
      const s = SECURITIES[i];
      const sig = s.vol * 0.0105 * r;
      const d = s.beta * dm + s.rate * 1e-4 * dy2 + dSector[GROUP_INDEX.get(s.group) ?? 0] + sig * z() * vm;
      this.logP[i] += d;
      if (i !== this.active || !this.book) this.last[i] = round2(Math.exp(this.logP[i]));
      const dv = ((s.volume * k) / STEPS_PER_DAY) * now.act * (0.5 + this.rand()) * (1 + Math.min(3, Math.abs(d) / sig) * 0.25);
      this.dayVol[i] += dv;
      this.vwapN[i] += this.last[i] * dv;
      this.vwapD[i] += dv;
    }
    this.idx[0] = Math.log(INDICES[0].close) + this.m;
    for (let j = 1; j < INDICES.length; j += 1) this.idx[j] += INDICES[j].beta * dm + SIG_INDEX * z() * vm * r;

    if (!this.warm && this.book) {
      const a = this.active;
      this.book = stepBook(this.book, { anchor: Math.exp(this.logP[a]), clock: this.clock, thin: now.thin, activity: now.act }, this.bookRand, this.bookZ);
      this.last[a] = round2(this.book.last);
    }
    for (let i = 0; i < N; i += 1) {
      if (this.last[i] > this.high[i]) this.high[i] = this.last[i];
      if (this.last[i] < this.low[i]) this.low[i] = this.last[i];
    }

    const since = this.clock - OPEN_S;
    if (since % SAMPLE_S === 0) {
      for (let i = 0; i < N; i += 1) {
        this.pathP[i].push(this.last[i]);
        this.pathV[i].push(round2(this.vwapN[i] / this.vwapD[i]));
      }
    }
    if (since % KPI_S === 0) {
      // New arrays rather than pushes, so a reader can tell by reference whether a sparkline changed.
      const k = this.kpiPath;
      const add = (arr: number[], v: number) => [...arr.slice(-(KPI_POINTS - 1)), v];
      this.kpiPath = {
        eq: add(k.eq, this.indexLevel(0)),
        vix: add(k.vix, this.vix),
        y2: add(k.y2, this.yieldAt(TWO_YEAR)),
        y10: add(k.y10, this.yieldAt(TEN_YEAR)),
        eur: add(k.eur, Math.exp(this.fx[1])),
        pnl: add(k.pnl, this.risk().dayPnl),
      };
    }

    if (this.rand() < k / 90) this.randomNews();
    if (this.scenario !== null) {
      const prev = this.scenario - STEP_MS / 1000;
      for (const line of SCRIPT) if (line.at > prev && line.at <= this.scenario) this.pushNews(line);
    }
    if (!this.warm) {
      this.workOrders();
      this.checkAlerts();
    }
    this.version += 1;
  }

  private decide(kind: "hold" | "hike"): void {
    this.decision = kind;
    const t = this.scenario !== null ? DECISION_S : this.clock;
    this.markers.push({ t, label: kind === "hike" ? "Rate hike" : "Rates on hold" });
    if (kind === "hike") {
      this.alert({ id: "decision", status: "critical", title: "Surprise rate hike", detail: `Rates up 0.50 points to ${(POLICY + 0.5).toFixed(2)}%. A hold was expected`, panel: "calendar" });
    } else {
      this.alert({ id: "decision", status: "normal", title: "Rates on hold", detail: `Held at ${POLICY.toFixed(2)}%, as expected`, panel: "calendar" });
      this.pushNews({ text: "Central bank holds rates, as expected", source: "Wire", tags: ["RATES"], sentiment: 0, breaking: true });
    }
  }

  private randomNews(): void {
    if (this.rand() < 0.22) {
      this.pushNews(MACRO_NEWS[Math.floor(this.rand() * MACRO_NEWS.length)]);
      return;
    }
    const i = Math.floor(this.rand() * N);
    const s = SECURITIES[i];
    const chg = this.last[i] / this.prevClose[i] - 1;
    // Lean the story towards the way the stock is moving.
    const pool = COMPANY_NEWS.filter((n) => (chg > 0.01 ? n.sentiment >= 0 : chg < -0.01 ? n.sentiment <= 0 : true));
    const pick = pool[Math.floor(this.rand() * pool.length)];
    this.pushNews({ text: pick.text.replace("{name}", s.name), source: pick.source, tags: [s.symbol], sentiment: pick.sentiment });
  }

  private pushNews(h: { text: string; source: string; tags: string[]; sentiment: Sentiment; breaking?: boolean }): void {
    this.ids += 1;
    this.news.unshift({ id: this.ids, t: this.clock, text: h.text, source: h.source, tags: h.tags, sentiment: h.sentiment, breaking: !!h.breaking });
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
    const v = this.vix;
    this.rule("vix", v >= 25 ? 2 : v >= 20 ? 1 : 0, v < 18, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `Vol index above ${l === 2 ? 25 : 20}`,
      detail: `Now ${v.toFixed(1)}, up ${(v - this.vixOpen).toFixed(1)} today`,
      panel: "vol",
    }));
    const y2 = (this.yieldAt(TWO_YEAR) - CURVE_CLOSE[TWO_YEAR]) * 100;
    this.rule("y2", y2 >= 30 ? 2 : y2 >= 15 ? 1 : 0, y2 < 10, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `Two-year yield up ${Math.round(y2)} bp today`,
      detail: `Now ${this.yieldAt(TWO_YEAR).toFixed(2)}%`,
      panel: "curve",
    }));
    const eq = this.indexLevel(0) / INDICES[0].close - 1;
    this.rule("eq", eq <= -0.025 ? 2 : eq <= -0.015 ? 1 : 0, eq > -0.01, (l) => ({
      status: l === 2 ? "critical" : "watch",
      title: `US large cap down ${Math.abs(eq * 100).toFixed(1)}% today`,
      detail: `Now ${this.indexLevel(0).toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`,
      panel: "world",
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
    const inverted = term[0] > term[2] + 0.5 ? 1 : 0;
    this.rule("term", inverted, term[0] < term[2], () => ({
      status: "watch",
      title: "Volatility curve inverted",
      detail: `One-month ${term[0].toFixed(1)}% above six-month ${term[2].toFixed(1)}%`,
      panel: "vol",
    }));
    for (const [i, p] of this.positions) {
      if (p.qty === 0) continue;
      const chg = this.last[i] / this.prevClose[i] - 1;
      const s = SECURITIES[i];
      this.rule(`move-${s.symbol}`, Math.abs(chg) >= MOVE_ALERT ? 1 : 0, false, () => ({
        status: "watch",
        title: `${s.symbol} ${chg >= 0 ? "up" : "down"} ${Math.abs(chg * 100).toFixed(1)}% today`,
        detail: `${s.name} at $${this.last[i].toFixed(2)}`,
        symbol: s.symbol,
      }));
    }
  }

  /* Orders -------------------------------------------------------------------------------- */

  private quoteSides(i: number): { bid: number; ask: number } {
    if (i === this.active && this.book) return { bid: bestBid(this.book), ask: bestAsk(this.book) };
    const p = this.last[i];
    const half = Math.max(0.01, round2(p * 0.0002 * this.shock.thin));
    return { bid: round2(p - half), ask: round2(p + half) };
  }

  place(o: OrderTicket): OrderResult {
    const i = securityIndex(o.symbol);
    if (i < 0) return { ok: false, text: "Unknown security" };
    const qty = Math.floor(o.qty);
    if (!(qty > 0)) return { ok: false, text: "Enter a quantity above zero" };
    if (qty > 1_000_000) return { ok: false, text: "Quantity is over the 1,000,000 share limit" };
    const { bid, ask } = this.quoteSides(i);
    if (o.type === "limit") {
      const limit = o.limit ?? NaN;
      if (!(limit > 0)) return { ok: false, text: "Enter a limit price" };
      const marketable = o.side === "buy" ? ask <= limit : bid >= limit;
      if (!marketable) {
        this.ids += 1;
        this.orders.unshift({ id: this.ids, t: this.clock, symbol: o.symbol, side: o.side, qty, limit: round2(limit) });
        this.tradeVersion += 1;
        return { ok: true, text: `Limit order working: ${o.side} ${qty.toLocaleString("en-US")} ${o.symbol} at $${limit.toFixed(2)}` };
      }
    }
    // Big orders walk the book a little.
    const spread = Math.max(0.01, ask - bid);
    const slip = round2(spread * Math.floor(qty / 20_000));
    const price = o.side === "buy" ? round2(ask + slip) : round2(bid - slip);
    this.fill(i, o.side, qty, price);
    return { ok: true, text: `${o.side === "buy" ? "Bought" : "Sold"} ${qty.toLocaleString("en-US")} ${o.symbol} at $${price.toFixed(2)}` };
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
    const signed = side === "buy" ? qty : -qty;
    const p = this.positions.get(i) ?? { qty: 0, avg: 0, openQty: 0, cash: 0, realised: 0 };
    p.cash += signed * price;
    if (p.qty === 0 || Math.sign(p.qty) === Math.sign(signed)) {
      p.avg = (p.avg * Math.abs(p.qty) + price * qty) / (Math.abs(p.qty) + qty);
      p.qty += signed;
    } else {
      const closing = Math.min(qty, Math.abs(p.qty));
      p.realised += closing * (price - p.avg) * Math.sign(p.qty);
      const before = p.qty;
      p.qty += signed;
      if (p.qty !== 0 && Math.sign(p.qty) !== Math.sign(before)) p.avg = price;
    }
    this.positions.set(i, p);
    this.ids += 1;
    const symbol = SYMBOLS[i];
    this.fills.unshift({ id: this.ids, t: this.clock, symbol, side, qty, price });
    if (this.fills.length > 20) this.fills.pop();
    this.tradeVersion += 1;
    this.alert({ id: "fill", status: "normal", title: `${side === "buy" ? "Bought" : "Sold"} ${qty.toLocaleString("en-US")} ${symbol}`, detail: `Filled at $${price.toFixed(2)}`, symbol, panel: "blotter" });
  }

  /* Reads ---------------------------------------------------------------------------------- */

  quote(symbol: string): Quote {
    const i = Math.max(0, securityIndex(symbol));
    const last = this.last[i];
    const pc = this.prevClose[i];
    const { bid, ask } = this.quoteSides(i);
    const elapsed = Math.max(0.05, (this.clock - OPEN_S) / (CLOSE_S - OPEN_S));
    return {
      symbol: SYMBOLS[i],
      last,
      prevClose: pc,
      change: last - pc,
      changePct: last / pc - 1,
      open: this.open[i],
      high: this.high[i],
      low: this.low[i],
      volume: this.dayVol[i],
      relVolume: this.dayVol[i] / (SECURITIES[i].volume * elapsed),
      vwap: this.vwapN[i] / this.vwapD[i],
      bid,
      ask,
    };
  }

  quotes(): Quote[] {
    return SYMBOLS.map((s) => this.quote(s));
  }

  indexLevel(j: number): number {
    return Math.exp(this.idx[j]);
  }

  yieldAt(k: number): number {
    return CURVE_CLOSE[k] + (this.rLevel + this.rSlope * SLOPE[k] + this.shock.rate * CURVE_SHOCK[k]) / 100;
  }

  curve(): number[] {
    return CURVE_CLOSE.map((_, k) => Math.round(this.yieldAt(k) * 1000) / 1000);
  }

  /** Dollars per unit of each currency. */
  fxRates(): number[] {
    return this.fx.map((l) => Math.exp(l));
  }

  /** At-the-money implied volatility, in percent, for one, three and six months. */
  atmTerm(i: number): number[] {
    const base = SECURITIES[i].vol * Math.sqrt(252) * 100;
    const stress = this.vix / VBASE;
    return [base * 0.95 * stress ** 1.1, base * stress ** 0.7, base * 1.05 * stress ** 0.4];
  }

  /** Implied volatility across strikes from 80% to 120% of spot, for each expiry. */
  smile(symbol: string): number[][] {
    const i = Math.max(0, securityIndex(symbol));
    const stress = Math.sqrt(this.vix / VBASE);
    const atm = this.atmTerm(i);
    const skew = [0.62, 0.42, 0.3];
    const curve = [1.6, 1.1, 0.75];
    return atm.map((a, e) =>
      [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2].map((m) => {
        const k = 1 - m;
        return Math.round(a * (1 + skew[e] * stress * k + curve[e] * k * k) * 10) / 10;
      }),
    );
  }

  positionRows(): PositionRow[] {
    const rows: PositionRow[] = [];
    for (const [i, p] of this.positions) {
      if (p.qty === 0 && p.realised === 0 && p.cash === 0) continue;
      const last = this.last[i];
      rows.push({
        symbol: SYMBOLS[i],
        name: SECURITIES[i].name,
        qty: p.qty,
        avg: p.avg,
        last,
        value: p.qty * last,
        dayPnl: p.qty * last - p.openQty * this.prevClose[i] - p.cash,
        totalPnl: p.qty * (last - p.avg) + p.realised,
        changePct: last / this.prevClose[i] - 1,
      });
    }
    return rows.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  }

  risk(): Risk {
    let gross = 0;
    let net = 0;
    let betaNet = 0;
    let idio = 0;
    let dayPnl = 0;
    let totalPnl = 0;
    for (const [i, p] of this.positions) {
      const s = SECURITIES[i];
      const value = p.qty * this.last[i];
      gross += Math.abs(value);
      net += value;
      betaNet += value * s.beta;
      idio += (value * s.vol * 0.8) ** 2;
      dayPnl += value - p.openQty * this.prevClose[i] - p.cash;
      totalPnl += p.qty * (this.last[i] - p.avg) + p.realised;
    }
    const var95 = 1.65 * Math.sqrt((betaNet * MARKET_DAILY) ** 2 + idio) * (this.vix / VBASE);
    return { gross, net, betaNet, var95, dayPnl, totalPnl };
  }

  /** Header line: what is happening right now. */
  headline(): { status: Status; title: string; detail: string } {
    if (this.scenario !== null) {
      let phase = PHASES[0];
      for (const p of PHASES) if (this.scenario >= p.from) phase = p;
      const status: Status = this.scenario < SCENARIO_DECISION ? "watch" : this.vix >= 25 ? "critical" : "watch";
      return { status, ...phase };
    }
    if (this.decision === "hike") return { status: this.vix >= 20 ? "watch" : "normal", title: "Markets digest the surprise hike", detail: "Yields hold most of the jump" };
    if (this.decision === "hold") return { status: "normal", title: "Rates on hold, markets steady", detail: "The decision matched forecasts" };
    const mins = Math.max(0, Math.ceil((DECISION_S - this.clock) / 60));
    return { status: "normal", title: "Markets steady ahead of the rate decision", detail: `Decision due at 14:00, in ${mins} min` };
  }

  calendar(): { id: string; time: string; region: string; name: string; actual: string; forecast: string; impact: 1 | 2 | 3; state: "done" | "next" | "later" | "surprise" }[] {
    let nextFound = false;
    return CALENDAR.map((e) => {
      let actual = e.actual ?? "";
      let state: "done" | "next" | "later" | "surprise" = this.clock >= e.t ? "done" : "later";
      if (e.id === "decision") {
        if (this.decision === "pending") state = "later";
        else {
          state = this.decision === "hike" ? "surprise" : "done";
          actual = `${(this.decision === "hike" ? POLICY + 0.5 : POLICY).toFixed(2)}%`;
        }
      }
      if (state === "later" && !nextFound) {
        nextFound = true;
        state = "next";
      }
      if (state === "next" || state === "later") {
        const mins = Math.ceil((e.t - this.clock) / 60);
        actual = mins <= 90 ? `${Math.max(1, mins)} min` : "";
      }
      return { id: e.id, time: clockLabel(e.t).slice(0, 5), region: e.region, name: e.name, actual, forecast: e.forecast ?? "", impact: e.impact, state };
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
