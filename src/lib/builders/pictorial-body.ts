import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { json, list } from "@/lib/builders/creative-shared";
import { CUT_CODE, cut, MIRRORED_CODE, mirrored, pathOf, pointList, type Point } from "@/lib/builders/pictorial-shared";
import { table, type Attrs, type Builder } from "@/lib/builders/shared";
import { inks, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_PICTORIAL } from "@/lib/real-data/custom-pictorial";

/*
 * Pictorial Stacked: two human silhouettes, each filled with horizontal bands whose heights follow the shares of the
 * elements in the body, by weight in one and by number of atoms in the other. The silhouette is a hand-drawn outline,
 * mirrored and smoothed twice; each band is the silhouette cut to its rows, with a pixel of space above and below.
 */

/** The right half of the figure, from the top of the head down to between the legs, in a box 150 wide and 386 tall. */
const HALF: Point[] = [
  [0, 4], [15, 8], [26, 19], [30, 34], [26, 49], [17, 58], [13, 68], [14, 77], [32, 84], [50, 90], [60, 98], [64, 112],
  [67, 150], [71, 190], [73, 222], [75, 238], [70, 250], [62, 250], [59, 236], [57, 200], [53, 160], [49, 128], [46, 121],
  [45, 150], [42, 180], [46, 205], [50, 228], [49, 262], [44, 302], [43, 332], [38, 362], [42, 374], [44, 384], [12, 386],
  [13, 370], [15, 340], [13, 305], [10, 270], [6, 248], [0, 242],
];
/** The figures sit below the chart's title and source line, which take the top of the drawing. */
const TOP = 78;
const SCALE = 0.88;
const NAME_Y = 58;
/** The colour key between the figures, and the least space between two share labels. */
const KEY_X = 310;
const KEY_Y = 164;
const LABEL_GAP = 17;

/** Chaikin smoothing: every corner cut at a quarter of each side. */
const smooth = (points: Point[]): Point[] =>
  points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    return [
      [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
      [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],
    ];
  });

const BODY_CODE = [
  "const smooth = (points = [[0, 0]]) =>",
  "  points.flatMap((p, i) => {",
  "    const q = points[(i + 1) % points.length];",
  "    return [",
  "      [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],",
  "      [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],",
  "    ];",
  "  });",
  "const outline = smooth(smooth(mirrored(half)));",
  "const sum = (values = [0]) => values.reduce((total, v) => total + v, 0);",
  "",
  "const items = [",
  "  ...people.flatMap((person, k) => {",
  "    const shape = outline.map((p) => [person.x + p[0] * scale, top + p[1] * scale]);",
  "    const ys = shape.map((p) => p[1]);",
  "    const y0 = Math.min(...ys);",
  "    const height = Math.max(...ys) - y0;",
  "    const side = k === 0 ? -1 : 1;",
  "    const labelY = parts.map((_, i) => y0 + (height * (sum(person.shares.slice(0, i)) + person.shares[i] / 2)) / 100);",
  `    for (let i = labelY.length - 2; i >= 0; i--) labelY[i] = Math.min(labelY[i], labelY[i + 1] - ${LABEL_GAP});`,
  "    return parts.flatMap((part, i) => {",
  "      const from = y0 + (height * sum(person.shares.slice(0, i))) / 100;",
  "      const to = y0 + (height * sum(person.shares.slice(0, i + 1))) / 100;",
  "      const gap = Math.min(1, (to - from) / 6);",
  "      const band = cut(cut(shape, 1, from + gap, 1), 1, to - gap, -1);",
  "      const tip = `<b>${part}</b><br>${person.name}: ${person.shares[i]}${person.unit}`;",
  "      return [",
  '        { id: `band${k}${i}`, type: "path", path: pathOf([band]), fillcolor: colors[i], color: colors[i], thickness: "0.01", tooltext: tip },',
  '        text(`share${k}${i}`, `${person.shares[i]}%`, person.x + side * 80, labelY[i], 14, { bold: "1", color: ink, align: side < 0 ? "right" : "left", tooltext: tip }),',
  "      ];",
  "    });",
  "  }),",
  `  text("keyTitle", "Element", ${KEY_X + 60}, ${KEY_Y}, 13, { bold: "1", color: ink }),`,
  "  ...parts.flatMap((part, i) => [",
  `    { id: \`key\${i}\`, type: "rectangle", x: "${KEY_X}", y: String(${KEY_Y + 30} + i * 32), tox: "${KEY_X + 14}", toy: String(${KEY_Y + 44} + i * 32), radius: "3", fillcolor: colors[i] },`,
  `    text(\`keyLabel\${i}\`, part, ${KEY_X + 22}, ${KEY_Y + 37} + i * 32, 12, { align: "left" }),`,
  "  ]),",
  `  ...people.map((person, k) => text(\`name\${k}\`, person.name, person.x, ${NAME_Y}, 13, { bold: "1", color: ink })),`,
  "];",
].join("\n");

/** Two figures of the same body: one split by share of weight, the other by share of atoms, with the same five elements. */
export const pictorialStacked: Builder = (ctx) => {
  const set = CUSTOM_PICTORIAL["pictorial-stacked"];
  const { parts } = set.data;
  const c = inks(ctx);
  const text = textMaker(c.label);
  const p = ctx.palette;
  const colors = [p[3], p[7], p[2], p[5], p[11]];
  const people = set.data.people.map((person, k) => ({ ...person, x: k === 0 ? 190 : 550 }));
  const sum = (values: readonly number[]) => values.reduce((total, v) => total + v, 0);
  const outline = smooth(smooth(mirrored(HALF)));

  const items: Attrs[] = [
    ...people.flatMap((person, k) => {
      const shape = outline.map((q) => [person.x + q[0] * SCALE, TOP + q[1] * SCALE]);
      const ys = shape.map((q) => q[1]);
      const y0 = Math.min(...ys);
      const height = Math.max(...ys) - y0;
      const side = k === 0 ? -1 : 1;
      // Each share sits beside the middle of its band; thin bands at the feet push the labels above them upwards.
      const labelY = parts.map((_, i) => y0 + (height * (sum(person.shares.slice(0, i)) + person.shares[i] / 2)) / 100);
      for (let i = labelY.length - 2; i >= 0; i--) labelY[i] = Math.min(labelY[i], labelY[i + 1] - LABEL_GAP);
      return parts.flatMap((part, i) => {
        const from = y0 + (height * sum(person.shares.slice(0, i))) / 100;
        const to = y0 + (height * sum(person.shares.slice(0, i + 1))) / 100;
        // A pixel of space above and below each band, less for the thinnest bands so they still show.
        const gap = Math.min(1, (to - from) / 6);
        const band = cut(cut(shape, 1, from + gap, 1), 1, to - gap, -1);
        const tip = `<b>${part}</b><br>${person.name}: ${person.shares[i]}${person.unit}`;
        return [
          { id: `band${k}${i}`, type: "path", path: pathOf([band]), fillcolor: colors[i], color: colors[i], thickness: "0.01", tooltext: tip },
          text(`share${k}${i}`, `${person.shares[i]}%`, person.x + side * 80, labelY[i], 14, { bold: "1", color: c.text, align: side < 0 ? "right" : "left", tooltext: tip }),
        ];
      });
    }),
    text("keyTitle", "Element", KEY_X + 60, KEY_Y, 13, { bold: "1", color: c.text }),
    ...parts.flatMap((part, i) => [
      { id: `key${i}`, type: "rectangle", x: String(KEY_X), y: String(KEY_Y + 30 + i * 32), tox: String(KEY_X + 14), toy: String(KEY_Y + 44 + i * 32), radius: "3", fillcolor: colors[i] },
      text(`keyLabel${i}`, part, KEY_X + 22, KEY_Y + 37 + i * 32, 12, { align: "left" }),
    ]),
    ...people.map((person, k) => text(`name${k}`, person.name, person.x, NAME_Y, 13, { bold: "1", color: c.text })),
  ];

  const [weight, atoms] = set.data.people;
  const fmt = unitText(set.copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          `const parts = ${list(parts)};`,
          `const people = [\n${people.map((person) => `  { name: ${json(person.name)}, unit: ${json(person.unit)}, x: ${person.x}, shares: ${list(person.shares)} },`).join("\n")}\n];`,
          `const colors = ${list(colors)};`,
          `const half = ${pointList(HALF)};`,
          `const top = ${TOP};`,
          `const scale = ${SCALE};`,
          `const ink = "${c.text}";`,
          `const label = "${c.label}";`,
          TEXT_CODE,
          CUT_CODE,
          MIRRORED_CODE,
          "",
          BODY_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Two human figures filled with coloured bands, one for each element in the body. By weight, oxygen is the largest band at ${weight.shares[0]}%. Counted atom by atom, hydrogen is the largest at ${atoms.shares[2]}%, and oxygen falls to ${atoms.shares[0]}%.`,
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category, "Share of body weight", "Share of atoms"],
      parts.map((part, i) => [part, fmt(weight.shares[i]), fmt(atoms.shares[i])]),
    ),
    ...cited(set),
  };
};
