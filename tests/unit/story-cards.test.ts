import { describe, expect, it } from "vitest";
import { DATA_STORIES } from "@/lib/data-stories";
import { STORY_CARDS, storyCard, type Mini } from "@/lib/data-stories/cards";
import { loadStory } from "@/lib/data-stories/load";

const words = (text: string) => text.split(/\s+/).length;

/** Every number a chart draws. */
const drawn = (chart: Mini): readonly number[] => {
  if (chart.kind === "line") return chart.series.flatMap((one) => [...one.values]);
  if (chart.kind === "bars") return chart.items.flatMap(({ value, then }) => (then === undefined ? [value] : [value, then]));
  if (chart.kind === "stripes") return chart.values;
  return chart.kind === "dots" ? [chart.total, chart.filled] : [chart.share];
};
const chart = <K extends Mini["kind"]>(slug: string, kind: K) => {
  const found = storyCard(slug).chart;
  if (found.kind !== kind) throw new Error(`${slug} has a ${found.kind} chart, not ${kind}`);
  return found as Extract<Mini, { kind: K }>;
};

/** The numbers of the cards that a story doesn't open with, each with the words of the story that carry it. */
const IN_THE_TEXT: Record<string, string> = {
  "what-is-really-warming-the-world 0.01°C": "about a hundredth of a degree",
  "unemployment-rate-in-the-usa 14.8%": "Two months later it was 14.8%",
  "unemployment-rate-in-the-usa 27 months": "it took 27 months",
};

describe("story cards", () => {
  it("are one for each story, in the order of the overview", () => {
    expect(STORY_CARDS.map((card) => card.slug)).toEqual(DATA_STORIES.map((story) => story.slug));
  });

  it("differ from their neighbors in a grid of three columns, where the first card spans two", () => {
    const cells = [STORY_CARDS[0], ...STORY_CARDS];
    cells.forEach((card, i) => {
      for (const next of [i % 3 < 2 ? cells[i + 1] : undefined, cells[i + 3]]) {
        if (!next || next === card) continue;
        expect(next.look, `${card.slug} and ${next.slug}`).not.toBe(card.look);
        expect(next.hue, `${card.slug} and ${next.slug}`).not.toBe(card.hue);
      }
    });
  });

  for (const { slug, topic, number, extra, chart: mini } of STORY_CARDS) {
    describe(slug, () => {
      it("shows numbers that its story gives too", async () => {
        const { figures, scenes } = await loadStory(slug);
        const text = scenes.flatMap((scene) => scene.steps.map((step) => step.text)).join(" ");
        for (const { value } of [number, extra]) {
          const phrase = IN_THE_TEXT[`${slug} ${value}`];
          if (phrase) expect(text).toContain(phrase);
          else expect(figures.map((figure) => figure.value)).toContain(value);
        }
        expect(number.value).not.toBe(extra.value);
      });

      it("has short, plain words", () => {
        expect(words(topic)).toBeLessThanOrEqual(2);
        for (const { label } of [number, extra]) {
          expect(words(label), label).toBeGreaterThanOrEqual(3);
          expect(words(label), label).toBeLessThanOrEqual(8);
        }
        for (const text of [topic, number.value, number.label, extra.value, extra.label]) expect(text).not.toMatch(/[—–·!]|NaN|undefined/);
      });

      it("draws a chart with no missing values", () => {
        const values = drawn(mini);
        expect(values.length).toBeGreaterThan(0);
        for (const value of values) expect(Number.isFinite(value)).toBe(true);
        if (mini.kind === "line") {
          for (const { values: line } of mini.series) expect(line).toHaveLength(mini.series[0].values.length);
          if (mini.mark !== undefined) expect(mini.series[0].values[mini.mark]).toBeDefined();
        }
      });
    });
  }

  it("draw the finding of their story", () => {
    const warming = chart("what-is-really-warming-the-world", "line");
    expect(warming.series[0].values.at(-1)).toBe(Math.max(...warming.series[0].values));
    expect(Math.max(...warming.series[1].values.map(Math.abs))).toBeLessThan(0.02);

    const water = chart("clean-water-access-around-the-world", "line");
    expect(water.series[0].values.at(-1)).toBeCloseTo(6.017);
    expect(water.series[1].values.at(-1)).toBeCloseTo(2.142);

    const cities = chart("worlds-top-cities-for-people-and-planet", "dots");
    expect([cities.filled, cities.total]).toEqual([65, 92]);

    const gas = chart("gasoline-prices-around-the-world", "bars").items;
    expect([gas[0].label, gas.at(-1)!.label]).toEqual(["US", "India"]);

    const { values: summers, from, to } = chart("summers-are-getting-hotter", "stripes");
    expect(summers).toHaveLength(Number(to) - Number(from) + 1);
    expect(Math.min(...summers.slice(-12))).toBeGreaterThan(Math.max(...summers.slice(0, -12)));

    expect(chart("immigration-to-us", "ring").share).toBeCloseTo(0.91, 2);

    const life = chart("how-americans-die", "line");
    expect(life.series[0].values[life.mark!]).toBe(Math.min(...life.series[0].values));
    const rate = chart("unemployment-rate-in-the-usa", "line");
    expect(rate.series[0].values[rate.mark!]).toBe(14.8);

    const jobs = chart("jobs-gain-and-loss", "bars").items;
    expect(jobs.filter((one) => one.hot).map((one) => one.label)).toEqual(["Care"]);
    expect(jobs.filter((one) => !one.hot).reduce((sum, one) => sum + one.value, 0)).toBe(-55);

    const incomes = chart("ratios-of-inequity", "bars").items;
    expect(incomes).toHaveLength(5);
    expect(incomes.every((one) => one.then !== undefined && one.then < one.value)).toBe(true);

    expect(chart("performance-of-tech-ipos", "bars").items.filter((one) => one.hot).map((one) => one.label)).toEqual(["1999", "2000"]);
  });
});
