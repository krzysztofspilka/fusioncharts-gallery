import { alignY, apply, DEG, seeded, unit, type Vec3 } from "@/components/story/engine/math";

/*
 * The geometry the stage draws: a land texture made from world-atlas, and the point sets for stars, stardust, arcs,
 * magnetic field lines and the thread to Voyager. Cities place the night lights, the arcs and the birth sparks. They
 * are decoration, not data, so they carry no figures of their own.
 */

/** Large cities, as [latitude, longitude, region]: 0 Asia, 1 Africa, 2 the rest of the world. */
const CITIES: readonly [number, number, 0 | 1 | 2][] = [
  [35.68, 139.69, 0], [28.61, 77.21, 0], [31.23, 121.47, 0], [23.81, 90.41, 0], [19.08, 72.88, 0], [39.9, 116.4, 0],
  [24.86, 67.01, 0], [-6.21, 106.85, 0], [14.6, 120.98, 0], [22.57, 88.36, 0], [13.76, 100.5, 0], [31.55, 74.34, 0],
  [10.82, 106.63, 0], [37.57, 126.98, 0], [13.08, 80.27, 0], [12.97, 77.59, 0], [35.69, 51.39, 0], [24.71, 46.68, 0],
  [1.35, 103.82, 0], [22.32, 114.17, 0], [29.56, 106.55, 0], [25.2, 55.27, 0], [34.69, 135.5, 0], [-7.25, 112.75, 0],
  [6.52, 3.38, 1], [-4.44, 15.27, 1], [30.04, 31.24, 1], [-8.84, 13.23, 1], [-6.79, 39.21, 1], [15.5, 32.56, 1],
  [-26.2, 28.05, 1], [5.36, -4.01, 1], [8.98, 38.76, 1], [-1.29, 36.82, 1], [12.0, 8.52, 1], [5.6, -0.19, 1],
  [14.72, -17.47, 1], [33.57, -7.59, 1], [0.35, 32.58, 1], [7.38, 3.95, 1], [-33.92, 18.42, 1], [9.06, 7.49, 1],
  [-23.55, -46.63, 2], [19.43, -99.13, 2], [40.71, -74.01, 2], [-34.6, -58.38, 2], [34.05, -118.24, 2], [-22.91, -43.17, 2],
  [4.71, -74.07, 2], [-12.05, -77.04, 2], [51.51, -0.13, 2], [48.86, 2.35, 2], [55.76, 37.62, 2], [41.01, 28.98, 2],
  [40.42, -3.7, 2], [52.52, 13.4, 2], [41.88, -87.63, 2], [43.65, -79.38, 2], [-33.87, 151.21, 2], [-33.45, -70.67, 2],
  [-37.81, 144.96, 2], [69.65, 18.96, 2], [55.95, -3.19, 2], [64.15, -21.94, 2], [61.22, -149.9, 2], [21.31, -157.86, 2],
  [-36.85, 174.76, 2], [45.5, -73.57, 2], [37.77, -122.42, 2], [59.33, 18.07, 2], [41.9, 12.5, 2], [50.45, 30.52, 2],
];

/** City pairs the illustrative arcs join, by index in CITIES. */
const ARC_PAIRS: readonly [number, number][] = [
  [44, 50], [50, 21], [21, 4], [18, 58], [0, 46], [46, 44], [42, 24], [24, 50], [30, 21], [51, 26], [52, 5], [5, 0],
  [1, 18], [43, 48], [48, 42], [45, 54], [54, 44], [33, 4], [53, 55], [63, 57], [13, 64], [19, 58], [49, 59], [26, 53],
  [66, 65], [65, 68], [69, 52], [2, 8], [31, 47], [60, 22],
];

/** The geomagnetic north pole, near 80.7° N 72.7° W: the axis the aurora and the field lines turn about. */
const MAG_POLE: Vec3 = unit(80.65, -72.68);

export interface EarthMap {
  /** Red is land, antialiased; green is night lights. */
  canvas: HTMLCanvasElement;
  /** Whether a latitude and longitude, in degrees, is land. */
  isLand: (lat: number, lon: number) => boolean;
}

/**
 * Draws the land and the night lights into an equirectangular canvas, `width` wide and half as tall, with d3-geo so
 * shapes that cross the antimeridian come out whole. The land outlines load with this module's caller, on demand.
 */
export async function earthMap(width: number): Promise<EarthMap> {
  const [{ geoEquirectangular, geoPath }, { feature }, atlas] = await Promise.all([
    import("d3-geo"),
    import("topojson-client"),
    import("world-atlas/land-110m.json"),
  ]);
  const height = width / 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);

  const topology = (atlas as unknown as { default?: unknown }).default ?? atlas;
  const land = feature(topology as never, (topology as { objects: { land: never } }).objects.land);
  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2])
    .precision(0.3);
  ctx.beginPath();
  geoPath(projection, ctx)(land as never);
  ctx.fillStyle = "#ff0000";
  ctx.fill();
  const landPixels = ctx.getImageData(0, 0, width, height).data;

  // Night lights: a soft glow on each city, added into the green channel only.
  ctx.globalCompositeOperation = "lighter";
  const glow = width / 220;
  CITIES.forEach(([lat, lon], i) => {
    const [x, y] = projection([lon, lat]) ?? [0, 0];
    const r = glow * (0.9 + (i % 5) * 0.18);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,255,0,1)");
    g.addColorStop(0.35, "rgba(0,150,0,0.6)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  ctx.globalCompositeOperation = "source-over";

  const isLand = (lat: number, lon: number) => {
    const x = Math.min(width - 1, Math.max(0, Math.floor(((lon + 180) / 360) * width)));
    const y = Math.min(height - 1, Math.max(0, Math.floor(((90 - lat) / 180) * height)));
    return landPixels[(y * width + x) * 4] > 127;
  };
  return { canvas, isLand };
}

/** Point kinds, as the points shader tells them apart. */
const KIND = { star: 0, dust: 1, arc: 2, field: 3, thread: 4 } as const;

/** One batch of points: two positions and four extra values each, as the points shader reads them. */
export interface PointSet {
  a: number[];
  b: number[];
  m: number[];
}

function push(set: PointSet, a: Vec3, b: Vec3, kind: number, seed: number, t: number, w: number) {
  set.a.push(a[0], a[1], a[2]);
  set.b.push(b[0], b[1], b[2]);
  set.m.push(kind, seed, t, w);
}

export const emptySet = (): PointSet => ({ a: [], b: [], m: [] });

/** Stars across the screen, in -1..1, with a depth for parallax; b holds brightness and tint. */
export function addStars(set: PointSet, count: number) {
  const rand = seeded(7);
  for (let i = 0; i < count; i++) {
    const bright = Math.pow(rand(), 3.2);
    push(set, [rand() * 2 - 1, rand() * 2 - 1, 0.2 + rand() * 0.8], [bright, rand(), 0], KIND.star, rand(), 0, 0);
  }
}

/**
 * Stardust: each grain starts in a two-armed spiral around the globe's centre and ends on a land point of the globe,
 * so the spiral condenses into the planet.
 */
/** The stardust becomes people in chapter 4: one point for every three million, so 2,740 points are 8.22 billion. */
export const PEOPLE_PER_POINT = 3_000_000;
export const DUST_POINTS = 2740;

/** How many points of light stand for a population: one for every three million, rounded. */
export const lightsFor = (people: number) => Math.round(people / PEOPLE_PER_POINT);

/**
 * The year and population that a lit share of the points shows: the latest year whose count of lights is lit. The big
 * number, the year beside the globe and the points of light all come from this, so they always agree.
 */
export function countAt(share: number, population: readonly (readonly [number, number])[]): { year: number; people: number } {
  const lit = share * DUST_POINTS + 0.5;
  let pick = population[0];
  for (const row of population) if (lightsFor(row[1]) <= lit) pick = row;
  return { year: pick?.[0] ?? 0, people: pick?.[1] ?? 0 };
}

export function addDust(set: PointSet, count: number, isLand: (lat: number, lon: number) => boolean) {
  const rand = seeded(11);
  for (let i = 0; i < count; i++) {
    const arm = i % 2;
    const r = 0.35 + Math.pow(rand(), 0.8) * 2.9;
    const angle = arm * Math.PI + Math.log(r) * 2.4 + (rand() - 0.5) * 0.9 * (1.2 - r / 3.6);
    const spread = (rand() - 0.5) * 0.18 * r;
    const galaxy: Vec3 = [Math.cos(angle) * r + spread, (rand() - 0.5) * 0.12, Math.sin(angle) * r + spread];
    let target: Vec3 = [0, 1, 0];
    for (let tries = 0; tries < 40; tries++) {
      const lat = Math.asin(rand() * 2 - 1) / DEG;
      const lon = rand() * 360 - 180;
      target = unit(lat, lon);
      if (isLand(lat, lon)) break;
    }
    // The last value ranks the grain among the people it stands for, so a share of the population lights up in order.
    push(set, galaxy, target, KIND.dust, rand(), 0, (i + 0.5) / count);
  }
}

function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const omega = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (omega < 1e-4) return a;
  const s = Math.sin(omega);
  const ka = Math.sin((1 - t) * omega) / s;
  const kb = Math.sin(t * omega) / s;
  return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
}

/** Great-circle arcs lifted off the surface, highest in the middle; longer arcs fly higher. */
export function addArcs(set: PointSet, perArc: number, arcs = ARC_PAIRS.length) {
  const rand = seeded(23);
  ARC_PAIRS.slice(0, arcs).forEach(([i, j], k) => {
    const a = unit(CITIES[i][0], CITIES[i][1]);
    const b = unit(CITIES[j][0], CITIES[j][1]);
    const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    const lift = 0.03 + 0.24 * (angle / Math.PI);
    const phase = rand();
    for (let s = 0; s < perArc; s++) {
      const t = s / (perArc - 1);
      const p = slerp(a, b, t);
      const h = 1 + lift * Math.sin(Math.PI * t);
      push(set, [p[0] * h, p[1] * h, p[2] * h], [0, 0, 0], KIND.arc, k / arcs, t, phase);
    }
  });
}

/**
 * Field lines of a dipole aligned with the geomagnetic axis: r = L cos² λ in each magnetic meridian, from the surface
 * on one hemisphere to the surface on the other. `w` holds the shell's place from inner to outer, for its colour.
 */
export function addField(set: PointSet, meridians: number, perLine: number) {
  const shells = [1.5, 2.0, 2.7, 3.6];
  const frame = alignY(MAG_POLE);
  shells.forEach((L, si) => {
    const edge = Math.acos(Math.sqrt(1 / L));
    for (let m = 0; m < meridians; m++) {
      const phi = (m / meridians) * Math.PI * 2 + si * 0.4;
      for (let s = 0; s < perLine; s++) {
        const t = s / (perLine - 1);
        const lambda = -edge + 2 * edge * t;
        const r = L * Math.cos(lambda) ** 2;
        const local: Vec3 = [r * Math.cos(lambda) * Math.cos(phi), r * Math.sin(lambda), r * Math.cos(lambda) * Math.sin(phi)];
        push(set, apply(frame, local), [0, 0, 0], KIND.field, m / meridians, t, si / (shells.length - 1));
      }
    }
  });
}

/** Voyager's route: positions are worked out in the shader from the route's points; the last point is the spacecraft. */
export function addThread(set: PointSet, count: number) {
  // Every fourth point is marked, so the stretch still ahead can be drawn as faint, evenly spaced dots.
  for (let i = 0; i < count; i++) push(set, [0, 0, 0], [0, 0, 0], KIND.thread, i % 4 === 0 ? 1 : 0, i / (count - 1), 0);
  push(set, [0, 0, 0], [0, 0, 0], KIND.thread, 1, 1, 1);
}
