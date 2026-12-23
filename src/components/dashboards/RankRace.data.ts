import { CAMPAIGNS, COVERAGE, MONTH_DAYS } from "@/components/dashboards/RankRace.real";

export { COVERAGE };

/** Months from December 2022, the first frame, to December 2024, the last. */
export const SPAN = MONTH_DAYS.length - 1;
export const TOP = 8;
export const CAMPAIGN_COUNT = CAMPAIGNS.length;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 2022" for frame 0, "Dec 2024" for the last. */
export function monthLabel(k: number): string {
  const m = 11 + k;
  return `${MONTHS[m % 12]} ${2022 + Math.floor(m / 12)}`;
}

/** The month a point of the replay falls in: just after the end of December it is already January. */
export const labelAt = (t: number) => monthLabel(Math.min(SPAN, Math.max(0, Math.ceil(t - 1e-6))));

/** The replay position of a day counted from 31 December 2022. */
function tOfDay(day: number): number {
  for (let k = 1; k <= SPAN; k += 1) {
    if (day <= MONTH_DAYS[k]) return k - 1 + (day - MONTH_DAYS[k - 1]) / (MONTH_DAYS[k] - MONTH_DAYS[k - 1]);
  }
  return SPAN;
}

const dayOf = (t: number) => {
  const k = Math.min(SPAN - 1, Math.floor(t));
  return MONTH_DAYS[k] + (MONTH_DAYS[k + 1] - MONTH_DAYS[k]) * (t - k);
};

/*
 * One colour per campaign, spread so the campaigns that share the screen look different. None is the blue or red a
 * party uses, so no campaign borrows a party's colour.
 */
const COLORS: Record<string, string> = {
  Binkley: "#94a3b8",
  Burgum: "#a3e635",
  Christie: "#facc15",
  DeSantis: "#ff6b9d",
  Haley: "#d946ef",
  Harris: "#3dd68c",
  Kennedy: "#28d9c5",
  Pence: "#22d3ee",
  Phillips: "#fdba74",
  Ramaswamy: "#6d4bff",
  Scott: "#c08457",
  Stein: "#a16207",
  Trump: "#f5a623",
  Williamson: "#c084fc",
};

export interface Entry {
  id: string;
  name: string;
  party: string;
  color: string;
  /** Net receipts so far, in millions of dollars. */
  value: number;
  share: number;
  /** Taken in over the past month, in millions. */
  month: number | null;
}

export interface Snapshot {
  t: number;
  label: string;
  total: number;
  month: number | null;
  entries: Entry[];
}

const clamp = (t: number) => Math.min(SPAN, Math.max(0, t));

function at(series: number[], t: number): number {
  const c = clamp(t);
  const k0 = Math.floor(c);
  const k1 = Math.min(SPAN, k0 + 1);
  return (series[k0] + (series[k1] - series[k0]) * (c - k0)) / 1000;
}

const nameAt = (c: (typeof CAMPAIGNS)[number], t: number) => (c.before && dayOf(clamp(t)) < c.before.until ? c.before.name : c.name);

export function snapshot(t: number): Snapshot {
  const values = CAMPAIGNS.map((c) => at(c.thousands, t));
  const total = values.reduce((a, v) => a + v, 0);
  const before = t >= 1 ? CAMPAIGNS.reduce((a, c) => a + at(c.thousands, t - 1), 0) : null;
  const entries = CAMPAIGNS.map((c, i) => ({
    id: c.id,
    name: nameAt(c, t),
    party: c.party,
    color: COLORS[c.name],
    value: values[i],
    share: total > 0 ? (values[i] / total) * 100 : 0,
    month: t >= 1 ? values[i] - at(c.thousands, t - 1) : null,
  })).sort((a, b) => b.value - a.value);
  return { t, label: labelAt(t), total, month: before === null ? null : total - before, entries };
}

/** Each campaign's share of all receipts at every month end, for the history chart. */
export const SHARE_HISTORY = CAMPAIGNS.map((c) => ({
  name: c.before ? `${c.before.name}, then ${c.name}` : c.name,
  id: c.id,
  color: COLORS[c.name],
  share: c.thousands.map((v, k) => {
    const sum = CAMPAIGNS.reduce((a, d) => a + d.thousands[k], 0);
    return sum > 0 ? (v / sum) * 100 : 0;
  }),
}));

/*
 * Dates on the 2024 calendar, from the FEC's list of 2024 primary dates and its general election results. The
 * committee's change of name is on its FEC statement of organisation, amended on 21 July 2024.
 */
export const EVENTS = [
  { t: tOfDay(379), label: "Iowa Republican caucuses", short: "Iowa caucuses" },
  { t: tOfDay(429), label: "Super Tuesday", short: "Super Tuesday" },
  { t: tOfDay(568), label: "Biden withdraws, Harris takes over", short: "Biden withdraws" },
  { t: tOfDay(675), label: "Election Day", short: "Election Day" },
];

export interface LeadChange {
  t: number;
  name: string;
  color: string;
}

/** Each time a different campaign took the lead, found on a fine grid. */
export const LEAD_CHANGES: LeadChange[] = (() => {
  const out: LeadChange[] = [];
  let id = "";
  for (let t = 0; t <= SPAN + 1e-9; t += 0.02) {
    const top = snapshot(t).entries[0];
    if (top.value > 0 && top.id !== id) {
      id = top.id;
      out.push({ t, name: top.name, color: top.color });
    }
  }
  return out;
})();
