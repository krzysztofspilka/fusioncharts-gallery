import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { list, longList } from "@/lib/builders/creative-shared";
import { table, type Attrs, type Builder } from "@/lib/builders/shared";
import { CAPTION_ROOM, inks, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_SHAPES } from "@/lib/real-data/custom-shapes";

/*
 * Violin Plot: the body mass of every penguin of each species, smoothed into a density curve with a Gaussian kernel
 * and drawn as a mirrored filled path. The axis, grid, quartile bar and median dot are drawn too.
 */

const BANDWIDTH = 140;
/** How far each curve runs past the lightest and heaviest bird, and the distance between its points, in grams. */
const [PAD, STEP] = [200, 20];
const TICKS = [2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500];
/** Where each violin's centre sits, how far apart they are, and how wide each one is at its widest. */
const [FIRST, GAP, HALF] = [178, 216, 80];

const y = (g = 0) => 404 - (g - 2500) * 0.075;

/** The value a share `p` of the way through sorted values, between the two nearest ones: the usual quartiles. */
function quantile(sorted: number[], p: number) {
  const k = (sorted.length - 1) * p;
  const f = Math.floor(k);
  return sorted[f] + (sorted[Math.min(f + 1, sorted.length - 1)] - sorted[f]) * (k - f);
}

interface Violin {
  name: string;
  path: string;
  values: number[];
  q1: number;
  median: number;
  q3: number;
  peaks: number[];
}

/** The same steps as the printed code: density, then the outline of each violin. */
function violins(species: string[], masses: number[][]): Violin[] {
  return species.map((name, i) => {
    const center = FIRST + i * GAP;
    const values = [...masses[i]].sort((a, b) => a - b);
    const from = values[0] - PAD;
    const steps = Math.floor((values[values.length - 1] + PAD - from) / STEP) + 1;
    const curve = Array.from({ length: steps }, (_, k) => {
      const g = from + k * STEP;
      return [g, values.reduce((sum, v) => sum + Math.exp(-(((g - v) / BANDWIDTH) ** 2) / 2), 0)];
    });
    const peak = Math.max(...curve.map(([, d]) => d));
    const side = (sign = 1) => curve.map(([g, d]) => `${(center + sign * (d / peak) * HALF).toFixed(1)},${y(g).toFixed(1)}`);
    const path = `M${[...side(-1), ...side(1).reverse()].join("L")}Z`;
    // The bulges for the data summary: local highs of the curve that reach at least a sixth of the highest.
    const peaks = curve
      .filter(([, d], k) => k > 0 && k < curve.length - 1 && d > curve[k - 1][1] && d >= curve[k + 1][1] && d > peak / 6)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([g]) => Math.round(g))
      .sort((a, b) => a - b);
    return { name, path, values, q1: quantile(values, 0.25), median: quantile(values, 0.5), q3: quantile(values, 0.75), peaks };
  });
}

const CODE = [
  "const grams = (g = 0) => `${g.toLocaleString(\"en-US\")} g`;",
  "const quantile = (sorted = [0], p = 0) => {",
  "  const k = (sorted.length - 1) * p;",
  "  const f = Math.floor(k);",
  "  return sorted[f] + (sorted[Math.min(f + 1, sorted.length - 1)] - sorted[f]) * (k - f);",
  "};",
  "const items = [",
  "  ...ticks.flatMap((g) => [",
  '    { id: `grid${g}`, type: "line", x: "70", y: y(g).toFixed(1), tox: "720", toy: y(g).toFixed(1), color: grid, thickness: "1" },',
  "    text(`tick${g}`, grams(g), 38, y(g), 11, { color: muted }),",
  "  ]),",
  "  ...species.flatMap((name, i) => {",
  `    const center = ${FIRST} + i * ${GAP};`,
  "    const values = [...masses[i]].sort((a, b) => a - b);",
  `    const from = values[0] - ${PAD};`,
  `    const steps = Math.floor((values[values.length - 1] + ${PAD} - from) / ${STEP}) + 1;`,
  "    const curve = Array.from({ length: steps }, (_, k) => {",
  `      const g = from + k * ${STEP};`,
  "      return [g, values.reduce((sum, v) => sum + Math.exp(-(((g - v) / bandwidth) ** 2) / 2), 0)];",
  "    });",
  "    const peak = Math.max(...curve.map(([, d]) => d));",
  `    const side = (sign = 1) => curve.map(([g, d]) => \`\${(center + sign * (d / peak) * ${HALF}).toFixed(1)},\${y(g).toFixed(1)}\`);`,
  '    const path = `M${[...side(-1), ...side(1).reverse()].join("L")}Z`;',
  "    const [q1, median, q3] = [quantile(values, 0.25), quantile(values, 0.5), quantile(values, 0.75)];",
  "    const tip = `<b>${name}</b><br>${values.length} penguins<br>Median: ${grams(median)}<br>Middle half: ${grams(q1)} to ${grams(q3)}`;",
  "    return [",
  '      { id: `violin${i}`, type: "path", path, fillcolor: colors[i], color: colors[i], alpha: "45", tooltext: tip },',
  '      { id: `edge${i}`, type: "path", path, fillcolor: colors[i], thickness: "1.5" },',
  "      {",
  '        id: `box${i}`, type: "rectangle", x: (center - 5).toFixed(1), y: y(q3).toFixed(1), tox: (center + 5).toFixed(1), toy: y(q1).toFixed(1),',
  '        fillcolor: ink, color: ink, showborder: "0", radius: "2", tooltext: tip,',
  "      },",
  '      { id: `median${i}`, type: "circle", x: String(center), y: y(median).toFixed(1), radius: "4", fillcolor: surface, color: surface, showborder: "0", tooltext: tip },',
  '      text(`species${i}`, name, center, 428, 13, { bold: "1" }),',
  "    ];",
  "  }),",
  `  text("axis", "Body mass", 20, ${CAPTION_ROOM + 14}, 12, { align: "left", bold: "1" }),`,
  `  text("smoothing", \`Gaussian kernel, bandwidth \${grams(bandwidth)}\`, 720, ${CAPTION_ROOM + 14}, 11, { align: "right", color: muted }),`,
  "];",
].join("\n");

export const violinPlot: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["violin-plot"];
  const species = set.data.groups;
  const masses = set.data.values;
  const grams = unitText(set.copy);
  const c = inks(ctx);
  const text = textMaker(c.label);
  const colors = [ctx.palette[1], ctx.palette[4], ctx.palette[2]];
  const shapes = violins(species, masses);
  const items: Attrs[] = [
    ...TICKS.flatMap((g) => [
      { id: `grid${g}`, type: "line", x: "70", y: y(g).toFixed(1), tox: "720", toy: y(g).toFixed(1), color: c.grid, thickness: "1" },
      text(`tick${g}`, grams(g), 38, y(g), 11, { color: c.muted }),
    ]),
    ...shapes.flatMap((v, i) => {
      const center = FIRST + i * GAP;
      const tip = `<b>${v.name}</b><br>${v.values.length} penguins<br>Median: ${grams(v.median)}<br>Middle half: ${grams(v.q1)} to ${grams(v.q3)}`;
      return [
        { id: `violin${i}`, type: "path", path: v.path, fillcolor: colors[i], color: colors[i], alpha: "45", tooltext: tip },
        { id: `edge${i}`, type: "path", path: v.path, fillcolor: colors[i], thickness: "1.5" },
        {
          id: `box${i}`,
          type: "rectangle",
          x: (center - 5).toFixed(1),
          y: y(v.q3).toFixed(1),
          tox: (center + 5).toFixed(1),
          toy: y(v.q1).toFixed(1),
          fillcolor: c.text,
          color: c.text,
          showborder: "0",
          radius: "2",
          tooltext: tip,
        },
        { id: `median${i}`, type: "circle", x: String(center), y: y(v.median).toFixed(1), radius: "4", fillcolor: c.surface, color: c.surface, showborder: "0", tooltext: tip },
        text(`species${i}`, v.name, center, 428, 13, { bold: "1" }),
      ];
    }),
    text("axis", "Body mass", 20, CAPTION_ROOM + 14, 12, { align: "left", bold: "1" }),
    text("smoothing", `Gaussian kernel, bandwidth ${grams(BANDWIDTH)}`, 720, CAPTION_ROOM + 14, 11, { align: "right", color: c.muted }),
  ];
  const before = [
    `const species = ${list(species)};`,
    "const masses = [",
    ...masses.map((m) => `  ${longList(m, 15, 4)},`),
    "];",
    `const colors = ${list(colors)};`,
    `const ink = "${c.text}";`,
    `const label = "${c.label}";`,
    `const muted = "${c.muted}";`,
    `const grid = "${c.grid}";`,
    `const surface = "${c.surface}";`,
    `const bandwidth = ${BANDWIDTH};`,
    `const ticks = ${list(TICKS)};`,
    "",
    "const y = (g = 0) => 404 - (g - 2500) * 0.075;",
    TEXT_CODE,
    "",
    CODE,
  ].join("\n");
  const count = shapes.reduce((sum, v) => sum + v.values.length, 0);
  const peaked = shapes.filter((v) => v.peaks.length > 1);
  // Species with one peak, grouped by median, so two that share one are named together.
  const medians = [...new Set(shapes.filter((v) => v.peaks.length < 2).map((v) => v.median))];
  const single = medians.map((median) => ({ names: shapes.filter((v) => v.peaks.length < 2 && v.median === median).map((v) => v.name), median }));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: { before, fields: { annotations: ANNOTATIONS_CODE } },
      alt: `Violin plot of the body mass of ${count} adult penguins, by species. ${single
        .map((s) => `${s.names.join(" and ")} penguins ${s.names.length > 1 ? "both have" : "have"} a median of ${grams(s.median)}.`)
        .join(" ")} ${peaked.map((v) => `${v.name} penguins are heavier, with a median of ${grams(v.median)} and two peaks near ${grams(v.peaks[0])} and ${grams(v.peaks[1])}.`).join(" ")}`,
    },
    table: table(
      `${set.copy.caption}: body mass of ${count} adult penguins. The curves use a Gaussian kernel with a ${grams(BANDWIDTH)} bandwidth.`,
      ["Species", "Penguins", "Median", "Middle half", "Range", "Peaks"],
      shapes.map((v) => [
        v.name,
        String(v.values.length),
        grams(v.median),
        `${grams(v.q1)} to ${grams(v.q3)}`,
        `${grams(v.values[0])} to ${grams(v.values[v.values.length - 1])}`,
        v.peaks.map(grams).join(" and "),
      ]),
    ),
    ...cited(set),
  };
};
