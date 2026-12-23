/**
 * What each panel shows, derived from the shop for the chosen brand, storefront, time range and
 * currency. Pure functions: the component memoises them on the inputs that matter.
 */
import type { Status } from "@/components/dashboards/kit";
import {
  BASE_EFF,
  BRANDS,
  brandOfCell,
  CHANNELS,
  cellOf,
  CLOCK_CITY,
  DAY,
  FLOOR,
  FX_EUR,
  NB,
  NCH,
  NK,
  NP,
  NS,
  NW,
  P95_LIMIT,
  PROVIDERS,
  SLA,
  STOREFRONTS,
  storeOfCell,
  targets,
  WAREHOUSES,
} from "@/components/dashboards/EcommerceOps.model";
import {
  cellsFor,
  coverOf,
  dayName,
  gmvAt,
  hhmm,
  hhmmss,
  liveCount,
  rowsBefore,
  SESSION_MIN,
  skuRevenue,
  stamp,
  stockOf,
  successFor,
  sumOf,
  type MinuteRow,
  type Range,
  type Shop,
} from "@/components/dashboards/EcommerceOps.sim";
import { COVER_MAX, LY_NAME, money, type BubblePoint, type Currency, type DeclinePoint, type MapPoint, type ParetoItem, type SitePoint } from "@/components/dashboards/EcommerceOps.charts";

export interface Lens {
  brand: number | null;
  store: number | null;
  range: Range;
  /** The moment the view shows: now, or the replay cursor. */
  end: number;
  cur: Currency;
}

const fxOf = (cur: Currency) => (cur === "EUR" ? FX_EUR : 1);
export const isLive = (l: Lens) => l.range !== "replay";

/** Minutes of history the hero stream shows. */
export const STREAM_MINUTES: Record<Range, number> = { live: 120, "1h": 60, "24h": 1440, replay: 120 };
/** Minutes behind KPI sparklines, the funnel, the Pareto and the map. */
const WINDOW_MINUTES: Record<Range, number> = { live: 60, "1h": 60, "24h": 1440, replay: 60 };

const avg = (a: number[]) => (a.length ? a.reduce((x, v) => x + v, 0) / a.length : 0);

/** Averages a long series down to about `max` points. */
function squeeze(values: number[], max = 96): number[] {
  if (values.length <= max) return values;
  const size = Math.ceil(values.length / max);
  const out: number[] = [];
  for (let i = 0; i < values.length; i += size) out.push(avg(values.slice(i, i + size)));
  return out;
}

const lyOrdersOf = (r: MinuteRow, cells: number[]) => {
  let v = 0;
  for (const c of cells) v += r.ly[c] / (BRANDS[brandOfCell(c)].aov * STOREFRONTS[storeOfCell(c)].aovF * 1.02);
  return v;
};

const oosOf = (r: MinuteRow, brand: number | null) => (brand === null ? r.oos.reduce((a, v) => a + v, 0) : r.oos[brand]);

// ---------------------------------------------------------------- KPIs

export interface Kpis {
  gmv: number;
  target: number;
  crossedAt: number | null;
  sales: number;
  salesLy: number;
  orders: number;
  ordersLy: number;
  conv: number;
  convHourAgo: number;
  aov: number;
  aovLy: number;
  pay: number;
  oos: number;
  oosHourAgo: number;
  visitors: number;
  visitorsHourAgo: number;
  spark: Record<"gmv" | "sales" | "orders" | "conv" | "aov" | "pay" | "oos" | "visitors", number[]>;
}

export function kpis(s: Shop, l: Lens): Kpis {
  const cells = cellsFor(l.brand, l.store);
  const fx = fxOf(l.cur);
  const live = isLive(l);
  const win = rowsBefore(s, l.end, WINDOW_MINUTES[l.range]);
  const last15 = rowsBefore(s, l.end, 15);
  const hourAgo = rowsBefore(s, l.end - 3600, 15);
  const last = win[win.length - 1];
  const day = Math.floor((l.end - 1) / DAY);
  const target = sumOf(targets(s.world, day), cells) * fx;

  const sales = (live ? sumOf(s.now.sales, cells) : last ? sumOf(last.sales, cells) : 0) * fx;
  const orders = live ? sumOf(s.now.orders, cells) : last ? sumOf(last.orders, cells) : 0;
  const sessions = live ? sumOf(s.now.sessions, cells) : last ? sumOf(last.sessions, cells) : 0;
  const salesLy = last ? sumOf(last.ly, cells) * fx : 0;
  const ordersLy = last ? lyOrdersOf(last, cells) : 0;

  const sum = (rows: MinuteRow[], pick: (r: MinuteRow) => Float32Array) => rows.reduce((a, r) => a + sumOf(pick(r), cells), 0);
  const conv = (rows: MinuteRow[]) => (sum(rows, (r) => r.orders) / Math.max(1, sum(rows, (r) => r.sessions))) * 100;
  const aovOf = (rows: MinuteRow[]) => (sum(rows, (r) => r.sales) / Math.max(1, sum(rows, (r) => r.orders))) * fx;
  const lyAov = last15.length ? (sum(last15, (r) => r.ly) / Math.max(1, last15.reduce((a, r) => a + lyOrdersOf(r, cells), 0))) * fx : 0;

  const payNow = live ? successFor(s.success, s.routed, cells).rate : last ? successFor(last.success, last.routed, cells).rate : 100;
  const gmv = (live && day === s.day ? sumOf(s.gmv, cells) : sumOf(gmvAt(s, l.end), cells)) * fx;

  // Sparklines across the window. GMV runs from midnight, so it starts from the total before the window.
  const day0 = day * DAY;
  let run = 0;
  for (const r of rowsBefore(s, win[0]?.t ?? l.end, 1440)) if (r.t >= day0) run += sumOf(r.sales, cells);
  const gmvSpark: number[] = [];
  for (const r of win) {
    if (r.t === day0) run = 0;
    run += sumOf(r.sales, cells);
    gmvSpark.push(run);
  }
  const visitorsHourAgo = hourAgo.length ? (sum(hourAgo, (r) => r.sessions) / hourAgo.length) * SESSION_MIN : 0;

  return {
    gmv,
    target,
    crossedAt: s.crossedAt !== null && s.crossedAt <= l.end ? s.crossedAt : null,
    sales,
    salesLy,
    orders,
    ordersLy,
    conv: conv(last15),
    convHourAgo: conv(hourAgo),
    aov: aovOf(last15),
    aovLy: lyAov,
    pay: payNow,
    oos: last ? oosOf(last, l.brand) : 0,
    oosHourAgo: hourAgo.length ? oosOf(hourAgo[hourAgo.length - 1], l.brand) : 0,
    visitors: sessions * SESSION_MIN,
    visitorsHourAgo,
    spark: {
      gmv: squeeze(gmvSpark),
      sales: squeeze(win.map((r) => sumOf(r.sales, cells))),
      orders: squeeze(win.map((r) => sumOf(r.orders, cells))),
      conv: squeeze(win.map((r) => (sumOf(r.orders, cells) / Math.max(1, sumOf(r.sessions, cells))) * 100)),
      aov: squeeze(win.map((r) => sumOf(r.sales, cells) / Math.max(1, sumOf(r.orders, cells)))),
      pay: squeeze(win.map((r) => successFor(r.success, r.routed, cells).rate)),
      oos: squeeze(win.map((r) => oosOf(r, l.brand))),
      visitors: squeeze(win.map((r) => sumOf(r.sessions, cells) * SESSION_MIN)),
    },
  };
}

export const payStatus = (v: number): Status => (v < FLOOR ? "critical" : v < SLA ? "watch" : "normal");

// ---------------------------------------------------------------- headline

export interface Headline {
  status: Status;
  title: string;
  detail: string;
}

export function headline(s: Shop, l: Lens, k: Kpis): Headline {
  const live = liveCount(l.end);
  const calm = {
    status: "normal" as Status,
    title: `Live in ${live} of ${NS} storefronts`,
    // GMV against target is the first KPI tile, so the detail line carries the clock instead.
    detail: k.crossedAt !== null ? `Daily target crossed at ${hhmm(k.crossedAt)}` : `${dayName(l.end)} ${hhmm(l.end)}, ${CLOCK_CITY} time`,
  };
  if (!isLive(l)) return { ...calm, title: `Replay of ${hhmm(l.end)}`, detail: calm.title };
  const worst = PROVIDERS.map((p, i) => ({ p, i, v: s.success[i] })).sort((a, b) => a.v - b.v)[0];
  if (worst.v < FLOOR)
    return {
      status: "critical",
      title: `${worst.p.name} failing at ${worst.v.toFixed(0)}%`,
      detail: s.route ? `Card traffic is moving to ${PROVIDERS[2].name}` : "The router moves card traffic after 4 minutes under 90%",
    };
  if (s.site.p95 > P95_LIMIT) return { status: "watch", title: `Page load p95 at ${s.site.p95.toFixed(1)} s`, detail: "Autoscaling adds web servers after 6 minutes" };
  if (worst.v < SLA) return { status: "watch", title: `${worst.p.name} at ${worst.v.toFixed(1)}%`, detail: `Below the ${SLA}% SLA` };
  if (s.route) return { status: "watch", title: `Card traffic on ${PROVIDERS[2].name}`, detail: `Waiting for ${PROVIDERS[0].name} to hold above 96%` };
  for (const id of s.top) {
    const sku = s.world.skus[id];
    if (stockOf(s, id) <= 0.5) return { status: "critical", title: `${sku.name} sold out`, detail: `A top 30 SKU for ${BRANDS[sku.brand].name}` };
    if (coverOf(s, id) < 1) return { status: "watch", title: `${sku.name} under 1 day of cover`, detail: `${Math.round(stockOf(s, id)).toLocaleString("en-US")} units left` };
  }
  return calm;
}

// ---------------------------------------------------------------- hero stream

export function streamRows(s: Shop, l: Lens): (string | number | null)[][] {
  const fx = fxOf(l.cur);
  const brands = l.brand === null ? BRANDS.map((_, b) => b) : [l.brand];
  const stores = l.store === null ? STOREFRONTS.map((_, i) => i) : [l.store];
  const out: (string | number | null)[][] = [];
  const push = (t: number, sales: ArrayLike<number>, ly: number) => {
    const at = stamp(t);
    for (const b of brands) {
      let v = 0;
      for (const st of stores) v += sales[cellOf(b, st)];
      out.push([at, BRANDS[b].name, Math.round(v * fx), Math.round(ly * fx), LY_NAME]);
    }
  };
  const cells = cellsFor(l.brand, l.store);
  const rows = rowsBefore(s, l.end, STREAM_MINUTES[l.range]);
  for (const r of rows) push(r.t, r.sales, sumOf(r.ly, cells));
  // The minute in progress, at its current rate.
  if (isLive(l) && rows.length) push(Math.floor(s.t / 60) * 60, s.now.sales, sumOf(rows[rows.length - 1].ly, cells));
  return out;
}

// ---------------------------------------------------------------- order map

export interface StoreValue {
  st: number;
  value: number;
  text: string;
}

export function storeValues(s: Shop, l: Lens): StoreValue[] {
  const brands = l.brand === null ? BRANDS.map((_, b) => b) : [l.brand];
  const minutes = WINDOW_MINUTES[l.range];
  const rows = l.range === "live" ? [] : l.range === "replay" ? rowsBefore(s, l.end, 1) : rowsBefore(s, l.end, minutes);
  return STOREFRONTS.map((_, st) => {
    let v = 0;
    if (l.range === "live") for (const b of brands) v += s.now.orders[cellOf(b, st)];
    else for (const r of rows) for (const b of brands) v += r.orders[cellOf(b, st)];
    const text =
      l.range === "live" || l.range === "replay"
        ? `${Math.round(v).toLocaleString("en-US")} orders a minute`
        : `${Math.round(v).toLocaleString("en-US")} orders in the last ${l.range === "1h" ? "hour" : "24 hours"}`;
    return { st, value: v, text };
  });
}

export function mapPoints(values: StoreValue[], l: Lens, project: (st: number) => [number, number]): MapPoint[] {
  return values.map(({ st, value, text }) => {
    const [x, y] = project(st);
    const live = l.end >= (24 - STOREFRONTS[st].offset) * 3600;
    return { id: STOREFRONTS[st].id, name: STOREFRONTS[st].name, x, y, value, text: `${text}{br}${live ? "Black Friday live" : "Black Friday starts at local midnight"}`, selected: l.store === st, live };
  });
}

// ---------------------------------------------------------------- brand × storefront grid

export function heatGrid(s: Shop, l: Lens) {
  const day = Math.floor((l.end - 1) / DAY);
  const gmv = isLive(l) && day === s.day ? s.gmv : gmvAt(s, l.end);
  const tgt = targets(s.world, day);
  const fx = fxOf(l.cur);
  const pct: number[][] = [];
  const tips: string[][] = [];
  for (let b = 0; b < NB; b++) {
    pct.push([]);
    tips.push([]);
    for (let st = 0; st < NS; st++) {
      const c = cellOf(b, st);
      const p = (gmv[c] / Math.max(1, tgt[c])) * 100;
      pct[b].push(p);
      tips[b].push(`<b>${BRANDS[b].name} in ${STOREFRONTS[st].name}</b>{br}${money(gmv[c] * fx, l.cur)} of ${money(tgt[c] * fx, l.cur)} target{br}${p.toFixed(0)}% of today's target`);
    }
  }
  return { pct, tips };
}

// ---------------------------------------------------------------- funnel

export function funnel(s: Shop, l: Lens) {
  const cells = cellsFor(l.brand, l.store);
  const rows = rowsBefore(s, l.end, WINDOW_MINUTES[l.range]);
  let S = 0;
  let O = 0;
  let pay = 0;
  for (const r of rows) {
    S += sumOf(r.sessions, cells);
    O += sumOf(r.orders, cells);
    pay += successFor(r.success, r.routed, cells).rate;
  }
  pay = rows.length ? pay / rows.length : 97.6;
  // Checkout counts attempts, so a failing provider shows up as a drop from checkout to paid.
  const paidRate = 0.6 * (pay / (BASE_EFF * 100));
  const checkout = O / paidRate;
  const cart = checkout / 0.46;
  const view = Math.max(cart / 0.22, S * 0.55);
  const values = [S, view, cart, checkout, O];
  const labels = ["Sessions", "Product view", "Add to cart", "Checkout", "Paid"];
  return labels.map((label, i) => {
    const prev = i === 0 ? values[0] : values[i - 1];
    const step = i === 0 ? 100 : (values[i] / Math.max(1, prev)) * 100;
    return { label, value: values[i], step, ofSessions: (values[i] / Math.max(1, S)) * 100 };
  });
}

// ---------------------------------------------------------------- hero products

/** Share of each brand's sales that the chosen storefront makes, over some rows. Scales SKU revenue. */
function storeShare(rows: MinuteRow[], store: number | null): number[] {
  if (store === null) return new Array<number>(NB).fill(1);
  return BRANDS.map((_, b) => {
    let all = 0;
    let one = 0;
    for (const r of rows)
      for (let st = 0; st < NS; st++) {
        const v = r.sales[cellOf(b, st)];
        all += v;
        if (st === store) one += v;
      }
    return all > 0 ? one / all : 0;
  });
}

function skuStatus(s: Shop, k: number): Status {
  if (stockOf(s, k) <= 0.5) return "critical";
  return coverOf(s, k) < 1 ? "watch" : "normal";
}

export function pareto(s: Shop, l: Lens): ParetoItem[] {
  const minutes = WINDOW_MINUTES[l.range];
  const rows = rowsBefore(s, l.end, minutes);
  const rev = skuRevenue(s, l.end, minutes);
  const share = storeShare(rows, l.store);
  const fx = fxOf(l.cur);
  const items: { k: number; v: number }[] = [];
  for (let k = 0; k < NK; k++) {
    const sku = s.world.skus[k];
    if (l.brand !== null && sku.brand !== l.brand) continue;
    items.push({ k, v: rev[k] * share[sku.brand] * fx });
  }
  items.sort((a, b) => b.v - a.v);
  const window = l.range === "24h" ? "in the last 24 hours" : "in the last hour";
  return items.slice(0, 30).map(({ k, v }) => {
    const sku = s.world.skus[k];
    const status = isLive(l) ? skuStatus(s, k) : "normal";
    const flag = status === "critical" ? "{br}Sold out" : status === "watch" ? "{br}Under 1 day of cover" : "";
    return { label: sku.short, value: v, status, tip: `<b>${sku.name}</b>{br}${BRANDS[sku.brand].name}, ${sku.code}{br}${money(v, l.cur)} ${window}${flag}` };
  });
}

// ---------------------------------------------------------------- stock risk

export function bubbles(s: Shop, l: Lens) {
  const share = storeShareToday(s, l.store);
  const fx = fxOf(l.cur);
  const groups: { name: string; status: Status; points: BubblePoint[] }[] = [
    { name: "Normal", status: "normal", points: [] },
    { name: "Under 1 day of cover", status: "watch", points: [] },
    { name: "Sold out", status: "critical", points: [] },
  ];
  for (const sku of s.world.skus) {
    if (l.brand !== null && sku.brand !== l.brand) continue;
    let rev = 0;
    for (let x = 0; x < NW; x++) rev += s.skuRev[sku.i * NW + x];
    rev *= share[sku.brand] * fx;
    const cover = coverOf(s, sku.i);
    const through = sellThrough(s, sku.i);
    const status = skuStatus(s, sku.i);
    const coverText = status === "critical" ? "Sold out" : cover >= 99 ? "No sales in the last hour" : `${cover.toFixed(cover < 3 ? 1 : 0)} days of cover`;
    const g = status === "critical" ? 2 : status === "watch" ? 1 : 0;
    groups[g].points.push({
      k: sku.i,
      x: Math.min(COVER_MAX, cover),
      y: through,
      z: Math.max(1, rev),
      tip: `<b>${sku.name}</b>{br}${BRANDS[sku.brand].name}{br}${coverText}{br}${through.toFixed(0)}% of this week's stock sold{br}${money(rev, l.cur)} today`,
    });
  }
  return groups;
}

/** Share of this week's stock sold: earlier in the week plus today, against what is left. */
function sellThrough(s: Shop, k: number): number {
  const sold = s.world.skus[k].prior + s.skuUnits[k];
  const left = stockOf(s, k);
  return sold + left > 0 ? (sold / (sold + left)) * 100 : 0;
}

function storeShareToday(s: Shop, store: number | null): number[] {
  if (store === null) return new Array<number>(NB).fill(1);
  return BRANDS.map((_, b) => {
    let all = 0;
    for (let st = 0; st < NS; st++) all += s.gmv[cellOf(b, st)];
    return all > 0 ? s.gmv[cellOf(b, store)] / all : 0;
  });
}

export function skuView(s: Shop, k: number, cur: Currency) {
  const sku = s.world.skus[k];
  const stock = stockOf(s, k);
  const cover = coverOf(s, k);
  let rev = 0;
  for (let x = 0; x < NW; x++) rev += s.skuRev[k * NW + x];
  const status = skuStatus(s, k);
  return {
    name: sku.name,
    code: sku.code,
    brand: BRANDS[sku.brand].name,
    status,
    statusLabel: status === "critical" ? "Sold out" : status === "watch" ? "Under 1 day" : "In stock",
    stock,
    cover: status === "critical" ? "None" : cover >= 99 ? "No recent sales" : `${cover.toFixed(1)} days`,
    sold: `${sellThrough(s, k).toFixed(0)}%`,
    revenue: money(rev * fxOf(cur), cur),
    warehouses: WAREHOUSES.map((w, x) => ({ name: w.name, units: s.stock[k * NW + x] })),
  };
}

// ---------------------------------------------------------------- payments

export function payments(s: Shop, l: Lens) {
  const cells = cellsFor(l.brand, l.store);
  const live = isLive(l);
  const row = live ? null : rowsBefore(s, l.end, 1)[0];
  const success = live ? Array.from(s.success) : row ? Array.from(row.success) : PROVIDERS.map((p) => p.success);
  const routed = live ? s.routed : (row?.routed ?? 0);
  const { mix, rate } = successFor(success, routed, cells);
  return { rate, providers: PROVIDERS.map((p, i) => ({ name: p.name, success: success[i], share: mix[i] * 100, status: payStatus(success[i]) })) };
}

/** Share of all orders the selection makes, to scale group-wide declines. */
export function orderShare(s: Shop, l: Lens): number {
  if (l.brand === null && l.store === null) return 1;
  const cells = cellsFor(l.brand, l.store);
  const all = s.now.orders.reduce((a, v) => a + v, 0);
  return all > 0 ? sumOf(s.now.orders, cells) / all : 0;
}

// ---------------------------------------------------------------- real-time series

/** Points for the declines and site charts: fine samples live, minutes for 1 h and replay, 15 minutes for 24 h. */
export function realtimePoints(s: Shop, l: Lens): { decl: DeclinePoint[]; site: SitePoint[]; display: number } {
  const share = orderShare(s, l);
  if (l.range === "live") {
    const fine = s.fine.slice(-60);
    return {
      decl: fine.map((f) => ({ label: hhmmss(f.t), values: f.dec.map((v) => v * share) })),
      site: fine.map((f) => ({ label: hhmmss(f.t), p95: f.p95, err: f.err })),
      display: 60,
    };
  }
  if (l.range === "24h") {
    const rows = rowsBefore(s, l.end, 1440);
    const decl: DeclinePoint[] = [];
    const site: SitePoint[] = [];
    for (let i = 0; i < rows.length; i += 15) {
      const chunk = rows.slice(i, i + 15);
      const label = hhmm(chunk[0].t);
      decl.push({ label, values: Array.from({ length: NP }, (_, p) => (avg(chunk.map((r) => r.dec[p])) * share) as number) });
      site.push({ label, p95: avg(chunk.map((r) => r.p95)), err: avg(chunk.map((r) => r.err)) });
    }
    return { decl, site, display: 96 };
  }
  const rows = rowsBefore(s, l.end, 60);
  return {
    decl: rows.map((r) => ({ label: hhmm(r.t), values: Array.from(r.dec, (v) => v * share) })),
    site: rows.map((r) => ({ label: hhmm(r.t), p95: r.p95, err: r.err })),
    display: 60,
  };
}

// ---------------------------------------------------------------- marketing, fulfilment, bridge

export function marketing(s: Shop, l: Lens) {
  const cells = cellsFor(l.brand, l.store);
  const fx = fxOf(l.cur);
  return CHANNELS.map((ch, i) => {
    let spend = 0;
    let attr = 0;
    for (const c of cells) {
      spend += s.spend[c * NCH + i];
      attr += s.attr[c * NCH + i];
    }
    return { name: ch.name, short: ch.short, spend: spend * fx, roas: spend > 0 ? attr / spend : 0 };
  });
}

/** Open orders by stage per warehouse, and what each shipped in the last hour. */
export function fulfilment(s: Shop, l: Lens) {
  const cells = cellsFor(l.brand, l.store);
  const rows = WAREHOUSES.map((w) => ({ name: w.name, stages: [0, 0, 0, 0], today: 0 }));
  const hour = rowsBefore(s, s.t, 60);
  for (const c of cells) {
    const x = STOREFRONTS[storeOfCell(c)].wh;
    for (let k = 0; k < 3; k++) rows[x].stages[k] += s.pipe[c * 4 + k];
    for (const r of hour) rows[x].stages[3] += r.ship[c];
    rows[x].today += s.pipe[c * 4 + 3];
  }
  return l.store === null ? rows : rows.filter((_, x) => x === STOREFRONTS[l.store as number].wh);
}

export function bridge(s: Shop, l: Lens) {
  const cells = cellsFor(l.brand, l.store);
  const fx = fxOf(l.cur);
  let S0 = 0;
  let O0 = 0;
  let R0 = 0;
  for (const c of cells) {
    S0 += s.plan[c * 3];
    O0 += s.plan[c * 3 + 1];
    R0 += s.plan[c * 3 + 2];
  }
  const S = sumOf(s.sessions, cells);
  const O = sumOf(s.orders, cells);
  const R = sumOf(s.gmv, cells);
  const cr0 = O0 / Math.max(1, S0);
  const aov0 = R0 / Math.max(1, O0);
  return {
    plan: R0 * fx,
    traffic: (S - S0) * cr0 * aov0 * fx,
    conversion: (O - S * cr0) * aov0 * fx,
    aov: (R - O * aov0) * fx,
  };
}

;
