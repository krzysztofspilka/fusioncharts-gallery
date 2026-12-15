import { MAP_ENTITIES } from "@/lib/map-entities";

export function rng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

interface Jitter {
  int: (n: number) => number;
  dec: (n: number, digits?: number) => number;
  shift: (range: number) => number;
  random: () => number;
}

function jitter(seed: number): Jitter {
  if (!seed) {
    return { int: (n) => n, dec: (n) => n, shift: () => 0, random: () => 0.5 };
  }
  const rand = rng(seed);
  const factor = () => 0.6 + rand() * 0.8;
  return {
    int: (n) => (n < 0 ? Math.min(-1, Math.round(n * factor())) : Math.max(1, Math.round(n * factor()))),
    dec: (n, digits = 1) => Math.round(n * factor() * 10 ** digits) / 10 ** digits,
    shift: (range) => Math.round((rand() - 0.5) * 2 * range),
    random: rand,
  };
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

const LONG_MONTHS = Array.from({ length: 24 }, (_, i) => `${MONTHS[i % 12]} ${i < 12 ? "25" : "26"}`);

const LONG_ONLINE = [120, 132, 128, 145, 150, 162, 158, 171, 169, 184, 190, 205, 198, 214, 222, 235, 230, 248, 256, 270, 268, 284, 292, 305];
const LONG_STORES = [90, 96, 101, 99, 110, 118, 115, 124, 130, 128, 139, 146, 150, 158, 162, 159, 170, 178, 184, 181, 192, 200, 205, 213];
const LONG_CONVERSION = [2.1, 2.3, 2.2, 2.6, 2.7, 2.9, 2.8, 3.0, 3.1, 3.0, 3.3, 3.5, 3.4, 3.6, 3.7, 3.9, 3.8, 4.0, 4.1, 4.3, 4.2, 4.4, 4.5, 4.7];

const KAGI_CLOSES = (() => {
  const rand = rng(7);
  let price = 148;
  return Array.from({ length: 40 }, () => {
    price = Math.round((price + (rand() - 0.46) * 11) * 100) / 100;
    return price;
  });
})();

function entityBase(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 120 + ((h >>> 0) % 880);
}

const DAY_MS = 86_400_000;
const GANTT_ORIGIN = Date.UTC(2026, 0, 1);

export function ganttDate(day: number): string {
  const d = new Date(GANTT_ORIGIN + day * DAY_MS);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getUTCFullYear()}`;
}

export function shortDate(day: number): string {
  return new Date(GANTT_ORIGIN + day * DAY_MS).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
}

function build(seed: number) {
  const j = jitter(seed);
  const series = <T extends { data: number[] }>(list: T[]) => list.map((s) => ({ ...s, data: s.data.map(j.int) }));

  return {
    single: [
      { label: "Direct", value: 4_280_000 },
      { label: "Partner", value: 3_120_000 },
      { label: "Marketplace", value: 2_460_000 },
      { label: "Reseller", value: 1_740_000 },
      { label: "OEM", value: 980_000 },
    ].map((d) => ({ ...d, value: j.int(d.value) })),

    monthly: {
      categories: MONTHS,
      data: [182, 196, 174, 224, 248, 271, 263, 289, 305, 298, 331, 352].map((v) => j.int(v * 1000)),
    },

    multi: {
      categories: QUARTERS,
      series: series([
        { name: "Americas", data: [620_000, 712_000, 804_000, 905_000] },
        { name: "EMEA", data: [430_000, 498_000, 540_000, 612_000] },
        { name: "APAC", data: [248_000, 286_000, 352_000, 430_000] },
      ]),
      target: [1_250_000, 1_420_000, 1_610_000, 1_830_000].map(j.int),
      margin: [18.4, 20.1, 21.7, 23.2].map((v) => j.dec(v)),
    },

    combo: {
      categories: MONTHS.slice(0, 6),
      revenue: [182_000, 196_000, 174_000, 224_000, 248_000, 271_000].map(j.int),
      target: [180_000, 190_000, 200_000, 210_000, 230_000, 250_000].map(j.int),
      margin: [41_000, 47_000, 38_000, 55_000, 63_000, 72_000].map(j.int),
      conversion: [2.4, 2.7, 2.5, 3.1, 3.4, 3.8].map((v) => j.dec(v)),
    },

    long: {
      categories: LONG_MONTHS,
      online: LONG_ONLINE.map((v) => j.int(v * 1000)),
      stores: LONG_STORES.map((v) => j.int(v * 1000)),
      conversion: LONG_CONVERSION.map((v) => j.dec(v)),
    },

    overlapped: {
      categories: QUARTERS,
      target: [700_000, 780_000, 860_000, 960_000].map(j.int),
      actual: [652_000, 812_000, 798_000, 1_004_000].map(j.int),
    },

    latency: {
      categories: MONTHS.slice(0, 6),
      series: series([
        { name: "API", data: [220, 205, 190, 184, 171, 162] },
        { name: "Web app", data: [340, 322, 310, 296, 280, 268] },
      ]),
    },

    logTiers: {
      categories: QUARTERS,
      series: series([
        { name: "Edge cache", data: [50_000, 62_000, 78_000, 95_000] },
        { name: "App tier", data: [5_000, 6_200, 7_400, 9_100] },
        { name: "Database", data: [500, 540, 640, 720] },
        { name: "Errors", data: [50, 42, 61, 38] },
      ]),
    },

    storage: {
      categories: QUARTERS,
      series: series([
        { name: "Hot", data: [12, 14, 17, 21] },
        { name: "Warm", data: [180, 210, 260, 310] },
        { name: "Archive", data: [2_400, 2_900, 3_500, 4_200] },
      ]),
    },

    xy: [
      { x: 12, y: 2.1 }, { x: 18, y: 2.8 }, { x: 24, y: 3.0 }, { x: 31, y: 3.9 },
      { x: 37, y: 4.2 }, { x: 44, y: 4.0 }, { x: 52, y: 5.1 }, { x: 58, y: 5.6 },
      { x: 66, y: 5.4 }, { x: 73, y: 6.3 }, { x: 81, y: 6.9 }, { x: 90, y: 7.4 },
    ].map((p) => ({ x: j.int(p.x), y: j.dec(p.y) })),

    bubble: [
      { name: "Search", x: 28, y: 3.4, z: 120 },
      { name: "Social", x: 44, y: 2.6, z: 240 },
      { name: "Email", x: 16, y: 4.8, z: 90 },
      { name: "Events", x: 62, y: 1.9, z: 60 },
      { name: "Content", x: 34, y: 4.1, z: 180 },
      { name: "Referral", x: 12, y: 5.6, z: 70 },
    ].map((b) => ({ ...b, x: j.int(b.x), y: j.dec(b.y), z: j.int(b.z) })),

    matrix: {
      rows: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      columns: ["00–06", "06–12", "12–18", "18–24"],
      values: [
        [12, 64, 88, 40], [14, 72, 92, 46], [18, 80, 96, 52], [16, 76, 90, 60], [10, 58, 70, 84],
      ].map((row) => row.map((v) => Math.min(100, j.int(v)))),
    },

    flow: {
      nodes: ["Visitors", "Sign-ups", "Activated", "Trial", "Paid", "Churned"],
      links: [
        { from: "Visitors", to: "Sign-ups", value: 5200 },
        { from: "Sign-ups", to: "Activated", value: 3400 },
        { from: "Activated", to: "Trial", value: 2100 },
        { from: "Trial", to: "Paid", value: 1280 },
        { from: "Trial", to: "Churned", value: 820 },
      ].map((l) => ({ ...l, value: j.int(l.value) })),
    },

    planMoves: {
      nodes: ["Free", "Team", "Pro", "Enterprise"],
      links: [
        { from: "Free", to: "Team", value: 320 },
        { from: "Free", to: "Pro", value: 110 },
        { from: "Team", to: "Pro", value: 210 },
        { from: "Team", to: "Free", value: 80 },
        { from: "Pro", to: "Enterprise", value: 90 },
        { from: "Pro", to: "Team", value: 60 },
        { from: "Enterprise", to: "Pro", value: 20 },
      ].map((l) => ({ ...l, value: j.int(l.value) })),
    },

    hierarchy: {
      label: "Revenue",
      children: [
        { label: "Analytics", children: [{ label: "Pro", value: 1_820_000 }, { label: "Team", value: 1_240_000 }, { label: "Free", value: 360_000 }] },
        { label: "Dashboards", children: [{ label: "Pro", value: 1_460_000 }, { label: "Team", value: 980_000 }] },
        { label: "Embed", children: [{ label: "Enterprise", value: 2_100_000 }, { label: "Team", value: 720_000 }] },
      ].map((b) => ({ label: b.label, children: b.children.map((leaf) => ({ ...leaf, value: j.int(leaf.value) })) })),
    },

    network: {
      nodes: [
        { id: "users", label: "Users", x: 8, y: 50, radius: 22 },
        { id: "cdn", label: "CDN", x: 26, y: 78, radius: 18 },
        { id: "lb", label: "Load balancer", x: 30, y: 40, radius: 20 },
        { id: "app1", label: "App 1", x: 52, y: 62, radius: 18 },
        { id: "app2", label: "App 2", x: 52, y: 24, radius: 18 },
        { id: "cache", label: "Cache", x: 74, y: 82, radius: 16 },
        { id: "db", label: "Database", x: 78, y: 46, radius: 22 },
        { id: "queue", label: "Queue", x: 72, y: 12, radius: 16 },
        { id: "worker", label: "Worker", x: 92, y: 22, radius: 16 },
      ].map((n) => ({ ...n, x: Math.min(95, Math.max(5, n.x + j.shift(4))), y: Math.min(92, Math.max(8, n.y + j.shift(4))) })),
      links: [
        ["users", "cdn"], ["users", "lb"], ["lb", "app1"], ["lb", "app2"], ["app1", "cache"],
        ["app1", "db"], ["app2", "db"], ["app2", "queue"], ["queue", "worker"], ["worker", "db"],
      ] as [string, string][],
    },

    gauge: { value: Math.min(100, j.int(74)), min: 0, max: 100, label: "SLA attainment" },

    storageLevel: { value: Math.min(95, j.int(68)), min: 0, max: 100, label: "Storage used" },

    radial: [
      { label: "Platform", value: 86 },
      { label: "Mobile", value: 72 },
      { label: "Data", value: 64 },
      { label: "Growth", value: 91 },
      { label: "Design", value: 58 },
    ].map((d) => ({ ...d, value: Math.min(100, j.int(d.value)) })),

    netProfit: [
      { label: "Jan", value: 320_000 }, { label: "Feb", value: -110_000 }, { label: "Mar", value: 180_000 },
      { label: "Apr", value: -60_000 }, { label: "May", value: 240_000 }, { label: "Jun", value: 90_000 },
    ].map((d) => ({ ...d, value: j.int(d.value) })),

    countryRevenue: [
      ["United States", 4_820_000], ["United Kingdom", 3_110_000], ["Germany", 2_740_000],
      ["Netherlands", 1_980_000], ["Australia", 1_760_000], ["Singapore", 1_540_000],
      ["United Arab Emirates", 1_320_000], ["South Korea", 1_180_000], ["Switzerland", 1_040_000],
      ["New Zealand", 920_000], ["Saudi Arabia", 860_000], ["Czech Republic", 740_000],
    ].map(([label, value]) => ({ label: label as string, value: j.int(value as number) })),

    population: {
      bands: ["0–9", "10–19", "20–29", "30–39", "40–49", "50–59", "60–69", "70+"],
      male: [2_100_000, 1_980_000, 2_050_000, 1_870_000, 1_620_000, 1_340_000, 980_000, 720_000].map(j.int),
      female: [2_010_000, 1_890_000, 1_990_000, 1_810_000, 1_580_000, 1_410_000, 1_120_000, 940_000].map(j.int),
    },

    errorBars: [
      { label: "Control (A)", value: 3.2, err: 0.45 },
      { label: "Variant B", value: 3.8, err: 0.52 },
      { label: "Variant C", value: 4.1, err: 0.61 },
      { label: "Variant D", value: 3.55, err: 0.4 },
    ].map((d) => ({ ...d, value: j.dec(d.value, 2), err: j.dec(d.err, 2) })),

    errorTrend: {
      categories: MONTHS.slice(0, 6),
      series: [
        { name: "API", data: [210, 198, 185, 192, 176, 168], err: [18, 15, 20, 14, 12, 11] },
        { name: "Web app", data: [320, 305, 298, 284, 276, 262], err: [26, 22, 25, 20, 19, 17] },
      ].map((s) => ({ ...s, data: s.data.map(j.int), err: s.err.map(j.int) })),
    },

    errorPoints: [
      { name: "Line A", points: [[18, 62, 2, 4], [24, 70, 2, 5], [30, 77, 3, 4], [36, 81, 3, 6]] },
      { name: "Line B", points: [[20, 55, 2, 5], [26, 61, 3, 4], [32, 66, 2, 6], [38, 72, 3, 5]] },
    ].map((s) => ({ ...s, points: s.points.map(([x, y, h, v]) => [j.int(x), j.int(y), h, v]) })),

    multiAxis: {
      categories: MONTHS.slice(0, 6),
      revenue: [182, 196, 174, 224, 248, 271].map(j.int),
      orders: [1_240, 1_310, 1_190, 1_460, 1_580, 1_720].map(j.int),
      conversion: [2.4, 2.7, 2.5, 3.1, 3.4, 3.8].map((v) => j.dec(v)),
    },

    uptime: { categories: QUARTERS, data: [99.2, 99.6, 98.8, 99.7].map((v) => Math.min(100, Math.round((v + j.shift(6) / 10) * 10) / 10)) },

    sparkLine: [182, 196, 174, 224, 248, 271, 263, 289, 305, 298, 331, 352].map(j.int),
    sparkColumn: [12, 15, 11, 18, 21, 19, 24, 27, 23, 29, 33, 31].map(j.int),
    winLoss: ["W", "W", "L", "W", "D", "W", "L", "W", "W", "D", "L", "W", "W", "W"].map((o) =>
      seed ? (["W", "W", "L", "D"] as const)[Math.floor(j.random() * 4)] : o,
    ),

    ohlc: [
      { o: 142, h: 150, l: 139, c: 148 }, { o: 148, h: 152, l: 144, c: 146 },
      { o: 146, h: 149, l: 138, c: 141 }, { o: 141, h: 147, l: 140, c: 145 },
      { o: 145, h: 158, l: 145, c: 156 }, { o: 156, h: 161, l: 152, c: 153 },
      { o: 153, h: 155, l: 146, c: 150 }, { o: 150, h: 159, l: 149, c: 158 },
      { o: 158, h: 166, l: 157, c: 164 }, { o: 164, h: 168, l: 159, c: 161 },
    ].map((d) => {
      const s = j.shift(6);
      return { o: d.o + s, h: d.h + s, l: d.l + s, c: d.c + s };
    }),

    kagi: KAGI_CLOSES.map((v, i) => ({
      label: `Day ${i + 1}`,
      value: Math.round((v + (seed ? Math.sin(i / 3 + seed) * 4 : 0)) * 100) / 100,
    })),

    waterfall: [
      { label: "Revenue", value: 1_000_000 },
      { label: "COGS", value: -400_000 },
      { label: "OpEx", value: -250_000 },
      { label: "Tax", value: -90_000 },
    ].map((d) => ({ ...d, value: j.int(d.value) })),

    timeSeries: Array.from({ length: 120 }, (_, i) => {
      const date = new Date(Date.UTC(2025, 0, 1 + i * 3)).toISOString().slice(0, 10);
      const base = 2400 + i * 11;
      const wobble = Math.round(Math.sin(i / 4 + seed) * 180 + (i % 7) * 24);
      return [date, base + wobble] as [string, number];
    }),

    gantt: [
      { process: "Design", task: "Wireframes", start: 5, end: 36 },
      { process: "Build", task: "Implementation", start: 32, end: 109 },
      { process: "QA", task: "Test & fix", start: 95, end: 141 },
      { process: "Launch", task: "GA release", start: 144, end: 169 },
    ].map((t) => {
      const s = j.shift(8);
      return { ...t, start: Math.max(0, t.start + s), end: Math.min(180, t.end + s + j.shift(6)) };
    }),

    realtime: {
      points: 12,
      sessions: [312, 298, 335, 341, 322, 356, 349, 371, 362, 380, 368, 391].map(j.int),
      errors: [12, 9, 14, 11, 8, 13, 10, 7, 9, 12, 8, 6].map(j.int),
      latency: [182, 176, 190, 171, 168, 175, 162, 158, 166, 154, 160, 149].map(j.int),
    },

    mapValue: (id: string) => j.int(entityBase(id)),
  };
}

export type Datasets = ReturnType<typeof build>;

const cache = new Map<number, Datasets>();

export function datasets(seed = 0): Datasets {
  let d = cache.get(seed);
  if (!d) {
    d = build(seed);
    cache.set(seed, d);
  }
  return d;
}

export function mapEntities(alias: string): [string, string][] {
  return MAP_ENTITIES[alias] ?? [];
}
