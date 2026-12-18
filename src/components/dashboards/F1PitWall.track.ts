/**
 * The fictional Valcrest circuit: its outline, sector boundaries, corners and the
 * speed trace a car follows around it. Pure functions, no React.
 *
 * The outline is a closed spline through hand-placed points. The speed trace comes
 * from the outline itself: corner speed from curvature, then a forward pass for
 * traction and a backward pass for braking, so the telemetry and the map agree.
 */

export const CIRCUIT = "Valcrest";
export const TRACK_M = 5210;
/** Sector boundaries as a share of the lap, start line first. */
export const SECTOR_AT = [0, 0.3, 0.68, 1] as const;

/** Anticlockwise, x right and y up, in map units. The start line sits on the bottom straight. */
const CONTROL: [number, number][] = [
  [20, 5],
  [52, 5],
  [82, 5],
  [89, 7],
  [91, 12],
  [88, 17],
  [80, 19],
  [74, 22],
  [75, 28],
  [82, 31],
  [92, 33],
  [97, 39],
  [95, 45],
  [87, 46],
  [70, 43],
  [57, 43],
  [50, 47],
  [52, 53],
  [46, 58],
  [33, 58],
  [20, 58],
  [12, 55],
  [10, 48],
  [16, 43],
  [22, 38],
  [18, 32],
  [10, 28],
  [6, 20],
  [8, 11],
  [13, 6],
];

const SAMPLES = 520;
const STEP_M = TRACK_M / SAMPLES;
const VMAX = 334 / 3.6;
const A_BRAKE = 40;
/** Downforce grows with speed, so the grip a corner allows does too. */
const GRIP = [4.5, 0.25] as const;

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function buildOutline(): { x: number; y: number }[] {
  const dense: { x: number; y: number }[] = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < 40; s++) {
      const t = s / 40;
      dense.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[cum.length - 1];
  const out: { x: number; y: number }[] = [];
  let j = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const want = (i / SAMPLES) * total;
    while (cum[j + 1] < want) j++;
    const a = dense[j];
    const b = dense[(j + 1) % dense.length];
    const f = (want - cum[j]) / (cum[j + 1] - cum[j] || 1);
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  }
  return out;
}

/** 520 evenly spaced points around the lap, 10 m apart. */
export const OUTLINE = buildOutline();

const UNITS_PER_M = (() => {
  let len = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = OUTLINE[i];
    const b = OUTLINE[(i + 1) % SAMPLES];
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return len / TRACK_M;
})();

function radiusAt(i: number): number {
  const k = 3;
  const a = OUTLINE[(i - k + SAMPLES) % SAMPLES];
  const b = OUTLINE[i];
  const c = OUTLINE[(i + k) % SAMPLES];
  const ab = Math.hypot(b.x - a.x, b.y - a.y);
  const bc = Math.hypot(c.x - b.x, c.y - b.y);
  const ca = Math.hypot(a.x - c.x, a.y - c.y);
  const cross = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  if (cross < 1e-9) return Infinity;
  return (ab * bc * ca) / (2 * cross) / UNITS_PER_M;
}

const accel = (v: number) => Math.max(2.5, 13 - v * 0.11);

interface Profile {
  v: number[];
  braking: boolean[];
  cornering: boolean[];
}

function buildProfile(): Profile {
  const limit = OUTLINE.map((_, i) => {
    let curve = 0;
    for (let k = -4; k <= 4; k++) curve += 1 / radiusAt((i + k + SAMPLES) % SAMPLES);
    const r = 9 / curve;
    const [g0, g1] = GRIP;
    return Math.min(VMAX, (g1 * r + Math.sqrt(g1 * g1 * r * r + 4 * g0 * r)) / 2);
  });
  const v = [...limit];
  for (let pass = 0; pass < 2; pass++) {
    for (let n = 1; n <= SAMPLES; n++) {
      const i = n % SAMPLES;
      const prev = v[(i - 1 + SAMPLES) % SAMPLES];
      v[i] = Math.min(v[i], Math.sqrt(prev * prev + 2 * accel(prev) * STEP_M));
    }
  }
  const braking = new Array<boolean>(SAMPLES).fill(false);
  for (let pass = 0; pass < 2; pass++) {
    for (let n = SAMPLES - 1; n >= -1; n--) {
      const i = (n + SAMPLES) % SAMPLES;
      const next = v[(i + 1) % SAMPLES];
      const cap = Math.sqrt(next * next + 2 * A_BRAKE * STEP_M);
      if (cap < v[i] - 0.05) {
        v[i] = cap;
        braking[i] = true;
      }
    }
  }
  const cornering = v.map((s, i) => !braking[i] && s >= limit[i] - 0.5 && limit[i] < VMAX - 1);
  return { v, braking, cornering };
}

const PROFILE = buildProfile();

/** Reference lap time for this speed trace, in seconds. Car lap times scale the trace. */
export const PROFILE_LAP = PROFILE.v.reduce((s, v) => s + STEP_M / v, 0);

export interface Corner {
  id: string;
  label: string;
  /** Apex as a share of the lap. */
  at: number;
  /** Apex speed at reference pace, km/h. */
  kmh: number;
}

/** Corners are the local speed minima under 250 km/h, numbered from the start line. */
export const CORNERS: Corner[] = (() => {
  const found: Corner[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const v = PROFILE.v[i];
    const prev = PROFILE.v[(i - 1 + SAMPLES) % SAMPLES];
    const next = PROFILE.v[(i + 1) % SAMPLES];
    if (!(v <= prev && v < next && v * 3.6 < 250)) continue;
    const last = found[found.length - 1];
    if (last && (i / SAMPLES - last.at) * TRACK_M < 220) {
      if (v * 3.6 < last.kmh) found[found.length - 1] = { ...last, at: i / SAMPLES, kmh: v * 3.6 };
      continue;
    }
    found.push({ id: "", label: "", at: i / SAMPLES, kmh: v * 3.6 });
  }
  return found.map((c, n) => ({ ...c, id: `t${n + 1}`, label: `T${n + 1}` }));
})();

export interface TelemetrySample {
  speed: number;
  throttle: number;
  brake: number;
  gear: number;
  rpm: number;
}

const GEAR_TOP = [95, 128, 160, 192, 226, 262, 298, 360];

function gearOf(kmh: number): number {
  for (let g = 0; g < GEAR_TOP.length; g++) if (kmh <= GEAR_TOP[g]) return g + 1;
  return 8;
}

function rpmOf(kmh: number, gear: number): number {
  const lo = gear === 1 ? 0 : GEAR_TOP[gear - 2];
  const hi = GEAR_TOP[gear - 1];
  const f = Math.min(1, Math.max(0, (kmh - lo) / (hi - lo)));
  return 10200 + f * 2000;
}

/**
 * One telemetry reading at a share of the lap.
 * `pace` scales the reference trace (1 = reference lap), `cap` limits speed, for example under the safety car.
 * `wobble` is a deterministic per-lap offset so two laps never overlay perfectly.
 */
export function sampleAt(frac: number, pace: number, cap = Infinity, wobble = 0): TelemetrySample {
  const f = ((frac % 1) + 1) % 1;
  const x = f * SAMPLES;
  const i = Math.floor(x) % SAMPLES;
  const j = (i + 1) % SAMPLES;
  const w = x - Math.floor(x);
  const base = (PROFILE.v[i] * (1 - w) + PROFILE.v[j] * w) * 3.6;
  const ripple = 1 + wobble * Math.sin(f * 37 + wobble * 50) * 0.012;
  const speed = Math.min(cap, base * pace * ripple);
  const capped = speed < base * pace * ripple - 1;
  const braking = !capped && (PROFILE.braking[i] || PROFILE.braking[j]);
  const cornering = !capped && PROFILE.cornering[i];
  const throttle = braking ? 0 : capped ? 38 + 10 * Math.sin(f * 20) : cornering ? Math.min(100, 30 + speed / 5) : 100;
  const brake = braking ? Math.min(100, 55 + (base - PROFILE.v[(i + 3) % SAMPLES] * 3.6) * 0.9) : 0;
  const gear = gearOf(speed);
  return { speed, throttle, brake, gear, rpm: rpmOf(speed, gear) };
}

/** Map position for a share of the lap. `inside` pulls the point towards the infield, used for the pit lane. */
export function pointAt(frac: number, inside = 0): { x: number; y: number } {
  const f = ((frac % 1) + 1) % 1;
  const x = f * SAMPLES;
  const i = Math.floor(x) % SAMPLES;
  const j = (i + 1) % SAMPLES;
  const w = x - Math.floor(x);
  const a = OUTLINE[i];
  const b = OUTLINE[j];
  const p = { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w };
  if (!inside) return p;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // The lap runs anticlockwise, so the infield is to the left of the direction of travel.
  return { x: p.x - (dy / len) * inside, y: p.y + (dx / len) * inside };
}
