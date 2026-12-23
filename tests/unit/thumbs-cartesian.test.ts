import { describe, expect, it } from "vitest";
import type { ChartMeta } from "@/lib/catalog";
import { thumbnailFile } from "@/lib/thumbs";
import { cartesian } from "@/lib/thumbs/cartesian";
import { fmt, logTicks, unitOf } from "@/lib/thumbs/frame";
import { inLegend, isHidden } from "@/lib/thumbs/read";

const meta = (type: string) => ({ type }) as ChartMeta;

describe("hidden helper series", () => {
  it("are the ones a chart draws invisibly", () => {
    expect(isHidden({ seriesname: "Lift", alpha: "0", data: [{ value: "3" }] })).toBe(true);
    expect(isHidden({ seriesname: "Base", data: [{ value: "96", alpha: "0" }, { value: "99", alpha: "0" }] })).toBe(true);
    expect(isHidden({ seriesname: "Off", visible: "0", data: [{ value: "1" }] })).toBe(true);
    expect(isHidden({ seriesname: "India", color: "#E95F10", data: [{ value: "1706" }, { value: "520", alpha: "0" }] })).toBe(false);
  });

  it("stay out of the legend, whatever the case of includeInLegend", () => {
    expect(inLegend({ seriesname: "Start", includeinlegend: "0", data: [{ value: "1" }] })).toBe(false);
    expect(inLegend({ seriesname: "Middle", alpha: "0", data: [{ value: "1" }] })).toBe(false);
    expect(inLegend({ seriesname: "Nepal", data: [{ value: "1" }] })).toBe(true);
  });

  it("still lift the stack but are neither drawn nor listed", () => {
    const svg = cartesian(meta("stackedcolumn2d"), {
      chart: { showLegend: "1" },
      categories: [{ category: [{ label: "A" }, { label: "B" }] }],
      dataset: [
        { seriesname: "Lift", color: "#123456", includeInLegend: "0", alpha: "0", data: [{ value: "0" }, { value: "50" }] },
        { seriesname: "Gain", color: "#E95F10", data: [{ value: "50" }, { value: "20" }] },
        { seriesname: "Loss", color: "#8A6EFF", data: [{ value: "5" }, { value: "5" }] },
      ],
    });
    expect(svg).not.toContain("#123456");
    expect(svg).not.toContain(">Lift<");
    expect(svg).toContain(">Gain<");
    // The axis still covers the top of the lifted stack, 50 + 20 + 5, so it runs to 80.
    expect(svg).toContain(">80<");
  });

  it("are gone from the real waterfall tiles", async () => {
    for (const slug of ["stacked-waterfall", "network-waterfall", "streamgraph"]) {
      const svg = (await thumbnailFile(slug, "light")) ?? "";
      expect(svg, slug).not.toMatch(/>(Lift|Start|Middle)</);
    }
  });
});

describe("category labels", () => {
  it("print a line break ({br}) as a space, not as text", () => {
    const svg = cartesian(meta("column2d"), {
      chart: {},
      categories: [{ category: [{ label: "Revenue{br}+$5,403" }, { label: "Deficit<br>-$1,992" }] }],
      dataset: [{ seriesname: "Change", data: [{ value: "5403" }, { value: "-1992" }] }],
    });
    expect(svg).not.toMatch(/\{br\}|<br/i);
    expect(svg).toContain("Revenue +$5,403");
  });
});

describe("log axes", () => {
  const units = unitOf({ numberScaleValue: "1000,1000,1000,1000", numberScaleUnit: "K,M,B,T", formatNumberScale: "1" });

  it("tick every power of ten across the data", () => {
    expect(logTicks(12, 3.4e14).values).toEqual([10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14, 1e15]);
  });

  it("label in the chart's own scale units, not long runs of zeros", () => {
    expect(fmt(1e15, units)).toBe("1,000T");
    expect(fmt(1e9, units)).toBe("1B");
    expect(fmt(1e4, units)).toBe("10K");
    expect(fmt(0.1, units)).toBe("0.1");
  });

  it("draw the log line tile on that scale", () => {
    const svg = cartesian(meta("logmsline"), {
      chart: { numberScaleValue: "1000,1000,1000,1000", numberScaleUnit: "K,M,B,T" },
      categories: [{ category: [{ label: "1950" }, { label: "2025" }] }],
      dataset: [{ seriesname: "Digits", data: [{ value: "2037" }, { value: "300000000000000" }] }],
    });
    expect(svg).toMatch(/>1,000T</);
    expect(svg).not.toMatch(/000000/);
  });
});

describe("number formats", () => {
  it("skip K and M scaling when the chart turns it off", () => {
    expect(fmt(2500, unitOf({ numberPrefix: "€", numberSuffix: "M", formatNumberScale: "0" }))).toBe("€2,500M");
    expect(fmt(2700, unitOf({ formatNumberScale: "0" }))).toBe("2,700");
    expect(fmt(2700, unitOf({}))).toBe("2.7K");
  });
});

describe("overlapped columns", () => {
  /** The widths of the columns drawn in one colour, from the tile's first path in it; the legend's key comes later. */
  const widths = (svg: string, color: string) => {
    const path = new RegExp(`<path d='([^']*)' fill='${color}'`).exec(svg)?.[1] ?? "";
    return [...path.matchAll(/h(-?[\d.]+)v/g)].map((w) => Number(w[1]));
  };

  it("draw each later series narrower, as FusionCharts does, so the one behind shows round it", () => {
    const svg = cartesian(meta("overlappedcolumn2d"), {
      chart: { plotSpacePercent: "30" },
      categories: [{ category: [{ label: "A" }, { label: "B" }] }],
      dataset: [
        { seriesname: "Target", color: "#8A6EFF", alpha: "30", data: [{ value: "40" }, { value: "30" }] },
        { seriesname: "Achieved", color: "#1A9D70", data: [{ value: "50" }, { value: "25" }] },
      ],
    });
    const back = widths(svg, "#8A6EFF");
    const front = widths(svg, "#1A9D70");
    expect(back.length).toBe(2);
    expect(front.length).toBe(2);
    for (const [i, w] of front.entries()) expect(w).toBeCloseTo(back[i] / 2, 0);
  });
});
