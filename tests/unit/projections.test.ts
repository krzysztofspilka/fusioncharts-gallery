import { describe, expect, it } from "vitest";
import { rng } from "@/lib/data";
import {
  affine,
  azimuthalEquidistant,
  EUROPE_FIT,
  haversineKm,
  inverseMercatorDeg,
  mercatorDeg,
  mercatorY,
  millerDeg,
  projectEurope,
  projectWorld,
  projectWorld360,
  projectWorld360Raw,
  RAD,
  world360LatAt,
  world360Lon,
  world360LonAt,
  wrap180,
} from "@/lib/geo/projections";
import { sunAltitude, sunAt } from "@/lib/geo/sun";

/** Random places, the same on every run. */
const places = (n: number, seed: number, latSpan = 160, lonSpan = 360) => {
  const r = rng(seed);
  return Array.from({ length: n }, () => [(r() - 0.5) * latSpan, (r() - 0.5) * lonSpan] as const);
};

describe("the Europe map", () => {
  // The copy the power grid, song contest and air traffic maps each carried before they shared one.
  const RAD0 = Math.PI / 180;
  const SIN0 = Math.sin(36 * RAD0);
  const COS0 = Math.cos(36 * RAD0);
  const before = (lat: number, lon: number) => {
    const p = lat * RAD0;
    const l = (lon + 2) * RAD0;
    const c = Math.max(-1, Math.min(1, SIN0 * Math.sin(p) + COS0 * Math.cos(p) * Math.cos(l)));
    const a = Math.acos(c);
    const k = a < 1e-9 ? 1 : a / Math.sin(a);
    const u = k * Math.cos(p) * Math.sin(l);
    const v = -k * (COS0 * Math.sin(p) - SIN0 * Math.cos(p) * Math.cos(l));
    const [ta, tb, tc, td, te, tf] = [644.792, -13.919, 104.026, 12.214, 651.705, 427.271];
    return { x: ta * u + tb * v + tc, y: td * u + te * v + tf };
  };

  it("puts every marker exactly where the old copies did", () => {
    for (const [lat, lon] of places(2000, 7, 80, 120)) expect(projectEurope(lat, lon)).toEqual(before(lat, lon));
    expect(projectEurope(36, -2)).toEqual(before(36, -2));
  });

  it("puts places inside the map, north up and east right", () => {
    const paris = projectEurope(48.86, 2.35);
    const berlin = projectEurope(52.52, 13.4);
    const madrid = projectEurope(40.42, -3.7);
    for (const p of [paris, berlin, madrid]) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(450);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(440);
    }
    expect(berlin.x).toBeGreaterThan(paris.x);
    expect(madrid.y).toBeGreaterThan(paris.y);
  });

  it("builds on a plain azimuthal equidistant projection and affine fit", () => {
    const aeqd = azimuthalEquidistant(36, -2);
    expect(aeqd(36, -2)).toEqual([0, -0]);
    const [u, v] = aeqd(50, 10);
    expect(projectEurope(50, 10)).toEqual(affine(EUROPE_FIT, u, v));
    // Distances from the centre are true: 1° of latitude north of it is 1° of arc.
    expect(Math.hypot(...aeqd(37, -2))).toBeCloseTo(RAD, 12);
  });
});

describe("the world map", () => {
  const before = (lat: number, lon: number) => ({ x: 1007.1 + 5.889 * lon, y: 726.8 - 424.75 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD)) });

  it("keeps the Outbreak fit exactly", () => {
    for (const [lat, lon] of places(2000, 9)) expect(projectWorld(lat, lon)).toEqual(before(lat, lon));
    expect(projectWorld(0, 0)).toEqual({ x: 1007.1, y: 726.8 });
  });

  it("keeps the 360° fit exactly, folding longitudes into 170° W to 190° E", () => {
    const miller = (lat: number) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD;
    const fold = (lon: number) => {
      let l = lon;
      while (l < -170) l += 360;
      while (l >= 190) l -= 360;
      return l;
    };
    const old = (lat: number, lon: number) => ({ x: 1003.63 + 5.904 * fold(lon), y: 725.79 - 5.904 * miller(Math.max(-85, Math.min(85, lat))) });
    for (const [lat, lon] of places(2000, 13, 200, 900)) expect(projectWorld360(lat, lon)).toEqual(old(lat, lon));
    expect(world360Lon(-175)).toBe(185);
    expect(world360Lon(190)).toBe(-170);
    expect(projectWorld360Raw(0, 200).x).toBeCloseTo(1003.63 + 5.904 * 200, 9);
    expect(millerDeg(0)).toBeCloseTo(0, 12);
  });

  it("reads latitude and longitude back from base units", () => {
    for (const [lat, lon] of places(500, 17, 160, 358)) {
      const p = projectWorld360(lat, lon);
      expect(world360LatAt(p.y)).toBeCloseTo(lat, 9);
      expect(world360LonAt(p.x)).toBeCloseTo(lon, 9);
    }
  });
});

describe("Mercator and distances", () => {
  it("round-trips Mercator latitudes and matches the copies it replaced", () => {
    for (const [lat] of places(500, 19, 170)) {
      expect(inverseMercatorDeg(mercatorDeg(lat))).toBeCloseTo(lat, 9);
      expect(mercatorDeg(lat)).toBe(Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD);
      expect(-mercatorY(lat)).toBe(-Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)));
    }
    expect(mercatorDeg(0)).toBeCloseTo(0, 12);
  });

  it("wraps longitudes into -180 to 180", () => {
    expect(wrap180(190)).toBe(-170);
    expect(wrap180(-190)).toBe(170);
    expect(wrap180(540)).toBe(-180);
    expect(wrap180(45)).toBe(45);
  });

  it("measures great-circle distances", () => {
    expect(haversineKm(0, 0, 0, 0)).toBe(0);
    // A quarter of the equator, and pole to pole.
    expect(haversineKm(0, 0, 0, 90)).toBeCloseTo((Math.PI / 2) * 6371, 6);
    expect(haversineKm(90, 0, -90, 0)).toBeCloseTo(Math.PI * 6371, 6);
    // London to Paris is about 344 km.
    expect(haversineKm(51.5074, -0.1278, 48.8566, 2.3522)).toBeGreaterThan(335);
    expect(haversineKm(51.5074, -0.1278, 48.8566, 2.3522)).toBeLessThan(350);
    expect(haversineKm(10, 20, 30, 40)).toBe(haversineKm(30, 40, 10, 20));
  });
});

describe("the sun", () => {
  it("is overhead near the Tropic of Cancer at the June solstice and over the equator at the March equinox", () => {
    expect(sunAt(Date.UTC(2026, 5, 21, 8, 24)).lat).toBeCloseTo(23.44, 1);
    expect(Math.abs(sunAt(Date.UTC(2026, 2, 20, 14, 46)).lat)).toBeLessThan(0.1);
  });

  it("is overhead near the prime meridian at noon UTC, and moves west 15° an hour", () => {
    const noon = sunAt(Date.UTC(2026, 3, 15, 12));
    expect(Math.abs(noon.lon)).toBeLessThan(5);
    const later = sunAt(Date.UTC(2026, 3, 15, 13));
    expect(wrap180(noon.lon - later.lon)).toBeCloseTo(15, 0);
  });

  it("stands at 90° where it is overhead and below the horizon on the far side", () => {
    const sun = sunAt(Date.UTC(2026, 8, 1, 6));
    expect(sunAltitude(sun, sun.lat, sun.lon)).toBeCloseTo(90, 6);
    expect(sunAltitude(sun, -sun.lat, sun.lon + 180)).toBeCloseTo(-90, 6);
  });
});
