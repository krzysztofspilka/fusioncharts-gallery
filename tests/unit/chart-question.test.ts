import { describe, expect, it } from "vitest";
import { CHARTS } from "@/lib/catalog";
import { chartQuestion } from "@/lib/catalog/question";

/** The heading over each demo's description asks what the chart is, in words that read well for that name. */
const ask = (slug: string) => chartQuestion(CHARTS.find((chart) => chart.slug === slug)!);
const words = (text: string) => text.toLowerCase().match(/[a-z0-9%/]+/g) ?? [];

describe("chartQuestion", () => {
  it.each([
    ["column-chart", "What is a Column Chart?"],
    ["negative-columns", "What are Negative Columns?"],
    ["pareto", "What is a Pareto Chart?"],
    ["area-chart", "What is an Area Chart?"],
    ["100-stacked-bar", "What is a 100% Stacked Bar Chart?"],
    ["zoom-line-dual-axis", "What is a Dual-axis Zoom Line Chart?"],
    ["gantt-with-baseline", "What is a Gantt Chart with a Baseline?"],
    ["ohlc-chart", "What is an OHLC Chart?"],
    ["rsi", "What is RSI?"],
    ["bollinger-bands", "What are Bollinger Bands?"],
    ["clock", "What is a Clock Gauge?"],
  ])("%s", (slug, question) => expect(ask(slug)).toBe(question));

  it("asks one question per demo, with every word of its name in it", () => {
    const seen = new Set<string>();
    for (const chart of CHARTS) {
      const question = chartQuestion(chart);
      expect(question).toMatch(/^What (?:is|are) \S.*\?$/);
      expect(question).not.toMatch(/ a [AEIO]| an [^AEIO]|Chart Chart/);
      expect(words(question), chart.slug).toEqual(expect.arrayContaining(words(chart.title)));
      expect(seen.has(question), question).toBe(false);
      seen.add(question);
    }
  });
});
