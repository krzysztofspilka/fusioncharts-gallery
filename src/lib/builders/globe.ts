import { ANNOTATIONS_CODE, drawingSource, WIDTH } from "@/lib/builders/drawing";
import { mix, table, type Attrs, type Builder, type Live } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_GLOBE } from "@/lib/real-data/custom-globe";
import {
  BORDERS,
  BORDERS_CODE,
  colorsCode,
  COUNTRIES,
  GEO_PACKAGES,
  GLOBE_PROJECTION_CODE,
  globeColors,
  globeItems,
  globeItemsCode,
  GRATICULE,
  GRATICULE_CODE,
  HIDDEN,
  ISLANDS,
  ISLANDS_CODE,
  orthographic,
  PATH_OF_CODE,
  pathMaker,
  RADIUS,
  type GlobeColors,
  type Island,
} from "@/lib/builders/globe-shared";
import { globePointVariants } from "@/lib/builders/globe-points";
import { globeSunVariants } from "@/lib/builders/globe-sun";
import { globeFlatVariants } from "@/lib/builders/globe-flat";

/*
 * Globes and world maps drawn with annotations on a hidden scatter chart. This module holds Choropleth Globe, which
 * turns and spins, and gathers the builders of the others: still globes with markers (globe-points), daylight
 * (globe-sun) and flat maps (globe-flat).
 */

const SET = CUSTOM_GLOBE["choropleth-globe"];
/** Each country's share by its name, as the Code tab prints it: a country without data gives undefined. */
const SHARES = new Map(Object.entries(SET.data.shares));
/** Countries the two sources put in different steps, or only one source covers, with Ember's and IRENA's shares. */
const DIFFER = new Map(Object.entries(SET.data.differ));
const shareText = unitText(SET.copy);
const differText = ([ember, irena]: readonly [number | null, number | null]) =>
  ember === null ? `only IRENA has a figure, ${irena}%` : `sources differ, Ember ${ember}%, IRENA ${irena}%`;

/** One of five colour steps of 20 points each, from the lowest share to the highest. */
const stepOf = (value: number) => Math.min(4, Math.floor(value / 20));

const START: [number, number] = [-12, -28];

const SHARES_CODE = (() => {
  const pairs = [...SHARES].map(([name, share]) => `[${JSON.stringify(name)}, ${share}]`);
  const rows: string[] = [];
  for (let i = 0; i < pairs.length; i += 6) rows.push(`  ${pairs.slice(i, i + 6).join(", ")},`);
  return ["const shares = new Map([", ...rows, "]);"].join("\n");
})();

const DIFFER_CODE = (() => {
  const pairs = [...DIFFER].map(([name, [ember, irena]]) => `[${JSON.stringify(name)}, [${ember}, ${irena}]]`);
  const rows: string[] = [];
  for (let i = 0; i < pairs.length; i += 4) rows.push(`  ${pairs.slice(i, i + 4).join(", ")},`);
  return ["const differ = new Map([", ...rows, "]);"].join("\n");
})();

/** Grey with a hint of the title ink: countries the sources disagree on, set apart from those with no data at all. */
const differColor = (c: GlobeColors) => mix(c.land, c.title, 0.35);

/** The code the Code tab prints for the choropleth globe: projection, shapes, shares, borders and grid. */
const CHOROPLETH_CODE = (c: GlobeColors) =>
  [
    colorsCode({ ocean: c.ocean, steps: c.steps, noData: c.land, label: c.label, title: c.title, border: c.border, grid: c.grid }),
    `const radius = ${RADIUS};`,
    `const hidden = "${HIDDEN}";`,
    `const rotation = [${START.join(", ")}];`,
    `const split = "${differColor(c)}";`,
    SHARES_CODE,
    DIFFER_CODE,
    "",
    GLOBE_PROJECTION_CODE,
    GRATICULE_CODE,
    BORDERS_CODE,
    ISLANDS_CODE,
    "const stepOf = (value = 0) => Math.min(4, Math.floor(value / 20));",
    "const fillOf = (name = \"\") => {",
    "  const share = shares.get(name);",
    "  if (share !== undefined) return steps[stepOf(share)];",
    "  return differ.has(name) ? split : noData;",
    "};",
    "const tipOf = (name = \"\") => {",
    "  const share = shares.get(name);",
    "  const pair = differ.get(name);",
    "  if (share !== undefined) return `${name}: ${share}%`;",
    "  if (!pair) return `${name}: no data`;",
    "  return pair[0] === null ? `${name}: only IRENA has a figure, ${pair[1]}%` : `${name}: sources differ, Ember ${pair[0]}%, IRENA ${pair[1]}%`;",
    "};",
    PATH_OF_CODE,
  ].join("\n");

/** The legend is drawn too, as a column of swatches beside the globe, so it is not clickable. */
function legendItems(c: GlobeColors): Attrs[] {
  return [
    { id: "key", type: "text", text: "Renewable share", x: "640", y: "130", fontsize: "12", bold: "1", color: c.title, align: "left" },
    ...c.steps.flatMap((fill, k) => [
      { id: `key${k}`, type: "rectangle", x: "640", y: String(146 + k * 26), tox: "658", toy: String(164 + k * 26), fillcolor: fill, color: fill, showborder: "0" },
      { id: `keyText${k}`, type: "text", text: `${k * 20} to ${k * 20 + 20}%`, x: "666", y: String(155 + k * 26), fontsize: "11", color: c.label, align: "left" },
    ]),
    { id: "keyDiffer", type: "rectangle", x: "640", y: "276", tox: "658", toy: "294", fillcolor: differColor(c), color: differColor(c), showborder: "0" },
    { id: "keyDifferText", type: "text", text: "Sources differ", x: "666", y: "285", fontsize: "11", color: c.label, align: "left" },
    { id: "keyNone", type: "rectangle", x: "640", y: "302", tox: "658", toy: "320", fillcolor: c.land, color: c.land, showborder: "0" },
    { id: "keyNoneText", type: "text", text: "No data", x: "666", y: "311", fontsize: "11", color: c.label, align: "left" },
  ];
}

const LEGEND_CODE = [
  "const legend = [",
  `  { id: "key", type: "text", text: "Renewable share", x: "640", y: "130", fontsize: "12", bold: "1", color: title, align: "left" },`,
  "  ...steps.flatMap((fill, k) => [",
  `    { id: \`key\${k}\`, type: "rectangle", x: "640", y: String(146 + k * 26), tox: "658", toy: String(164 + k * 26), fillcolor: fill, color: fill, showborder: "0" },`,
  `    { id: \`keyText\${k}\`, type: "text", text: \`\${k * 20} to \${k * 20 + 20}%\`, x: "666", y: String(155 + k * 26), fontsize: "11", color: label, align: "left" },`,
  "  ]),",
  `  { id: "keyDiffer", type: "rectangle", x: "640", y: "276", tox: "658", toy: "294", fillcolor: split, color: split, showborder: "0" },`,
  `  { id: "keyDifferText", type: "text", text: "Sources differ", x: "666", y: "285", fontsize: "11", color: label, align: "left" },`,
  `  { id: "keyNone", type: "rectangle", x: "640", y: "302", tox: "658", toy: "320", fillcolor: noData, color: noData, showborder: "0" },`,
  `  { id: "keyNoneText", type: "text", text: "No data", x: "666", y: "311", fontsize: "11", color: label, align: "left" },`,
  "];",
].join("\n");

const ITEMS_CODE = ["const items = [", globeItemsCode("fillOf(s.name)", "tipOf(s.name)"), "  ...legend,", "];"].join("\n");

/** Dragging and spinning, as the Code tab prints it: `chart` is the rendered chart. */
const SPIN_CODE = [
  "const box = chart.options.containerElement;",
  "let view = [...rotation];",
  "let from = [0, 0, 0, 0];",
  "let dragging = false;",
  `let spinning = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;`,
  "let visible = true;",
  "let queued = false;",
  "let last = 0;",
  "let frame = 0;",
  "const redraw = () => {",
  "  queued = false;",
  "  projection.rotate(view);",
  "  islands.forEach((s) => chart.annotations.update(s.id, { path: pathOf(s.geometry) }));",
  `  chart.annotations.update("grid", { path: pathOf(graticule) });`,
  `  chart.annotations.update("borders", { path: pathOf(borders) });`,
  "};",
  "const ask = () => {",
  "  if (!queued) {",
  "    queued = true;",
  "    requestAnimationFrame(redraw);",
  "  }",
  "};",
  "const tick = (time = 0) => {",
  "  if (spinning && visible && !dragging && last && !document.hidden) {",
  "    view = [view[0] + (time - last) * 0.012, view[1]];",
  "    redraw();",
  "  }",
  "  last = time;",
  "  frame = requestAnimationFrame(tick);",
  "};",
  "const onScreen = new IntersectionObserver(([entry]) => {",
  "  visible = entry.isIntersecting;",
  "});",
  "onScreen.observe(box);",
  `box.style.touchAction = "none";`,
  "box.onpointerdown = (e) => {",
  "  dragging = true;",
  "  from = [e.clientX, e.clientY, view[0], view[1]];",
  "  box.setPointerCapture(e.pointerId);",
  "};",
  "box.onpointermove = (e) => {",
  "  if (!dragging) return;",
  `  const step = (57.3 / radius) * (${WIDTH} / box.clientWidth);`,
  "  view = [from[2] + (e.clientX - from[0]) * step, Math.max(-85, Math.min(85, from[3] - (e.clientY - from[1]) * step))];",
  "  ask();",
  "};",
  "box.onpointerup = () => {",
  "  dragging = false;",
  "};",
  "frame = requestAnimationFrame(tick);",
  "return () => {",
  "  cancelAnimationFrame(frame);",
  "  onScreen.disconnect();",
  "  box.onpointerdown = null;",
  "  box.onpointermove = null;",
  "  box.onpointerup = null;",
  "};",
].join("\n");

/** The same dragging and spinning for the site, plus the Spin switch. */
function spinLive(): Live {
  return {
    controls: [{ id: "spin", kind: "toggle", label: "Spin", on: true }],
    attach: (chart, box) => {
      const projection = orthographic(START);
      const pathOf = pathMaker(projection);
      const update = (id: string, path: string) => chart.annotations?.update(id, { path });
      let view: [number, number] = [...START];
      let from = [0, 0, 0, 0];
      let dragging = false;
      let spinning = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let visible = true;
      let queued = false;
      let last = 0;
      let frame = 0;
      const redraw = () => {
        queued = false;
        projection.rotate(view);
        for (const s of ISLANDS) update(s.id, pathOf(s.geometry));
        update("grid", pathOf(GRATICULE));
        update("borders", pathOf(BORDERS));
      };
      const ask = () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(redraw);
        }
      };
      const tick = (time = 0) => {
        if (spinning && visible && !dragging && last && !document.hidden) {
          view = [view[0] + (time - last) * 0.012, view[1]];
          redraw();
        }
        last = time;
        frame = requestAnimationFrame(tick);
      };
      const onScreen = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      onScreen.observe(box);
      box.style.touchAction = "none";
      box.style.cursor = "grab";
      box.onpointerdown = (e) => {
        dragging = true;
        from = [e.clientX, e.clientY, view[0], view[1]];
        box.setPointerCapture(e.pointerId);
      };
      box.onpointermove = (e) => {
        if (!dragging) return;
        const step = (57.3 / RADIUS) * (WIDTH / box.clientWidth);
        view = [from[2] + (e.clientX - from[0]) * step, Math.max(-85, Math.min(85, from[3] - (e.clientY - from[1]) * step))];
        ask();
      };
      box.onpointerup = () => {
        dragging = false;
      };
      frame = requestAnimationFrame(tick);
      return {
        stop: () => {
          cancelAnimationFrame(frame);
          onScreen.disconnect();
          box.onpointerdown = null;
          box.onpointermove = null;
          box.onpointerup = null;
          box.style.touchAction = "";
          box.style.cursor = "";
        },
        set: (id, value) => {
          if (id === "spin") spinning = value === true;
        },
        // The switch starts off for visitors who prefer reduced motion.
        watch: (listener) => listener("spin", spinning),
      };
    },
  };
}

/** Each country's share, highest first, then the countries the sources differ on, then those without data. */
function shareTable() {
  const share = (name: string) => SHARES.get(name) ?? null;
  const rank = (name: string) => share(name) ?? (DIFFER.has(name) ? -1 : -2);
  const rows = COUNTRIES.map((country) => country.properties.name).sort((a, b) => rank(b) - rank(a) || a.localeCompare(b));
  const cell = (name: string) => {
    const pair = DIFFER.get(name);
    return share(name) === null && pair ? differText(pair) : shareText(share(name));
  };
  return table(
    `Share of each country's electricity that came from renewables in ${SET.data.year}, where Ember and IRENA agree on the 20-point step.`,
    ["Country", "Renewable share"],
    rows.map((name) => [name, cell(name)]),
  );
}

const choroplethGlobe: Builder = (ctx) => {
  const c = globeColors(ctx);
  const pathOf = pathMaker(orthographic(START));
  const fill = (s: Island) => {
    const share = SHARES.get(s.name);
    if (share !== undefined) return c.steps[stepOf(share)];
    return DIFFER.has(s.name) ? differColor(c) : c.land;
  };
  const tip = (s: Island) => {
    const share = SHARES.get(s.name);
    const pair = DIFFER.get(s.name);
    if (share !== undefined) return `${s.name}: ${shareText(share)}`;
    return pair ? `${s.name}: ${differText(pair)}` : `${s.name}: no data`;
  };
  const items = [...globeItems(c, pathOf, fill, tip), ...legendItems(c)];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(SET.copy)),
      packages: GEO_PACKAGES,
      live: spinLive(),
      alt: `A globe with each country shaded by the share of its electricity that came from renewables in ${SET.data.year}, in five steps from pale cyan for under 20% to pink for 80% or more. Only countries that Ember and IRENA put in the same step are coloured. Europe and Africa face you at the start, and the rest are grey. Drag it to turn it. It spins slowly unless the Spin switch is off.`,
      code: { before: [CHOROPLETH_CODE(c), "", LEGEND_CODE, "", ITEMS_CODE].join("\n"), fields: { annotations: ANNOTATIONS_CODE }, live: SPIN_CODE },
    },
    table: shareTable(),
    ...cited(SET),
  };
};

export const variants: Record<string, Builder> = {
  "choropleth-globe": choroplethGlobe,
  ...globePointVariants,
  ...globeSunVariants,
  ...globeFlatVariants,
};
