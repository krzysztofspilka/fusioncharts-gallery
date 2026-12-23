import { hierarchy, type HierarchyNode } from "d3-hierarchy";
import { voronoiTreemap } from "d3-voronoi-treemap";
import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { json, list } from "@/lib/builders/creative-shared";
import { mix, table, type Attrs, type Builder, type Package } from "@/lib/builders/shared";
import { CAPTION_ROOM, inks, RANDOM_CODE, readableOn, seededRandom, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { CUSTOM_SHAPES } from "@/lib/real-data/custom-shapes";

/*
 * Voronoi Treemap: cells from d3-voronoi-treemap inside an ellipse, drawn as filled paths with outlines in the card
 * colour. The layout starts from random points of a fixed seed, so it is the same on every visit. This module and the
 * packages load only when the page opens.
 */

/**
 * In module snippets the two packages are imported by name and joined into `d3`; in the browser snippet their
 * scripts add the same functions to the global `d3`, so the code reads the same in both.
 */
const VORONOI_PACKAGES: Package[] = [
  { name: "d3-hierarchy", module: `import { hierarchy } from "d3-hierarchy";`, scripts: ["https://cdn.jsdelivr.net/npm/d3-hierarchy@3"] },
  {
    name: "d3-voronoi-treemap",
    module: `import { voronoiTreemap } from "d3-voronoi-treemap";\nconst d3 = { hierarchy, voronoiTreemap };`,
    scripts: [
      "https://cdn.jsdelivr.net/npm/d3-array@2",
      "https://cdn.jsdelivr.net/npm/d3-polygon@2",
      "https://cdn.jsdelivr.net/npm/d3-weighted-voronoi@1",
      "https://cdn.jsdelivr.net/npm/d3-dispatch@2",
      "https://cdn.jsdelivr.net/npm/d3-timer@2",
      "https://cdn.jsdelivr.net/npm/d3-voronoi-map@2",
      "https://cdn.jsdelivr.net/npm/d3-voronoi-treemap@1",
    ],
  },
];

interface Crop {
  name: string;
  value?: number;
  children?: Crop[];
}

type Cell = HierarchyNode<Crop> & { polygon: [number, number][] };

/** The ellipse the cells fill, below the caption, and the seed of the layout's random starting points. */
const [CX, CY, RX, RY] = [285, CAPTION_ROOM + 202, 250, 192];
const SEED = 9;
/** Cells smaller than this, in million bags, show their name on hover only. */
const SMALL = 2;
/** The legend's left edge and top. */
const [KEY_X, KEY_Y] = [566, CY - 96];

const outline = (polygon: number[][]) => `M${polygon.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`;

/** The centre of a polygon's area, where its label goes. */
function centroid(polygon: number[][]) {
  let area = 0;
  let x = 0;
  let y = 0;
  polygon.forEach(([x0, y0], i) => {
    const [x1, y1] = polygon[(i + 1) % polygon.length];
    const k = x0 * y1 - x1 * y0;
    area += k;
    x += (x0 + x1) * k;
    y += (y0 + y1) * k;
  });
  return [x / 3 / area, y / 3 / area];
}

const area = (polygon: number[][]) => Math.abs(polygon.reduce((sum, [x0, y0], i) => sum + x0 * polygon[(i + 1) % polygon.length][1] - polygon[(i + 1) % polygon.length][0] * y0, 0)) / 2;

const VORONOI_CODE = [
  "const ownValue = (d = { value: 0 }) => d.value ?? 0;",
  'const root = d3.hierarchy({ name: "Coffee", children: coffee }).sum(ownValue);',
  "const clip = Array.from({ length: 60 }, (_, i) => {",
  "  const a = (i / 60) * 2 * Math.PI;",
  "  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];",
  "});",
  "d3.voronoiTreemap().clip(clip).prng(random).maxIterationCount(200).convergenceRatio(0.005)(root);",
  "const total = Math.round((root.value ?? 0) * 10) / 10;",
  "",
  'const outline = (polygon = [[0, 0]]) => `M${polygon.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`;',
  "const centroid = (polygon = [[0, 0]]) => {",
  "  let area = 0;",
  "  let x = 0;",
  "  let y = 0;",
  "  polygon.forEach(([x0, y0], i) => {",
  "    const [x1, y1] = polygon[(i + 1) % polygon.length];",
  "    const k = x0 * y1 - x1 * y0;",
  "    area += k;",
  "    x += (x0 + x1) * k;",
  "    y += (y0 + y1) * k;",
  "  });",
  "  return [x / 3 / area, y / 3 / area];",
  "};",
  "const cells = [...root.children].flatMap((group, g) =>",
  "  [...group.children].map((cell, j) => ({",
  "    key: `${g}${j}`,",
  "    name: cell.data.name,",
  "    value: cell.value,",
  "    polygon: cell.polygon,",
  "    fill: fills[g][j],",
  "    ink: inks[g][j],",
  "    tip: `<b>${group.data.name}, ${cell.data.name}</b><br>${cell.value} M bags, ${Math.round((cell.value / total) * 1000) / 10}% of world production`,",
  "  })),",
  ");",
  "",
  "const items = [",
  '  ...cells.map((cell) => ({ id: `cell${cell.key}`, type: "path", path: outline(cell.polygon), fillcolor: cell.fill, color: cell.fill, tooltext: cell.tip })),',
  '  ...cells.map((cell) => ({ id: `edge${cell.key}`, type: "path", path: outline(cell.polygon), fillcolor: surface, thickness: "2.5" })),',
  `  ...cells.filter((cell) => cell.value >= ${SMALL}).flatMap((cell) => {`,
  "    const [x, y] = centroid(cell.polygon);",
  "    const size = Math.round(Math.min(16, 7 + Math.sqrt(cell.value) * 1.3));",
  "    return [",
  "      text(`name${cell.key}`, cell.name, x, y - 7, size, { color: cell.ink, tooltext: cell.tip }),",
  "      text(`value${cell.key}`, `${cell.value} M`, x, y + 9, Math.max(9, size - 3), { color: cell.ink, tooltext: cell.tip }),",
  "    ];",
  "  }),",
  `  text("legend", "Production by region", ${KEY_X}, ${KEY_Y}, 12, { align: "left", bold: "1" }),`,
  "  ...coffee.flatMap((group, g) => [",
  `    { id: \`key\${g}\`, type: "rectangle", x: "${KEY_X}", y: String(${KEY_Y + 16} + g * 40), tox: "${KEY_X + 16}", toy: String(${KEY_Y + 32} + g * 40), fillcolor: fills[g][0], color: fills[g][0], showborder: "0", radius: "2" },`,
  `    text(\`keyText\${g}\`, group.name, ${KEY_X + 24}, ${KEY_Y + 24} + g * 40, 11, { align: "left" }),`,
  `    text(\`keyValue\${g}\`, \`\${Math.round(group.children.reduce((sum, item) => sum + item.value, 0) * 10) / 10} M bags\`, ${KEY_X + 24}, ${KEY_Y + 39} + g * 40, 11, { align: "left", color: muted }),`,
  "  ]),",
  "];",
].join("\n");

const voronoiTreemapChart: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["voronoi-treemap"];
  const c = inks(ctx);
  const text = textMaker(c.label);
  const dark = ctx.mode === "dark";
  const coffee = set.data.regions.map((g) => ({ name: g.name, children: g.children.map(([name, value]) => ({ name, value })) }));
  const p = ctx.palette;
  const bases = [p[1], p[4], p[2], p[0]];
  const fills = coffee.map((g, gi) => g.children.map((_, j) => mix(bases[gi], dark ? c.surface : "#ffffff", j * (dark ? 0.12 : 0.14))));
  const inkOn = fills.map((row) => row.map(readableOn));
  const random = seededRandom(SEED);
  const root = hierarchy<Crop>({ name: "Coffee", children: coffee }).sum((d) => d.value ?? 0);
  const clip = Array.from({ length: 60 }, (_, i): [number, number] => {
    const a = (i / 60) * 2 * Math.PI;
    return [CX + RX * Math.cos(a), CY + RY * Math.sin(a)];
  });
  voronoiTreemap().clip(clip).prng(random).maxIterationCount(200).convergenceRatio(0.005)(root);
  const tenth = (v: number) => Math.round(v * 10) / 10;
  const total = tenth(root.value ?? 0);
  const cells = [...(root.children ?? [])].flatMap((group, g) =>
    [...(group.children ?? [])].map((node, j) => {
      const cell = node as Cell;
      const value = cell.value ?? 0;
      return {
        key: `${g}${j}`,
        group: group.data.name,
        name: cell.data.name,
        value,
        polygon: cell.polygon,
        fill: fills[g][j],
        ink: inkOn[g][j],
        tip: `<b>${group.data.name}, ${cell.data.name}</b><br>${value} M bags, ${Math.round((value / total) * 1000) / 10}% of world production`,
      };
    }),
  );
  const items: Attrs[] = [
    ...cells.map((cell) => ({ id: `cell${cell.key}`, type: "path", path: outline(cell.polygon), fillcolor: cell.fill, color: cell.fill, tooltext: cell.tip })),
    ...cells.map((cell) => ({ id: `edge${cell.key}`, type: "path", path: outline(cell.polygon), fillcolor: c.surface, thickness: "2.5" })),
    ...cells
      .filter((cell) => cell.value >= SMALL)
      .flatMap((cell) => {
        const [x, y] = centroid(cell.polygon);
        const size = Math.round(Math.min(16, 7 + Math.sqrt(cell.value) * 1.3));
        return [
          text(`name${cell.key}`, cell.name, x, y - 7, size, { color: cell.ink, tooltext: cell.tip }),
          text(`value${cell.key}`, `${cell.value} M`, x, y + 9, Math.max(9, size - 3), { color: cell.ink, tooltext: cell.tip }),
        ];
      }),
    text("legend", "Production by region", KEY_X, KEY_Y, 12, { align: "left", bold: "1" }),
    ...coffee.flatMap((group, g) => [
      { id: `key${g}`, type: "rectangle", x: String(KEY_X), y: String(KEY_Y + 16 + g * 40), tox: String(KEY_X + 16), toy: String(KEY_Y + 32 + g * 40), fillcolor: fills[g][0], color: fills[g][0], showborder: "0", radius: "2" },
      text(`keyText${g}`, group.name, KEY_X + 24, KEY_Y + 24 + g * 40, 11, { align: "left" }),
      text(`keyValue${g}`, `${tenth(group.children.reduce((sum, item) => sum + item.value, 0))} M bags`, KEY_X + 24, KEY_Y + 39 + g * 40, 11, { align: "left", color: c.muted }),
    ]),
  ];
  const totals = coffee.map((g) => ({ name: g.name, value: tenth(g.children.reduce((sum, item) => sum + item.value, 0)) })).sort((a, b) => b.value - a.value);
  const biggest = [...cells].sort((a, b) => b.value - a.value)[0];
  const allArea = cells.reduce((sum, cell) => sum + area(cell.polygon), 0);
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const coffeeCode = [
    "[",
    ...coffee.map((g) => `  { name: ${json(g.name)}, children: [${g.children.map((i) => `{ name: ${json(i.name)}, value: ${i.value} }`).join(", ")}] },`),
    "]",
  ].join("\n");
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: VORONOI_PACKAGES,
      code: {
        before: [
          `const coffee = ${coffeeCode};`,
          `const fills = ${json(fills).replace(/,/g, ", ")};`,
          `const inks = ${json(inkOn).replace(/,/g, ", ")};`,
          `const label = "${c.label}";`,
          `const muted = "${c.muted}";`,
          `const surface = "${c.surface}";`,
          `const [cx, cy, rx, ry] = ${list([CX, CY, RX, RY])};`,
          "",
          RANDOM_CODE(SEED),
          TEXT_CODE,
          "",
          VORONOI_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Voronoi treemap of the ${total} million 60 kg bags of coffee the world grew in 2024/25, in ${coffee.length} producing regions. ${totals[0].name} grows the most, ${totals[0].value} million bags. ${biggest.name} alone grows ${biggest.value} million, ${Math.round((biggest.value / total) * 100)}% of the world's coffee. Cell sizes are close to the values, not exact.`,
    },
    table: table(
      `${set.copy.caption}, in million 60 kg bags: ${total} million in all. The last column shows how much of the drawing each cell covers, which is close to its share but not exact.`,
      ["Region", "Country", "Production", "Share", "Share of area"],
      cells.map((cell) => [cell.group, cell.name, `${cell.value} M bags`, pct(cell.value / total), pct(area(cell.polygon) / allArea)]),
    ),
    ...cited(set),
  };
};

export const variants: Record<string, Builder> = {
  "voronoi-treemap": voronoiTreemapChart,
};
