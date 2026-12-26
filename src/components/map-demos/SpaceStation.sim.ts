/**
 * The page clock for the space station example: simulated time, play speed, the craft and city
 * the reader picked, and the reboost scenario. Pure state and step functions, no React.
 *
 * Time is real UTC time, sped up or scrubbed. Everything on the page is a function of the clock,
 * so scrubbing back and forth always shows the same sky.
 */

import { CITIES, type City } from "./SpaceStation.geo";
import { firstVisible, type Burn, type CraftId } from "./SpaceStation.orbit";
import { pad2 } from "@/lib/math";

type Speed = 1 | 10 | 60;

const MIN = 60_000;
const DAY = 86_400_000;

export const SCENARIO_SECONDS = 60;

/** The reboost the scenario plays: about 1.6 m/s from a docked cargo ship's engines, raising the orbit by about 2.9 km. */
const BURN_DELAY = 6 * MIN;
const BURN_LENGTH = 14 * MIN;
const BURN_GAIN = 2.9;
const BURN_DV = 1.6;

interface Run {
  /** Real seconds since the scenario started. */
  elapsed: number;
  /** Simulated time at the start. */
  t0: number;
}

export interface Clock {
  t: number;
  playing: boolean;
  speed: Speed;
  craft: CraftId;
  /** Selected city id. */
  city: string;
  /** The reboost from the last scenario run, kept in the model once it has happened. */
  burn: Burn | null;
  run: Run | null;
}

/** Real milliseconds between ticks: faster ticks at higher speeds keep the station gliding. */
export const tickMs = (c: Clock) => (c.run || c.speed === 60 ? 250 : c.speed === 10 ? 500 : 1000);

/** The city whose next visible pass of the space station comes soonest, so the page opens on one. */
function soonestCity(now: number): City {
  const found = firstVisible("station", CITIES, now + 20 * MIN, now + 3 * DAY);
  let best = -1;
  found.forEach((t, i) => {
    if (t !== null && (best < 0 || t < found[best]!)) best = i;
  });
  return CITIES[best >= 0 ? best : CITIES.findIndex((c) => c.name === "London")];
}

export function createClock(now: number): Clock {
  const t = Math.floor(now / 1000) * 1000;
  return { t, playing: true, speed: 1, craft: "station", city: soonestCity(t).id, burn: null, run: null };
}

/** Scenario time: a minute of the approach, the burn slowed down, then the whole next orbit. */
const PACE: [real: number, sim: number][] = [
  [0, 0],
  [6, BURN_DELAY],
  [24, BURN_DELAY + BURN_LENGTH],
  [SCENARIO_SECONDS, BURN_DELAY + BURN_LENGTH + 92 * MIN],
];

function scenarioOffset(elapsed: number): number {
  for (let i = 1; i < PACE.length; i++) {
    const [r0, s0] = PACE[i - 1];
    const [r1, s1] = PACE[i];
    if (elapsed <= r1) return s0 + ((elapsed - r0) / (r1 - r0)) * (s1 - s0);
  }
  return PACE[PACE.length - 1][1];
}

export function step(c: Clock, ms: number): Clock {
  if (c.run) {
    const elapsed = Math.min(SCENARIO_SECONDS, c.run.elapsed + ms / 1000);
    const t = c.run.t0 + scenarioOffset(elapsed);
    return { ...c, t, run: elapsed >= SCENARIO_SECONDS ? null : { ...c.run, elapsed } };
  }
  if (!c.playing) return c;
  return { ...c, t: c.t + c.speed * ms };
}

export function startRun(c: Clock): Clock {
  const t0 = c.t;
  return {
    ...c,
    craft: "station",
    playing: true,
    burn: { at: t0 + BURN_DELAY, dur: BURN_LENGTH, gain: BURN_GAIN, dv: BURN_DV },
    run: { elapsed: 0, t0 },
  };
}

/** Ends the scenario. A burn that has not started is called off; one under way is cut short where it is. */
export function stopRun(c: Clock): Clock {
  if (!c.run || !c.burn) return { ...c, run: null };
  const b = c.burn;
  if (c.t <= b.at) return { ...c, run: null, burn: null };
  if (c.t < b.at + b.dur) {
    const done = (c.t - b.at) / b.dur;
    return { ...c, run: null, burn: { ...b, dur: c.t - b.at, gain: b.gain * done, dv: b.dv * done } };
  }
  return { ...c, run: null };
}

export type BurnPhase = "none" | "before" | "burning" | "after";

export function burnPhase(c: Pick<Clock, "t" | "burn">): BurnPhase {
  const b = c.burn;
  if (!b) return "none";
  if (c.t < b.at) return "before";
  if (c.t < b.at + b.dur) return "burning";
  return "after";
}

/* ---------------------------------------------------------------- time on the page */

export const dayStart = (t: number) => Math.floor(t / DAY) * DAY;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "17 Dec 14:05:09 UTC", or without seconds when time runs fast. */
export function utcStamp(t: number, seconds: boolean): string {
  const d = new Date(t);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}${seconds ? `:${pad2(d.getUTCSeconds())}` : ""} UTC`;
}

/** "in 1 h 12 min", "in 4 min", "in 40 s". */
export function inTime(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 90) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}
