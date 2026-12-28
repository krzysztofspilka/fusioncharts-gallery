import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { blankAxes, json, list } from "@/lib/builders/creative-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_RELATIONS } from "@/lib/real-data/custom-relations";

/* Relationship & Hierarchy */

/**
 * Bubble sizes are in pixels, so a layout in axis units only fits when the bubble scale matches the plot. FIT is the plot
 * height divided by the largest bubble's radius at bubbleScale 1. ASPECT makes the pack wider than high, and SHAPE is the
 * plot's width over its height in the chart's frame at full size. A narrower frame draws the bubbles a little smaller, so
 * they never overlap.
 */
const PACK_FIT = 7.95;
const PACK_ASPECT = 1.9;
const PACK_SHAPE = 1.62;
/** The plot is this much higher than the circles, which leaves room for the title. */
const PACK_TITLE = 1.11;
/** The largest circle's radius, in pixels, on a chart 430 pixels high. */
const PACK_RADIUS = 86;

/** Largest first: each circle is tried against every placed one, all the way round, and keeps the free spot nearest the middle. */
function pack(radii: number[], gap: number, aspect: number) {
  const placed = radii.map(() => ({ x: 0, y: 0 }));
  for (let i = 1; i < radii.length; i++) {
    let best = { x: 0, y: 0, d: Infinity };
    for (let j = 0; j < i; j++) {
      for (let a = 0; a < 72; a++) {
        const angle = (a * Math.PI) / 36;
        const x = placed[j].x + (radii[j] + radii[i] + gap) * Math.cos(angle);
        const y = placed[j].y + (radii[j] + radii[i] + gap) * Math.sin(angle);
        const free = placed.slice(0, i).every((p, k) => Math.hypot(p.x - x, p.y - y) >= radii[k] + radii[i] + gap - 1e-9);
        const d = Math.hypot(x / aspect, y);
        if (free && d < best.d) best = { x, y, d };
      }
    }
    placed[i] = { x: best.x, y: best.y };
  }
  return placed;
}

/**
 * Bands of colour across one layer of a flag, each `widths` percent of it; "none" leaves a band clear. A stripe layer
 * covers the whole bubble with bands at `angle`: 0 runs left to right, 270 top to bottom, 45 and 135 along the
 * diagonals. A disc layer runs its bands out from the middle of `box`, which is the whole bubble or a quarter of it,
 * as left, top, right and bottom in bubble radii from the centre.
 */
interface Bands {
  colors: string[];
  widths: number[];
}

/** Stars of one color: `points` corners, `inner` the depth between them, and the middle and radius of each star. */
interface Stars {
  color: string;
  points: number;
  inner: number;
  at: [x: number, y: number, radius: number][];
}

/**
 * Stars and emblems are drawn as paths, where 0,0 is the middle of the bubble and 100 is its radius. FusionCharts reads
 * letters that touch as one, so a path keeps a space between Z and M.
 */
interface Flag {
  stripes: (Bands & { angle: number })[];
  discs: (Bands & { box: number[] })[];
  stars?: Stars[];
  emblem?: { color: string; path: string }[];
}

const THIRDS = [33.3, 33.4, 33.3];
const HALVES = [50, 50];
const WHOLE = [-1, -1, 1, 1];
const STRIPE = 7.69;

/** The Union Jack as stripes: blue with a white and red saltire, then the white-edged red cross on top. */
const unionJack = (blue: string, red: string): Flag["stripes"] => [
  { angle: 45, colors: [blue, "#FFFFFF", red, "#FFFFFF", blue], widths: [42.95, 4.7, 4.7, 4.7, 42.95] },
  { angle: 135, colors: ["none", "#FFFFFF", red, "#FFFFFF", "none"], widths: [42.95, 4.7, 4.7, 4.7, 42.95] },
  { angle: 270, colors: ["none", "#FFFFFF", red, "#FFFFFF", "none"], widths: [33.3, 6.7, 20, 6.7, 33.3] },
  { angle: 0, colors: ["none", "#FFFFFF", red, "#FFFFFF", "none"], widths: [33.3, 6.7, 20, 6.7, 33.3] },
  { angle: 270, colors: ["none", red, "none"], widths: [40, 20, 40] },
];

/** A blue ensign: a Union Jack half the size, centred on the top-left quarter, then blue painted over the other three. */
const ensign = (blue: string, red: string): Flag["stripes"] => [
  { angle: 45, colors: [blue, "#FFFFFF", red, "#FFFFFF", blue], widths: [46.45, 2.35, 2.4, 2.35, 46.45] },
  { angle: 135, colors: ["none", "#FFFFFF", red, "#FFFFFF", "none"], widths: [71.45, 2.35, 2.4, 2.35, 21.45] },
  { angle: 270, colors: ["none", "#FFFFFF", red, "#FFFFFF", "none"], widths: [16.65, 3.35, 10, 3.35, 66.65] },
  { angle: 0, colors: ["none", "#FFFFFF", red, "#FFFFFF", "none"], widths: [16.65, 3.35, 10, 3.35, 66.65] },
  { angle: 270, colors: ["none", red, "none"], widths: [20, 10, 70] },
  { angle: 0, colors: ["none", blue], widths: HALVES },
  { angle: 270, colors: ["none", blue], widths: HALVES },
];

/** The depth of a star whose sides line up from corner to corner. */
const SHARP = 0.382;

/** The Southern Cross: four large stars. */
const CROSS: [number, number][] = [
  [42, -66],
  [42, 38],
  [14, -12],
  [68, -26],
];

/** The fifty stars of the United States in their nine rows, as far as the round edge leaves them whole. */
const FIFTY = Array.from({ length: 9 }, (_, row) => Array.from({ length: row % 2 ? 5 : 6 }, (_, k): [number, number, number] => [-18 - (row % 2 ? 12.6 : 0) - k * 25.2, -89.2 + row * 10.77, 6.2]))
  .flat()
  .filter(([x, y]) => Math.hypot(x, y) < 87);

/**
 * Each team's flag in its official colours, drawn on its bubble. Crosses and saltires are stripes laid over each
 * other, and a canton is painted over where the flag has none. A flag is a rectangle and a bubble is round, so stars and
 * emblems stand a little closer to the middle than on the flag.
 */
const FLAGS: Record<string, Flag> = {
  "United States": {
    stripes: [
      { angle: 270, colors: Array.from({ length: 13 }, (_, k) => (k % 2 ? "#FFFFFF" : "#B22234")), widths: Array.from({ length: 13 }, () => STRIPE) },
      { angle: 0, colors: ["#3C3B6E", "none"], widths: [45, 55] },
      { angle: 270, colors: ["none", "#FFFFFF", "#B22234", "#FFFFFF", "#B22234", "#FFFFFF", "#B22234"], widths: [53.85, ...Array.from({ length: 6 }, () => STRIPE)] },
    ],
    discs: [],
    stars: [{ color: "#FFFFFF", points: 5, inner: SHARP, at: FIFTY }],
  },
  China: { stripes: [{ angle: 0, colors: ["#EE1C25"], widths: [100] }], discs: [], stars: [{ color: "#FFFF00", points: 5, inner: SHARP, at: [[-46, -36, 27], [-4, -66, 9], [16, -48, 9], [16, -20, 9], [-4, -2, 9]] }] },
  "Great Britain": { stripes: unionJack("#012169", "#C8102E"), discs: [] },
  France: { stripes: [{ angle: 0, colors: ["#0055A4", "#FFFFFF", "#EF4135"], widths: THIRDS }], discs: [] },
  Australia: {
    stripes: ensign("#012169", "#E4002B"),
    discs: [],
    stars: [
      { color: "#FFFFFF", points: 7, inner: 4 / 9, at: [[-48, 25, 27], ...CROSS.map(([x, y]): [number, number, number] => [x, y, 14])] },
      { color: "#FFFFFF", points: 5, inner: 4 / 9, at: [[53, 9, 8]] },
    ],
  },
  Japan: { stripes: [], discs: [{ box: WHOLE, colors: ["#BC002D", "#FFFFFF"], widths: [60, 40] }] },
  Italy: { stripes: [{ angle: 0, colors: ["#009246", "#FFFFFF", "#CE2B37"], widths: THIRDS }], discs: [] },
  Netherlands: { stripes: [{ angle: 270, colors: ["#AE1C28", "#FFFFFF", "#21468B"], widths: THIRDS }], discs: [] },
  Germany: { stripes: [{ angle: 270, colors: ["#000000", "#DD0000", "#FFCE00"], widths: THIRDS }], discs: [] },
  "South Korea": {
    stripes: [{ angle: 0, colors: ["#FFFFFF"], widths: [100] }],
    discs: [],
    emblem: [
      { color: "#CD2E3A", path: "M40,0C40,22.1 22.1,40 0,40C-22.1,40 -40,22.1 -40,0C-40,-22.1 -22.1,-40 0,-40C22.1,-40 40,-22.1 40,0Z" },
      { color: "#0047A0", path: "M-33.3,-22.2C-39.4,-13 -36.9,-0.6 -27.7,5.5C-18.5,11.7 -6.1,9.2 0,0C6.1,-9.2 18.5,-11.7 27.7,-5.5C36.9,0.6 39.4,13 33.3,22.2C21,40.6 -3.8,45.5 -22.2,33.3C-40.6,21 -45.5,-3.8 -33.3,-22.2Z" },
      { color: "#000000", path: "M-52.4,-13.3L-32.4,-43.3L-37.4,-46.6L-57.4,-16.6Z M-62.4,-20L-42.4,-49.9L-47.4,-53.3L-67.4,-23.3Z M-72.4,-26.6L-52.4,-56.6L-57.4,-59.9L-77.4,-30Z M32.4,43.3L41.6,29.5L46.6,32.9L37.4,46.6Z M43.3,27L52.4,13.3L57.4,16.6L48.3,30.4Z M42.4,49.9L51.6,36.2L56.6,39.5L47.4,53.3Z M53.3,33.7L62.4,20L67.4,23.3L58.2,37Z M52.4,56.6L61.6,42.9L66.6,46.2L57.4,59.9Z M63.2,40.4L72.4,26.6L77.4,30L68.2,43.7Z M-32.4,43.3L-52.4,13.3L-57.4,16.6L-37.4,46.6Z M-42.4,49.9L-51.6,36.2L-56.6,39.5L-47.4,53.3Z M-53.3,33.7L-62.4,20L-67.4,23.3L-58.2,37Z M-52.4,56.6L-72.4,26.6L-77.4,30L-57.4,59.9Z M52.4,-13.3L43.3,-27L48.3,-30.4L57.4,-16.6Z M41.6,-29.5L32.4,-43.3L37.4,-46.6L46.6,-32.9Z M62.4,-20L42.4,-49.9L47.4,-53.3L67.4,-23.3Z M72.4,-26.6L63.2,-40.4L68.2,-43.7L77.4,-30Z M61.6,-42.9L52.4,-56.6L57.4,-59.9L66.6,-46.2Z" },
    ],
  },
  Canada: {
    stripes: [{ angle: 0, colors: ["#D52B1E", "#FFFFFF", "#D52B1E"], widths: [18, 64, 18] }],
    discs: [],
    emblem: [{ color: "#D52B1E", path: "M-2.6,58.9L-1.3,33.9L-4.5,31L-29.5,35.4L-26.1,26.1L-26.7,24L-54,1.9L-47.8,-1L-46.9,-3.3L-52.3,-19.9L-36.5,-16.5L-34.4,-17.7L-31.4,-24.8L-19.1,-11.6L-15.9,-13.3L-21.8,-43.8L-12.3,-38.4L-9.6,-39.1L0,-58.1L9.6,-39.1L12.3,-38.4L21.8,-43.8L15.9,-13.3L19.1,-11.6L31.4,-24.8L34.4,-17.7L36.5,-16.5L52.3,-19.9L46.9,-3.3L47.8,-1L54,1.9L26.7,24L26.1,26.1L29.5,35.4L4.5,31L1.3,33.9L2.6,58.9Z" }],
  },
  "New Zealand": {
    stripes: ensign("#00247D", "#CC142B"),
    discs: [],
    stars: [
      { color: "#FFFFFF", points: 5, inner: SHARP, at: CROSS.map(([x, y]) => [x, y, 21]) },
      { color: "#CC142B", points: 5, inner: SHARP, at: CROSS.map(([x, y]) => [x, y, 14]) },
    ],
  },
  Brazil: {
    stripes: [
      { angle: 0, colors: ["#FFDF00"], widths: [100] },
      { angle: 45, colors: ["#009C3B", "none", "#009C3B"], widths: [27.5, 45, 27.5] },
      { angle: 135, colors: ["#009C3B", "none", "#009C3B"], widths: [27.5, 45, 27.5] },
    ],
    discs: [{ box: WHOLE, colors: ["#002776", "none"], widths: HALVES }],
    emblem: [{ color: "#FFFFFF", path: "M-48.4,-12.6Q6.3,-22.2 47.7,14.9L49.5,7Q8,-27.9 -45.7,-20.2Z" }],
  },
  Hungary: { stripes: [{ angle: 270, colors: ["#CD2A3E", "#FFFFFF", "#436F4D"], widths: THIRDS }], discs: [] },
  Spain: { stripes: [{ angle: 270, colors: ["#AA151B", "#F1BF00", "#AA151B"], widths: [25, 50, 25] }], discs: [] },
  Uzbekistan: {
    stripes: [{ angle: 270, colors: ["#0099B5", "#CE1126", "#FFFFFF", "#CE1126", "#1EB53A"], widths: [32.6, 2.2, 30.4, 2.2, 32.6] }],
    discs: [],
    emblem: [
      { color: "#FFFFFF", path: "M-31,-65C-31,-56.7 -37.7,-50 -46,-50C-54.3,-50 -61,-56.7 -61,-65C-61,-73.3 -54.3,-80 -46,-80C-37.7,-80 -31,-73.3 -31,-65Z" },
      { color: "#0099B5", path: "M-26,-65C-26,-57.8 -31.8,-52 -39,-52C-46.2,-52 -52,-57.8 -52,-65C-52,-72.2 -46.2,-78 -39,-78C-31.8,-78 -26,-72.2 -26,-65Z" },
    ],
    // Twelve stars in rows of three, four and five.
    stars: [{ color: "#FFFFFF", points: 5, inner: SHARP, at: [3, 4, 5].flatMap((n, row) => Array.from({ length: n }, (_, k): [number, number, number] => [38 - k * 13, -79 + row * 13.5, 4])) }],
  },
  Iran: {
    stripes: [{ angle: 270, colors: ["#239F40", "#FFFFFF", "#DA0000"], widths: THIRDS }],
    discs: [],
    emblem: [{ color: "#DA0000", path: "M0,-17L2.4,-9L2.4,16L0,21L-2.4,16L-2.4,-9Z M5,-15C15,-7 15,8 4,16C9,7 9,-6 5,-15Z M-5,-15C-15,-7 -15,8 -4,16C-9,7 -9,-6 -5,-15Z M11,-18C28,-7 26,13 9,20C19,9 20,-6 11,-18Z M-11,-18C-28,-7 -26,13 -9,20C-19,9 -20,-6 -11,-18Z M-5,-24C-4,-21 -1,-21 0,-23.5C1,-21 4,-21 5,-24C5,-17.5 1,-18 0,-20C-1,-18 -5,-17.5 -5,-24Z" }],
  },
  Ukraine: { stripes: [{ angle: 270, colors: ["#0057B7", "#FFD700"], widths: HALVES }], discs: [] },
  Sweden: {
    stripes: [
      { angle: 270, colors: ["#006AA7", "#FECC02", "#006AA7"], widths: [40, 20, 40] },
      { angle: 0, colors: ["none", "#FECC02", "none"], widths: [26, 20, 54] },
    ],
    discs: [],
  },
  Kenya: {
    stripes: [{ angle: 270, colors: ["#000000", "#FFFFFF", "#BB0000", "#FFFFFF", "#006600"], widths: [30, 5, 30, 5, 30] }],
    discs: [],
    emblem: [
      { color: "#FFFFFF", path: "M-25.9,36.8L19.4,-27.1L23.5,-28.8L27,-40L17.6,-33L17.3,-28.6L-28.1,35.2Z M28.1,35.2L-17.3,-28.6L-17.6,-33L-27,-40L-23.5,-28.8L-19.4,-27.1L25.9,36.8Z" },
      { color: "#000000", path: "M0,-34Q30,0 0,34Q-30,0 0,-34Z" },
      { color: "#BB0000", path: "M0,-34Q15,0 0,34Q-15,0 0,-34Z" },
      { color: "#FFFFFF", path: "M0,-13Q6,0 0,13Q-6,0 0,-13Z" },
    ],
  },
  Belgium: { stripes: [{ angle: 0, colors: ["#000000", "#FDDA24", "#EF3340"], widths: THIRDS }], discs: [] },
  Poland: { stripes: [{ angle: 270, colors: ["#FFFFFF", "#DC143C"], widths: HALVES }], discs: [] },
};

/**
 * A flag's layers as annotations on bubble `i`: rectangles as big as their box with fully rounded corners, so circles,
 * that follow the bubble at any size. `borderAlpha` 0 drops the faint outline FusionCharts strokes around every shape.
 */
function flagShapes(i: number, flag: Flag) {
  return [
    ...flag.stripes.map((s) => ({ box: WHOLE, radial: false, angle: s.angle, colors: s.colors, widths: s.widths })),
    ...flag.discs.map((s) => ({ box: s.box, radial: true, angle: 0, colors: s.colors, widths: s.widths })),
  ].map((l) => ({
    type: "rectangle",
    x: `$dataset.0.set.${i}.${["startx", "x", "endx"][l.box[0] + 1]}`,
    y: `$dataset.0.set.${i}.${["starty", "y", "endy"][l.box[1] + 1]}`,
    toX: `$dataset.0.set.${i}.${["startx", "x", "endx"][l.box[2] + 1]}`,
    toY: `$dataset.0.set.${i}.${["starty", "y", "endy"][l.box[3] + 1]}`,
    radius: "999",
    borderAlpha: "0",
    fillPattern: l.radial ? "radial" : "linear",
    fillAngle: String(l.angle),
    fillColor: l.colors
      .flatMap((c) => [c, c])
      .map((c) => (c === "none" ? "#FFFFFF" : c))
      .join(","),
    fillAlpha: l.colors.flatMap((c) => (c === "none" ? [0, 0] : [100, 100])).join(","),
    fillRatio: l.widths.flatMap((w) => [0, w]).join(","),
  }));
}

/** A star as a path, its first corner up. */
const star = ([x, y, r]: number[], points: number, inner: number) =>
  `M${Array.from({ length: 2 * points }, (_, k) => {
    const angle = (k * Math.PI) / points;
    const far = k % 2 ? r * inner : r;
    return `${(x + far * Math.sin(angle)).toFixed(2)},${(y - far * Math.cos(angle)).toFixed(2)}`;
  }).join("L")}Z`;

/** A flag's emblem and stars as annotations on bubble `i`, whose radius is `size` pixels on a chart 430 pixels high. */
const flagMarks = (i: number, flag: Flag, size: number) =>
  [...(flag.emblem ?? []), ...(flag.stars ?? []).map((s) => ({ color: s.color, path: s.at.map((at) => star(at, s.points, s.inner)).join(" ") }))].map((m) => ({
    type: "path",
    x: `$dataset.0.set.${i}.x`,
    y: `$dataset.0.set.${i}.y`,
    path: m.path.replace(/-?\d+(\.\d+)?/g, (n) => ((Number(n) * size) / 100).toFixed(2)),
    color: m.color,
    borderThickness: "0",
  }));

/** A flag's entry in the Code tab's table: on one line when it is short, else one layer to a line. */
function flagCode(name: string, flag: Flag): string {
  const code = (v: unknown) =>
    json(v)
      .replace(/"(\w+)":/g, "$1: ")
      .replace(/,(?=["\w[{-])(?![^"]*Z")/g, ", ")
      .replace(/\{/g, "{ ")
      .replace(/\}/g, " }");
  const marks = { ...(flag.stars && { stars: flag.stars }), ...(flag.emblem && { emblem: flag.emblem }) };
  const short = `  { name: ${json(name)}, stripes: ${code(flag.stripes)}, discs: ${code(flag.discs)} },`;
  if (short.length <= 150 && !Object.keys(marks).length) return short;
  const layers = (key: string, entries: unknown[]) =>
    entries.length ? [`    ${key}: [`, ...entries.map((l) => `      ${code(l)},`), "    ],"] : [`    ${key}: [],`];
  return ["  {", `    name: ${json(name)},`, ...layers("stripes", flag.stripes), ...layers("discs", flag.discs), ...Object.entries(marks).flatMap(([key, entries]) => layers(key, entries)), "  },"].join("\n");
}

/** One circle per team, its area the team's medals, painted with the team's flag. */
export const packedBubble: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["packed-bubble"];
  const items = set.data.teams.map((t) => ({ name: t.name, group: t.group, value: t.gold + t.silver + t.bronze, gold: t.gold, silver: t.silver, bronze: t.bronze }));
  const unit = set.copy.suffix;
  const gap = 0.04;
  const radii = items.map((d) => Math.sqrt(d.value / items[0].value));
  const placed = pack(radii, gap, PACK_ASPECT);
  const reach = (axis: "x" | "y", sign: 1 | -1) => Math.max(...placed.map((p, i) => sign * p[axis] + radii[i])) + 0.05;
  const [left, right, bottom, top] = [reach("x", -1), reach("x", 1), reach("y", -1), reach("y", 1)];
  const height = Math.max((bottom + top) * PACK_TITLE, (left + right) / PACK_SHAPE);
  const width = height * PACK_SHAPE;
  const middle = { x: (width + left - right) / 2, y: (height / PACK_TITLE + bottom - top) / 2 };
  const options = chart(ctx, {
    ...blankAxes,
    ...copyAttrs(set.copy, false),
    // The canvas is the whole chart, with the title over its top, so everything in it keeps its proportions at any size.
    chartTopMargin: "6",
    chartBottomMargin: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
    captionPadding: "-60",
    showLegend: "0",
    plotFillAlpha: "0",
    plotFillHoverAlpha: "0",
    showPlotBorder: "1",
    plotBorderAlpha: "30",
    plotBorderThickness: "1",
    plotBorderHoverColor: ctx.ink.text,
    plotBorderHoverAlpha: "100",
    plotBorderHoverThickness: "2",
    valueFontColor: ctx.ink.text,
    valueFontSize: "11",
    valueFontBold: "1",
    valueBgColor: surface(ctx.mode),
    valueBgAlpha: "90",
    valueBorderRadius: "4",
    valueBorderPadding: "4",
  });
  const fmt = unitText(set.copy);
  const named = items.slice(0, 9);
  const toolText = (d: (typeof items)[number]) => `<b>${d.name}</b><br/>${d.group}: ${d.value}${unit}<br/>Gold: ${d.gold}<br/>Silver: ${d.silver}<br/>Bronze: ${d.bronze}`;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: {
          ...options,
          xAxisMinValue: "0",
          xAxisMaxValue: width.toFixed(3),
          yAxisMinValue: "0",
          yAxisMaxValue: height.toFixed(3),
          bubbleScale: (PACK_FIT / height).toFixed(3),
        },
        dataset: [
          {
            showValues: "0",
            // The nova themes give each bubble series a ring in its palette colour, so the neutral ring is set here.
            plotBorderColor: ctx.ink.text,
            data: items.map((d, i) => ({
              x: (placed[i].x + middle.x).toFixed(3),
              y: (placed[i].y + middle.y).toFixed(3),
              z: String(d.value),
              toolText: toolText(d),
            })),
          },
          {
            showValues: "1",
            plotBorderAlpha: "0",
            plotBorderHoverAlpha: "0",
            // The largest teams carry their name at the foot of their flag, on a small clear bubble of its own. The name
            // is a label box, about 6 px a letter and 20 px tall; `minRadiusForValue` hides it when the box no longer fits
            // inside the flag, as on a phone.
            data: named.map((d, i) => ({
              x: (placed[i].x + middle.x).toFixed(3),
              y: (placed[i].y + middle.y - radii[i] * 0.7).toFixed(3),
              z: String(d.value / 25),
              displayValue: d.name,
              minRadiusForValue: String(Math.ceil(Math.hypot(d.name.length * 3 + 4, 10) / 5)),
              toolText: toolText(d),
            })),
          },
        ],
        annotations: {
          groups: [
            { id: "flags", items: items.flatMap((d, i) => flagShapes(i, FLAGS[d.name])) },
            // Paths are sized for a chart 430 px high, and grow and shrink with it.
            { id: "emblems", origW: "445", origH: "430", items: items.flatMap((d, i) => flagMarks(i, FLAGS[d.name], radii[i] * PACK_RADIUS)) },
          ],
        },
      },
      code: {
        before: [
          "const items = [",
          ...items.map((d) => `  { ${json(d).slice(1, -1).replace(/"(\w+)":/g, "$1: ").replace(/,(?=\w)/g, ", ")} },`),
          "];",
          "const flags = [",
          ...items.map((d) => flagCode(d.name, FLAGS[d.name])),
          "];",
          `const options = ${JSON.stringify(options, null, 2)};`,
          `const fit = ${PACK_FIT};`,
          `const aspect = ${PACK_ASPECT};`,
          `const shape = ${PACK_SHAPE};`,
          `const title = ${PACK_TITLE};`,
          `const gap = ${gap};`,
          "const radii = items.map((d) => Math.sqrt(d.value / items[0].value));",
          "const placed = radii.map(() => ({ x: 0, y: 0 }));",
          "for (let i = 1; i < radii.length; i++) {",
          "  let best = { x: 0, y: 0, d: Infinity };",
          "  for (let j = 0; j < i; j++) {",
          "    for (let a = 0; a < 72; a++) {",
          "      const angle = (a * Math.PI) / 36;",
          "      const x = placed[j].x + (radii[j] + radii[i] + gap) * Math.cos(angle);",
          "      const y = placed[j].y + (radii[j] + radii[i] + gap) * Math.sin(angle);",
          "      const free = placed.slice(0, i).every((p, k) => Math.hypot(p.x - x, p.y - y) >= radii[k] + radii[i] + gap - 1e-9);",
          "      const d = Math.hypot(x / aspect, y);",
          "      if (free && d < best.d) best = { x, y, d };",
          "    }",
          "  }",
          "  placed[i] = { x: best.x, y: best.y };",
          "}",
          "const xs = placed.map((p) => p.x);",
          "const ys = placed.map((p) => p.y);",
          "const reach = (along = xs, sign = 1) => Math.max(...along.map((v, i) => sign * v + radii[i])) + 0.05;",
          "const [left, right, bottom, top] = [reach(xs, -1), reach(xs, 1), reach(ys, -1), reach(ys, 1)];",
          "const height = Math.max((bottom + top) * title, (left + right) / shape);",
          "const width = height * shape;",
          "const middle = { x: (width + left - right) / 2, y: (height / title + bottom - top) / 2 };",
          `const toolText = (d = items[0]) => \`<b>\${d.name}</b><br/>\${d.group}: \${d.value}${unit}<br/>Gold: \${d.gold}<br/>Silver: \${d.silver}<br/>Bronze: \${d.bronze}\`;`,
          "const star = (at = [0, 0, 0], points = 5, inner = 0.4) => {",
          "  const [x, y, r] = at;",
          "  const corners = Array.from({ length: 2 * points }, (_, k) => {",
          "    const angle = (k * Math.PI) / points;",
          "    const far = k % 2 ? r * inner : r;",
          "    return `${(x + far * Math.sin(angle)).toFixed(2)},${(y - far * Math.cos(angle)).toFixed(2)}`;",
          "  });",
          '  return `M${corners.join("L")}Z`;',
          "};",
          `const scaled = (path = "", i = 0) => path.replace(/-?\\d+(\\.\\d+)?/g, (n) => ((Number(n) * radii[i] * ${PACK_RADIUS}) / 100).toFixed(2));`,
        ].join("\n"),
        fields: {
          chart: [
            "{",
            "    ...options,",
            '    xAxisMinValue: "0",',
            "    xAxisMaxValue: width.toFixed(3),",
            '    yAxisMinValue: "0",',
            "    yAxisMaxValue: height.toFixed(3),",
            "    bubbleScale: (fit / height).toFixed(3),",
            "  }",
          ].join("\n"),
          dataset: [
            "[",
            "    {",
            '      showValues: "0",',
            `      plotBorderColor: ${json(ctx.ink.text)},`,
            "      data: items.map((d, i) => ({",
            "        x: (placed[i].x + middle.x).toFixed(3),",
            "        y: (placed[i].y + middle.y).toFixed(3),",
            "        z: String(d.value),",
            "        toolText: toolText(d),",
            "      })),",
            "    },",
            "    {",
            '      showValues: "1",',
            '      plotBorderAlpha: "0",',
            '      plotBorderHoverAlpha: "0",',
            "      data: items.slice(0, 9).map((d, i) => ({",
            "        x: (placed[i].x + middle.x).toFixed(3),",
            "        y: (placed[i].y + middle.y - radii[i] * 0.7).toFixed(3),",
            "        z: String(d.value / 25),",
            "        displayValue: d.name,",
            "        minRadiusForValue: String(Math.ceil(Math.hypot(d.name.length * 3 + 4, 10) / 5)),",
            "        toolText: toolText(d),",
            "      })),",
            "    },",
            "  ]",
          ].join("\n"),
          annotations: [
            "{",
            "    groups: [",
            "      {",
            '        id: "flags",',
            "        items: flags.flatMap((f) => {",
            "          const i = items.findIndex((d) => d.name === f.name);",
            "          return [",
            "            ...f.stripes.map((s) => ({ box: [-1, -1, 1, 1], radial: false, angle: s.angle, colors: s.colors, widths: s.widths })),",
            "            ...f.discs.map((s) => ({ box: s.box, radial: true, angle: 0, colors: s.colors, widths: s.widths })),",
            "          ].map((l) => ({",
            '            type: "rectangle",',
            '            x: `$dataset.0.set.${i}.${["startx", "x", "endx"][l.box[0] + 1]}`,',
            '            y: `$dataset.0.set.${i}.${["starty", "y", "endy"][l.box[1] + 1]}`,',
            '            toX: `$dataset.0.set.${i}.${["startx", "x", "endx"][l.box[2] + 1]}`,',
            '            toY: `$dataset.0.set.${i}.${["starty", "y", "endy"][l.box[3] + 1]}`,',
            '            radius: "999",',
            '            borderAlpha: "0",',
            '            fillPattern: l.radial ? "radial" : "linear",',
            "            fillAngle: String(l.angle),",
            "            fillColor: l.colors",
            "              .flatMap((c) => [c, c])",
            '              .map((c) => (c === "none" ? "#FFFFFF" : c))',
            '              .join(","),',
            '            fillAlpha: l.colors.flatMap((c) => (c === "none" ? [0, 0] : [100, 100])).join(","),',
            '            fillRatio: l.widths.flatMap((w) => [0, w]).join(","),',
            "          }));",
            "        }),",
            "      },",
            "      {",
            '        id: "emblems",',
            '        origW: "445",',
            '        origH: "430",',
            "        items: flags.flatMap((f) => {",
            "          const i = items.findIndex((d) => d.name === f.name);",
            '          const stars = (f.stars ?? []).map((s) => ({ color: s.color, path: s.at.map((at) => star(at, s.points, s.inner)).join(" ") }));',
            "          return [...(f.emblem ?? []), ...stars].map((m) => ({",
            '            type: "path",',
            "            x: `$dataset.0.set.${i}.x`,",
            "            y: `$dataset.0.set.${i}.y`,",
            "            path: scaled(m.path, i),",
            "            color: m.color,",
            '            borderThickness: "0",',
            "          }));",
            "        }),",
            "      },",
            "    ],",
            "  }",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      ["Team", "Continent", "Gold", "Silver", "Bronze", "Total"],
      items.map((d) => [d.name, d.group, String(d.gold), String(d.silver), String(d.bronze), fmt(d.value)]),
    ),
    ...cited(set),
  };
};

/** Pairs of numbers as code, eight to a line. */
function pairs(items: number[][]): string {
  const rows: string[] = [];
  for (let i = 0; i < items.length; i += 8) rows.push(`  ${items.slice(i, i + 8).map((l) => `[${l.join(", ")}]`).join(", ")},`);
  return `[\n${rows.join("\n")}\n]`;
}

/**
 * Force layout, run once. Each community starts in its own part of the box. Then every pair pushes apart, every link
 * pulls its ends together, a weak pull keeps clusters near the middle, and the moves shrink step by step. The result is
 * stretched to fill the box, and dots still closer than `gap` are pushed apart.
 */
function forceLayout(groupOf: readonly number[], groups: number, links: number[][], width: number, height: number, gap: number) {
  const k = 0.8 * Math.sqrt((width * height) / groupOf.length);
  const pos = groupOf.map((g, i) => {
    const turn = (2 * Math.PI * g) / groups;
    const rank = groupOf.slice(0, i).filter((h) => h === g).length;
    return {
      x: width / 2 + (width / 4) * Math.cos(turn) + 3 * Math.sqrt(rank + 1) * Math.cos(rank * 2.4),
      y: height / 2 + (height / 4) * Math.sin(turn) + 3 * Math.sqrt(rank + 1) * Math.sin(rank * 2.4),
    };
  });
  for (let step = 0; step < 300; step++) {
    const heat = (width / 10) * (1 - step / 300);
    const move = pos.map(() => ({ x: 0, y: 0 }));
    pos.forEach((a, i) => {
      pos.forEach((b, j) => {
        if (i === j) return;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        move[i].x += (dx / d) * ((k * k) / d);
        move[i].y += (dy / d) * ((k * k) / d);
      });
    });
    links.forEach(([s, e]) => {
      const dx = pos[s].x - pos[e].x;
      const dy = pos[s].y - pos[e].y;
      const d = Math.max(0.01, Math.hypot(dx, dy));
      const pull = (d * d) / k;
      move[s].x -= (dx / d) * pull;
      move[s].y -= (dy / d) * pull;
      move[e].x += (dx / d) * pull;
      move[e].y += (dy / d) * pull;
    });
    pos.forEach((p, i) => {
      move[i].x -= 0.08 * k * (p.x - width / 2);
      move[i].y -= 0.08 * k * (p.y - height / 2);
      const m = Math.max(0.01, Math.hypot(move[i].x, move[i].y));
      p.x += (move[i].x / m) * Math.min(m, heat);
      p.y += (move[i].y / m) * Math.min(m, heat);
    });
  }
  const left = Math.min(...pos.map((p) => p.x));
  const right = Math.max(...pos.map((p) => p.x));
  const top = Math.min(...pos.map((p) => p.y));
  const bottom = Math.max(...pos.map((p) => p.y));
  pos.forEach((p) => {
    p.x = 8 + ((p.x - left) / (right - left)) * (width - 16);
    p.y = 8 + ((p.y - top) / (bottom - top)) * (height - 16);
  });
  for (let pass = 0; pass < 80; pass++) {
    pos.forEach((a, i) => {
      pos.forEach((b, j) => {
        if (j <= i) return;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        if (d >= gap) return;
        const push = (gap - d) / 2;
        a.x += (dx / d) * push;
        a.y += (dy / d) * push;
        b.x -= (dx / d) * push;
        b.y -= (dy / d) * push;
      });
    });
  }
  pos.forEach((p) => {
    p.x = Math.min(width - 6, Math.max(6, p.x));
    p.y = Math.min(height - 6, Math.max(6, p.y));
  });
  return pos;
}

/** The box the layout runs in, as wide for its height as the plot, and the closest two dots may sit. */
const NET_BOX = { width: 160, height: 66, gap: 9 };

/**
 * Every dolphin in its community's colour, a little larger the more companions it has, with its name underneath: the
 * names are free labels, because a Drag Node label cuts off a name wider than its dot.
 */
export const network: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["network-graph"];
  const groups = [...set.data.groups];
  const names = [...set.data.names];
  const groupOf = [...set.data.groupOf];
  const links = set.data.links.map((l) => [...l]);
  const { width, height, gap } = NET_BOX;
  const colors = ctx.palette.slice(0, groups.length);
  const pos = forceLayout(groupOf, groups.length, links, width, height, gap);
  const degree = names.map((_, i) => links.filter((l) => l[0] === i || l[1] === i).length);
  const line = { stdThickness: "1", color: mix(surface(ctx.mode), ctx.ink.subtext, 0.5), alpha: "70" };
  const x = (i: number) => ((pos[i].x / width) * 100).toFixed(1);
  const y = (i: number) => (100 - (pos[i].y / height) * 100).toFixed(1);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...blankAxes,
          ...copyAttrs(set.copy),
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          viewMode: "1",
          showFormBtn: "0",
          is3D: "0",
          baseFontSize: "10",
          showLegend: "1",
          // The legend, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        dataset: groups.map((group, g) => ({
          seriesname: group,
          color: colors[g],
          data: names
            .map((name, i) => ({ name, i }))
            .filter((p) => groupOf[p.i] === g)
            .map((p) => ({
              id: String(p.i),
              label: " ",
              x: x(p.i),
              y: y(p.i),
              radius: String(7 + Math.min(6, Math.floor(degree[p.i] / 2))),
              shape: "circle",
              // Its name is a label of its own, which would stay behind.
              allowDrag: "0",
              toolText: `<b>${p.name}</b><br/>${group}<br/>${degree[p.i]} ${degree[p.i] === 1 ? "companion" : "companions"}`,
            })),
        })),
        connectors: [{ ...line, connector: links.map(([from, to]) => ({ from: String(from), to: String(to), arrowAtStart: "0", arrowAtEnd: "0" })) }],
        labels: { label: names.map((text, i) => ({ text, x: x(i), y: (Number(y(i)) - 6).toFixed(1), fontSize: "9", color: ctx.ink.label, allowDrag: "0" })) },
      },
      code: {
        before: [
          `const names = ${list(names)};`,
          `const groupOf = ${list(groupOf)};`,
          `const groups = ${list(groups)};`,
          `const colors = ${list(colors)};`,
          `const textColor = ${json(ctx.ink.label)};`,
          `const line = ${json(line)};`,
          `const links = ${pairs(links)};`,
          `const [width, height, gap] = [${width}, ${height}, ${gap}];`,
          "const k = 0.8 * Math.sqrt((width * height) / names.length);",
          "const pos = groupOf.map((g, i) => {",
          "  const turn = (2 * Math.PI * g) / groups.length;",
          "  const rank = groupOf.slice(0, i).filter((h) => h === g).length;",
          "  return {",
          "    x: width / 2 + (width / 4) * Math.cos(turn) + 3 * Math.sqrt(rank + 1) * Math.cos(rank * 2.4),",
          "    y: height / 2 + (height / 4) * Math.sin(turn) + 3 * Math.sqrt(rank + 1) * Math.sin(rank * 2.4),",
          "  };",
          "});",
          "for (let step = 0; step < 300; step++) {",
          "  const heat = (width / 10) * (1 - step / 300);",
          "  const move = pos.map(() => ({ x: 0, y: 0 }));",
          "  pos.forEach((a, i) => {",
          "    pos.forEach((b, j) => {",
          "      if (i === j) return;",
          "      const dx = a.x - b.x;",
          "      const dy = a.y - b.y;",
          "      const d = Math.max(0.01, Math.hypot(dx, dy));",
          "      move[i].x += (dx / d) * ((k * k) / d);",
          "      move[i].y += (dy / d) * ((k * k) / d);",
          "    });",
          "  });",
          "  links.forEach(([s, e]) => {",
          "    const dx = pos[s].x - pos[e].x;",
          "    const dy = pos[s].y - pos[e].y;",
          "    const d = Math.max(0.01, Math.hypot(dx, dy));",
          "    const pull = (d * d) / k;",
          "    move[s].x -= (dx / d) * pull;",
          "    move[s].y -= (dy / d) * pull;",
          "    move[e].x += (dx / d) * pull;",
          "    move[e].y += (dy / d) * pull;",
          "  });",
          "  pos.forEach((p, i) => {",
          "    move[i].x -= 0.08 * k * (p.x - width / 2);",
          "    move[i].y -= 0.08 * k * (p.y - height / 2);",
          "    const m = Math.max(0.01, Math.hypot(move[i].x, move[i].y));",
          "    p.x += (move[i].x / m) * Math.min(m, heat);",
          "    p.y += (move[i].y / m) * Math.min(m, heat);",
          "  });",
          "}",
          "const left = Math.min(...pos.map((p) => p.x));",
          "const right = Math.max(...pos.map((p) => p.x));",
          "const top = Math.min(...pos.map((p) => p.y));",
          "const bottom = Math.max(...pos.map((p) => p.y));",
          "pos.forEach((p) => {",
          "  p.x = 8 + ((p.x - left) / (right - left)) * (width - 16);",
          "  p.y = 8 + ((p.y - top) / (bottom - top)) * (height - 16);",
          "});",
          "for (let pass = 0; pass < 80; pass++) {",
          "  pos.forEach((a, i) => {",
          "    pos.forEach((b, j) => {",
          "      if (j <= i) return;",
          "      const dx = a.x - b.x;",
          "      const dy = a.y - b.y;",
          "      const d = Math.max(0.01, Math.hypot(dx, dy));",
          "      if (d >= gap) return;",
          "      const push = (gap - d) / 2;",
          "      a.x += (dx / d) * push;",
          "      a.y += (dy / d) * push;",
          "      b.x -= (dx / d) * push;",
          "      b.y -= (dy / d) * push;",
          "    });",
          "  });",
          "}",
          "pos.forEach((p) => {",
          "  p.x = Math.min(width - 6, Math.max(6, p.x));",
          "  p.y = Math.min(height - 6, Math.max(6, p.y));",
          "});",
          "const degree = names.map((_, i) => links.filter((l) => l[0] === i || l[1] === i).length);",
          "const x = (i = 0) => ((pos[i].x / width) * 100).toFixed(1);",
          "const y = (i = 0) => (100 - (pos[i].y / height) * 100).toFixed(1);",
        ].join("\n"),
        fields: {
          dataset: [
            "groups.map((group, g) => ({",
            "    seriesname: group,",
            "    color: colors[g],",
            "    data: names",
            "      .map((name, i) => ({ name, i }))",
            "      .filter((p) => groupOf[p.i] === g)",
            "      .map((p) => ({",
            "        id: String(p.i),",
            '        label: " ",',
            "        x: x(p.i),",
            "        y: y(p.i),",
            "        radius: String(7 + Math.min(6, Math.floor(degree[p.i] / 2))),",
            '        shape: "circle",',
            '        allowDrag: "0",',
            '        toolText: `<b>${p.name}</b><br/>${group}<br/>${degree[p.i]} ${degree[p.i] === 1 ? "companion" : "companions"}`,',
            "      })),",
            "  }))",
          ].join("\n"),
          connectors: '[{ ...line, connector: links.map(([from, to]) => ({ from: String(from), to: String(to), arrowAtStart: "0", arrowAtEnd: "0" })) }]',
          labels: '{ label: names.map((text, i) => ({ text, x: x(i), y: (Number(y(i)) - 6).toFixed(1), fontSize: "9", color: textColor, allowDrag: "0" })) }',
        },
      },
    },
    table: table(
      `${set.copy.caption}: ${names.length} dolphins and ${links.length} links.`,
      [set.copy.category, "Community", "Companions"],
      names.map((name, i) => [name, groups[groupOf[i]], String(degree[i])]),
    ),
    ...cited(set),
  };
};

/** Plot width over height in the Venn frame, and the bubble fit as for the packed bubbles, both measured at full size. */
const VENN_ASPECT = 1.455;
const VENN_FIT = 7.95;

/** Three equal circles on the corners of a triangle; the labels sit in each region, worked out from the same corners. */
export const venn: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["venn-diagram"];
  const sets = [...set.data.sets];
  const regions = set.data.regions.map((r) => r.name);
  const members = set.data.regions.map((r) => [...r.members]);
  const counts = members.map((m) => m.length);
  const countries = (n: number) => `${n} ${n === 1 ? "country" : "countries"}`;
  const colors = ctx.palette.slice(0, 3);
  const radius = 0.75;
  const centers = sets.map((_, i) => {
    const angle = (Math.PI * (150 - 120 * i)) / 180;
    return { x: 0.577 * Math.cos(angle), y: 0.577 * Math.sin(angle) };
  });
  const spots = [
    ...centers.map((c) => ({ x: c.x * 1.7, y: c.y * 1.7 })),
    ...[[0, 1], [0, 2], [1, 2]].map(([a, b]) => ({ x: (centers[a].x + centers[b].x) * 0.95, y: (centers[a].y + centers[b].y) * 0.95 })),
    { x: 0, y: 0 },
  ];
  const totals = [[0, 3, 4, 6], [1, 3, 5, 6], [2, 4, 5, 6]].map((ids) => ids.reduce((sum, id) => sum + counts[id], 0));
  const bottom = -1.75;
  const top = 1.35;
  const span = (top - bottom) * VENN_ASPECT;
  const circle = { alpha: "45", showValues: "1" };
  // See-through bubbles: one series shows the counts, and the other holds the places of the names. FusionCharts has one
  // size for all of a chart's values, which the counts take, so the names are annotations pinned to their bubbles.
  const count = { seriesname: "Counts", alpha: "0", showValues: "1", includeInLegend: "0" };
  const place = { seriesname: "Names", alpha: "0", showValues: "0", includeInLegend: "0" };
  const names = [...sets, "Circles not to scale"];
  const places = [...centers.map((c) => ({ x: c.x * 3.4, y: c.y * 2.7 })), { x: 1.6, y: bottom + 0.12 }];
  const text = { type: "text", bold: "1", fontSize: "13", color: ctx.ink.text };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...blankAxes,
          ...copyAttrs(set.copy),
          xAxisMinValue: (-span / 2).toFixed(3),
          xAxisMaxValue: (span / 2).toFixed(3),
          yAxisMinValue: String(bottom),
          yAxisMaxValue: String(top),
          bubbleScale: ((VENN_FIT * radius) / (top - bottom)).toFixed(3),
          showLegend: "0",
          showPlotBorder: "0",
          valueFontColor: ctx.ink.text,
          valueFontSize: "28",
          valueFontBold: "1",
        }),
        dataset: [
          ...sets.map((name, i) => ({
            seriesname: name,
            color: colors[i],
            ...circle,
            data: [{ x: centers[i].x.toFixed(3), y: centers[i].y.toFixed(3), z: "100", displayValue: "\u200b", toolText: `<b>${name}</b><br/>${countries(totals[i])}` }],
          })),
          {
            ...count,
            data: spots.map((s, i) => ({
              x: s.x.toFixed(3),
              y: s.y.toFixed(3),
              z: "0.01",
              displayValue: String(counts[i]),
              toolText: `<b>${regions[i]}</b><br/>${countries(counts[i])}<br/>${members[i].join("<br/>")}`,
            })),
          },
          {
            ...place,
            data: places.map((s) => ({ x: s.x.toFixed(3), y: s.y.toFixed(3), z: "0.01", toolText: " " })),
          },
        ],
        annotations: {
          groups: [
            {
              id: "names",
              showBelow: "0",
              items: names.map((name, i) => ({ ...text, text: name, x: `$dataset.4.set.${i}.x`, y: `$dataset.4.set.${i}.y` })),
            },
          ],
        },
      },
      code: {
        before: [
          `const sets = ${list(sets)};`,
          "const regions = [",
          ...regions.map((r) => `  ${json(r)},`),
          "];",
          "const members = [",
          ...members.map((m) => `  ${list(m)},`),
          "];",
          `const colors = ${list(colors)};`,
          `const circle = ${json(circle)};`,
          `const count = ${json(count)};`,
          `const place = ${json(place)};`,
          `const names = ${list(names)};`,
          `const text = ${json(text)};`,
          'const countries = (n = 0) => `${n} ${n === 1 ? "country" : "countries"}`;',
          "const counts = members.map((m) => m.length);",
          "const centers = sets.map((_, i) => {",
          "  const angle = (Math.PI * (150 - 120 * i)) / 180;",
          "  return { x: 0.577 * Math.cos(angle), y: 0.577 * Math.sin(angle) };",
          "});",
          "const spots = [",
          "  ...centers.map((c) => ({ x: c.x * 1.7, y: c.y * 1.7 })),",
          "  ...[[0, 1], [0, 2], [1, 2]].map(([a, b]) => ({ x: (centers[a].x + centers[b].x) * 0.95, y: (centers[a].y + centers[b].y) * 0.95 })),",
          "  { x: 0, y: 0 },",
          "];",
          "const totals = [[0, 3, 4, 6], [1, 3, 5, 6], [2, 4, 5, 6]].map((ids) => ids.reduce((sum, id) => sum + counts[id], 0));",
          `const bottom = ${bottom};`,
          "const places = [...centers.map((c) => ({ x: c.x * 3.4, y: c.y * 2.7 })), { x: 1.6, y: bottom + 0.12 }];",
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    ...sets.map((name, i) => ({",
            "      seriesname: name,",
            "      color: colors[i],",
            "      ...circle,",
            '      data: [{ x: centers[i].x.toFixed(3), y: centers[i].y.toFixed(3), z: "100", displayValue: "\\u200b", toolText: `<b>${name}</b><br/>${countries(totals[i])}` }],',
            "    })),",
            "    {",
            "      ...count,",
            "      data: spots.map((s, i) => ({",
            "        x: s.x.toFixed(3),",
            "        y: s.y.toFixed(3),",
            '        z: "0.01",',
            "        displayValue: String(counts[i]),",
            '        toolText: `<b>${regions[i]}</b><br/>${countries(counts[i])}<br/>${members[i].join("<br/>")}`,',
            "      })),",
            "    },",
            "    {",
            "      ...place,",
            '      data: places.map((s) => ({ x: s.x.toFixed(3), y: s.y.toFixed(3), z: "0.01", toolText: " " })),',
            "    },",
            "  ]",
          ].join("\n"),
          annotations: [
            "{",
            "    groups: [",
            "      {",
            '        id: "names",',
            '        showBelow: "0",',
            "        items: names.map((name, i) => ({ ...text, text: name, x: `$dataset.4.set.${i}.x`, y: `$dataset.4.set.${i}.y` })),",
            "      },",
            "    ],",
            "  }",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}. The circles show the overlaps; their sizes are not to scale.`,
      [set.copy.category, "Countries", "Which"],
      regions.map((r, i) => [r, String(counts[i]), members[i].join(", ")]),
    ),
    ...cited(set),
  };
};

/** Each link is a half circle from one name to the other, drawn as a line through 41 points; the dots take their world's colour. */
export const arc: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["arc-diagram"];
  const cast = [...set.data.cast];
  const worlds = [...set.data.worlds];
  const worldOf = [...set.data.worldOf];
  const links = set.data.links.map((l) => [...l]);
  const unit = set.copy.suffix;
  const arcColor = mix(surface(ctx.mode), ctx.palette[1], 0.8);
  const worldColors = [0, 2, 3, 5].map((k) => ctx.palette[k]);
  const degree = cast.map((_, i) => links.filter((l) => l[0] === i || l[1] === i).length);
  const points = (from: number, to: number) =>
    Array.from({ length: 41 }, (_, k) => {
      const angle = Math.PI * (1 - k / 40);
      const center = (from + to) / 2 + 1;
      const radius = Math.abs(to - from) / 2;
      return { x: (center + radius * Math.cos(angle)).toFixed(3), y: (radius * Math.sin(angle)).toFixed(3) };
    });
  const line = { includeInLegend: "0", drawLine: "1", drawAnchors: "1", anchorAlpha: "0", anchorBgAlpha: "0", anchorRadius: "4", color: arcColor };
  const node = { anchorSides: "0", anchorRadius: "7", anchorAlpha: "100", anchorBgAlpha: "100", anchorBorderColor: surface(ctx.mode), anchorBorderThickness: "2" };
  const label = { seriesname: "Names", includeInLegend: "0", drawAnchors: "0", showValues: "1" };
  const fmt = unitText(set.copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...blankAxes,
          ...copyAttrs(set.copy, false),
          xAxisMinValue: "0.4",
          xAxisMaxValue: String(cast.length + 0.6),
          yAxisMinValue: "-1",
          yAxisMaxValue: "6",
          showLegend: "1",
          valueFontColor: ctx.ink.label,
          valueFontSize: "12",
        }),
        dataset: [
          ...links.map(([from, to, replies]) => ({
            seriesname: `${cast[from]} and ${cast[to]}`,
            ...line,
            lineThickness: String(1 + replies / 6),
            data: points(from, to).map((p) => ({ ...p, toolText: `<b>${cast[from]} and ${cast[to]}</b><br/>${replies}${unit}` })),
          })),
          ...worlds.map((world, w) => ({
            seriesname: world,
            ...node,
            color: worldColors[w],
            anchorBgColor: worldColors[w],
            data: cast.flatMap((name, i) => (worldOf[i] === w ? [{ x: String(i + 1), y: "0", toolText: `<b>${name}</b><br/>${world}, linked to ${degree[i]} others` }] : [])),
          })),
          { ...label, data: cast.map((name, i) => ({ x: String(i + 1), y: "-0.6", displayValue: name })) },
        ],
      },
      code: {
        before: [
          `const cast = ${list(cast)};`,
          `const worlds = ${list(worlds)};`,
          `const worldOf = ${list(worldOf)};`,
          `const links = [\n${links.map((l) => `  [${l.join(", ")}],`).join("\n")}\n];`,
          `const worldColors = ${list(worldColors)};`,
          `const line = ${json(line)};`,
          `const node = ${json(node)};`,
          `const label = ${json(label)};`,
          "const degree = cast.map((_, i) => links.filter((l) => l[0] === i || l[1] === i).length);",
          "const points = (from = 0, to = 0) =>",
          "  Array.from({ length: 41 }, (_, k) => {",
          "    const angle = Math.PI * (1 - k / 40);",
          "    const center = (from + to) / 2 + 1;",
          "    const radius = Math.abs(to - from) / 2;",
          "    return { x: (center + radius * Math.cos(angle)).toFixed(3), y: (radius * Math.sin(angle)).toFixed(3) };",
          "  });",
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    ...links.map(([from, to, replies]) => ({",
            "      seriesname: `${cast[from]} and ${cast[to]}`,",
            "      ...line,",
            "      lineThickness: String(1 + replies / 6),",
            `      data: points(from, to).map((p) => ({ ...p, toolText: \`<b>\${cast[from]} and \${cast[to]}</b><br/>\${replies}${unit}\` })),`,
            "    })),",
            "    ...worlds.map((world, w) => ({",
            "      seriesname: world,",
            "      ...node,",
            "      color: worldColors[w],",
            "      anchorBgColor: worldColors[w],",
            '      data: cast.flatMap((name, i) => (worldOf[i] === w ? [{ x: String(i + 1), y: "0", toolText: `<b>${name}</b><br/>${world}, linked to ${degree[i]} others` }] : [])),',
            "    })),",
            '    { ...label, data: cast.map((name, i) => ({ x: String(i + 1), y: "-0.6", displayValue: name })) },',
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: the ${links.length} pairs who reply to each other most.`,
      ["Character", "With", "Replies"],
      links.map(([a, b, n]) => [cast[a], cast[b], fmt(n)]),
    ),
    ...cited(set),
  };
};

/** Plot width over height in the radial tree's frame at full size: the rings are drawn narrower across so they come out round. */
const TREE_ASPECT = 1.44;
const RINGS = [0, 0.31, 0.62, 0.92];
/** The middle of the tree and the reach of its largest ring, in axis units: only the lower half has names on the last ring. */
const [TREE_Y, TREE_REACH] = [55, 52];
/** Pixels to one axis unit across and down at full size, which turns the width of a name into axis units. */
const TREE_PIXELS = [5.3, 3.55];
/** A name sits outside its dot. A dot with branches of its own puts its name in the gap between them, at this angle in degrees. */
const NAME_ANGLES: Record<string, number> = {
  "Rocky planets": -20,
  Earth: 12,
  "Gas giants": -20,
  Jupiter: 120,
  Saturn: 170,
  "Ice giants": -60,
  Uranus: -30,
  Neptune: 250,
  "Dwarf planets": 220,
  Pluto: 190,
};

/** Every end point gets an equal share of the circle; each branch sits in the middle of the share its end points cover. */
export const radialTree: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["radial-tree"];
  const nodes = set.data.nodes;
  const isLeaf = nodes.map((_, i) => !nodes.some((n) => n.parent === i));
  const leaves = isLeaf.filter(Boolean).length;
  const first = nodes.map(() => leaves);
  const last = nodes.map(() => -1);
  let k = 0;
  nodes.forEach((_, i) => {
    if (isLeaf[i]) {
      first[i] = k;
      last[i] = k;
      k += 1;
    }
  });
  for (let i = nodes.length - 1; i > 0; i--) {
    const p = nodes[i].parent;
    first[p] = Math.min(first[p], first[i]);
    last[p] = Math.max(last[p], last[i]);
  }
  const depth = nodes.map(() => 0);
  nodes.forEach((n, i) => {
    if (i > 0) depth[i] = depth[n.parent] + 1;
  });
  const branch = nodes.map((_, i) => {
    let b = i;
    while (b > 0 && nodes[b].parent > 0) b = nodes[b].parent;
    return b;
  });
  const children = nodes.map((_, i) => nodes.filter((n) => n.parent === i).length);
  const places = nodes.map((_, i) => {
    const angle = Math.PI / 2 - (Math.PI * (first[i] + last[i] + 1)) / leaves;
    const r = RINGS[depth[i]];
    return { angle, x: 50 + (TREE_REACH / TREE_ASPECT) * r * Math.cos(angle), y: TREE_Y + TREE_REACH * r * Math.sin(angle) };
  });
  const tips = nodes.map((n, i) => {
    if (n.km) return `<b>${n.name}</b><br/>Moon of ${nodes[n.parent].name}<br/>${n.km.toLocaleString("en-US")} km across`;
    if (depth[i] === 2) return `<b>${n.name}</b><br/>${nodes[n.parent].name}<br/>${children[i] || "No"} ${children[i] === 1 ? "moon" : "moons"} over 1,000 km`;
    return `<b>${n.name}</b><br/>${children[i]} ${depth[i] ? "worlds" : "groups"}`;
  });
  const divisions = nodes.map((_, i) => i).filter((i) => depth[i] === 1);
  const colors = divisions.map((_, n) => ctx.palette[n]);
  const line = { stdThickness: "1.5", color: mix(surface(ctx.mode), ctx.ink.subtext, 0.55), alpha: "100" };
  const sizes = [22, 13, 9, 6];
  const names = nodes.map((n, i) => (n.name in NAME_ANGLES ? (NAME_ANGLES[n.name] * Math.PI) / 180 : places[i].angle));
  const fmt = unitText(set.copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...blankAxes,
          ...copyAttrs(set.copy),
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          viewMode: "1",
          showFormBtn: "0",
          is3D: "0",
          showLegend: "0",
          baseFontSize: "11",
        }),
        dataset: [
          {
            data: nodes.map((n, i) => ({
              id: String(i),
              label: " ",
              x: places[i].x.toFixed(2),
              y: places[i].y.toFixed(2),
              radius: String(sizes[depth[i]]),
              shape: "circle",
              color: i === 0 ? ctx.ink.label : colors[divisions.indexOf(branch[i])],
              toolText: tips[i],
            })),
          },
        ],
        connectors: [{ ...line, connector: nodes.slice(1).map((n, i) => ({ from: String(n.parent), to: String(i + 1), arrowAtStart: "0", arrowAtEnd: "0" })) }],
        labels: {
          label: nodes.map((n, i) => {
            const words = depth[i] === 1 ? n.name.split(" ") : [n.name];
            const side = names[i];
            // Half the name's box and the dot's radius, in pixels; the Sun's name fits inside its dot.
            const out = i === 0 ? [0, 0] : [Math.max(...words.map((w) => w.length)) * 3.2, words.length * 6.5].map((half) => half + sizes[depth[i]] + 4);
            return {
              text: words.join("{br}"),
              x: (places[i].x + (Math.cos(side) * out[0]) / TREE_PIXELS[0]).toFixed(2),
              y: (places[i].y + (Math.sin(side) * out[1]) / TREE_PIXELS[1]).toFixed(2),
              fontSize: depth[i] < 2 ? "12" : "11",
              color: i === 0 ? surface(ctx.mode) : ctx.ink.label,
              allowDrag: "0",
            };
          }),
        },
      },
      code: {
        before: [
          "const nodes = [",
          ...nodes.map((n) => `  { name: ${json(n.name)}, parent: ${n.parent}${n.km ? `, km: ${n.km}` : ""} },`),
          "];",
          `const colors = ${list(colors)};`,
          `const rootColor = ${json(ctx.ink.label)};`,
          `const textColor = ${json(ctx.ink.label)};`,
          `const line = ${json(line)};`,
          `const rings = ${list(RINGS)};`,
          `const sizes = ${list(sizes)};`,
          `const aspect = ${TREE_ASPECT};`,
          `const [middle, reach] = [${TREE_Y}, ${TREE_REACH}];`,
          `const pixels = ${list(TREE_PIXELS)};`,
          `const sunText = ${json(surface(ctx.mode))};`,
          // A Map, as strict TypeScript won't index a plain object by any string.
          `const nameAngles = new Map(Object.entries(${json(NAME_ANGLES)}));`,
          "const isLeaf = nodes.map((_, i) => !nodes.some((n) => n.parent === i));",
          "const leaves = isLeaf.filter(Boolean).length;",
          "const first = nodes.map(() => leaves);",
          "const last = nodes.map(() => -1);",
          "let k = 0;",
          "nodes.forEach((_, i) => {",
          "  if (isLeaf[i]) {",
          "    first[i] = k;",
          "    last[i] = k;",
          "    k += 1;",
          "  }",
          "});",
          "for (let i = nodes.length - 1; i > 0; i--) {",
          "  const p = nodes[i].parent;",
          "  first[p] = Math.min(first[p], first[i]);",
          "  last[p] = Math.max(last[p], last[i]);",
          "}",
          "const depth = nodes.map(() => 0);",
          "nodes.forEach((n, i) => {",
          "  if (i > 0) depth[i] = depth[n.parent] + 1;",
          "});",
          "const branch = nodes.map((_, i) => {",
          "  let b = i;",
          "  while (b > 0 && nodes[b].parent > 0) b = nodes[b].parent;",
          "  return b;",
          "});",
          "const children = nodes.map((_, i) => nodes.filter((n) => n.parent === i).length);",
          "const divisions = nodes.map((_, i) => i).filter((i) => depth[i] === 1);",
          "const places = nodes.map((_, i) => {",
          "  const angle = Math.PI / 2 - (Math.PI * (first[i] + last[i] + 1)) / leaves;",
          "  const r = rings[depth[i]];",
          "  return { angle, x: 50 + (reach / aspect) * r * Math.cos(angle), y: middle + reach * r * Math.sin(angle) };",
          "});",
          "const names = nodes.map((n, i) => {",
          "  const degrees = nameAngles.get(n.name);",
          "  return degrees === undefined ? places[i].angle : (degrees * Math.PI) / 180;",
          "});",
          "const tips = nodes.map((n, i) => {",
          '  if (n.km) return `<b>${n.name}</b><br/>Moon of ${nodes[n.parent].name}<br/>${n.km.toLocaleString("en-US")} km across`;',
          '  if (depth[i] === 2) return `<b>${n.name}</b><br/>${nodes[n.parent].name}<br/>${children[i] || "No"} ${children[i] === 1 ? "moon" : "moons"} over 1,000 km`;',
          '  return `<b>${n.name}</b><br/>${children[i]} ${depth[i] ? "worlds" : "groups"}`;',
          "});",
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    {",
            "      data: nodes.map((n, i) => ({",
            "        id: String(i),",
            '        label: " ",',
            "        x: places[i].x.toFixed(2),",
            "        y: places[i].y.toFixed(2),",
            "        radius: String(sizes[depth[i]]),",
            '        shape: "circle",',
            "        color: i === 0 ? rootColor : colors[divisions.indexOf(branch[i])],",
            "        toolText: tips[i],",
            "      })),",
            "    },",
            "  ]",
          ].join("\n"),
          connectors: '[{ ...line, connector: nodes.slice(1).map((n, i) => ({ from: String(n.parent), to: String(i + 1), arrowAtStart: "0", arrowAtEnd: "0" })) }]',
          labels: [
            "{",
            "    label: nodes.map((n, i) => {",
            '      const words = depth[i] === 1 ? n.name.split(" ") : [n.name];',
            "      const side = names[i];",
            "      const out = i === 0 ? [0, 0] : [Math.max(...words.map((w) => w.length)) * 3.2, words.length * 6.5].map((half) => half + sizes[depth[i]] + 4);",
            "      return {",
            '        text: words.join("{br}"),',
            "        x: (places[i].x + (Math.cos(side) * out[0]) / pixels[0]).toFixed(2),",
            "        y: (places[i].y + (Math.sin(side) * out[1]) / pixels[1]).toFixed(2),",
            '        fontSize: depth[i] < 2 ? "12" : "11",',
            "        color: i === 0 ? sunText : textColor,",
            '        allowDrag: "0",',
            "      };",
            "    }),",
            "  }",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: every planet and dwarf planet, with its moons over 1,000 km across.`,
      ["Group", "World", "Moon", "Diameter"],
      nodes.flatMap((n, i) => {
        if (depth[i] !== 2) return [];
        const moons = nodes.filter((m) => m.parent === i);
        const group = nodes[n.parent].name;
        return moons.length ? moons.map((m) => [group, n.name, m.name, fmt(m.km ?? null)]) : [[group, n.name, "–", "–"]];
      }),
    ),
    ...cited(set),
  };
};
