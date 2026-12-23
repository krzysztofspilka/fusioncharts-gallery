import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { list } from "@/lib/builders/creative-shared";
import { num, table, type Attrs, type Builder } from "@/lib/builders/shared";
import { CAPTION_ROOM, inks, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_SHAPES } from "@/lib/real-data/custom-shapes";

/*
 * Curved Columns: one smooth filled path for each value, wide at the base and narrowing to a point at the value.
 * The axis and grid are drawn too.
 */

const TICKS = [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000];

const y = (v = 0) => 384 - v * 0.032;

/** One side of a column: from the base out at the given side, curving in to the top. */
const side = (center = 0, top = 0, sign = 1) =>
  Array.from({ length: 25 }, (_, j) => {
    const u = j / 24;
    const z = (1 - Math.cos(Math.PI * u)) / 2;
    return `${(center + sign * 58 * (1 - z)).toFixed(1)},${(384 - (384 - top) * u).toFixed(1)}`;
  });

const COLUMNS_CODE = [
  "const y = (v = 0) => 384 - v * 0.032;",
  "const side = (center = 0, top = 0, sign = 1) =>",
  "  Array.from({ length: 25 }, (_, j) => {",
  "    const u = j / 24;",
  "    const z = (1 - Math.cos(Math.PI * u)) / 2;",
  "    return `${(center + sign * 58 * (1 - z)).toFixed(1)},${(384 - (384 - top) * u).toFixed(1)}`;",
  "  });",
  "const metres = (v = 0) => `${v.toLocaleString(\"en-US\")} m`;",
  "",
  "const items = [",
  "  ...ticks.flatMap((v) => [",
  '    { id: `grid${v}`, type: "line", x: "60", y: y(v).toFixed(1), tox: "725", toy: y(v).toFixed(1), color: grid, thickness: "1" },',
  '    text(`tick${v}`, v.toLocaleString("en-US"), 34, y(v), 11, { color: muted }),',
  "  ]),",
  "  ...peaks.flatMap((peak, i) => {",
  "    const center = 110 + i * 94;",
  "    const top = y(heights[i]);",
  '    const path = `M${[...side(center, top, -1), ...side(center, top, 1).reverse().slice(1)].join("L")}Z`;',
  "    const tip = `<b>${peak}</b><br>${continents[i]}<br>${metres(heights[i])}`;",
  "    return [",
  '      { id: `peak${i}`, type: "path", path, fillcolor: colors[i], color: colors[i], alpha: "78", tooltext: tip },',
  '      text(`value${i}`, metres(heights[i]), center, top - 12, 13, { bold: "1", color: ink, tooltext: tip }),',
  "      text(`name${i}`, peak, center, 402, 12),",
  "      text(`continent${i}`, continents[i], center, 418, 10, { color: muted }),",
  "    ];",
  "  }),",
  `  text("axis", "Height above sea level (m)", 20, ${CAPTION_ROOM + 14}, 12, { align: "left", bold: "1" }),`,
  "];",
].join("\n");

export const curvedColumns: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["curved-columns"];
  const peaks = set.data.categories;
  const continents = set.data.detail.values;
  const heights = set.data.values;
  const metres = unitText(set.copy);
  const c = inks(ctx);
  const text = textMaker(c.label);
  const p = ctx.palette;
  const colors = [p[1], p[4], p[2], p[3], p[5], p[0], p[7]];
  const items: Attrs[] = [
    ...TICKS.flatMap((v) => [
      { id: `grid${v}`, type: "line", x: "60", y: y(v).toFixed(1), tox: "725", toy: y(v).toFixed(1), color: c.grid, thickness: "1" },
      text(`tick${v}`, num(v), 34, y(v), 11, { color: c.muted }),
    ]),
    ...peaks.flatMap((peak, i) => {
      const center = 110 + i * 94;
      const top = y(heights[i]);
      const path = `M${[...side(center, top, -1), ...side(center, top, 1).reverse().slice(1)].join("L")}Z`;
      const tip = `<b>${peak}</b><br>${continents[i]}<br>${metres(heights[i])}`;
      return [
        { id: `peak${i}`, type: "path", path, fillcolor: colors[i], color: colors[i], alpha: "78", tooltext: tip },
        text(`value${i}`, metres(heights[i]), center, top - 12, 13, { bold: "1", color: c.text, tooltext: tip }),
        text(`name${i}`, peak, center, 402, 12),
        text(`continent${i}`, continents[i], center, 418, 10, { color: c.muted }),
      ];
    }),
    text("axis", "Height above sea level (m)", 20, CAPTION_ROOM + 14, 12, { align: "left", bold: "1" }),
  ];
  const high = heights.indexOf(Math.max(...heights));
  const low = heights.indexOf(Math.min(...heights));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          `const peaks = ${list(peaks)};`,
          `const continents = ${list(continents)};`,
          `const heights = ${list(heights)};`,
          `const colors = ${list(colors)};`,
          `const ticks = ${list(TICKS)};`,
          `const ink = "${c.text}";`,
          `const label = "${c.label}";`,
          `const muted = "${c.muted}";`,
          `const grid = "${c.grid}";`,
          TEXT_CODE,
          COLUMNS_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Curved columns of the highest peak on each of the seven continents. ${peaks[high]} in ${continents[high]} is the highest at ${metres(heights[high])}, and ${peaks[low]} in ${continents[low]} the lowest at ${metres(heights[low])}. Read each column by its height, since the wide bases overlap.`,
    },
    table: table(
      `${set.copy.caption}, by height above sea level.`,
      ["Mountain", set.data.detail.head, "Height"],
      peaks.map((peak, i) => [peak, continents[i], metres(heights[i])]),
    ),
    ...cited(set),
  };
};
