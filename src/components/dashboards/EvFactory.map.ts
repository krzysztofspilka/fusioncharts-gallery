import { DASH_CHART_TEXT, toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { BOLT_GUN, carAt, inLink, LAST, LINKS, N_ST, PACK_FIRST, PACK_TEST, SHOPS, STATIONS, type Now, type Run } from "@/components/dashboards/EvFactory.sim";
import { carId, inRepair, minutesText, STATE_WORD } from "@/components/dashboards/EvFactory.view";

/**
 * The line map: a drag-node chart drawn in pixels, with every station, buffer and car of the plant. Stations are boxes
 * in their shop's color, cars are blocks in their paint color. The layout follows the measured width of the panel.
 */

type Pair = Record<ChartMode, string>;

export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
export const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
export const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const TRACK: Pair = { dark: "#1b1e27", light: "#f1f3f8" };
const RULE: Pair = { dark: "#353b4a", light: "#cfd5e2" };

export const SHOP_COLORS: Record<ChartMode, string[]> = {
  dark: ["#5b8def", "#e879c9", "#28d9c5", "#9b85ff", "#a3cf4e"],
  light: ["#3b6fd9", "#c0399f", "#0e9f90", "#6d4bff", "#6b9420"],
};
/** The words of a shop's color, dark enough to read as text on white. */
const SHOP_TEXT: Record<ChartMode, string[]> = {
  dark: ["#8fb0f5", "#f0a3da", "#5fe3d4", "#b9a8ff", "#b9dd74"],
  light: ["#2f5cb8", "#a82a89", "#0b766b", "#5b3be0", "#4c6c12"],
};

export const STOPPED = (mode: ChartMode) => toneHex("bad", mode);
export const BLOCKED = (mode: ChartMode) => toneHex("warn", mode);
export const STARVED: Pair = { dark: "#7f8aa3", light: "#7b869e" };

const CAR_COLOR_NAMES = ["Pearl", "Sky", "Forest", "Sand", "Plum", "Ocean"];
const CAR_PAINT: Record<ChartMode, string[]> = {
  dark: ["#f1f3f8", "#6fb6ff", "#4fbf83", "#e3c48a", "#c08bff", "#3f76d9"],
  light: ["#aab4c8", "#4aa3f5", "#2f9e66", "#cda052", "#9a5be0", "#2456b8"],
};
const BARE: Pair = { dark: "#646d82", light: "#8d96aa" };

/** `a` with a share `k` of `b` mixed in, both as #rrggbb. */
export function mix(a: string, b: string, k: number): string {
  const at = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) * (1 - k) + at(b, i) * k).toString(16).padStart(2, "0")).join("")}`;
}

/* Layout --------------------------------------------------------------------------------------- */

const CAR_W = 9;
const CAR_H = 7;
const PITCH_X = 12;
const PITCH_Y = 11;
const BOX_H = 46;

interface StationBox {
  m: number;
  x: number;
  y: number;
  w: number;
}
interface StoreBox {
  l: number;
  x: number;
  y: number;
  w: number;
  cols: number;
  rows: number;
}
interface Mark {
  text: string;
  x: number;
  y: number;
  shop: number | null;
}
interface EndBox {
  x: number;
  y: number;
  w: number;
}

export interface Layout {
  w: number;
  h: number;
  stations: StationBox[];
  stores: StoreBox[];
  shops: Mark[];
  /** Polylines that show the way cars go, as lists of points. */
  paths: [number, number][][];
  done: EndBox;
  repair: EndBox;
  short: boolean;
}

type Item = { m: number } | { l: number; rows: number } | { end: "done" | "repair"; w: number } | { shop: number };

const store = (l: number, rows: number): Item => ({ l, rows });
const at = (...ms: number[]): Item[] => ms.map((m) => ({ m }));

/** Rows of the map for a wide, a medium and a phone-sized panel. */
function rowsFor(w: number): Item[][] {
  if (w >= 800)
    return [
      [{ shop: 0 }, ...at(0, 1, 2), store(2, 4), { shop: 1 }, ...at(3, 4), store(4, 4), ...at(5), store(5, 4)],
      [{ shop: 3 }, ...at(10, 11), store(11, 3), ...at(12), store(12, 3), ...at(13, 14), store(14, 3), { shop: 4 }, ...at(15, 16, 17)],
      [{ shop: 2 }, ...at(6, 7, 8, 9), store(9, 4), { end: "repair", w: 128 }, { end: "done", w: 150 }],
    ];
  if (w >= 520)
    return [
      [{ shop: 0 }, ...at(0, 1, 2), store(2, 4)],
      [{ shop: 1 }, ...at(3, 4), store(4, 4), ...at(5), store(5, 4)],
      [{ shop: 2 }, ...at(6, 7, 8, 9), store(9, 4)],
      [{ shop: 3 }, ...at(10, 11), store(11, 3), ...at(12), store(12, 3), ...at(13, 14)],
      [store(14, 3), { shop: 4 }, ...at(15, 16, 17), { end: "repair", w: 88 }, { end: "done", w: 104 }],
    ];
  return [
    [{ shop: 0 }, ...at(0, 1, 2), store(2, 5)],
    [{ shop: 1 }, ...at(3, 4), store(4, 4), ...at(5)],
    [store(5, 2)],
    [{ shop: 2 }, ...at(6, 7, 8, 9), store(9, 5)],
    [{ shop: 3 }, ...at(10, 11), store(11, 4), ...at(12), store(12, 4)],
    [...at(13, 14), store(14, 4), { end: "repair", w: 100 }],
    [{ shop: 4 }, ...at(15, 16, 17), { end: "done", w: 106 }],
  ];
}

export const mapHeight = (w: number) => (w >= 800 ? 340 : w >= 520 ? 480 : 620);

export function layoutFor(w: number): Layout {
  const h = mapHeight(w) - 34;
  const rows = rowsFor(w);
  const wide = w >= 800;
  const phone = w < 520;
  const out: Layout = { w, h, stations: [], stores: [], shops: [], paths: [], done: { x: 0, y: 0, w: 0 }, repair: { x: 0, y: 0, w: 0 }, short: phone };
  const pad = 6;
  const gap = w >= 940 ? 13 : wide ? 10 : phone ? 7 : 12;
  const rowH = h / rows.length;
  const storeCols = (l: number, r: number) => Math.ceil(LINKS[l].cap / r);
  const storeW = (cols: number) => cols * PITCH_X + 8;
  // Every station is as wide as the fullest row allows, so columns look even from row to row.
  let stationW = wide ? 82 : phone ? 58 : 88;
  for (const row of rows) {
    const things = row.filter((i) => !("shop" in i));
    const fixed = things.reduce((a, i) => a + ("l" in i ? storeW(storeCols(i.l, i.rows)) : "end" in i ? i.w : 0), 0) + (things.length - 1) * gap;
    const count = things.filter((i) => "m" in i).length;
    if (count) stationW = Math.min(stationW, Math.floor((w - 2 * pad - fixed) / count));
  }
  rows.forEach((row, r) => {
    // Pixels count up from the bottom of a drag-node chart.
    const y = h - r * rowH - rowH / 2 + (wide ? 6 : 0);
    let x = pad;
    const line: [number, number][] = [];
    let shop: number | null = null;
    // What a wide row has left over goes between its shops, except on the last row, which ends at the right.
    const things = row.filter((i) => !("shop" in i));
    const used = things.reduce((a, i) => a + ("l" in i ? storeW(storeCols(i.l, i.rows)) : "end" in i ? i.w : stationW), 0) + (things.length - 1) * gap;
    const free = Math.max(0, w - 2 * pad - used);
    const spread = wide && r < 2 ? free / (things.length - 1) : 0;
    row.forEach((item) => {
      if ("shop" in item) {
        shop = item.shop;
        return;
      }
      if ("end" in item && item.end === "repair") x += phone ? 0 : free;
      if (shop !== null) {
        out.shops.push({ text: SHOPS[shop], x, y: y + BOX_H / 2 + 12, shop });
        shop = null;
      }
      if ("m" in item) {
        out.stations.push({ m: item.m, x: x + stationW / 2, y, w: stationW });
        line.push([x, y], [x + stationW, y]);
        x += stationW;
      } else if ("l" in item) {
        const cols = storeCols(item.l, item.rows);
        const sw = storeW(cols);
        out.stores.push({ l: item.l, x: x + sw / 2, y, w: sw, cols, rows: item.rows });
        line.push([x, y], [x + sw, y]);
        x += sw;
      } else {
        out[item.end] = { x: x + item.w / 2, y, w: item.w };
        x += item.w;
      }
      x += gap + spread;
    });
    if (line.length > 1) out.paths.push(line);
  });

  const box = (m: number) => out.stations.find((s) => s.m === m)!;
  const packs = out.stores.find((s) => s.l === 9)!;
  const marriage = box(BOLT_GUN);
  if (wide) {
    // Painted bodies go back to the start of final assembly, packs go up to the marriage, finished cars go down.
    const painted = out.stores.find((s) => s.l === 5)!;
    const first = box(10);
    const mid = first.y + rowH / 2;
    out.paths.push([
      [painted.x, painted.y - BOX_H / 2],
      [painted.x, mid],
      [first.x, mid],
      [first.x, first.y + BOX_H / 2],
    ]);
    const low = packs.y + rowH / 2 + 2;
    out.paths.push([
      [packs.x, packs.y + BOX_H / 2],
      [packs.x, low],
      [marriage.x, low],
      [marriage.x, marriage.y - BOX_H / 2],
    ]);
    const last = box(LAST);
    out.paths.push([
      [last.x, last.y - BOX_H / 2],
      [last.x, out.done.y + BOX_H / 2],
    ]);
  }
  return out;
}

/* Drawing -------------------------------------------------------------------------------------- */

/** The most cars and packs the map can show: full buffers, one on each station, and a row in the repair bay. */
const MAP_CARS = LINKS.reduce((a, l) => a + (l.name ? l.cap : 0), N_ST + 12);

export interface MapInput {
  run: Run;
  t: number;
  now: Now[];
  /** Cars each station has cost the shift. */
  cost: number[];
  station: number;
  car: number;
  built: number;
  planned: number;
}

const f1 = (v: number) => v.toFixed(1);

/** The car a node on the map stands for. Node ids count places from the end of the line back, or places in the repair bay. */
export function carOfNode(run: Run, t: number, id: string): number | undefined {
  const place = Number(id.slice(1));
  return id[0] === "r" ? inRepair(run, t)[place] : carAt(run, LAST, t) + place;
}

export function lineSource(input: MapInput, lay: Layout, mode: ChartMode) {
  const { run, t, now, cost, station, car } = input;
  // A drag-node chart sets borders per dataset, so nodes go into one dataset for each kind of border, drawn in this order.
  const layers = new Map<string, { color: string; thickness: string; size: number; data: object[] }>();
  const layer = (name: string, color: string, thickness: string, size: number) => layers.set(name, { color, thickness, size, data: [] });
  const boxes = lay.stores.length + 1;
  layer("way", RULE[mode], "0", 0);
  layer("store", RULE[mode], "1.2", boxes);
  layer("full", BLOCKED(mode), "1.6", boxes);
  layer("empty", STARVED[mode], "1.2", boxes);
  SHOPS.forEach((_, i) => layer(`shop${i}`, SHOP_COLORS[mode][i], "1.4", STATIONS.filter((s) => s.shop === i).length));
  layer("starved", STARVED[mode], "1.4", N_ST);
  layer("blocked", BLOCKED(mode), "1.6", N_ST);
  layer("stopped", STOPPED(mode), "2", N_ST);
  layer("good", toneHex("ok", mode), "1.6", 1);
  layer("behind", STOPPED(mode), "1.6", 1);
  layer("chosen", INK[mode], "2.6", 1);
  layer("cars", SURFACE[mode], "0", MAP_CARS);
  layer("car", INK[mode], "1.8", 1);
  const put = (name: string, node: object) => layers.get(name)?.data.push({ allowDrag: "0", alpha: "100", shape: "rect", ...node });
  const labels: object[] = [];
  const connectors: object[] = [];
  const shopColors = SHOP_COLORS[mode];
  const paint = CAR_PAINT[mode];
  const text = (words: string, x: number, y: number, color: string, more: object = {}) =>
    labels.push({ text: words, x: f1(x), y: f1(y), fontSize: "13", color, allowDrag: "0", padding: "1", ...more });
  // Labels beside a box sit on the surface color, so a line behind them doesn't cross the words.
  const plate = { bgColor: SURFACE[mode] };

  // The way the cars go, under everything else.
  lay.paths.forEach((path, p) => {
    path.forEach(([x, y], k) => {
      put("way", { id: `w${p}-${k}`, x: f1(x), y: f1(y), width: "1", height: "1", color: RULE[mode], toolText: " " });
      if (k > 0) connectors.push({ from: `w${p}-${k - 1}`, to: `w${p}-${k}`, color: RULE[mode], alpha: "100", strength: "1", arrowAtStart: "0", arrowAtEnd: "0", label: "" });
    });
  });

  const carNode = (c: number, x: number, y: number, kind: "bare" | "car" | "pack", where: string, id = `${kind === "pack" ? "p" : "c"}${c - input.built}`) => {
    const color = kind === "pack" ? shopColors[2] : kind === "bare" ? BARE[mode] : paint[run.shift.color[c]];
    const picked = c === car && kind !== "pack";
    put(picked ? "car" : "cars", {
      id,
      x: f1(x),
      y: f1(y),
      width: String(picked ? CAR_W + 2 : CAR_W),
      height: String(picked ? CAR_H + 2 : CAR_H),
      color,
      toolText: `<b>${kind === "pack" ? "Pack for car" : "Car"} ${carId(run.shift, c).toLocaleString("en-US")}</b>{br}${kind === "pack" ? "Battery pack" : kind === "bare" ? "Bare metal" : CAR_COLOR_NAMES[run.shift.color[c]]}, ${where}{br}Click for its record`,
    });
  };

  for (const s of lay.stores) {
    const link = LINKS[s.l];
    const n = inLink(run, s.l, t);
    const full = n >= link.cap;
    const low = n === 0;
    const w = s.w;
    const h = s.rows * PITCH_Y + 6;
    const kind = s.l === 2 ? "bare" : s.l === 9 ? "pack" : "car";
    put(full ? "full" : low ? "empty" : "store", {
      id: `b${s.l}`,
      x: f1(s.x),
      y: f1(s.y),
      width: String(w),
      height: String(h),
      color: full ? mix(TRACK[mode], BLOCKED(mode), 0.25) : TRACK[mode],
      toolText: `<b>${link.name}</b>{br}${n} of ${link.cap} places taken${full ? "{br}Full, so the station before it can't pass on work" : low ? "{br}Empty, so the station after it has to wait" : ""}`,
    });
    // The next one out sits at the right, by the exit.
    const next = carAt(run, link.to, t);
    const first = run.enter[next * N_ST + link.to] <= t ? next + 1 : next;
    for (let k = 0; k < Math.min(n, link.cap); k++) {
      const col = Math.floor(k / s.rows);
      const row = k % s.rows;
      carNode(first + k, s.x + w / 2 - 4 - PITCH_X * (col + 0.5), s.y + h / 2 - 3 - PITCH_Y * (row + 0.5), kind, `in the ${link.name?.toLowerCase()}`);
    }
    const name = lay.short && w < 100 ? `${n} of ${link.cap}` : w < 74 ? `${link.name?.split(" ")[0]} ${n}` : `${link.name} ${n}`;
    text(name, s.x, s.y - h / 2 - 11, full ? (mode === "dark" ? BLOCKED(mode) : "#965a00") : MUTED[mode], plate);
  }

  for (const s of lay.stations) {
    const at = now[s.m];
    const st = STATIONS[s.m];
    const shop = shopColors[st.shop];
    const color = at.state === "stopped" ? STOPPED(mode) : at.state === "blocked" ? BLOCKED(mode) : at.state === "starved" ? STARVED[mode] : shop;
    const picked = s.m === station;
    const strong = at.state === "stopped" ? 0.55 : at.state === "blocked" ? 0.42 : at.state === "starved" ? 0.16 : 0.2;
    const lost = Math.round(cost[s.m]);
    put(picked ? "chosen" : at.state === "working" ? `shop${st.shop}` : at.state, {
      id: `s${s.m}`,
      x: f1(s.x),
      y: f1(s.y),
      width: String(s.w),
      height: String(BOX_H),
      color: mix(SURFACE[mode], color, strong),
      toolText: `<b>${st.name}</b>, ${SHOPS[st.shop].toLowerCase()}{br}${STATE_WORD[at.state]}${at.state === "stopped" ? `, ${at.why.toLowerCase()}{br}Back in about ${minutesText(at.clears - t)}` : ""}{br}${lost ? `Stops here cost ${lost} ${lost === 1 ? "car" : "cars"}` : "Stops here cost no cars"}{br}Click for its story`,
    });
    const words = s.w < 76 && st.name.includes(" ") ? st.name.replace(" ", "{br}") : s.w < 74 && s.m === 0 ? "Under-{br}body" : st.name;
    text(words, s.x, s.y + (words.includes("{br}") ? 5 : 7), INK[mode], s.w < 66 ? { fontSize: "12" } : {});
    // The car on the station moves across it as the work gets done.
    if (at.car < run.n && at.state !== "starved") {
      const i = at.car * N_ST + s.m;
      const stopped = Math.max(0, Math.min(t, run.stopAt[i] + run.stopLen[i]) - Math.max(run.stopAt[i], run.enter[i]));
      const work = run.done[i] - run.enter[i] - run.stopLen[i];
      const share = Math.min(1, Math.max(0, (t - run.enter[i] - (t > run.stopAt[i] ? stopped : 0)) / Math.max(1, work)));
      const span = s.w - 22;
      const pack = s.m >= PACK_FIRST && s.m <= PACK_TEST;
      carNode(at.car, s.x - span / 2 + span * share, s.y - BOX_H / 2 + 9, pack ? "pack" : s.m < 4 ? "bare" : "car", `at ${st.name}`);
    }
    if (lost > 0) text(`−${lost} ${lost === 1 ? "car" : "cars"}`, s.x, s.y - BOX_H / 2 - 11, mode === "dark" ? "#ff8a96" : "#bb1f35", { fontBold: "1", ...plate });
  }

  for (const m of lay.shops) if (m.shop !== null) text(m.text, m.x + m.text.length * 3.4, m.y, SHOP_TEXT[mode][m.shop], { fontBold: "1", ...plate });

  // Repair bay and the end of the line.
  const repairs = inRepair(run, t);
  const r = lay.repair;
  put("store", {
    id: "repair",
    x: f1(r.x),
    y: f1(r.y),
    width: String(r.w),
    height: String(BOX_H),
    color: TRACK[mode],
    toolText: `<b>Repair bay</b>{br}${repairs.length} ${repairs.length === 1 ? "car" : "cars"} here after failing a test at the end of the line`,
  });
  text(`Repair ${repairs.length}`, r.x, r.y + 8, INK[mode]);
  const fit = Math.floor((r.w - 12) / PITCH_X);
  repairs.slice(0, fit).forEach((c, k) => carNode(c, r.x - r.w / 2 + 12 + k * PITCH_X, r.y - 11, "car", "in the repair bay", `r${k}`));

  const d = lay.done;
  const good = input.built >= input.planned;
  put(good ? "good" : "behind", {
    id: "done",
    x: f1(d.x),
    y: f1(d.y),
    width: String(d.w),
    height: String(BOX_H),
    color: mix(SURFACE[mode], toneHex(good ? "ok" : "bad", mode), 0.2),
    toolText: `<b>${input.built} cars built this shift</b>{br}The plan needs ${input.planned} by now`,
  });
  text(`${input.built} built`, d.x, d.y + 8, INK[mode], { fontSize: d.w > 120 ? "16" : "14", fontBold: "1" });
  text(`${input.planned} due by now`, d.x, d.y - 11, MUTED[mode], d.w < 110 ? { fontSize: "12" } : {});

  // The chart leaves an element behind each time a dataset shrinks and grows again, which adds up over a day on screen.
  // Nodes of no size keep every dataset the same length.
  for (const [name, x] of layers) for (let k = x.data.length; k < x.size; k++) x.data.push({ id: `${name}-${k}`, x: "1", y: "1", shape: "rect", width: "0", height: "0", alpha: "0", allowDrag: "0", toolText: " " });

  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      viewMode: "1",
      enableLink: "0",
      showFormBtn: "0",
      showRestoreBtn: "0",
      is3D: "0",
      use3DLighting: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: String(lay.w),
      yAxisMinValue: "0",
      yAxisMaxValue: String(lay.h),
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLimits: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      numVDivLines: "0",
      showVDivLines: "0",
      showLegend: "0",
      baseFontColor: INK[mode],
      valueFontColor: INK[mode],
      chartTopMargin: "4",
      // The trial watermark sits in the bottom 28 px.
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "0",
      canvasTopMargin: "4",
      canvasBottomMargin: "30",
      canvasLeftMargin: "0",
      canvasRightMargin: "0",
    },
    dataset: [...layers.values()].map((x) => ({
      showPlotBorder: x.thickness === "0" ? "0" : "1",
      plotBorderColor: x.color,
      plotBorderThickness: x.thickness,
      plotBorderAlpha: x.thickness === "0" ? "0" : "100",
      data: x.data,
    })),
    connectors: [{ stdThickness: "2", connector: connectors }],
    labels: { label: labels },
  };
}
