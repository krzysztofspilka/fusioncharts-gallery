import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { X } from "lucide-react";
import { alive, CONTROL, LiveChart, Panel, Segmented, usePusher, type LiveChartProps } from "@/components/dashboards/kit";
import { COIN_COLOR, coinPrice, priceFeeds, priceSource, signedPct, signedUsd, usd } from "@/components/dashboards/CryptoTrading.charts";
import {
  accountValue,
  clockAt,
  coinOf,
  FEE,
  freeCash,
  freeCoins,
  priceAt,
  quote,
  refusal,
  type CoinId,
  type Order,
  type Side,
  type Sim,
} from "@/components/dashboards/CryptoTrading.sim";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";

const LABEL = "text-[13px] leading-5 text-muted";
/** Text that says no: an order refused, a price already passed. */
const BAD = "text-[#bb1f35] dark:text-[#ff5d6c]";
export const GAIN = (n: number) => (n > 0 ? "text-[#0f7a47] dark:text-[#3dd68c]" : n < 0 ? BAD : "text-muted");

/* Small pieces ------------------------------------------------------------------------------------ */

export function Key({ color, label, line = false }: { color: string; label: string; line?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cn("shrink-0", line ? "h-0.5 w-4" : "size-2.5 rounded-sm")} style={{ backgroundColor: color }} aria-hidden="true" />
      {label}
    </li>
  );
}

export function KeyList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label={label}>
      {children}
    </ul>
  );
}

export function CoinDot({ coin, mode }: { coin: CoinId; mode: ChartMode }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: COIN_COLOR[coin][mode] }} aria-hidden="true" />;
}

/* Charts that move --------------------------------------------------------------------------------- */

const OnScreen = createContext(true);

/** A grid cell whose charts stop redrawing while it is scrolled out of view, and catch up when it returns. */
export function Slot({ className, children }: { className?: string; children: ReactNode }) {
  const cell = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = cell.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={cell} className={cn("flex min-w-0 flex-col [contain:layout_paint] [&>section]:flex-1", className)}>
      <OnScreen.Provider value={visible}>{children}</OnScreen.Provider>
    </div>
  );
}

/** What a click on a chart tells its panel: which plot, and its label. */
export interface PlotClick {
  datasetIndex?: number;
  categoryLabel?: string;
}

/** What FusionCharts hands an event listener, as far as a click needs it. */
interface ChartEvent {
  sender?: { apiInstance?: { config?: { canvasLeft?: number; canvasWidth?: number } } };
}

/**
 * A chart that is drawn once and then given new data. `tick` changes with the clock: its redraws wait for the one before
 * and pause while the pointer rests on the chart, so a tooltip stays open. `choice` changes when the reader does
 * something, and redraws at once.
 */
export function Pushed({
  tick,
  choice,
  build,
  onPlot,
  onAcross,
  minGap = 900,
  ...chart
}: {
  tick: string | number;
  choice: string;
  build: () => object;
  onPlot?: (click: PlotClick) => void;
  /** A click anywhere on the canvas, from 0 at its left edge to 1 at its right. For areas and candles too thin to hit. */
  onAcross?: (share: number) => void;
  minGap?: number;
} & Pick<LiveChartProps, "packs" | "type" | "label" | "className" | "version" | "interactive">) {
  const visible = useContext(OnScreen);
  const pusher = usePusher({ minGap, holdFor: 6000 });
  const key = `${choice}|${tick}`;
  const latest = useRef({ key, choice, build, onPlot, onAcross });
  const drawn = useRef({ key: "", choice });
  useEffect(() => {
    latest.current = { key, choice, build, onPlot, onAcross };
  });
  useEffect(() => {
    if (!visible || drawn.current.key === key) return;
    const urgent = drawn.current.choice !== choice;
    drawn.current = { key, choice };
    pusher.push(key, () => latest.current.build(), urgent);
  }, [key, choice, visible, pusher]);
  const [events] = useState(() => ({
    dataPlotClick: (_: unknown, args?: unknown) => latest.current.onPlot?.((args ?? {}) as PlotClick),
    chartClick: (event: unknown, args?: unknown) => {
      const x = (args as { chartX?: number } | undefined)?.chartX;
      const canvas = (event as ChartEvent).sender?.apiInstance?.config;
      if (x === undefined || canvas?.canvasLeft === undefined || !canvas.canvasWidth) return;
      const share = (x - canvas.canvasLeft) / canvas.canvasWidth;
      if (share >= 0 && share <= 1) latest.current.onAcross?.(share);
    },
  }));

  return (
    <div onPointerEnter={() => pusher.hold(true)} onPointerLeave={() => pusher.hold(false)}>
      <LiveChart
        {...chart}
        build={() => {
          drawn.current = { key: latest.current.key, choice: latest.current.choice };
          return latest.current.build();
        }}
        onReady={(instance) => pusher.attach(instance)}
        events={events}
      />
    </div>
  );
}

const WIDGETS: Pack[] = ["widgets"];
/** A redraw that has not reported back by now is taken as done. */
const DRAW_BUDGET_MS = 1500;

/**
 * The live price. Each block is fed to the running chart as one new point. The whole hour is drawn again only when the coin
 * changes, when something happens to the account that the chart marks, or when the clock jumps.
 */
export function PriceChart({ sim, coin, mode, narrow }: { sim: Sim; coin: CoinId; mode: ChartMode; narrow: boolean }) {
  const visible = useContext(OnScreen);
  const chart = useRef<FusionChartInstance | null>(null);
  const fed = useRef({ slot: sim.slot, key: "" });
  const busy = useRef(0);
  const latest = useRef({ sim, coin });
  const key = `${coin}|${sim.event}`;
  useEffect(() => {
    latest.current = { sim, coin };
    const ch = chart.current;
    if (!visible || !alive(ch) || (busy.current && performance.now() - busy.current < DRAW_BUDGET_MS)) return;
    const behind = sim.slot - fed.current.slot;
    if (fed.current.key !== key || behind < 0 || behind > 60) {
      busy.current = performance.now();
      ch.setJSONData(priceSource(sim, coin, mode, narrow));
    } else if (behind > 0) for (const message of priceFeeds(coin, fed.current.slot, sim.slot)) ch.feedData(message);
    fed.current = { slot: sim.slot, key };
  }, [sim, coin, key, mode, narrow, visible]);

  return (
    <LiveChart
      packs={WIDGETS}
      type="realtimeline"
      label={`${coinOf(coin).name} price in dollars over the last ${narrow ? "half hour" : "hour"}, moving with every block of trades`}
      className="h-[280px] sm:h-[400px]"
      version={`${mode}-${narrow}`}
      build={() => {
        const now = latest.current;
        chart.current = null;
        fed.current = { slot: now.sim.slot, key: `${now.coin}|${now.sim.event}` };
        return priceSource(now.sim, now.coin, mode, narrow);
      }}
      onReady={(instance) => {
        chart.current = instance;
        busy.current = 0;
        instance.addEventListener?.("renderComplete", () => {
          busy.current = 0;
        });
      }}
    />
  );
}

/* The order ticket --------------------------------------------------------------------------------- */

export interface TicketForm {
  side: Side;
  /** Trade in the next block, or wait for a price. */
  kind: "now" | "limit";
  /** Dollars, as typed. */
  amount: string;
  /** Everything there is, whatever `amount` says. */
  all: boolean;
  limit: string;
}

export const EMPTY_TICKET: TicketForm = { side: "buy", kind: "now", amount: "500", all: false, limit: "" };

const SIDES: { value: Side; label: string }[] = [
  { value: "buy", label: "Buy" },
  { value: "sell", label: "Sell" },
];
const KINDS: { value: TicketForm["kind"]; label: string }[] = [
  { value: "now", label: "Right now" },
  { value: "limit", label: "At a price" },
];
const AMOUNTS = [100, 500, 1000];
/** An order for more than this share of the account asks once more before it goes. */
const LARGE = 0.25;

const number = (text: string) => Number(text.replaceAll(",", ""));
const limitText = (coin: CoinId, price: number) => price.toFixed(coinOf(coin).digits);
/** Coins, with enough digits to tell a small purchase from nothing. */
export const coinsText = (coin: CoinId, qty: number) => `${qty.toFixed(qty >= 1 ? 3 : 4)} ${coinOf(coin).unit}`;
const tiny = (n: number) => (n > 0 && n < 0.005 ? "under $0.01" : usd(n));

function Row({ label, children, strong = false }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={LABEL}>{label}</dt>
      <dd className={cn("text-right text-sm tabular-nums", strong ? "font-semibold text-ink" : "text-ink")}>{children}</dd>
    </div>
  );
}

export function Ticket({ sim, coin, form, onForm, onPlace, onCancel }: { sim: Sim; coin: CoinId; form: TicketForm; onForm: (form: TicketForm) => void; onPlace: (order: Omit<Order, "id">) => void; onCancel: (id: number) => void }) {
  const [refused, setRefused] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const c = coinOf(coin);
  const price = priceAt(coin, sim.slot);
  const buying = form.side === "buy";
  const limit = form.kind === "limit" ? number(form.limit) : null;
  // A sale is typed in dollars and placed in coins, at the price it would trade at.
  const dollars = form.all ? (buying ? Math.max(0, freeCash(sim)) : freeCoins(sim, coin) * (limit || price)) : number(form.amount);
  const amount = buying ? dollars : form.all ? freeCoins(sim, coin) : dollars / (limit || price);
  const order = { coin, side: form.side, amount, limit };
  const valid = Number.isFinite(amount) && amount > 0;
  const q = valid ? quote(coin, sim.slot, form.side, amount) : null;
  // What this sale leaves against the cost of the coins it sells, once every cost is paid.
  const cost = sim.held[coin] ? (sim.paid[coin] * Math.min(1, amount / sim.held[coin])) : 0;
  // An order that waits trades at its own price, so its preview does too.
  const at = limit || price;
  const fee = q ? (limit ? dollars * FEE : q.fee) : 0;
  const received = limit ? dollars - fee : (q?.usd ?? 0);
  const share = valid ? dollars / accountValue(sim) : 0;

  const change = (next: Partial<TicketForm>) => {
    setRefused(null);
    setAsking(false);
    onForm({ ...form, ...next });
  };
  const send = () => {
    onPlace(order);
    setAsking(false);
    setRefused(null);
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const problem = refusal(sim, order);
    if (problem) setRefused(problem);
    else if (share > LARGE) setAsking(true);
    else send();
  };

  const verb = buying ? "Buy" : "Sell";
  return (
    <Panel title="Buy or sell" subtitle="Practice money only" simulated>
      <form onSubmit={submit} className="flex flex-1 flex-col gap-3" noValidate>
        <div className="flex flex-wrap gap-2">
          <Segmented label="Buy or sell" options={SIDES} value={form.side} onChange={(side) => change({ side, all: false })} />
          <Segmented label="When to trade" options={KINDS} value={form.kind} onChange={(kind) => change({ kind, limit: kind === "limit" && !form.limit ? limitText(coin, price * (buying ? 0.99 : 1.01)) : form.limit })} />
        </div>
        <div className={cn("grid gap-2", form.kind === "limit" && "grid-cols-2")}>
          <label className="block min-w-0">
            <span className={cn("mb-1.5 block", LABEL)}>Amount in dollars</span>
            <input
              inputMode="decimal"
              autoComplete="off"
              value={form.all ? (Number.isFinite(dollars) ? dollars.toFixed(2) : "") : form.amount}
              onChange={(e) => change({ amount: e.target.value.replace(/[^\d.,]/g, ""), all: false })}
              className={cn(CONTROL, "w-full cursor-text tabular-nums")}
            />
          </label>
          {form.kind === "limit" && (
            <label className="block min-w-0">
              <span className={cn("mb-1.5 block", LABEL)}>Price to wait for</span>
              <input inputMode="decimal" autoComplete="off" value={form.limit} onChange={(e) => change({ limit: e.target.value.replace(/[^\d.,]/g, "") })} className={cn(CONTROL, "w-full cursor-text tabular-nums")} />
            </label>
          )}
        </div>
        <div role="group" aria-label="Quick amounts" className="flex gap-1.5">
          {AMOUNTS.map((n) => (
            <button key={n} type="button" onClick={() => change({ amount: String(n), all: false })} className={cn(CONTROL, "min-w-0 flex-1 justify-center px-1")}>
              ${n.toLocaleString("en-US")}
            </button>
          ))}
          <button type="button" onClick={() => change({ all: true })} className={cn(CONTROL, "min-w-0 flex-1 justify-center px-1")}>
            All
          </button>
        </div>
        <dl className="space-y-1 rounded-lg bg-surface2 px-3 py-2.5">
          <Row label="You get" strong>
            {!q ? "–" : buying ? coinsText(coin, limit ? (dollars - fee) / at : q.qty) : usd(received)}
          </Row>
          <Row label="Fee, 1%">{q ? usd(fee) : "–"}</Row>
          <Row label="Price impact">{q ? tiny(q.impact) : "–"}</Row>
          {buying ? (
            // Selling again costs the same fee and about the same impact, so both have to be earned back.
            <Row label="To break even">{q ? `Price up ${(((1 + q.impact / dollars) ** 2 / (1 - FEE) ** 2 - 1) * 100).toFixed(1)}%` : "–"}</Row>
          ) : (
            <Row label="Against what you paid">{q && cost ? <span className={GAIN(received - cost)}>{signedUsd(received - cost, 2)}</span> : "–"}</Row>
          )}
        </dl>
        {asking ? (
          <div role="group" aria-label="Confirm a large order" className="space-y-2">
            <p className="text-sm text-ink">This is {Math.round(share * 100)}% of your account.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={send} className={cn(CONTROL, "justify-center font-semibold")}>
                {verb} {usd(dollars, 0)}
              </button>
              <button type="button" onClick={() => setAsking(false)} className={cn(CONTROL, "justify-center font-semibold")}>
                Go back
              </button>
            </div>
          </div>
        ) : (
          <button type="submit" className={cn(CONTROL, "w-full justify-center font-semibold text-white", buying ? "border-[#0b7a70] bg-[#0b7a70] hover:bg-[#0b7a70]" : "border-[#b8235c] bg-[#b8235c] hover:bg-[#b8235c]")}>
            {form.kind === "limit" ? `${verb} when ${c.noun} reaches ${limit ? coinPrice(coin, limit) : "a price"}` : valid ? `${verb} ${usd(dollars, dollars % 1 ? 2 : 0)} of ${c.noun}` : `${verb} ${c.noun}`}
          </button>
        )}
        {refused && (
          <p role="alert" className={cn("text-sm", BAD)}>
            {refused}
          </p>
        )}
      </form>
      <OrderList sim={sim} onCancel={onCancel} />
    </Panel>
  );
}

function OrderList({ sim, onCancel }: { sim: Sim; onCancel: (id: number) => void }) {
  const last = sim.fills[0];
  return (
    <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13px] leading-5" aria-label="Your orders">
      {sim.orders.map((o) => (
        <li key={o.id} className="flex items-center justify-between gap-2">
          <span className="min-w-0 text-ink">
            {o.side === "buy" ? `Buy ${usd(o.amount, 0)} of ${coinOf(o.coin).noun}` : `Sell ${coinsText(o.coin, o.amount)}`}
            {o.limit !== null && <span className="text-muted"> at {coinPrice(o.coin, o.limit)}</span>}
          </span>
          <button type="button" onClick={() => onCancel(o.id)} className={cn(CONTROL, "shrink-0")}>
            Cancel
          </button>
        </li>
      ))}
      {last && (
        <li className="text-muted">
          {last.side === "buy" ? "Bought" : "Sold"} {coinsText(last.coin, last.qty)} at {coinPrice(last.coin, last.price)}, {clockAt(last.slot)}
        </li>
      )}
    </ul>
  );
}

/* Price alerts ---------------------------------------------------------------------------------------- */

export function AlertsPanel({ sim, coin, mode, onAdd, onRemove, onPick }: { sim: Sim; coin: CoinId; mode: ChartMode; onAdd: (price: number) => void; onRemove: (id: number) => void; onPick: (coin: CoinId) => void }) {
  const [typed, setTyped] = useState("");
  const [refused, setRefused] = useState(false);
  const c = coinOf(coin);
  const now = priceAt(coin, sim.slot);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const price = number(typed);
    if (!(price > 0)) return setRefused(true);
    onAdd(price);
    setTyped("");
    setRefused(false);
  };
  return (
    <Panel title="Price alerts" subtitle="Told once, when the price gets there">
      <form onSubmit={submit} className="flex items-end gap-2" noValidate>
        <label className="block min-w-0 flex-1">
          <span className={cn("mb-1.5 block", LABEL)}>Tell me when {c.noun} reaches</span>
          <input
            inputMode="decimal"
            autoComplete="off"
            value={typed}
            placeholder={limitText(coin, now * 1.01)}
            aria-invalid={refused}
            onChange={(e) => {
              setTyped(e.target.value.replace(/[^\d.,]/g, ""));
              setRefused(false);
            }}
            className={cn(CONTROL, "w-full cursor-text tabular-nums placeholder:text-muted")}
          />
        </label>
        <button type="submit" className={cn(CONTROL, "shrink-0")}>
          Set alert
        </button>
      </form>
      {refused && (
        <p role="alert" className={cn("mt-1.5 text-[13px]", BAD)}>
          Enter a price first
        </p>
      )}
      <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto overscroll-contain" aria-label="Your alerts" tabIndex={0}>
        {sim.alerts.length === 0 && <li className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">No alerts set</li>}
        {sim.alerts.map((a) => (
          <li key={a.id} className={cn("flex items-center gap-1 rounded-lg", a.reached === null ? "bg-surface2/60" : "bg-surface2")}>
            <button type="button" onClick={() => onPick(a.coin)} className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-surface2">
              <CoinDot coin={a.coin} mode={mode} />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">
                  {coinOf(a.coin).name} at {coinPrice(a.coin, a.price)}
                </span>
                <span className={cn("block text-[13px] leading-5", a.reached === null ? "text-muted" : "font-medium text-ink")}>
                  {a.reached === null ? `Waiting, ${signedPct(a.price / priceAt(a.coin, sim.slot) - 1)} from here` : `Reached at ${clockAt(a.reached)}`}
                </span>
              </span>
            </button>
            <button type="button" onClick={() => onRemove(a.id)} aria-label={`Remove the alert for ${coinOf(a.coin).noun} at ${coinPrice(a.coin, a.price)}`} className="mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-control-hover hover:text-ink pointer-coarse:size-10">
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
