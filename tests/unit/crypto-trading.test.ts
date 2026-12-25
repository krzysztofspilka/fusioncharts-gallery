import { describe, expect, it } from "vitest";
import { depthSource } from "@/components/dashboards/CryptoTrading.charts";
import {
  accountValue,
  addAlert,
  advance,
  cancel,
  cashOut,
  COINS,
  costToMove,
  createSim,
  freeCash,
  LAST_SLOT,
  OPEN_SLOT,
  place,
  priceAt,
  quote,
  refusal,
  START_CASH,
  STORY,
  type Sim,
} from "@/components/dashboards/CryptoTrading.sim";

/** What the account should be worth from its parts: the start, what each coin's price did, and the costs. */
const fromParts = (sim: Sim) => START_CASH + COINS.reduce((sum, c) => sum + sim.market[c.id], 0) - sim.costs;

describe("the Crypto Trading practice account", () => {
  it("adds up through the whole day, from the market and the costs", () => {
    let sim = createSim(0);
    while (sim.slot < LAST_SLOT) {
      sim = advance(sim, 97);
      expect(accountValue(sim)).toBeCloseTo(fromParts(sim), 6);
      expect(sim.cash).toBeGreaterThanOrEqual(0);
      expect(freeCash(sim)).toBeGreaterThanOrEqual(0);
      expect(cashOut(sim)).toBeLessThanOrEqual(accountValue(sim));
    }
    expect(advance(sim, 10)).toBe(sim);
  });

  it("gives everyone the same day, whatever the size of the steps", () => {
    let small = createSim(OPEN_SLOT);
    for (let i = 0; i < 700; i++) small = advance(small, 1);
    expect(small).toEqual({ ...advance(createSim(OPEN_SLOT), 700) });
  });

  it("fires an alert and fills the waiting order during the big move", () => {
    const before = createSim(STORY.from);
    const after = advance(before, STORY.to - STORY.from);
    expect(before.alerts.filter((a) => a.reached === null)).toHaveLength(2);
    expect(after.alerts.filter((a) => a.reached === null)).toHaveLength(0);
    expect(before.orders).toHaveLength(1);
    expect(after.orders).toHaveLength(0);
    // The order waited for its price, and got it or better.
    expect(after.fills[0].price).toBeGreaterThanOrEqual((before.orders[0].limit ?? 0) * 0.999);
  });

  it("charges the fee it quotes, sells everything to nothing, and hands back cash set aside", () => {
    const start = createSim(OPEN_SLOT);
    const order = { coin: "ether", side: "buy", amount: 500, limit: null } as const;
    const bought = advance(place(start, order), 1);
    expect(start.cash - bought.cash).toBeCloseTo(500, 9);
    expect(bought.fills[0].fee).toBeCloseTo(5, 9);

    const sold = advance(place(bought, { coin: "bitcoin", side: "sell", amount: bought.held.bitcoin, limit: null }), 1);
    expect(sold.held.bitcoin).toBe(0);
    expect(sold.paid.bitcoin).toBe(0);
    expect(accountValue(sold)).toBeCloseTo(fromParts(sold), 6);

    const waiting = place(start, { coin: "bitcoin", side: "buy", amount: 1500, limit: 40_000 });
    expect(freeCash(waiting)).toBeCloseTo(freeCash(start) - 1500, 9);
    expect(refusal(waiting, order)).toBeNull();
    expect(refusal(waiting, { ...order, amount: 600 })).toMatch(/cash/);
    expect(freeCash(cancel(waiting, waiting.orders[1].id))).toBeCloseTo(freeCash(start), 9);
  });

  it("moves the price more for a larger order, both ways, by the same depth the depth chart draws", () => {
    for (const { id } of COINS) {
      const price = priceAt(id, OPEN_SLOT);
      const impact = [1_000, 10_000, 100_000].map((usd) => quote(id, OPEN_SLOT, "buy", usd).impact / usd);
      expect(impact[1]).toBeGreaterThan(impact[0]);
      expect(impact[2]).toBeGreaterThan(impact[1]);
      const up = costToMove(id, price, price * 1.005);
      // Paying what it takes to lift the price 0.5% buys at about 0.25% over the price on average.
      const q = quote(id, OPEN_SLOT, "buy", up / 0.99);
      expect(q.price / price - 1).toBeGreaterThan(0.0023);
      expect(q.price / price - 1).toBeLessThan(0.0027);
    }
  });

  it("reaches an alert set above the price only by rising, and one below it only by falling", () => {
    const start = createSim(OPEN_SLOT);
    const price = priceAt("bitcoin", OPEN_SLOT);
    const both = addAlert(addAlert(start, "bitcoin", price * 1.02), "bitcoin", price * 0.5);
    expect(both.alerts.slice(0, 2).map((a) => a.above)).toEqual([false, true]);
    const later = advance(both, 600);
    expect(later.alerts[0].reached).toBeNull();
    expect(priceAt("bitcoin", later.alerts[1].reached ?? 0)).toBeGreaterThanOrEqual(price * 1.02);
  });

  it("gives every price on the depth chart a tooltip of its own, as FusionCharts writes undefined for one without", () => {
    const { dataset } = depthSource(createSim(OPEN_SLOT), "bitcoin", "dark", false);
    for (const side of dataset) for (const point of side.data) expect(point.toolText).toMatch(/^(Buyers|Sellers) start at \$[\d,]+$|^<b>\$[\d.]+[KM]?<\/b> of (buying|selling) moves the price{br}[+−]?[\d.]+%, to \$[\d,]+$/);
  });
});
