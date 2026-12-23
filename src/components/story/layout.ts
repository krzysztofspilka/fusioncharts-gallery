import type { Vec3 } from "@/components/story/engine/math";

/*
 * Where things sit on the full-screen stage, as fractions of the viewport. The WebGL scene and the charts both read
 * these, so a doughnut or a ring of radial bars sits exactly round the globe, and a gauge stands on the planet's
 * horizon. Narrow means narrower than 1024 px: text then sits low and the picture high.
 */

/** Below this width the story stacks: picture on top, text below. Keep in step with story.css. */
export const NARROW_BELOW = 1024;

/** The picture area beside the text on wide screens, and above it on narrow ones. */
const AREA = {
  wide: { x0: 0.37, x1: 0.97, y0: 0.17, y1: 0.86 },
  narrow: { x0: 0.03, x1: 0.97, y0: 0.19, y1: 0.6 },
} as const;

/** A globe at the centre of the picture area, with a chart round it: centre x and y, and radius by the shorter side. */
export const ORBIT: { wide: Vec3; narrow: Vec3 } = {
  wide: [0.67, 0.53, 0.13],
  narrow: [0.5, 0.39, 0.17],
};

/** How far down the screen the top of a horizon planet sits. */
export const HORIZON_TOP = { wide: 0.86, narrow: 0.9 } as const;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The picture area in pixels, for a stage `w` by `h`. */
export function areaBox(w: number, h: number): Box {
  const a = w < NARROW_BELOW ? AREA.narrow : AREA.wide;
  return { left: a.x0 * w, top: a.y0 * h, width: (a.x1 - a.x0) * w, height: (a.y1 - a.y0) * h };
}

/** The globe in orbit position, in pixels: centre and radius. */
export function orbitGlobe(w: number, h: number): { x: number; y: number; r: number } {
  const [x, y, r] = w < NARROW_BELOW ? ORBIT.narrow : ORBIT.wide;
  return { x: x * w, y: y * h, r: r * Math.min(w, h) };
}

type Point = readonly [number, number];

/**
 * Voyager 1's route across the screen in the Reach chapter: from Earth, past Jupiter and Saturn, up out of the plane of
 * the planets, through the heliopause, to the spacecraft today. A sketch of the route, not to scale, as fractions of the
 * stage from its top left.
 */
export const VOYAGER: Record<"wide" | "narrow", { earth: Point; jupiter: Point; saturn: Point; turn: Point; helio: Point; probe: Point }> = {
  wide: { earth: [0.11, 0.8], jupiter: [0.3, 0.68], saturn: [0.46, 0.58], turn: [0.6, 0.42], helio: [0.73, 0.27], probe: [0.88, 0.15] },
  narrow: { earth: [0.1, 0.78], jupiter: [0.26, 0.66], saturn: [0.46, 0.56], turn: [0.6, 0.43], helio: [0.74, 0.3], probe: [0.88, 0.2] },
};

/** How many points describe the drawn route: the shader reads them as one smooth line. */
export const ROUTE_POINTS = 48;

/** Voyager's route in CSS pixels, and how far along it, from 0 to 1, each waypoint sits. */
export interface Route {
  points: [number, number][];
  at: { jupiter: number; saturn: number; helio: number };
}

/**
 * The route as one smooth curve through its waypoints, bending gently at each planet as a gravity assist would, and
 * resampled to evenly spaced points so that a fraction of the route is a fraction of its length. The spacecraft moves
 * along these same points, so it never leaves the line that is drawn.
 */
export function voyagerRoute(w: number, h: number): Route {
  const v = w < NARROW_BELOW ? VOYAGER.narrow : VOYAGER.wide;
  const way = [v.earth, v.jupiter, v.saturn, v.turn, v.helio, v.probe].map(([x, y]) => [x * w, y * h] as const);
  const dense: [number, number][] = [];
  const marks: number[] = [];
  const STEPS = 40;
  for (let i = 0; i < way.length - 1; i++) {
    const p0 = way[Math.max(0, i - 1)];
    const p1 = way[i];
    const p2 = way[i + 1];
    const p3 = way[Math.min(way.length - 1, i + 2)];
    marks.push(dense.length);
    for (let k = 0; k < STEPS; k++) {
      const t = k / STEPS;
      const t2 = t * t;
      const t3 = t2 * t;
      // A uniform Catmull-Rom spline: it passes through every waypoint and bends gently there.
      const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      dense.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  dense.push([way[way.length - 1][0], way[way.length - 1][1]]);
  const length = [0];
  for (let i = 1; i < dense.length; i++) length.push(length[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = length[length.length - 1] || 1;
  const points: [number, number][] = [];
  let j = 0;
  for (let n = 0; n < ROUTE_POINTS; n++) {
    const want = (n / (ROUTE_POINTS - 1)) * total;
    while (j < dense.length - 2 && length[j + 1] < want) j++;
    const f = (want - length[j]) / Math.max(1e-6, length[j + 1] - length[j]);
    points.push([dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f]);
  }
  const frac = (k: number) => length[marks[k]] / total;
  return { points, at: { jupiter: frac(1), saturn: frac(2), helio: frac(4) } };
}
