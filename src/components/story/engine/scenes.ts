import { DUST_POINTS, lightsFor } from "@/components/story/engine/geo";
import { lerp, rgb, type Vec3 } from "@/components/story/engine/math";

/**
 * One frame of the story's scene: where the globe sits, how it is lit, which glows are on, and which of the things the
 * copy names are drawn. The page marks each screen with `data-scene`, and the director eases from one state to the next
 * as the reader scrolls, so anything that grows between two screens, such as the stardust gathering into Earth or the
 * line out to the Moon, grows with the scroll.
 */
export interface SceneState {
  /** Globe centre and radius on wide screens: x and y as fractions of the stage, r as a fraction of its shorter side. */
  wide: Vec3;
  /** The same below 1024 px. */
  narrow: Vec3;
  /** How much of the globe shows, 0 to 1. */
  on: number;
  /** 1 sets the globe below the frame, so only its glowing horizon shows under a chart. */
  horizon: number;
  /** Dims the scene behind a chart. */
  dim: number;
  /** Longitude facing the reader and latitude at the centre of the disc, in degrees; spin in radians a second. */
  lon: number;
  tilt: number;
  spin: number;
  /** Sunlight on the globe, the Sun's longitude relative to the view, and its declination, in degrees. */
  sunOn: number;
  sunLon: number;
  decl: number;
  flare: number;
  stars: number;
  nebula: number;
  liquid: number;
  mist: number;
  /** Stardust, how far it has condensed onto the globe, whether it has become people, and what share of them shows. */
  dust: number;
  form: number;
  people: number;
  share: number;
  field: number;
  arcs: number;
  /** How much of the network of arcs has formed, and how far it has turned violet and white. */
  net: number;
  netTint: number;
  moon: number;
  /**
   * The Moon at its true distance and size: `lunar` moves the Earth to where the whole gap fits on screen; `trace`
   * draws the line from the Earth to the Moon.
   */
  lunar: number;
  trace: number;
  beam: number;
  glass: number;
  cities: number;
  /** Land as dots (1) or smooth shapes (0). */
  dots: number;
  ocean: Vec3;
  land: Vec3;
  rim: Vec3;
  nebA: Vec3;
  nebB: Vec3;
}

const PURPLE = rgb("#5b3fd6");
const VIOLET = rgb("#3a2a8c");
const MAGENTA = rgb("#9c3d8a");
const BLUE = rgb("#3f5fb0");
const AMBER = rgb("#b0782a");
const WHITE = rgb("#a9a2d8");

/**
 * The share of the points lit for 1960 and for 2025: the World Bank's world population for each year (SP.POP.TOTL,
 * 3,021,512,598 and 8,216,360,214), one point for every three million. A unit test checks these against the series.
 */
export const SHARE = { from: lightsFor(3_021_512_598) / DUST_POINTS, to: lightsFor(8_216_360_214) / DUST_POINTS };

const BASE: SceneState = {
  wide: [0.72, 0.52, 0.3],
  narrow: [0.5, 0.33, 0.38],
  on: 0,
  horizon: 0,
  dim: 0,
  lon: 10,
  tilt: 18,
  spin: 0,
  sunOn: 0,
  sunLon: 70,
  decl: 0,
  flare: 0,
  stars: 0.5,
  nebula: 0.2,
  liquid: 0,
  mist: 0.3,
  dust: 0,
  form: 0,
  people: 0,
  share: SHARE.from,
  field: 0,
  arcs: 0,
  net: 1,
  netTint: 0,
  moon: 0,
  lunar: 0,
  trace: 0,
  beam: 0,
  glass: 0,
  cities: 0,
  dots: 1,
  ocean: [0.035, 0.03, 0.12],
  land: [0.5, 0.42, 0.9],
  rim: [0.42, 0.32, 0.95],
  nebA: PURPLE,
  nebB: VIOLET,
};

const scene = (over: Partial<SceneState>): SceneState => ({ ...BASE, ...over });

/** A big globe below the frame: only its glowing horizon shows under a chart. */
const HORIZON = { horizon: 1, dim: 0.25 };

/**
 * Each era has its own light, kept dark and low, with violet always underneath: a cold blue for the young Earth, warm
 * points for people, a pale blue for the reach into space, violet and white for minds.
 */
const DARK = { ocean: [0.03, 0.025, 0.11] as Vec3, land: [0.46, 0.4, 0.88] as Vec3, rim: [0.45, 0.33, 1.0] as Vec3, nebA: PURPLE, nebB: VIOLET };
const EARTH = { ocean: [0.025, 0.05, 0.15] as Vec3, land: [0.36, 0.62, 0.8] as Vec3, rim: [0.36, 0.45, 1.0] as Vec3, nebA: VIOLET, nebB: BLUE };
const FIRE = { ocean: [0.04, 0.02, 0.05] as Vec3, land: [0.85, 0.52, 0.32] as Vec3, rim: [0.85, 0.45, 0.4] as Vec3, nebA: AMBER, nebB: VIOLET };
const PEOPLE = { ocean: [0.016, 0.014, 0.05] as Vec3, land: [0.32, 0.26, 0.6] as Vec3, rim: [0.8, 0.5, 0.42] as Vec3, nebA: AMBER, nebB: VIOLET };
const REACH = { ocean: [0.08, 0.16, 0.5] as Vec3, land: [0.5, 0.62, 0.95] as Vec3, rim: [0.5, 0.55, 1.0] as Vec3, nebA: BLUE, nebB: VIOLET };
const MINDS = { ocean: [0.06, 0.04, 0.17] as Vec3, land: [0.72, 0.66, 0.98] as Vec3, rim: [0.66, 0.5, 1.0] as Vec3, nebA: PURPLE, nebB: WHITE };
const CODA = { ocean: [0.08, 0.04, 0.22] as Vec3, land: [0.7, 0.6, 0.98] as Vec3, rim: [0.6, 0.38, 1.0] as Vec3, nebA: PURPLE, nebB: MAGENTA };


/**
 * The Earth small and the Moon at its true distance and size. Its own place matches where the stage puts the Earth at
 * true scale (`LUNAR` in layout.ts), so easing into and out of it never swells the globe on the way.
 */
const TRUE_SCALE = { on: 1, sunOn: 1, sunLon: 70, tilt: 12, lon: -40, dots: 0, lunar: 1, moon: 1, stars: 0.6, nebula: 0.2, mist: 0.3, wide: [0.925, 0.72, 0.022] as Vec3, narrow: [0.5, 0.84, 0.023] as Vec3 };

/** The Pale Blue Dot: the Earth a few pixels across, in one soft band of sunlight on a dark field. */
const DOT = {
  on: 1,
  sunOn: 1,
  sunLon: 60,
  tilt: 10,
  lon: -40,
  dots: 0,
  beam: 1,
  stars: 0.4,
  nebula: 0.08,
  mist: 0.12,
  wide: [0.8, 0.7, 0.0035] as Vec3,
  narrow: [0.5, 0.82, 0.006] as Vec3,
};

/** A quotation alone on its screen: the globe sinks below the frame and only its rim of light rises. */
const QUOTE = { dim: 0.25, wide: [0.5, 1.2, 0.45] as Vec3, narrow: [0.5, 1.08, 0.6] as Vec3 };

/** Every scene the page names, in story order. */
export const SCENES = {
  open: scene({ ...DARK, ...QUOTE, on: 0.85, spin: 0.1, tilt: 10, lon: 10, stars: 0.55, nebula: 0.28, mist: 0.35, wide: [0.5, 1.3, 0.46], narrow: [0.5, 1.1, 0.6] }),

  // Stardust gathers into the Earth as the reader scrolls from the opening to the first chapter; then the one-day clock.
  earth: scene({ ...EARTH, on: 0.85, dust: 1, form: 0.7, sunOn: 0.9, sunLon: 110, tilt: 12, lon: 20, spin: 0.05, flare: 0.5, stars: 0.55, nebula: 0.35, mist: 0.35 }),
  "earth-day": scene({ ...FIRE, ...HORIZON, on: 1, sunOn: 1, sunLon: 50, tilt: -10, lon: 15, stars: 0.45, nebula: 0.2, mist: 0.45 }),

  reach: scene({ ...REACH, on: 1, sunOn: 1, sunLon: 70, tilt: 12, lon: -40, stars: 0.6, nebula: 0.2, mist: 0.35, wide: [0.76, 0.52, 0.22], narrow: [0.5, 0.34, 0.3] }),
  // The camera pulls back until the Moon, at its true distance and size, fits on screen, while a line traces the way.
  "reach-moon": scene({ ...REACH, ...TRUE_SCALE, trace: 1 }),
  // The chart stands alone: the Moon and its line fade back while it is up.
  "reach-voyager": scene({ ...REACH, ...TRUE_SCALE, trace: 1, moon: 0.1, dim: 0.5 }),
  // On out, slowly: the Moon goes, and the Earth becomes the Pale Blue Dot, still, in one band of sunlight.
  "reach-dot": scene({ ...REACH, ...DOT }),

  many: scene({ ...PEOPLE, on: 1, sunOn: 1, sunLon: 200, tilt: 14, lon: 40, dust: 1, form: 1, people: 1, share: SHARE.from, cities: 0.2, stars: 0.5, nebula: 0.18, wide: [0.66, 0.52, 0.34] }),
  "many-chart": scene({ ...PEOPLE, ...HORIZON, on: 1, sunOn: 1, sunLon: 200, tilt: -50, lon: 60, dust: 1, form: 1, people: 1, share: SHARE.to, cities: 0.5, stars: 0.45, nebula: 0.15, mist: 0.35 }),

  minds: scene({ ...MINDS, share: SHARE.to, on: 1, glass: 0.6, sunOn: 0.4, sunLon: 40, tilt: 18, lon: 20, field: 0.9, arcs: 1, net: 0.15, netTint: 1, stars: 0.55, nebula: 0.3, mist: 0.4 }),
  "minds-chart": scene({ ...MINDS, ...HORIZON, share: SHARE.to, on: 1, glass: 0.5, sunOn: 0.4, sunLon: 40, tilt: -20, lon: 20, field: 0.4, arcs: 1, net: 1, netTint: 1, stars: 0.5, nebula: 0.25, mist: 0.45 }),

  "coda-q": scene({ ...CODA, share: SHARE.to, on: 1, glass: 1, dust: 0.4, form: 1, liquid: 0.25, spin: 0.05, sunOn: 0.3, sunLon: 40, tilt: 20, lon: 20, stars: 0.55, nebula: 0.1, dim: 0.4, wide: [0.5, 1.4, 0.58], narrow: [0.5, 1.16, 0.7] }),
} satisfies Record<string, SceneState>;

export type SceneKey = keyof typeof SCENES;

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** A place and a size: the place moves evenly; the size changes evenly in proportion, so a zoom never rushes. */
const place3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), a[2] > 0 && b[2] > 0 ? a[2] * Math.pow(b[2] / a[2], t) : lerp(a[2], b[2], t)];

/** The scene part way from `a` to `b`. Every field eases at the same rate. */
export function blend(a: SceneState, b: SceneState, t: number): SceneState {
  const out = { ...a };
  for (const key of Object.keys(a) as (keyof SceneState)[]) {
    const x = a[key];
    const y = b[key];
    const move = key === "wide" || key === "narrow" ? place3 : lerp3;
    (out as Record<string, unknown>)[key] = Array.isArray(x) ? move(x as Vec3, y as Vec3, t) : lerp(x as number, y as number, t);
  }
  return out;
}

export const isSceneKey = (key: string): key is SceneKey => key in SCENES;
