import { hierarchy, partition } from "d3-hierarchy";
import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { json, list } from "@/lib/builders/creative-shared";
import { mix, table, type Attrs, type BuildContext, type Builder, type Package } from "@/lib/builders/shared";
import { CAPTION_ROOM, inks, readableOn, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { CUSTOM_SHAPES, type Tree } from "@/lib/real-data/custom-shapes";

/*
 * Flame Chart and Partition Chart: rectangles from the partition layout of d3-hierarchy, drawn with annotations on
 * a hidden scatter chart. This module and the package load only when one of their pages opens.
 */

export const HIERARCHY_PACKAGE: Package = {
  name: "d3-hierarchy",
  module: `import * as d3 from "d3-hierarchy";`,
  scripts: ["https://cdn.jsdelivr.net/npm/d3-hierarchy@3"],
};

/** The tree as readable code: leaves on one line, short families too. */
function treeCode(tree: Tree, indent = 0): string {
  const pad = " ".repeat(indent);
  if (!tree.children) return `{ name: ${json(tree.name)}, value: ${tree.value} }`;
  const inline = `{ name: ${json(tree.name)}, children: [${tree.children.map((c) => treeCode(c)).join(", ")}] }`;
  if (tree.children.every((c) => !c.children) && inline.length + indent < 100) return inline;
  const kids = tree.children.map((c) => `${pad}    ${treeCode(c, indent + 4)},`).join("\n");
  return `{\n${pad}  name: ${json(tree.name)},\n${pad}  children: [\n${kids}\n${pad}  ],\n${pad}}`;
}

/** Every node in the order the layout lists them, with the names above it. */
function rows(tree: Tree): { path: string[]; value: number; depth: number; leaf: boolean }[] {
  return hierarchy(tree)
    .sum((d) => d.value ?? 0)
    .descendants()
    .map((node) => ({ path: node.ancestors().reverse().map((a) => a.data.name), value: node.value ?? 0, depth: node.depth, leaf: !node.children }));
}

/** A share of the whole in percent: one decimal, without a trailing zero. */
const share = (part: number, whole: number) => Math.round((part / whole) * 1000) / 10;

/* Flame Chart */

/** Minutes as hours and minutes, such as "2 h 31 min". The printed code has the same function. */
function span(min = 0) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

const SPAN_CODE = [
  "const span = (min = 0) => {",
  "  const h = Math.floor(min / 60);",
  "  const m = min % 60;",
  "  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;",
  "};",
].join("\n");

/** A tick on the time scale every day of the mission. */
const DAY = 24 * 60;
/** The lowest row's top, and the height of each row as they stack upward. */
const [FLAME_BASE, FLAME_ROW] = [346, 72];

const FLAME_CODE = [
  "const minutes = (d = { value: 0 }) => d.value ?? 0;",
  "const root = d3.partition().size([700, 300])(d3.hierarchy(mission).sum(minutes));",
  "const total = root.value ?? 0;",
  "const nodes = [...root.descendants()];",
  "const items = [",
  "  ...nodes.flatMap((node, i) => {",
  `    const top = ${FLAME_BASE} - node.depth * ${FLAME_ROW};`,
  "    const fill = colors[(i * 3 + node.depth) % colors.length];",
  "    const time = node.value ?? 0;",
  "    const tip = `<b>${node.data.name}</b><br>${span(time)}, ${Math.round((time / total) * 1000) / 10}% of the mission`;",
  "    const block = {",
  '      id: `block${i}`, type: "rectangle", x: (20 + node.x0 + 0.8).toFixed(1), y: String(top), tox: (20 + node.x1 - 0.8).toFixed(1), toy: String(top + 70),',
  '      fillcolor: fill, color: fill, showborder: "0", radius: "2", tooltext: tip,',
  "    };",
  "    const fits = node.x1 - node.x0 > node.data.name.length * 7.2 + 8;",
  "    return fits ? [block, text(`name${i}`, node.data.name, 20 + (node.x0 + node.x1) / 2, top + 35, 12, { color: onBlock, tooltext: tip })] : [block];",
  "  }),",
  `  ...Array.from({ length: Math.floor(total / ${DAY}) + 1 }, (_, k) => {`,
  `    const x = 20 + ((k * ${DAY}) / total) * 700;`,
  "    return [",
  `      { id: \`tick\${k}\`, type: "line", x: x.toFixed(1), y: "${CAPTION_ROOM + 44}", tox: x.toFixed(1), toy: "${CAPTION_ROOM + 50}", color: muted, thickness: "1" },`,
  `      text(\`time\${k}\`, \`\${k * 24} h\`, x, ${CAPTION_ROOM + 34}, 11, { color: muted }),`,
  "    ];",
  "  }).flat(),",
  `  text("title", "Mission time by phase", 20, ${CAPTION_ROOM + 12}, 12, { align: "left", bold: "1" }),`,
  `  text("total", \`\${span(total)} in total\`, 720, ${CAPTION_ROOM + 12}, 11, { align: "right", color: muted }),`,
  "];",
].join("\n");

const flameChart: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["flame-chart"];
  const mission: Tree = set.data;
  const c = inks(ctx);
  const text = textMaker(c.label);
  const p = ctx.palette;
  const colors = [p[2], p[5], mix(p[7], "#FFE08A", 0.55), mix(p[2], "#ffffff", 0.4), mix(p[5], "#ffffff", 0.4)];
  const onBlock = "#2A1810";
  const root = partition<Tree>().size([700, 300])(hierarchy(mission).sum((d) => d.value ?? 0));
  const total = root.value ?? 0;
  const nodes = [...root.descendants()];
  const items: Attrs[] = [
    ...nodes.flatMap((node, i) => {
      const top = FLAME_BASE - node.depth * FLAME_ROW;
      const fill = colors[(i * 3 + node.depth) % colors.length];
      const time = node.value ?? 0;
      const tip = `<b>${node.data.name}</b><br>${span(time)}, ${share(time, total)}% of the mission`;
      const block = {
        id: `block${i}`,
        type: "rectangle",
        x: (20 + node.x0 + 0.8).toFixed(1),
        y: String(top),
        tox: (20 + node.x1 - 0.8).toFixed(1),
        toy: String(top + 70),
        fillcolor: fill,
        color: fill,
        showborder: "0",
        radius: "2",
        tooltext: tip,
      };
      const fits = node.x1 - node.x0 > node.data.name.length * 7.2 + 8;
      return fits ? [block, text(`name${i}`, node.data.name, 20 + (node.x0 + node.x1) / 2, top + 35, 12, { color: onBlock, tooltext: tip })] : [block];
    }),
    ...Array.from({ length: Math.floor(total / DAY) + 1 }, (_, k) => {
      const x = 20 + ((k * DAY) / total) * 700;
      return [
        { id: `tick${k}`, type: "line", x: x.toFixed(1), y: String(CAPTION_ROOM + 44), tox: x.toFixed(1), toy: String(CAPTION_ROOM + 50), color: c.muted, thickness: "1" },
        text(`time${k}`, `${k * 24} h`, x, CAPTION_ROOM + 34, 11, { color: c.muted }),
      ];
    }).flat(),
    text("title", "Mission time by phase", 20, CAPTION_ROOM + 12, 12, { align: "left", bold: "1" }),
    text("total", `${span(total)} in total`, 720, CAPTION_ROOM + 12, 11, { align: "right", color: c.muted }),
  ];
  const all = rows(mission);
  const longest = all.filter((n) => n.depth === 1).sort((a, b) => b.value - a.value)[0];
  const leaves = all.filter((n) => n.leaf).sort((a, b) => b.value - a.value);
  const [most, least] = [leaves[0], leaves[leaves.length - 1]];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: [HIERARCHY_PACKAGE],
      code: {
        before: [
          `const mission = ${treeCode(mission)};`,
          `const colors = ${list(colors)};`,
          `const onBlock = "${onBlock}";`,
          `const label = "${c.label}";`,
          `const muted = "${c.muted}";`,
          TEXT_CODE,
          SPAN_CODE,
          "",
          FLAME_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Flame chart of Apollo 11's ${span(total)} from launch to splashdown, split into phases and their parts. ${longest.path.at(-1)} is the longest phase, at ${span(longest.value)}. The longest single part is ${most.path.at(-1)}, at ${span(most.value)}, and the shortest is ${least.path.at(-1)}, at ${span(least.value)}.`,
    },
    table: table(
      `${set.copy.caption}: ${span(total)} from launch to splashdown. A phase's time includes its parts.`,
      ["Phase", "Part of", "Time", "Share"],
      all.map((n) => [n.path.at(-1) ?? "", n.path.at(-2) ?? "\u2014", span(n.value), `${share(n.value, total)}%`]),
    ),
    ...cited(set),
  };
};

/* Partition Chart */

/** Each family's colour, lighter (or darker on a dark card) one level down, and the text that reads on each. */
function partitionColors(ctx: BuildContext) {
  const p = ctx.palette;
  const dark = ctx.mode === "dark";
  const card = dark ? "#14161d" : "#ffffff";
  const shades = [p[7], p[4], p[2], p[6]].map((base) => [base, mix(base, card, 0.35), mix(base, card, 0.6)]);
  const labels = shades.map((fills) => fills.map(readableOn));
  return { root: dark ? "#3A3F5C" : "#2F3350", shades, labels };
}

/** The drawing's top, below the caption, and the height the blocks share, which ends above the trial notice. */
const [PARTITION_TOP, PARTITION_HEIGHT] = [CAPTION_ROOM + 8, 414 - CAPTION_ROOM];
/** Blocks thinner than this show their name on hover only, as one line of text would not fit. */
const THIN = 16;

const PARTITION_CODE = [
  "const length = (d = { value: 0 }) => d.value ?? 0;",
  `const root = d3.partition().size([${PARTITION_HEIGHT}, 700])(d3.hierarchy(history).sum(length));`,
  "const total = root.value ?? 0;",
  "const families = (history.children ?? []).map((family) => family.name);",
  "const nodes = [...root.descendants()];",
  "const items = nodes.flatMap((node, i) => {",
  "  const names = [...node.ancestors()].reverse().map((a) => a.data.name);",
  "  const k = families.indexOf(names[1]);",
  "  const fill = node.depth ? shades[k][node.depth - 1] : rootColor;",
  "  const ink = node.depth ? labels[k][node.depth - 1] : \"#FFFFFF\";",
  "  const value = node.value ?? 0;",
  "  const years = (Math.round(value * 10) / 10).toLocaleString(\"en-US\");",
  "  const x = 20 + node.y0;",
  "  const tip = `<b>${names.slice(1).join(\" / \") || names[0]}</b><br>${years} million years, ${Math.round((value / total) * 1000) / 10}% of Earth's history`;",
  "  return [",
  "    {",
  `      id: \`block\${i}\`, type: "rectangle", x: x.toFixed(1), y: (${PARTITION_TOP} + node.x0 + 0.8).toFixed(1), tox: (x + node.y1 - node.y0 - 2).toFixed(1), toy: (${PARTITION_TOP} + node.x1 - 0.8).toFixed(1),`,
  '      fillcolor: fill, color: fill, showborder: "0", tooltext: tip,',
  "    },",
  `    ...(node.x1 - node.x0 < ${THIN} ? [] : [text(\`name\${i}\`, \`\${node.data.name}  \${years} M years\`, x + (node.y1 - node.y0 - 2) / 2, ${PARTITION_TOP} + (node.x0 + node.x1) / 2, 12, { color: ink, tooltext: tip })]),`,
  "  ];",
  "});",
].join("\n");

const partitionChart: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["partition-chart"];
  const history: Tree = set.data;
  const c = inks(ctx);
  const text = textMaker(c.label);
  const { root: rootColor, shades, labels } = partitionColors(ctx);
  const families = (history.children ?? []).map((family) => family.name);
  const root = partition<Tree>().size([PARTITION_HEIGHT, 700])(hierarchy(history).sum((d) => d.value ?? 0));
  const total = root.value ?? 0;
  const nodes = [...root.descendants()];
  const items: Attrs[] = nodes.flatMap((node, i) => {
    const names = [...node.ancestors()].reverse().map((a) => a.data.name);
    const k = families.indexOf(names[1]);
    const fill = node.depth ? shades[k][node.depth - 1] : rootColor;
    const ink = node.depth ? labels[k][node.depth - 1] : "#FFFFFF";
    const value = node.value ?? 0;
    const years = (Math.round(value * 10) / 10).toLocaleString("en-US");
    const x = 20 + node.y0;
    const tip = `<b>${names.slice(1).join(" / ") || names[0]}</b><br>${years} million years, ${share(value, total)}% of Earth's history`;
    return [
      {
        id: `block${i}`,
        type: "rectangle",
        x: x.toFixed(1),
        y: (PARTITION_TOP + node.x0 + 0.8).toFixed(1),
        tox: (x + node.y1 - node.y0 - 2).toFixed(1),
        toy: (PARTITION_TOP + node.x1 - 0.8).toFixed(1),
        fillcolor: fill,
        color: fill,
        showborder: "0",
        tooltext: tip,
      },
      ...(node.x1 - node.x0 < THIN
        ? []
        : [text(`name${i}`, `${node.data.name}  ${years} M years`, x + (node.y1 - node.y0 - 2) / 2, PARTITION_TOP + (node.x0 + node.x1) / 2, 12, { color: ink, tooltext: tip })]),
    ];
  });
  const eons = (history.children ?? []).map((f) => rows(f)[0]);
  const million = (v: number) => `${(Math.round(v * 10) / 10).toLocaleString("en-US")} million years`;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: [HIERARCHY_PACKAGE],
      code: {
        before: [
          `const history = ${treeCode(history)};`,
          `const rootColor = "${rootColor}";`,
          `const shades = ${json(shades).replace(/,/g, ", ")};`,
          `const labels = ${json(labels).replace(/,/g, ", ")};`,
          `const label = "${c.label}";`,
          TEXT_CODE,
          "",
          PARTITION_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Partition chart of Earth's ${million(total)}, read from left to right: the eons, then the eras within them. ${eons
        .map((f) => `The ${f.path[0]} lasted ${million(f.value)}.`)
        .join(" ")} The ${eons[eons.length - 1].path[0]}, the youngest eon, is ${share(eons[eons.length - 1].value, total)}% of the whole.`,
    },
    table: table(
      `${set.copy.caption}: how long each eon and era lasted, oldest first.`,
      ["Eon or era", "Length", "Share"],
      rows(history).map((n) => [n.path.slice(1).join(" / ") || n.path[0], million(n.value), `${share(n.value, total)}%`]),
    ),
    ...cited(set),
  };
};

export const variants: Record<string, Builder> = {
  "flame-chart": flameChart,
  "partition-chart": partitionChart,
};
