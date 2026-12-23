import { describe, expect, it } from "vitest";
import { continentSource, worldSource } from "@/components/map-demos/DrillDownMap.charts";
import { mapSource as iconSource } from "@/components/map-demos/IconMap.charts";
import { mapSource as routeSource } from "@/components/map-demos/RouteMap.charts";
import { MAX_DAYS, MODELS, pathRuns, positionAt } from "@/components/map-demos/RouteMap.model";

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
