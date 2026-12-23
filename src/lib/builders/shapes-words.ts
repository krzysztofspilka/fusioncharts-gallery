import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { list } from "@/lib/builders/creative-shared";
import { num, table, type Attrs, type Builder } from "@/lib/builders/shared";
import { CAPTION_ROOM } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_SHAPES } from "@/lib/real-data/custom-shapes";

/*
 * Word Cloud: text annotations placed along a spiral from the centre, each at the first spot where it overlaps no
 * word placed before it. Font size follows how often each word is used. Words are measured with the browser's canvas,
 * in the font they are drawn in.
 */

/** The cloud's centre, below the caption, and the top edge no word may cross. */
const [CENTER_Y, TOP] = [Math.round((CAPTION_ROOM + 436) / 2), CAPTION_ROOM + 6];
/** The smallest and largest font sizes, for the least and most used words. */
const [SMALL, LARGE] = [13, 64];

const FONT = "Inter, system-ui, sans-serif";

/** Width of a word in pixels plus a little space: measured in the browser, estimated from its letters elsewhere. */
function widthOf(canvas: CanvasRenderingContext2D | null) {
  return (word = "", size = 12, bold = false) => {
    if (canvas) {
      canvas.font = `${bold ? "bold " : ""}${size}px ${FONT}`;
      return canvas.measureText(word).width + 6;
    }
    return [...word].reduce((sum, c) => sum + (/[ilj.,\-tfrI]/.test(c) ? 0.34 : /[mwMW]/.test(c) ? 0.87 : /[A-Z]/.test(c) ? 0.7 : 0.57), 0) * size + 6;
  };
}

const CLOUD_CODE = [
  'const canvas = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");',
  'const widthOf = (word = "", size = 12, bold = false) => {',
  "  if (canvas) {",
  '    canvas.font = `${bold ? "bold " : ""}${size}px ${font}`;',
  "    return canvas.measureText(word).width + 6;",
  "  }",
  "  return [...word].reduce((sum, c) => sum + (/[ilj.,\\-tfrI]/.test(c) ? 0.34 : /[mwMW]/.test(c) ? 0.87 : /[A-Z]/.test(c) ? 0.7 : 0.57), 0) * size + 6;",
  "};",
  "",
  "const [most, least] = [Math.max(...counts), Math.min(...counts)];",
  "const taken = [[0, 0, 0, 0]].slice(1);",
  "const items = words.flatMap((word, i) => {",
  `  const size = Math.round(${SMALL} + ${LARGE - SMALL} * ((counts[i] - least) / (most - least)) ** 0.6);`,
  "  const bold = i < 12;",
  "  const width = widthOf(word, size, bold);",
  "  const height = size * 1.02;",
  "  for (let t = 0; t < 400; t += 0.12) {",
  "    const x = 370 + t * 1.75 * Math.cos(t);",
  `    const y = ${CENTER_Y} + t * 0.95 * Math.sin(t);`,
  "    const box = [x - width / 2, y - height / 2, x + width / 2, y + height / 2];",
  `    if (box[0] < 10 || box[2] > 730 || box[1] < ${TOP} || box[3] > 436) continue;`,
  "    if (taken.every((b) => box[0] >= b[2] || box[2] <= b[0] || box[1] >= b[3] || box[3] <= b[1])) {",
  "      taken.push(box);",
  "      return [{",
  '        id: `word${i}`, type: "text", text: word, x: x.toFixed(1), y: y.toFixed(1), fontsize: String(size), font,',
  '        color: colors[i % colors.length], bold: bold ? "1" : "0", align: "center", valign: "middle", tooltext: `<b>${word}</b><br>${counts[i]} uses`,',
  "      }];",
  "    }",
  "  }",
  "  return [];",
  "});",
].join("\n");

export const wordCloud: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["word-cloud"];
  const { words, counts } = set.data;
  const uses = unitText(set.copy);
  const p = ctx.palette;
  const colors = [p[1], p[4], p[2], p[7], p[0], p[5], p[3]];
  const [most, least] = [Math.max(...counts), Math.min(...counts)];
  const canvas = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  const measure = widthOf(canvas);
  const taken: number[][] = [];
  const items: Attrs[] = words.flatMap((word, i) => {
    const size = Math.round(SMALL + (LARGE - SMALL) * ((counts[i] - least) / (most - least)) ** 0.6);
    const bold = i < 12;
    const width = measure(word, size, bold);
    const height = size * 1.02;
    for (let t = 0; t < 400; t += 0.12) {
      const x = 370 + t * 1.75 * Math.cos(t);
      const y = CENTER_Y + t * 0.95 * Math.sin(t);
      const box = [x - width / 2, y - height / 2, x + width / 2, y + height / 2];
      if (box[0] < 10 || box[2] > 730 || box[1] < TOP || box[3] > 436) continue;
      if (taken.every((b) => box[0] >= b[2] || box[2] <= b[0] || box[1] >= b[3] || box[3] <= b[1])) {
        taken.push(box);
        return [
          {
            id: `word${i}`,
            type: "text",
            text: word,
            x: x.toFixed(1),
            y: y.toFixed(1),
            fontsize: String(size),
            font: FONT,
            color: colors[i % colors.length],
            bold: bold ? "1" : "0",
            align: "center",
            valign: "middle",
            tooltext: `<b>${word}</b><br>${uses(counts[i])}`,
          },
        ];
      }
    }
    return [];
  });
  const total = counts.reduce((sum, v) => sum + v, 0);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          "const words = [",
          ...Array.from({ length: Math.ceil(words.length / 10) }, (_, k) => `  ${list(words.slice(k * 10, k * 10 + 10)).slice(1, -1)},`),
          "];",
          "const counts = [",
          ...Array.from({ length: Math.ceil(counts.length / 10) }, (_, k) => `  ${list(counts.slice(k * 10, k * 10 + 10)).slice(1, -1)},`),
          "];",
          `const colors = ${list(colors)};`,
          `const font = "${FONT}";`,
          "",
          CLOUD_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Word cloud of the ${words.length} words used most in the Universal Declaration of Human Rights, leaving out small words such as "the". The largest are "${words[0]}", used ${counts[0]} times, and "${words[1]}", used ${counts[1]} times. Smaller words appear less often.`,
    },
    table: table(
      `Uses of each word in the Universal Declaration of Human Rights, ${num(total)} in all, most used first.`,
      ["Word", "Uses"],
      words.map((word, i) => [word, uses(counts[i])]),
    ),
    ...cited(set),
  };
};
