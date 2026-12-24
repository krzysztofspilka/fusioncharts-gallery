/*
 * Small number helpers that the simulations, maps and chart builders share. Each one is pure and gives exactly the
 * numbers of the copies it replaced, so seeded runs and real-data replays stay the same, draw for draw. Keep this file
 * free of imports: anything that imports it should not pull in more code.
 */

/** `v` limited to `lo` to `hi`, 0 to 1 by default. */
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** The value `k` of the way from `a` to `b`: `a` at 0, `b` at 1. */
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Smoothstep: 0 up to 0, 1 from 1, and an S-curve between them that starts and ends flat. */
export const smoothstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** The sum of a list of numbers, 0 for an empty one. */
export const sum = (list: readonly number[]) => list.reduce((a, v) => a + v, 0);

/** `n` rounded to `digits` decimal places. */
export const roundTo = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

/**
 * A draw from the standard normal distribution (mean 0, standard deviation 1), by the Box-Muller transform. It takes
 * exactly two values from `rand`, the first kept above zero for the logarithm, so a seeded sequence stays the same.
 */
export function gauss(rand: () => number): number {
  const u = Math.max(1e-9, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** A whole number written with at least two digits, for clock times: 7 is "07". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
