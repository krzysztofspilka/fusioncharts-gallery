import { describe, expect, it } from "vitest";
import { countAt, DUST_POINTS, lightsFor, PEOPLE_PER_POINT } from "@/components/story/engine/geo";
import { SCENES, SHARE } from "@/components/story/engine/scenes";
import { STORY } from "@/lib/real-data/story";

const population = STORY["story-population"].data;
const series = population.values.map((value, i) => [population.first + i, value] as const);
const first = population.values[0];
const last = population.values[population.values.length - 1];

describe("the home page story's population chapter", () => {
  it("lights one point for every three million people, rounded", () => {
    expect(PEOPLE_PER_POINT).toBe(3_000_000);
    for (const [, value] of series) expect(lightsFor(value)).toBe(Math.round(value / 3_000_000));
    expect(lightsFor(first)).toBe(1007);
    expect(lightsFor(last)).toBe(2739);
    expect(DUST_POINTS).toBeGreaterThanOrEqual(lightsFor(Math.max(...population.values)));
  });

  it("starts at 1960's count and ends at 2025's, from the same World Bank series as the line chart", () => {
    expect(SHARE.from * DUST_POINTS).toBeCloseTo(lightsFor(first), 6);
    expect(SHARE.to * DUST_POINTS).toBeCloseTo(lightsFor(last), 6);
    expect(SCENES.many.share).toBe(SHARE.from);
    expect(SCENES["many-chart"].share).toBe(SHARE.to);
  });

  it("shows the year, the big number and the points of light together, every year", () => {
    expect(countAt(SHARE.from, series)).toEqual({ year: 1960, people: first });
    expect(countAt(SHARE.to, series)).toEqual({ year: 2025, people: last });
    expect((first / 1e9).toFixed(1)).toBe("3.0");
    expect((last / 1e9).toFixed(1)).toBe("8.2");
    for (const [year, value] of series) expect(countAt(lightsFor(value) / DUST_POINTS, series)).toEqual({ year, people: value });
  });
});
