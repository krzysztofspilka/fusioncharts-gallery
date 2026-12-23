import { describe, expect, it } from "vitest";
import { countAt, DUST_POINTS, lightsFor, PEOPLE_PER_POINT } from "@/components/story/engine/geo";
import { SCENES, SHARE } from "@/components/story/engine/scenes";
import { MOON } from "@/components/story/layout";
import { storyModel } from "@/components/story/model";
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

describe("the home page story's scales", () => {
  it("squeezes the Earth's history into one day", () => {
    const chapter = storyModel().chapters.find((c) => c.id === "earth");
    const day = chapter?.figure;
    expect(day?.kind).toBe("day");
    if (day?.kind !== "day") return;
    // years ago ÷ 4.54 billion × 86,400 seconds
    const species = day.zooms.flatMap((z) => z.marks).find((m) => m.label === "Our species");
    expect(species?.value).toBeCloseTo((300_000 / 4.54e9) * 86_400, 9);
    expect(species?.value).toBeCloseTo(5.709, 3);
    expect(day.zooms.flatMap((z) => z.marks).map((m) => m.text)).toEqual(["midnight", "5.7 s"]);
    for (const zoom of day.zooms) for (const m of zoom.marks) expect(m.value).toBeLessThanOrEqual(zoom.max);
    // The twin's table carries the rest of the clock.
    const rows = chapter?.tables[0].rows ?? [];
    expect(rows.map((r) => r[2])).toEqual(["5.71 s", "0.0990 s", "0.00108 s"]);
  });

  it("puts the Moon at its true distance and size, and Voyager 1 about 67,000 times as far", () => {
    const space = STORY["story-space"].data;
    // One light-day: light's exact speed for 86,400 seconds.
    const lightDayKm = space.lightKmPerSecond * 86_400;
    expect(lightDayKm).toBeCloseTo(25_902_068_371.2, 1);
    expect(lightDayKm / 149_597_870.7).toBeCloseTo(173.14, 2);
    expect(lightDayKm / space.moonKm).toBeCloseTo(67_383, 0);
    expect(Math.round(lightDayKm / space.moonKm / 1000) * 1000).toBe(67_000);
    expect(MOON.distance).toBeCloseTo(space.moonKm / space.earthRadiusKm, 9);
    expect(MOON.radius).toBeCloseTo(space.moonRadiusKm / space.earthRadiusKm, 9);
    expect(MOON.radius).toBeCloseTo(0.2727, 4);
    // "30 Earth widths away"
    expect(Math.round(space.moonKm / (2 * space.earthRadiusKm))).toBe(30);
    const figure = storyModel().chapters.find((c) => c.id === "reach")?.figure;
    expect(figure?.kind === "space" && figure.bars.map((b) => b.text)).toEqual(["384,400 km", "25.9 billion km"]);
  });

});
