import { describe, expect, it } from "vitest";
import type { ChartMeta } from "@/lib/catalog";
import { thumbnailFile } from "@/lib/thumbs";
import { pie } from "@/lib/thumbs/radial";
import { fiveNumbers, spread } from "@/lib/thumbs/xy";

const meta = (type: string): ChartMeta => ({ slug: "test", title: "Test", type, packs: ["charts"], blurb: "", tags: [] });

/** Darwin's cross-fertilised maize heights, as the box plot demo passes them: raw runs, not a five-number summary. */
const CROSSED = [23.5, 12, 21, 22, 19.125, 21.5, 22.125, 20.375, 18.25, 21.625, 23.25, 21, 22.125, 23, 12];

describe("box plot thumbnails", () => {
  it("work out the box from raw values: medians of the lower and upper halves, whiskers to the extremes", () => {
    expect(fiveNumbers(CROSSED)).toMatchObject({ min: 12, q1: 19.125, median: 21.5, q3: 22.125, max: 23.5 });
    expect(fiveNumbers([4, 1, 3, 2])).toMatchObject({ min: 1, q1: 1.5, median: 2.5, q3: 3.5, max: 4 });
  });

  const chart = { yAxisMinValue: "10", yAxisMaxValue: "25", numDivLines: "2", adjustDiv: "0" };
  const categories = [{ category: [{ label: "Crossed" }] }];

  it("draw a box from a raw run of values", () => {
    const svg = spread(meta("boxandwhisker2d"), {
      chart,
      categories,
      dataset: [{ data: [{ value: CROSSED.join(","), upperBoxColor: "#1A9D70", lowerBoxColor: "#81c9b0" }] }],
    });
    expect(svg).toContain("fill='#1A9D70'");
    expect(svg).toContain("fill='#81c9b0'");
  });

  it("draw a box from the point's own figures, with its mean and outliers", () => {
    const svg = spread(meta("boxandwhisker2d"), {
      chart: { ...chart, showMean: "1", showLegend: "1", yAxisMinValue: "600", yAxisMaxValue: "1100" },
      categories,
      dataset: [{ data: [{ min: "740", q1: "850", median: "940", q3: "980", max: "1070", mean: "909", outliers: "650", upperBoxColor: "#348CEF", lowerBoxColor: "#8fc0f6" }] }],
    });
    expect(svg).toContain("fill='#348CEF'");
    expect(svg).toContain(">Mean<");
    expect(svg).toContain(">Outliers<");
  });

  it("are not empty for the demo that gives figures instead of values", async () => {
    const svg = (await thumbnailFile("box-plot-with-mean-and-outliers", "light")) ?? "";
    expect(svg).toContain("fill='#348CEF'");
    expect(svg).toContain("fill='#8A6EFF'");
  });
});

describe("doughnut thumbnails", () => {
  const data = [
    { label: "Carbon dioxide", value: "95.1", color: "#E95F10" },
    { label: "Nitrogen", value: "2.59", color: "#348CEF" },
  ];

  it("show the chart's own centre label and slice colours, never a made-up total", () => {
    const svg = pie(meta("doughnut2d"), { chart: { defaultCenterLabel: "95.1%{br}carbon dioxide", numberSuffix: "%" }, data });
    expect(svg).toContain(">95.1%<");
    expect(svg).toContain(">carbon dioxide<");
    expect(svg).toContain("fill='#E95F10'");
    expect(svg).not.toContain("$");
    expect(svg).not.toContain(">97.69");
  });

  it("show no centre label when the chart has none", () => {
    const svg = pie(meta("doughnut2d"), { chart: { numberSuffix: "%" }, data });
    expect(svg).not.toMatch(/font-size='4.4'/);
  });

  it("take a half doughnut's centre text from the annotations pinned to the canvas centre", () => {
    const svg = pie(meta("doughnut2d"), {
      chart: { startingAngle: "0", numberSuffix: " days" },
      data: [
        { label: "Spring", value: "92.73", color: "#1A9D70" },
        { label: "Summer", value: "93.65", color: "#AD851A" },
        { label: " ", value: "186.38", alpha: "0", displayValue: " " },
      ],
      annotations: {
        groups: [
          {
            items: [
              { type: "text", text: "equinox to equinox", x: "$canvasCenterX", y: "$canvasCenterY - 12" },
              { type: "text", text: "365.2 days", x: "$canvasCenterX", y: "$canvasCenterY - 38" },
            ],
          },
        ],
      },
    });
    expect(svg.indexOf(">365.2 days<")).toBeGreaterThan(-1);
    expect(svg.indexOf(">365.2 days<")).toBeLessThan(svg.indexOf(">equinox to equinox<"));
    expect(svg).toContain(">Spring, 92.73 days<");
  });
});
