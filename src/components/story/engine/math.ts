/** Small numeric helpers for the stage. Matrices are 3×3, column-major, as WebGL's `uniformMatrix3fv` reads them. */

export type Vec3 = [number, number, number];
export type Mat3 = Float32Array;

export const DEG = Math.PI / 180;

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** A point on the unit sphere: y is north, longitude 0 faces +z and east is +x. */
export function unit(latDeg: number, lonDeg: number): Vec3 {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}


/** Column-major product a × b. */
function mul(a: Mat3, b: Mat3): Mat3 {
  const out = new Float32Array(9);
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 3; r++) {
      out[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
    }
  }
  return out;
}

function rotX(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, c, s, 0, -s, c]);
}

function rotY(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 1, 0, s, 0, c]);
}

function rotZ(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, s, 0, -s, c, 0, 0, 0, 1]);
}

export function transpose(m: Mat3): Mat3 {
  return new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
}

export function apply(m: Mat3, v: Vec3): Vec3 {
  return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
}

/**
 * World to view: the longitude `lonDeg` faces the viewer, and the globe leans so that latitude `tiltDeg` sits at the
 * centre of the disc. View space has x right, y up and z towards the viewer.
 */
export function viewMatrix(lonDeg: number, tiltDeg: number): Mat3 {
  return mul(rotX(tiltDeg * DEG), rotY(-lonDeg * DEG));
}

/** The galaxy's frame: a disc leaning back by `incline`, turning about its own axis by `turn`. */
export function galaxyMatrix(turn: number, incline: number, roll: number): Mat3 {
  return mul(rotZ(roll), mul(rotX(incline), rotY(turn)));
}

/** A rotation that takes the y axis to `axis`. */
export function alignY(axis: Vec3): Mat3 {
  const y = normalize(axis);
  const helper: Vec3 = Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const x = normalize(cross(helper, y));
  const z = cross(x, y);
  return new Float32Array([x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]);
}

/** A small, fast, seeded random generator, so the scene draws the same on every load. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "#6d4bff" as linear-ish 0..1 channels for a uniform. */
export function rgb(hex: string): Vec3 {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
