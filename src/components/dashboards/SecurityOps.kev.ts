/**
 * The replay of CISA's Known Exploited Vulnerabilities catalog, one day per tick. The rows and their sources are in
 * SecurityOps.real.ts, which scripts/security-ops-data.mjs writes.
 */
import { KEV, KEV_FIRST_DAY, KEV_GROUPS, KEV_LAST, KEV_PRODUCTS } from "@/components/dashboards/SecurityOps.real";

export { KEV_GROUPS, KEV_LAST };

/** The replay opens on 1 July 2025, with the first half of 2025 already on the chart. */
export const KEV_START = 181;
/** Weeks on the additions chart. */
const KEV_WEEKS = 26;

export interface KevRow {
  id: string;
  added: number;
  due: number;
  product: string;
  /** CVSS base score, 0 when none was published. */
  score: number;
  /** 0 critical, 1 high, 2 medium, 3 low, matching SEVERITIES. */
  band: number;
  group: number;
  ransomware: boolean;
}

/** CVSS v3 and v4 rating bands: critical from 9.0, high from 7.0, medium from 4.0. */
const bandOf = (score: number) => (score >= 9 ? 0 : score >= 7 ? 1 : score >= 4 ? 2 : 3);

const KEV_ROWS: KevRow[] = KEV.map(([id, added, due, product, score, group, ransomware]) => ({
  id,
  added,
  due: added + due,
  product: KEV_PRODUCTS[product],
  score: score / 10,
  band: bandOf(score / 10),
  group,
  ransomware: ransomware === 1,
}));

const BASE = Date.UTC(Number(KEV_FIRST_DAY.slice(0, 4)), Number(KEV_FIRST_DAY.slice(5, 7)) - 1, Number(KEV_FIRST_DAY.slice(8, 10)));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A replay day as a date, such as "1 Jul 2025", or "1 Jul" without the year. */
export function kevDate(day: number, year = true): string {
  const d = new Date(BASE + day * 86_400_000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year ? ` ${d.getUTCFullYear()}` : ""}`;
}

/** The next replay day, back to the first after the last. */
export const nextKevDay = (day: number) => (day >= KEV_LAST ? 0 : day + 1);

/** How many rows were added on or before `day`. Rows are sorted by day added. */
export function kevUpTo(day: number): number {
  let lo = 0;
  let hi = KEV_ROWS.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (KEV_ROWS[mid].added <= day) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Rows added after `from` and on or before `to`. */
export const kevAdded = (from: number, to: number) => kevUpTo(to) - kevUpTo(from);

/** Weeks start on a Monday. Week 0 starts on 30 December 2024, two days before day 0. */
const WEEK0 = -2;
const weekOf = (day: number) => Math.floor((day - WEEK0) / 7);
/** The week a replay day falls in. */
export const kevWeekOf = weekOf;

export interface KevWeek {
  label: string;
  /** Additions by band so far, or null for a week still to come. */
  counts: number[] | null;
}

/** A window of weeks ending with the week of `day`, or the first weeks while the replay is young. */
export function kevWeeks(day: number, n = KEV_WEEKS): KevWeek[] {
  const now = weekOf(day);
  const first = Math.max(0, now - n + 1);
  const weeks: KevWeek[] = Array.from({ length: n }, (_, i) => ({ label: kevDate(WEEK0 + (first + i) * 7, false), counts: first + i <= now ? [0, 0, 0, 0] : null }));
  for (let i = kevUpTo(WEEK0 + first * 7 - 1); i < kevUpTo(day); i++) {
    const row = KEV_ROWS[i];
    weeks[weekOf(row.added) - first].counts![row.band]++;
  }
  return weeks;
}

/** The latest `n` additions on or before `day`, newest first. */
export function kevLatest(day: number, n: number): KevRow[] {
  const end = kevUpTo(day);
  return KEV_ROWS.slice(Math.max(0, end - n), end).reverse();
}

/** Additions whose due date falls within `days` from `day`, today included. */
export function kevDueSoon(day: number, days: number): number {
  let n = 0;
  for (let i = kevUpTo(day - 30); i < kevUpTo(day); i++) {
    const due = KEV_ROWS[i].due;
    if (due >= day && due <= day + days) n++;
  }
  return n;
}

/** Additions in the last `span` days by CWE group. */
export function kevGroups(day: number, span: number): number[] {
  const counts = KEV_GROUPS.map(() => 0);
  for (let i = kevUpTo(day - span); i < kevUpTo(day); i++) counts[KEV_ROWS[i].group]++;
  return counts;
}

/** Additions in the last `span` days that CISA marks as used in ransomware campaigns. */
export function kevRansomware(day: number, span: number): number {
  let n = 0;
  for (let i = kevUpTo(day - span); i < kevUpTo(day); i++) if (KEV_ROWS[i].ransomware) n++;
  return n;
}

/** The median CVSS score of the additions in the last `span` days, or null when there are none. */
export function kevMedian(day: number, span: number): number | null {
  const scores = KEV_ROWS.slice(kevUpTo(day - span), kevUpTo(day))
    .map((r) => r.score)
    .filter((s) => s > 0)
    .sort((a, b) => a - b);
  if (!scores.length) return null;
  const mid = scores.length >> 1;
  return scores.length % 2 ? scores[mid] : (scores[mid - 1] + scores[mid]) / 2;
}
