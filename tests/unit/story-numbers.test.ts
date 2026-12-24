import { describe, expect, it } from "vitest";
import { MOON } from "@/components/story/layout";
import { storyModel } from "@/components/story/model";
import { STORY } from "@/lib/real-data/story";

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
