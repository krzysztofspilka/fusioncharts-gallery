import { DEG, seeded, unit, type Vec3 } from "@/components/story/engine/math";

/*
 * The geometry the stage draws: a land texture made from world-atlas, and the point sets for the stars and the
 * stardust. They are decoration, not data, so they carry no figures of their own.
 */

export interface EarthMap {
  /** Red is land, antialiased. */
  canvas: HTMLCanvasElement;
  /** Whether a latitude and longitude, in degrees, is land. */
  isLand: (lat: number, lon: number) => boolean;
}

/**
 * Draws the land into an equirectangular canvas, `width` wide and half as tall, with d3-geo so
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

  const isLand = (lat: number, lon: number) => {
    const x = Math.min(width - 1, Math.max(0, Math.floor(((lon + 180) / 360) * width)));
    const y = Math.min(height - 1, Math.max(0, Math.floor(((90 - lat) / 180) * height)));
    return landPixels[(y * width + x) * 4] > 127;
  };
  return { canvas, isLand };
}

/** Point kinds, as the points shader tells them apart. */
const KIND = { star: 0, dust: 1 } as const;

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

/** How many grains of stardust gather into the Earth. */
export const DUST_POINTS = 2740;

/**
 * Stardust: each grain starts in a two-armed spiral around the globe's centre and ends on a land point of the globe,
 * so the spiral condenses into the planet.
 */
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
    push(set, galaxy, target, KIND.dust, rand(), 0, 0);
  }
}
