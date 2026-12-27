import { beforeAll, describe, expect, it } from "vitest";
import { buildDemo, ensureBuilders } from "@/lib/builders";
import { variants } from "@/lib/builders/stock";
import { BOLLINGER_CODE, bollinger } from "@/lib/builders/stock/bands";
import { dayText, field, floorOf, lastSide, mark, round, tail, turns, weekText } from "@/lib/builders/stock/shared";
import type { Bar } from "@/lib/builders/stock-data";
import { getChart } from "@/lib/catalog";

/** Every Stock & Trading demo the stock builders draw, by slug. */
const SLUGS = [
  "average-true-range",
  "awesome-oscillator",
  "bollinger-bands",
  "candlestick",
  "candlestick-with-moving-average",
  "cumulative-profit-and-loss",
  "depth-chart",
  "drawdown-chart",
  "fibonacci-retracement",
  "heikin-ashi",
  "hollow-candlestick",
  "ichimoku-cloud",
  "intraday-with-vwap",
  "kagi",
  "keltner-channels",
  "logarithmic-price",
  "macd",
  "market-map",
  "money-flow-chart",
  "monthly-returns-heat-map",
  "moving-average-crossover",
  "ohlc-chart",
  "on-balance-volume",
  "order-book",
  "performance-comparison",
  "point-and-figure",
  "price-channels",
  "relative-rotation-graph",
  "renko-chart",
  "rsi",
  "stochastic-oscillator",
  "stock-events-and-levels",
  "supertrend",
  "technical-analysis-dashboard",
  "trend-channel",
  "volume-profile",
  "weekly-data-grouping",
  "zig-zag",
];

describe("stock builders", () => {
  beforeAll(() => ensureBuilders(getChart("candlestick")));

  it("draw every Stock & Trading demo they are meant to, and no other", () => {
    expect(Object.keys(variants).sort()).toEqual(SLUGS);
    for (const slug of SLUGS) {
      expect(typeof variants[slug], slug).toBe("function");
      expect(getChart(slug)?.family, slug).toBe("stock");
    }
  });

  it("build a config of the demo's type and a data table, in both themes", () => {
    for (const slug of SLUGS) {
      for (const mode of ["light", "dark"] as const) {
        const demo = buildDemo(slug, mode, 0);
        expect(demo, `${slug} ${mode}`).not.toBeNull();
        expect(demo!.config.type, slug).toBe(getChart(slug)!.type);
        expect(demo!.table.rows.length, slug).toBeGreaterThan(0);
        expect(demo!.source, slug).toMatch(/^(Source|Simulated data): /);
      }
    }
  });

  it("give every FusionStock chart the crosshair, and code that makes its rows", () => {
    for (const slug of SLUGS) {
      const { config } = buildDemo(slug, "dark", 0)!;
      if (config.type !== "timeseries") continue;
      expect(config.live, slug).toBeDefined();
      expect(config.timeseries?.rows.length, slug).toBeGreaterThan(0);
    }
  });

  it("print each indicator's own code next to its maths", () => {
    for (const slug of ["bollinger-bands", "technical-analysis-dashboard"]) {
      expect(buildDemo(slug, "light", 0)!.config.code?.after, slug).toContain(BOLLINGER_CODE);
    }
  });

  it("draw the same real data for every seed, and new simulated prices for a new one", () => {
    const rows = (slug: string, seed: number) => JSON.stringify(buildDemo(slug, "light", seed)!.table.rows);
    expect(rows("bollinger-bands", 3)).toBe(rows("bollinger-bands", 0));
    expect(rows("money-flow-chart", 3)).not.toBe(rows("money-flow-chart", 0));
  });
});

describe("indicator maths", () => {
  const close = Array.from({ length: 60 }, (_, i) => 100 + 10 * Math.sin(i / 5) + i / 4);

  it("works out Bollinger Bands the way the printed code does", () => {
    const printed = new Function("close", `${BOLLINGER_CODE}\nreturn { bandUpper, bandLower, average };`) as (c: number[]) => ReturnType<typeof bollinger>;
    expect(printed(close)).toEqual(bollinger(close));
  });

  it("puts Bollinger Bands two standard deviations either side of the 20-day average", () => {
    const flat = bollinger(Array.from({ length: 30 }, () => 50));
    expect(new Set([...flat.bandUpper, ...flat.bandLower, ...flat.average])).toEqual(new Set([50]));
    const { average, bandUpper, bandLower } = bollinger(close);
    for (let i = 0; i < close.length; i++) {
      expect(bandUpper[i]).toBeGreaterThanOrEqual(average[i]);
      expect(bandLower[i]).toBeLessThanOrEqual(average[i]);
      expect(bandUpper[i] - average[i]).toBeCloseTo(average[i] - bandLower[i], 1);
    }
  });
});

describe("shared stock helpers", () => {
  it("round to cents and take trailing windows", () => {
    expect(round(1.23456)).toBe(1.23);
    expect(round(2.005)).toBe(Number((2.005).toFixed(2)));
    expect(tail([1, 2, 3, 4, 5], 1, 3)).toEqual([1, 2]);
    expect(tail([1, 2, 3, 4, 5], 4, 3)).toEqual([3, 4, 5]);
  });

  it("read one column of the bars as numbers", () => {
    const bars: Bar[] = [
      ["2026-05-04", 1, 2, 0.5, 1.5, 100],
      ["2026-05-05", 1.5, 2.5, 1, 2, 120],
    ];
    expect(field(bars, 4)).toEqual([1.5, 2]);
    expect(field(bars, 5)).toEqual([100, 120]);
    expect(mark("Close", bars[1], "B", "Buy")).toEqual({ value: "Close", time: "2026-05-05", timeformat: "%Y-%m-%d", type: "pin", identifier: "B", tooltext: "Buy" });
  });

  it("set the axis floor a little under the lowest value shown", () => {
    expect(floorOf([100, null, 120], [110])).toBe(98);
  });

  it("write days and weeks the way the printed code does", () => {
    expect(dayText("2026-05-05")).toBe("5 May");
    expect(weekText("2025-01-06")).toBe("the week of 6 Jan 2025");
  });

  it("find turning points and the last side of a crossing", () => {
    const peaks = [0, 1, 2, 3, 4, 5, 9, 5, 4, 3, 2, 1, 0];
    expect(turns(peaks, 1, 0)).toEqual([6]);
    expect(turns(peaks.map((v) => -v), -1, 0)).toEqual([6]);
    expect(lastSide([1, 0, 0, -1, 0], 5)).toBe(-1);
    expect(lastSide([0, 0], 2)).toBeUndefined();
  });
});
