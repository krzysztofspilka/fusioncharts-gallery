import { DUST_POINTS, lightsFor } from "@/components/story/engine/geo";
import { lerp, rgb, type Vec3 } from "@/components/story/engine/math";
import { ORBIT, VOYAGER } from "@/components/story/layout";

/**
 * One frame of the story's scene: where the globe sits, how it is lit, which glows are on, and which of the things the
 * copy names are drawn. The page marks each screen with `data-scene`, and the director eases from one state to the next
 * as the reader scrolls, so anything that grows between two screens, such as the stardust gathering into Earth or
 * Voyager's path, grows with the scroll.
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
  /** How far along its route Voyager has flown, 0 to 1; the route with its planets; and the heliopause. */
  path: number;
  planets: number;
  veil: number;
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
  path: 0,
  planets: 0,
  veil: 0,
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
const AT_ORBIT = { wide: ORBIT.wide, narrow: ORBIT.narrow };

/**
 * Each era has its own light, kept dark and low, with violet always underneath: a cold blue for the young Earth, warm
 * points for people, a pale blue for the reach into space, violet and white for minds.
 */
const DARK = { ocean: [0.03, 0.025, 0.11] as Vec3, land: [0.46, 0.4, 0.88] as Vec3, rim: [0.45, 0.33, 1.0] as Vec3, nebA: PURPLE, nebB: VIOLET };
const EARTH = { ocean: [0.025, 0.05, 0.15] as Vec3, land: [0.36, 0.62, 0.8] as Vec3, rim: [0.36, 0.45, 1.0] as Vec3, nebA: VIOLET, nebB: BLUE };
const FIRE = { ocean: [0.04, 0.02, 0.05] as Vec3, land: [0.85, 0.52, 0.32] as Vec3, rim: [0.85, 0.45, 0.4] as Vec3, nebA: AMBER, nebB: VIOLET };
const VOLT = { ocean: [0.01, 0.025, 0.1] as Vec3, land: [0.38, 0.5, 0.9] as Vec3, rim: [0.38, 0.42, 1.0] as Vec3, nebA: BLUE, nebB: VIOLET };
const PEOPLE = { ocean: [0.016, 0.014, 0.05] as Vec3, land: [0.32, 0.26, 0.6] as Vec3, rim: [0.8, 0.5, 0.42] as Vec3, nebA: AMBER, nebB: VIOLET };
const REACH = { ocean: [0.08, 0.16, 0.5] as Vec3, land: [0.5, 0.62, 0.95] as Vec3, rim: [0.5, 0.55, 1.0] as Vec3, nebA: BLUE, nebB: VIOLET };
const MINDS = { ocean: [0.06, 0.04, 0.17] as Vec3, land: [0.72, 0.66, 0.98] as Vec3, rim: [0.66, 0.5, 1.0] as Vec3, nebA: PURPLE, nebB: WHITE };
const CODA = { ocean: [0.08, 0.04, 0.22] as Vec3, land: [0.7, 0.6, 0.98] as Vec3, rim: [0.6, 0.38, 1.0] as Vec3, nebA: PURPLE, nebB: MAGENTA };


/** Earth as a dot at the start of Voyager's route, the same place on every voyage screen. */
const VOYAGE = {
  on: 1,
  sunOn: 1,
  sunLon: 60,
  tilt: 10,
  lon: -40,
  dots: 0,
  stars: 0.6,
  nebula: 0.3,
  wide: [...VOYAGER.wide.earth, 0.012] as Vec3,
  narrow: [...VOYAGER.narrow.earth, 0.016] as Vec3,
};

/** A quotation alone on its screen: the globe sinks below the frame and only its rim of light rises. */
const QUOTE = { dim: 0.25, wide: [0.5, 1.2, 0.45] as Vec3, narrow: [0.5, 1.08, 0.6] as Vec3 };

/** Every scene the page names, in story order. */
export const SCENES = {
  open: scene({ ...DARK, ...QUOTE, on: 0.85, spin: 0.1, tilt: 10, lon: 10, stars: 0.55, nebula: 0.28, mist: 0.35, wide: [0.5, 1.3, 0.46], narrow: [0.5, 1.1, 0.6] }),

  // Stardust gathers into the Earth as the reader scrolls from the opening to the first chapter.
  earth: scene({ ...EARTH, on: 0.7, dust: 1, form: 0.55, sunOn: 0.8, sunLon: 110, tilt: 12, lon: 20, spin: 0.05, stars: 0.55, nebula: 0.35, mist: 0.35 }),
  "earth-dark": scene({ ...EARTH, on: 1, dust: 0.35, form: 1, sunOn: 1, sunLon: 120, flare: 0.7, tilt: 10, lon: 40, spin: 0.05, stars: 0.5, nebula: 0.2, mist: 0.3 }),

  us: scene({ ...FIRE, on: 1, sunOn: 1, sunLon: 55, tilt: 8, lon: 15, stars: 0.5, nebula: 0.3, mist: 0.4 }),
  "us-chart": scene({ ...FIRE, ...HORIZON, on: 1, sunOn: 1, sunLon: 50, tilt: -10, lon: 15, stars: 0.45, nebula: 0.2, mist: 0.45 }),

  reach: scene({ ...REACH, on: 1, sunOn: 1, sunLon: 70, tilt: 12, lon: -40, stars: 0.6, nebula: 0.2, mist: 0.35, wide: [0.74, 0.5, 0.27], narrow: [0.5, 0.33, 0.36] }),
  "reach-moon": scene({ ...REACH, on: 1, sunOn: 1, sunLon: 70, tilt: 12, lon: -40, moon: 1, stars: 0.6, nebula: 0.2, mist: 0.35, wide: [0.62, 0.52, 0.24], narrow: [0.42, 0.34, 0.28] }),
  // Earth pulls back to a dot where the voyage starts. The route appears once it is there; then the spacecraft flies it.
  "reach-launch": scene({ ...REACH, ...VOYAGE, path: 0, planets: 1, veil: 1, beam: 0.25, mist: 0.5 }),
  "reach-far": scene({ ...REACH, ...VOYAGE, path: 1, planets: 1, veil: 1, beam: 0.4, mist: 0.55 }),
  "reach-dot": scene({ ...REACH, ...VOYAGE, path: 1, planets: 0, beam: 1, nebula: 0.15, mist: 0.3 }),

  many: scene({ ...PEOPLE, on: 1, sunOn: 1, sunLon: 200, tilt: 14, lon: 40, dust: 1, form: 1, people: 1, share: SHARE.from, cities: 0.2, stars: 0.5, nebula: 0.18, wide: [0.66, 0.52, 0.34] }),
  "many-chart": scene({ ...PEOPLE, ...HORIZON, on: 1, sunOn: 1, sunLon: 200, tilt: -50, lon: 60, dust: 1, form: 1, people: 1, share: SHARE.to, cities: 0.5, stars: 0.45, nebula: 0.15, mist: 0.35 }),

  // The night side, dark at first; its cities light up as the ring of people online closes round it.
  online: scene({ ...VOLT, share: SHARE.to, on: 1, sunOn: 1, sunLon: 200, tilt: 12, lon: 10, cities: 0.06, stars: 0.5, nebula: 0.2, mist: 0.3 }),
  "online-chart": scene({ ...VOLT, share: SHARE.to, on: 1, sunOn: 1, sunLon: 200, tilt: 12, lon: 30, cities: 1.2, arcs: 1, stars: 0.5, nebula: 0.15, mist: 0.3, ...AT_ORBIT }),

  minds: scene({ ...MINDS, share: SHARE.to, on: 1, glass: 0.6, sunOn: 0.4, sunLon: 40, tilt: 18, lon: 20, field: 0.9, arcs: 1, net: 0.15, netTint: 1, stars: 0.55, nebula: 0.3, mist: 0.4 }),
  "minds-chart": scene({ ...MINDS, share: SHARE.to, ...HORIZON, on: 1, glass: 0.5, sunOn: 0.4, sunLon: 40, tilt: -20, lon: 20, field: 0.4, arcs: 1, net: 1, netTint: 1, stars: 0.5, nebula: 0.25, mist: 0.45 }),

  "coda-q": scene({ ...CODA, share: SHARE.to, on: 1, glass: 1, dust: 0.4, form: 1, liquid: 0.25, spin: 0.05, sunOn: 0.3, sunLon: 40, tilt: 20, lon: 20, stars: 0.55, nebula: 0.1, dim: 0.4, wide: [0.5, 1.4, 0.58], narrow: [0.5, 1.16, 0.7] }),
} satisfies Record<string, SceneState>;

export type SceneKey = keyof typeof SCENES;

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** The scene part way from `a` to `b`. Every field eases at the same rate. */
export function blend(a: SceneState, b: SceneState, t: number): SceneState {
  const out = { ...a };
  for (const key of Object.keys(a) as (keyof SceneState)[]) {
    const x = a[key];
    const y = b[key];
    (out as Record<string, unknown>)[key] = Array.isArray(x) ? lerp3(x as Vec3, y as Vec3, t) : lerp(x as number, y as number, t);
  }
  return out;
}

export const isSceneKey = (key: string): key is SceneKey => key in SCENES;
