import { describe, expect, it } from "vitest";
import { CHARTS, getChart } from "@/lib/catalog";
import { chartName, chartsBasedOn, parentOf } from "@/lib/catalog/families";

describe("chart families", () => {
  const members = CHARTS.flatMap(({ slug }) => chartsBasedOn(slug).map((chart) => ({ parent: slug, chart })));

  it("name charts that exist, each once", () => {
    expect(members.filter(({ chart }) => !chart)).toEqual([]);
    const slugs = members.map(({ chart }) => chart.slug);
    expect(slugs.filter((slug, i) => slugs.indexOf(slug) !== i)).toEqual([]);
    expect(members.filter(({ parent, chart }) => parent === chart.slug)).toEqual([]);
  });

  it("put every chart built from another one under it", () => {
    for (const { slug, builtFrom } of CHARTS.filter((chart) => chart.builtFrom)) {
      expect(parentOf(slug), slug).toMatchObject({ how: "Built from", chart: { title: builtFrom } });
    }
  });

  it("put every variant of one chart type in one family", () => {
    const alone = CHARTS.filter(({ slug, custom, type }) => !custom && !["timeseries", "candlestick"].includes(type) && !parentOf(slug) && !chartsBasedOn(slug).length);
    const types = alone.map((chart) => chart.type);
    expect(alone.filter(({ type }, i) => types.indexOf(type) !== i).map((chart) => chart.slug)).toEqual([]);
  });

  it("call a parent by its full name", () => {
    expect(["combination-chart", "scatter-plot", "time-series", "radar", "gantt"].map((slug) => chartName(getChart(slug)!))).toEqual(["Combination Chart", "Scatter Plot", "Time Series Chart", "Radar Chart", "Gantt Chart"]);
  });
});
