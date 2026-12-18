/**
 * The numerical parts of the estimates. Statistics stay in exact decimal arithmetic (see
 * statistics.ts); these functions work in floating point and are used only inside figures
 * that are approximate by nature and stated rounded, with "about".
 *
 *   ols             least squares on the time index, with R², residual spread and leverage
 *   tQuantile       Student's t quantile, from the regularized incomplete beta function
 *   chiSquareQuantile  χ² quantile, from the regularized incomplete gamma function
 *   roundTo / step  rounding to about three significant figures, or the unit's step
 */
import { Decimal } from '../core/decimal';

export const Z_975 = 1.959963984540054;

export function mean(values: readonly number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return values.length === 0 ? NaN : total / values.length;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? (sorted[middle] as number) : ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
}

/** Sample standard deviation (n − 1). */
export function sampleSd(values: readonly number[]): number {
  if (values.length < 2) return NaN;
  const m = mean(values);
  let squares = 0;
  for (const value of values) squares += (value - m) ** 2;
  return Math.sqrt(squares / (values.length - 1));
}

export interface LineFit {
  n: number;
  /** Intercept at t = 0. */
  intercept: number;
  /** Change per step of t. */
  slope: number;
  /** Σ(t − t̄)². */
  sxx: number;
  tMean: number;
  r2: number;
  /** √(SSE / (n − 2)). */
  residualSd: number;
  fitted: number[];
}

/** Ordinary least squares of y on t = 0, 1, …, n − 1. Needs at least three points. */
export function ols(values: readonly number[]): LineFit {
  const n = values.length;
  const tMean = (n - 1) / 2;
  const yMean = mean(values);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  values.forEach((y, t) => {
    sxx += (t - tMean) ** 2;
    sxy += (t - tMean) * (y - yMean);
    syy += (y - yMean) ** 2;
  });
  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = yMean - slope * tMean;
  const fitted = values.map((_, t) => intercept + slope * t);
  let sse = 0;
  values.forEach((y, t) => {
    sse += (y - (fitted[t] as number)) ** 2;
  });
  // A series that does not vary at all is fitted perfectly by a flat line.
  const r2 = syy === 0 ? 1 : Math.max(0, Math.min(1, 1 - sse / syy));
  const residualSd = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
  return { n, intercept, slope, sxx, tMean, r2, residualSd, fitted };
}

// ───────── Special functions ─────────

/** ln Γ(x), Lanczos approximation (g = 7, n = 9), accurate to about 15 digits for x > 0. */
export function logGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  const z = x - 1;
  let sum = c[0] as number;
  for (let i = 1; i < 9; i += 1) sum += (c[i] as number) / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(sum);
}

/** Continued fraction for the incomplete beta function (modified Lentz). */
function betaFraction(a: number, b: number, x: number): number {
  const tiny = 1e-300;
  let c = 1;
  let d = 1 - ((a + b) * x) / (a + 1);
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return h;
}

/** The regularized incomplete beta function I_x(a, b). */
export function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (front * betaFraction(a, b, x)) / a : 1 - (front * betaFraction(b, a, 1 - x)) / b;
}

/** P(T ≤ t) for Student's t with `df` degrees of freedom. */
export function tCdf(t: number, df: number): number {
  const tail = 0.5 * incompleteBeta(df / (df + t * t), df / 2, 0.5);
  return t >= 0 ? 1 - tail : tail;
}

/** Bisection on an increasing function. */
function invert(cdf: (x: number) => number, p: number, low: number, high: number): number {
  let lo = low;
  let hi = high;
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-12 * Math.max(1, Math.abs(mid))) break;
  }
  return (lo + hi) / 2;
}

/** The p-quantile of Student's t (p > 0.5), e.g. tQuantile(0.975, 10) ≈ 2.228. */
export function tQuantile(p: number, df: number): number {
  if (df <= 0) return NaN;
  return invert((t) => tCdf(t, df), p, 0, 1e4);
}

/** The regularized lower incomplete gamma function P(a, x). */
export function incompleteGamma(a: number, x: number): number {
  if (x <= 0) return 0;
  const lead = -x + a * Math.log(x) - logGamma(a);
  if (x < a + 1) {
    let term = 1 / a;
    let sum = term;
    for (let n = 1; n < 1000; n += 1) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(lead);
  }
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return 1 - Math.exp(lead) * h;
}

/** The p-quantile of χ² with `df` degrees of freedom, e.g. chiSquareQuantile(0.975, 10) ≈ 20.48. */
export function chiSquareQuantile(p: number, df: number): number {
  return invert((x) => incompleteGamma(df / 2, x / 2), p, 0, Math.max(1000, df * 20));
}

// ───────── Rounding ─────────

/**
 * The step a figure is stated at: about three significant figures of the largest of
 * `values`, and never finer than `floor` (1 for a count of whole things).
 */
export function stepFor(values: readonly number[], floor = 0): number {
  const largest = Math.max(...values.map((value) => (Number.isFinite(value) ? Math.abs(value) : 0)));
  if (largest === 0) return floor > 0 ? floor : 0.01;
  const step = 10 ** (Math.floor(Math.log10(largest)) - 2);
  return Math.max(step, floor);
}

/** `value` rounded to a multiple of `step`, as a canonical decimal string. */
export function roundTo(value: number, step: number): string {
  if (!Number.isFinite(value)) return '0';
  const places = step >= 1 ? 0 : Math.min(12, Math.ceil(-Math.log10(step) - 1e-9));
  const multiple = Math.round(value / step) * step;
  const fixed = multiple.toFixed(places);
  const parsed = Decimal.parse(Number(fixed));
  const text = parsed ? parsed.normalize().toString() : '0';
  return text === '-0' ? '0' : text;
}

/** A coefficient (r, R²) at two decimals. */
export function roundRatio(value: number, places = 2): string {
  return roundTo(value, 10 ** -places);
}

export const toNumber = (value: Decimal): number => value.toNumber();
