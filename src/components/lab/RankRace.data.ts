export const FIRST_YEAR = 2007;
export const LAST_YEAR = 2026;
export const SPAN = LAST_YEAR - FIRST_YEAR;
export const TOP = 8;
export const OTHER = "Other";

export interface Brand {
  name: string;
  color: string;
  units: number[];
}

export const BRANDS: Brand[] = [
  { name: "Orrin", color: "#ff7a59", units: [52, 66, 74, 80, 70, 44, 22, 10, 5, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { name: "Halcyon", color: "#5b8def", units: [22, 30, 34, 48, 62, 70, 58, 44, 32, 22, 14, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { name: "Lumio", color: "#f5a623", units: [4, 14, 28, 95, 150, 190, 215, 230, 232, 228, 222, 218, 210, 205, 212, 208, 204, 210, 214, 216] },
  { name: "Kestrel", color: "#6d4bff", units: [0, 0, 2, 18, 80, 170, 280, 330, 350, 340, 330, 310, 300, 265, 275, 258, 245, 240, 236, 232] },
  { name: "Vantra", color: "#28d9c5", units: [0, 0, 0, 2, 10, 30, 60, 100, 128, 150, 160, 170, 176, 170, 180, 168, 160, 166, 168, 170] },
  { name: "Brisa", color: "#ff6b9d", units: [6, 9, 12, 20, 34, 50, 66, 78, 74, 60, 48, 38, 30, 24, 22, 18, 16, 15, 14, 13] },
  { name: "Tandem", color: "#3dd68c", units: [0, 0, 0, 4, 14, 26, 40, 52, 58, 62, 60, 96, 92, 86, 84, 78, 74, 72, 70, 68] },
  { name: "Nimbus", color: "#0ea5e9", units: [0, 0, 0, 0, 0, 0, 12, 40, 76, 104, 120, 132, 138, 130, 140, 134, 136, 142, 146, 150] },
  { name: "Corvid", color: "#e5484d", units: [0, 0, 0, 0, 6, 22, 44, 70, 92, 110, 104, 88, 72, 58, 50, 44, 40, 38, 36, 34] },
  { name: "Aster", color: "#d946ef", units: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 16, 44, 96, 160, 226, 262] },
];

export const OTHER_COLOR = "#8790a3";

const TOTAL = [122, 150, 175, 300, 480, 690, 1000, 1280, 1430, 1470, 1465, 1400, 1370, 1290, 1350, 1200, 1160, 1220, 1240, 1255];

export const EVENTS = [
  { year: 2008, label: "Touchscreen era" },
  { year: 2011, label: "Platform shift" },
  { year: 2018, label: "Consolidation" },
  { year: 2021, label: "New challenger" },
];

export interface Entry {
  name: string;
  color: string;
  units: number;
  share: number;
  growth: number | null;
}

export interface Snapshot {
  t: number;
  year: number;
  total: number;
  growth: number | null;
  brands: Entry[];
  other: Entry;
}

const clamp = (t: number) => Math.min(SPAN, Math.max(0, t));
export const yearAt = (t: number) => FIRST_YEAR + Math.floor(clamp(t) + 1e-6);

function at(series: number[], t: number): number {
  const c = clamp(t);
  const y0 = Math.floor(c);
  const y1 = Math.min(SPAN, y0 + 1);
  return series[y0] + (series[y1] - series[y0]) * (c - y0);
}

const OTHER_UNITS = TOTAL.map((total, i) => total - BRANDS.reduce((a, b) => a + b.units[i], 0));

export function snapshot(t: number): Snapshot {
  const total = at(TOTAL, t);
  const prevTotal = t >= 1 ? at(TOTAL, t - 1) : null;
  const entry = (name: string, color: string, series: number[]): Entry => {
    const units = at(series, t);
    const prev = t >= 1 ? at(series, t - 1) : null;
    return { name, color, units, share: (units / total) * 100, growth: prev && prev > 0.5 && units > 0.5 ? (units / prev - 1) * 100 : null };
  };
  return {
    t,
    year: yearAt(t),
    total,
    growth: prevTotal ? (total / prevTotal - 1) * 100 : null,
    brands: BRANDS.map((b) => entry(b.name, b.color, b.units)).sort((a, b) => b.units - a.units),
    other: entry(OTHER, OTHER_COLOR, OTHER_UNITS),
  };
}

export const SHARE_HISTORY = BRANDS.map((b) => ({
  name: b.name,
  color: b.color,
  share: b.units.map((u, i) => (u / TOTAL[i]) * 100),
}));

export interface LeadChange {
  year: number;
  name: string;
  color: string;
}

export const LEAD_CHANGES: LeadChange[] = (() => {
  const out: LeadChange[] = [];
  for (let k = 0; k <= SPAN; k += 1) {
    const top = snapshot(k).brands[0];
    if (!out.length || out[out.length - 1].name !== top.name) out.push({ year: FIRST_YEAR + k, name: top.name, color: top.color });
  }
  return out;
})();
