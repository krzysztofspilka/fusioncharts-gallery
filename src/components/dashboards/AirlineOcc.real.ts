/**
 * Helpers over the real day in AirlineOcc.data.ts: BTS flights at the eight hubs on 22 June 2025, in 10-minute
 * buckets of Eastern time. Dashboard minutes map straight onto that day: minute 0 is midnight on 22 June.
 */
import { REAL_BUCKETS, REAL_DAY, REAL_FROM, REAL_HUBS, REAL_SOURCES, type RealMetric } from "@/components/dashboards/AirlineOcc.data";

export { REAL_DAY, REAL_SOURCES, type RealMetric };

/** The first minute after the real day, 04:00 on 23 June. */
export const REAL_END = REAL_FROM + REAL_BUCKETS * 10;

const total = (a: number[]) => a.reduce((x, y) => x + y, 0);
const series = (code: string, metric: RealMetric): number[] | undefined => REAL_HUBS[code]?.[metric];

/** Each hub's share of the day's scheduled departures. */
export function departureShare(code: string): number {
  const all = Object.values(REAL_HUBS).reduce((a, h) => a + total(h.depSched), 0);
  return total(series(code, "depSched") ?? []) / all;
}

/** The part of a bucket that falls in minute `m`, so a bucket's count is spread over its ten minutes. */
export function realAt(code: string, metric: RealMetric, m: number): number {
  const v = series(code, metric);
  if (!v || m < REAL_FROM || m >= REAL_END) return 0;
  const b = Math.floor((m - REAL_FROM) / 10);
  const j = (m - REAL_FROM) % 10;
  return Math.floor(((j + 1) * v[b]) / 10) - Math.floor((j * v[b]) / 10);
}

/** One metric over the minutes [from, to), at one hub or added over every hub. */
export function realSum(code: string | null, metric: RealMetric, from: number, to: number): number {
  const codes = code === null ? Object.keys(REAL_HUBS) : [code];
  const lo = Math.max(REAL_FROM, from);
  const hi = Math.min(REAL_END, to);
  let sum = 0;
  if (hi <= lo) return 0;
  for (const c of codes) {
    const v = series(c, metric);
    if (!v) continue;
    for (let b = Math.floor((lo - REAL_FROM) / 10); b <= Math.floor((hi - 1 - REAL_FROM) / 10); b++) {
      const start = REAL_FROM + b * 10;
      const part = (Math.min(hi, start + 10) - Math.max(lo, start)) / 10;
      sum += v[b] * part;
    }
  }
  return sum;
}

/** Share of a hub's departures that left 15 or more minutes late, in the hour around minute `m`. */
export function lateShare(code: string, m: number): number {
  const deps = realSum(code, "dep", m - 30, m + 30);
  if (deps < 4) return 0.2;
  return 1 - realSum(code, "d15", m - 30, m + 30) / deps;
}
