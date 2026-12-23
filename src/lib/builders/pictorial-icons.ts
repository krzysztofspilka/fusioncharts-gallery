import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { list } from "@/lib/builders/creative-shared";
import { CUT_CODE, cut, MIRRORED_CODE, mirrored, pathOf, pointList, type Point } from "@/lib/builders/pictorial-shared";
import { mix, surface, table, type Attrs, type Builder } from "@/lib/builders/shared";
import { inks, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { categoricalTable, cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_PICTORIAL } from "@/lib/real-data/custom-pictorial";

/*
 * Isotype Chart: a row of ten people for each measure, filled from the left to its share, so 74% fills seven people
 * and four tenths of the eighth. The part figure is the figure cut at that point, the rest of it stays grey.
 *
 * Pictorial Bar: one battery for each country, filled to its share. The fill is the inside of the battery cut at
 * its level.
 *
 * Both drawings start below the chart's title and source line, which take the top of the drawing.
 */

/* Isotype Chart */

/** The right half of a person's body below the head, 24 wide and 48 tall, from the neck down to between the legs. */
const BODY: Point[] = [
  [0, 15.5], [7.5, 15.5], [10.5, 16.8], [12, 19.5], [12, 30.5], [10.8, 32], [8.6, 31.5], [8.4, 46.5], [7.2, 48], [2.4, 48],
  [1.2, 46.5], [1, 34], [0, 33.5],
];

const ISOTYPE_CODE = [
  "const head = Array.from({ length: 16 }, (_, j) => [6.5 * Math.cos((j * Math.PI) / 8), 7 + 6.5 * Math.sin((j * Math.PI) / 8)]);",
  "const icon = [head, mirrored(body)];",
  "",
  "const items = [",
  '  text("note", "Each figure is 1 in 10 people", 716, 72, 12, { align: "right" }),',
  "  ...measures.flatMap((measure, r) => {",
  "    const top = 96 + r * 70;",
  "    const units = shares[r] / 10;",
  "    const parts = Array.from({ length: 10 }, (_, i) => {",
  "      const x = 252 + i * 36;",
  "      const shapes = icon.map((shape) => shape.map((p) => [x + p[0], top + p[1]]));",
  "      const filled = Math.min(1, Math.max(0, units - i));",
  "      const at = x - 12 + 24 * filled;",
  "      return {",
  "        on: shapes.map((shape) => cut(shape, 0, at, -1)).filter(() => filled > 0),",
  "        off: shapes.map((shape) => cut(shape, 0, at, 1)).filter(() => filled < 1),",
  "      };",
  "    });",
  "    const tip = `<b>${measure}</b><br>${shares[r]}%, about ${Math.round(units)} in 10, in ${years[r]}`;",
  "    return [",
  '      text(`measure${r}`, measure, 24, top + 24, 14, { align: "left", color: ink }),',
  '      { id: `on${r}`, type: "path", path: pathOf(parts.flatMap((part) => part.on)), fillcolor: colors[r], color: colors[r], thickness: "0.1", tooltext: tip },',
  '      { id: `off${r}`, type: "path", path: pathOf(parts.flatMap((part) => part.off)), fillcolor: empty, color: empty, thickness: "0.1", tooltext: tip },',
  '      text(`share${r}`, `${shares[r]}%`, 612, top + 16, 20, { bold: "1", color: ink, align: "left" }),',
  '      text(`ratio${r}`, `about ${Math.round(units)} in 10`, 612, top + 38, 12, { align: "left" }),',
  "    ];",
  "  }),",
  "];",
].join("\n");

/** If the world were 10 people: how many would have each everyday gain, one row of ten figures for each. */
export const isotypeChart: Builder = (ctx) => {
  const set = CUSTOM_PICTORIAL["isotype-chart"];
  const measures = [...set.data.categories];
  const shares = set.data.series[0].values;
  const years = set.data.detail.values;
  const fmt = unitText(set.copy);
  const c = inks(ctx);
  const text = textMaker(c.label);
  const p = ctx.palette;
  const colors = [p[0], p[1], p[2], p[3], p[5]];
  const empty = mix(c.surface, c.muted, ctx.mode === "dark" ? 0.38 : 0.24);
  const head: Point[] = Array.from({ length: 16 }, (_, j) => [6.5 * Math.cos((j * Math.PI) / 8), 7 + 6.5 * Math.sin((j * Math.PI) / 8)]);
  const icon = [head, mirrored(BODY)];

  const items: Attrs[] = [
    text("note", "Each figure is 1 in 10 people", 716, 72, 12, { align: "right" }),
    ...measures.flatMap((measure, r) => {
      const top = 96 + r * 70;
      const units = shares[r] / 10;
      const parts = Array.from({ length: 10 }, (_, i) => {
        const x = 252 + i * 36;
        const shapes = icon.map((shape) => shape.map((q) => [x + q[0], top + q[1]]));
        const filled = Math.min(1, Math.max(0, units - i));
        const at = x - 12 + 24 * filled;
        return {
          on: shapes.map((shape) => cut(shape, 0, at, -1)).filter(() => filled > 0),
          off: shapes.map((shape) => cut(shape, 0, at, 1)).filter(() => filled < 1),
        };
      });
      const tip = `<b>${measure}</b><br>${shares[r]}%, about ${Math.round(units)} in 10, in ${years[r]}`;
      return [
        text(`measure${r}`, measure, 24, top + 24, 14, { align: "left", color: c.text }),
        { id: `on${r}`, type: "path", path: pathOf(parts.flatMap((part) => part.on)), fillcolor: colors[r], color: colors[r], thickness: "0.1", tooltext: tip },
        { id: `off${r}`, type: "path", path: pathOf(parts.flatMap((part) => part.off)), fillcolor: empty, color: empty, thickness: "0.1", tooltext: tip },
        text(`share${r}`, `${shares[r]}%`, 612, top + 16, 20, { bold: "1", color: c.text, align: "left" }),
        text(`ratio${r}`, `about ${Math.round(units)} in 10`, 612, top + 38, 12, { align: "left" }),
      ];
    }),
  ];

  const last = measures.length - 1;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          `const measures = ${list(measures)};`,
          `const shares = ${list(shares)};`,
          `const years = ${list(years)};`,
          `const colors = ${list(colors)};`,
          `const empty = "${empty}";`,
          `const body = ${pointList(BODY, 7)};`,
          `const ink = "${c.text}";`,
          `const label = "${c.label}";`,
          TEXT_CODE,
          CUT_CODE,
          MIRRORED_CODE,
          "",
          ISOTYPE_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Rows of ten person icons, one row for each measure, filled in colour to the share of the world's people it covers. The rows run from ${fmt(shares[0])} for "${measures[0]}" down to ${fmt(shares[last])} for "${measures[last]}".`,
    },
    table: table(
      `${set.copy.caption}: the share of people with each measure.`,
      [set.copy.category, "Share", "About", set.data.detail.head],
      measures.map((m, r) => [m, fmt(shares[r]), `${Math.round(shares[r] / 10)} in 10`, years[r]]),
    ),
    ...cited(set),
  };
};

/* Pictorial Bar */

/** A rectangle with round corners as points, clockwise from the top right, seven to each corner. */
const roundRect = (x: number, y: number, w: number, h: number, r: number): Point[] =>
  [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180],
  ].flatMap((corner) =>
    Array.from({ length: 7 }, (_, j) => {
      const a = ((corner[2] + j * 15) * Math.PI) / 180;
      return [corner[0] + r * Math.cos(a), corner[1] + r * Math.sin(a)];
    }),
  );

const BATTERY_CODE = [
  "const roundRect = (x = 0, y = 0, w = 0, h = 0, r = 0) =>",
  "  [",
  "    [x + w - r, y + r, -90],",
  "    [x + w - r, y + h - r, 0],",
  "    [x + r, y + h - r, 90],",
  "    [x + r, y + r, 180],",
  "  ].flatMap((corner) =>",
  "    Array.from({ length: 7 }, (_, j) => {",
  "      const a = ((corner[2] + j * 15) * Math.PI) / 180;",
  "      return [corner[0] + r * Math.cos(a), corner[1] + r * Math.sin(a)];",
  "    }),",
  "  );",
  "",
  "const items = countries.flatMap((country, i) => {",
  "  const x = 100 + i * 108;",
  "  const inside = roundRect(x - 31, 135, 62, 236, 6);",
  "  const level = 135 + 236 * (1 - levels[i] / 100);",
  "  const tip = `<b>${country}</b><br>${levels[i]}% of new cars were battery-electric`;",
  "  return [",
  '    { id: `empty${i}`, type: "path", path: pathOf([inside]), fillcolor: tints[i], color: tints[i], thickness: "0.1", tooltext: tip },',
  '    { id: `charge${i}`, type: "path", path: pathOf([cut(inside, 1, level, 1)]), fillcolor: colors[i], color: colors[i], thickness: "0.1", tooltext: tip },',
  '    { id: `case${i}`, type: "path", path: pathOf([roundRect(x - 38, 128, 76, 250, 12)]), fillcolor: frame, thickness: "3" },',
  '    { id: `cap${i}`, type: "rectangle", x: String(x - 15), y: "116", tox: String(x + 15), toy: "129", radius: "4", fillcolor: frame },',
  '    text(`level${i}`, `${levels[i]}%`, x, 96, 16, { bold: "1", color: ink, tooltext: tip }),',
  "    text(`country${i}`, country, x, 404, 13),",
  "  ];",
  "});",
].join("\n");

/** Battery-electric share of new cars in six countries: each battery is filled to its country's share. */
export const pictorialBar: Builder = (ctx) => {
  const set = CUSTOM_PICTORIAL["pictorial-bar"];
  const countries = [...set.data.categories];
  const levels = set.data.series[0].values;
  const fmt = unitText(set.copy);
  const c = inks(ctx);
  const text = textMaker(c.label);
  const p = ctx.palette;
  const colors = [p[3], p[5], p[0], p[1], p[2], p[4]];
  const tints = colors.map((color) => mix(surface(ctx.mode), color, ctx.mode === "dark" ? 0.2 : 0.12));
  const frame = c.muted;

  const items: Attrs[] = countries.flatMap((country, i) => {
    const x = 100 + i * 108;
    const inside = roundRect(x - 31, 135, 62, 236, 6);
    const level = 135 + 236 * (1 - levels[i] / 100);
    const tip = `<b>${country}</b><br>${levels[i]}% of new cars were battery-electric`;
    return [
      { id: `empty${i}`, type: "path", path: pathOf([inside]), fillcolor: tints[i], color: tints[i], thickness: "0.1", tooltext: tip },
      { id: `charge${i}`, type: "path", path: pathOf([cut(inside, 1, level, 1)]), fillcolor: colors[i], color: colors[i], thickness: "0.1", tooltext: tip },
      { id: `case${i}`, type: "path", path: pathOf([roundRect(x - 38, 128, 76, 250, 12)]), fillcolor: frame, thickness: "3" },
      { id: `cap${i}`, type: "rectangle", x: String(x - 15), y: "116", tox: String(x + 15), toy: "129", radius: "4", fillcolor: frame },
      text(`level${i}`, `${levels[i]}%`, x, 96, 16, { bold: "1", color: c.text, tooltext: tip }),
      text(`country${i}`, country, x, 404, 13),
    ];
  });

  const most = levels.indexOf(Math.max(...levels));
  const least = levels.indexOf(Math.min(...levels));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          `const countries = ${list(countries)};`,
          `const levels = ${list(levels)};`,
          `const colors = ${list(colors)};`,
          `const tints = ${list(tints)};`,
          `const frame = "${frame}";`,
          `const ink = "${c.text}";`,
          `const label = "${c.label}";`,
          TEXT_CODE,
          CUT_CODE,
          "",
          BATTERY_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Six batteries, one for each country, filled to the share of new cars that were battery-electric in 2025. ${countries[most]} has the fullest battery, at ${fmt(levels[most])}. Of these six, ${countries[least]} has the lowest level, at ${fmt(levels[least])}.`,
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};
