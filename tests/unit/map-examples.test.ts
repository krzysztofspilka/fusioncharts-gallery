import { beforeAll, describe, expect, it } from "vitest";
import { continentSource, worldSource } from "@/components/map-demos/DrillDownMap.charts";
import { mapSource as iconSource } from "@/components/map-demos/IconMap.charts";
import { mapSource as routeSource } from "@/components/map-demos/RouteMap.charts";
import { MAX_DAYS, MODELS, pathRuns, positionAt } from "@/components/map-demos/RouteMap.model";
import { buildDemo, loadAllBuilders } from "@/lib/builders";
import { MAP_CHART_DEMOS, MAP_DEMOS, MAP_EXAMPLES } from "@/lib/map-demos";
import { siteOf } from "@/lib/real-data";
import { CUSTOM_RELATIONS } from "@/lib/real-data/custom-relations";
import { MAPS } from "@/lib/real-data/maps";

const hm = (d: number, h: number, m: number) => d * 24 + h + m / 60;

describe("route map journeys", () => {
  it("times each journey as the record books do", () => {
    // Bly kept local solar time, so her stops' clocks give her record to the minute.
    expect(MODELS.bly.hours).toBeCloseTo(hm(72, 6, 11), 1);
    expect(MODELS.post.hours).toBeCloseTo(hm(7, 18, 49), 0);
    // The airship's clock times give about two hours more than the record, which was timed differently.
    expect(Math.abs(MODELS.zeppelin.hours - hm(21, 5, 31))).toBeLessThan(3);
    expect(MAX_DAYS).toBe(73);
  });

  it("keeps every stop and path point in time order", () => {
    for (const m of Object.values(MODELS)) {
      for (let i = 1; i < m.stops.length; i++) expect(m.stops[i].in).toBeGreaterThanOrEqual(m.stops[i - 1].out);
      for (let i = 1; i < m.path.length; i++) expect(m.path[i].hours).toBeGreaterThanOrEqual(m.path[i - 1].hours - 1e-9);
      expect(m.legs.every((l) => l.travel > 0 && l.wait >= 0)).toBe(true);
    }
  });

  it("splits the path where it crosses the map's edge", () => {
    for (const m of Object.values(MODELS)) {
      const runs = pathRuns(m.path);
      expect(runs.length).toBe(2);
      for (const run of runs) for (let i = 1; i < run.length; i++) expect(Math.abs(run[i].x - run[i - 1].x)).toBeLessThan(900);
    }
  });

  it("places a traveller at a stop while they wait there", () => {
    const colombo = MODELS.bly.stops.find((s) => s.id === "colombo")!;
    const at = positionAt(MODELS.bly, (colombo.in + colombo.out) / 2);
    expect(at.stop?.id).toBe("colombo");
    expect(positionAt(MODELS.post, 1e6).done).toBe(true);
  });
});


/** The shared hover rule: no shared hover fill, and every area with a value names its own. */
function followsHoverRule(source: { chart: Record<string, unknown>; data: { value?: string; fillHoverColor?: string }[] }) {
  for (const key of ["entityFillHoverColor", "hoverFillColor", "hoverColor"]) expect(source.chart[key]).toBeUndefined();
  expect(source.chart.hoverOnNull).toBe("0");
  for (const d of source.data) if (d.value !== undefined) expect(d.fillHoverColor).toMatch(/^#[0-9a-f]{6}$/i);
}

describe("hover on the new map examples", () => {
  it("follows the shared rule in both themes", () => {
    for (const mode of ["dark", "light"] as const) {
      followsHoverRule(routeSource({ shown: ["bly", "zeppelin", "post"], selectedStop: null, mode, narrow: false }) as never);
      followsHoverRule(iconSource({ kinds: new Set(["optical", "radio", "waves"]), selected: null, mode, narrow: false, s: 0.5 }) as never);
      followsHoverRule(worldSource("all", mode, false) as never);
      followsHoverRule(continentSource("europe", "natural", null, mode) as never);
    }
  });
});

/**
 * The real-data rule on the Maps page. An example either rests on real facts and names the pages that confirm them, or
 * it is simulated and says so where a reader meets it: in its own copy, or on the line under a map chart.
 */
describe("what each map example says about its data", () => {
  beforeAll(loadAllBuilders);

  it("confirms an example built on real facts on at least two different sites, each page linked once", () => {
    const real = MAP_EXAMPLES.filter((d) => d.sources);
    expect(real.length).toBeGreaterThan(0);
    for (const d of real) {
      const sources = d.sources ?? [];
      expect(sources.length, d.slug).toBeGreaterThanOrEqual(2);
      expect(new Set(sources.map((s) => s.url)).size, d.slug).toBe(sources.length);
      for (const s of sources) {
        expect(s.url, d.slug).toMatch(/^https:\/\/[^\s]+$/);
        expect(s.name.trim(), d.slug).not.toBe("");
      }
      expect(new Set(sources.map((s) => siteOf(s.url))).size, d.slug).toBeGreaterThanOrEqual(2);
      expect(d.note?.trim(), d.slug).toBeTruthy();
    }
  });

  it("says simulated or fictional in the copy of every live example that names no sources", () => {
    for (const d of MAP_DEMOS.filter((d) => !d.sources)) {
      const copy = [d.tagline, d.summary, ...d.about].join(" ");
      expect(copy, d.slug).toMatch(/\b(simulat(ed|ion|es)|fictional)\b/i);
    }
  });

  it("prints a Simulated data line under every map chart that names no sources", () => {
    for (const d of MAP_CHART_DEMOS.filter((d) => !d.sources)) {
      const demo = buildDemo(d.slug, "light", 0);
      expect(demo, d.slug).not.toBeNull();
      expect(demo?.sources, d.slug).toBeUndefined();
      expect(demo?.source, d.slug).toMatch(/^Simulated data: \S/);
    }
  });
});

describe("the Bubble Map", () => {
  beforeAll(loadAllBuilders);

  it("shows every city of the United Nations' list, sized by area and colored by region", () => {
    const { cities } = MAPS["bubble-map"].data;
    // 33 cities with more than 10 million people, and 49 with 5 to 10 million.
    expect(cities.filter((c) => c.people > 10_000)).toHaveLength(33);
    expect(cities).toHaveLength(82);
    expect(new Set(cities.map((c) => c.region)).size).toBe(8);

    const { markers } = buildDemo("bubble-map", "light")!.config.dataSource as unknown as { markers: { shapes: { id: string; fillColor: string }[]; items: { id: string; radius: string; shapeId: string }[] } };
    expect(markers.items).toHaveLength(82);
    expect(new Set(markers.shapes.map((s) => s.fillColor)).size).toBe(8);
    for (const [i, item] of markers.items.entries()) {
      expect(markers.shapes.some((s) => s.id === item.shapeId), item.id).toBe(true);
      // The area follows the population, within the rounding of a radius.
      expect((Number(item.radius) / Number(markers.items[0].radius)) ** 2, item.id).toBeCloseTo(cities[i].people / cities[0].people, 1);
    }
  });
});

describe("the flags of the packed bubbles", () => {
  beforeAll(loadAllBuilders);

  it("give each star its real number of points", () => {
    const { annotations } = buildDemo("packed-bubble", "light")!.config.dataSource as unknown as { annotations: { groups: { id: string; items: { x: string; path?: string }[] }[] } };
    const emblems = annotations.groups.find((g) => g.id === "emblems")!.items;
    // A star's outline has a corner for each point and one between each two.
    const points = (team: number) => emblems.filter((m) => m.x === `$dataset.0.set.${team}.x`).flatMap((m) => m.path!.split(" ").map((star) => star.split("L").length / 2));
    const teams = CUSTOM_RELATIONS["packed-bubble"].data.teams.map((t) => t.name);
    // Australia: the Commonwealth Star and four of the Southern Cross have seven points, and the smallest has five.
    expect(points(teams.indexOf("Australia"))).toEqual([7, 7, 7, 7, 7, 5]);
    expect(points(teams.indexOf("China"))).toEqual([5, 5, 5, 5, 5]);
  });
});
