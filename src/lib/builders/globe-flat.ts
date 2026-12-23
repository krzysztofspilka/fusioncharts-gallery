import { geoEqualEarth, geoEquirectangular, geoGraticule, geoMercator, geoNaturalEarth1, type GeoPermissibleObjects, type GeoProjection } from "d3-geo";
import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { mix, num, pct, surface, table, type Attrs, type BuildContext, type Builder, type Live } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_GLOBE } from "@/lib/real-data/custom-globe";
import { cellOnLand } from "@/lib/builders/globe-land";
import {
  BORDERS,
  BORDERS_CODE,
  CAPTION_ROOM,
  colorsCode,
  GEO_PACKAGES,
  globeColors,
  GRATICULE,
  GRATICULE_CODE,
  HIDDEN,
  ISLANDS,
  ISLANDS_CODE,
  LAND_CODE,
  literal,
  PATH_OF_CODE,
  pathMaker,
  text,
  type GlobeColors,
} from "@/lib/builders/globe-shared";

/*
 * Flat world maps: a grid of land squares, and the countries in a projection the visitor picks. Where a map cuts an
 * island at the 180th meridian, both pieces stay in the island's path (see globe-shared).
 */

/** The sea, grid, countries and borders of a flat map, with `fill` giving each island's colour and `tip` its tooltip. */
export function flatItems(c: GlobeColors, pathOf: ReturnType<typeof pathMaker>, fill: (country: number) => string, tip = (name: string) => name): Attrs[] {
  return [
    { id: "sea", type: "path", path: pathOf(), fillcolor: c.ocean, color: c.ocean, thickness: "1" },
    { id: "grid", type: "path", path: pathOf(GRATICULE), fillcolor: c.grid, thickness: "0.6" },
    ...ISLANDS.map((s) => ({ id: s.id, type: "path", path: pathOf(s.geometry), fillcolor: fill(s.country), color: fill(s.country), thickness: "0.3", tooltext: tip(s.name) })),
    { id: "borders", type: "path", path: pathOf(BORDERS), fillcolor: c.border, thickness: "0.5" },
  ];
}

/** The same items as the Code tab prints them, with `fill` and `tip` as code for each island `s`. */
export const flatItemsCode = (fill: string, tip = "s.name") =>
  [
    `  { id: "sea", type: "path", path: pathOf(), fillcolor: ocean, color: ocean, thickness: "1" },`,
    `  { id: "grid", type: "path", path: pathOf(graticule), fillcolor: grid, thickness: "0.6" },`,
    `  ...islands.map((s) => ({ id: s.id, type: "path", path: pathOf(s.geometry), fillcolor: ${fill}, color: ${fill}, thickness: "0.3", tooltext: ${tip} })),`,
    `  { id: "borders", type: "path", path: pathOf(borders), fillcolor: border, thickness: "0.5" },`,
  ].join("\n");

/** Pale, distinct country fills from the site palette, so neighbours mostly differ. */
const countryColors = (ctx: BuildContext) =>
  (ctx.mode === "dark" ? [0, 1, 3, 4, 5, 9] : [0, 1, 2, 3, 5, 7]).map((k) => mix(ctx.palette[k], surface(ctx.mode), ctx.mode === "dark" ? 0.42 : 0.6));

/* ------------------------------------------------------------------ Pixel Map */

const SIZE = 2.6;
const ROWS = 55;
const COLUMNS = 139;
/** Top of the map, under the caption: where latitude 83° N is drawn. */
const TOP = CAPTION_ROOM + 16;
const CELLS = Array.from({ length: ROWS }, (_, row) => Array.from({ length: COLUMNS }, (_, col): [number, number] => [-180 + col * SIZE + SIZE / 2, 83 - row * SIZE])).flat();
const LAND_CELLS = CELLS.filter((_, i) => cellOnLand(i));

/** A latitude in words, such as "2.1° S". */
const latText = (lat: number) => `${Math.abs(lat)}° ${lat < 0 ? "S" : "N"}`;

/** The legend: a swatch and a name for each band, in a row under the map. */
const LEGEND = { x: 300, y: 384, step: 108 };

const pixelMap: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["pixel-map"];
  const { bands, cities } = set.data;
  const c = globeColors(ctx);
  // Four bands from short days to long ones, from teal through blue and violet to pink.
  const colors = [mix(ctx.palette[4], surface(ctx.mode), 0.35), ctx.palette[3], ctx.palette[1], ctx.palette[5]];
  // Each band starts where the one before it ends, so a cell's band is the number of edges at or south of it.
  const edges = bands.slice(1).map((band) => band.fromLat);
  const bandOf = (lat: number) => edges.filter((edge) => lat >= edge).length;
  const levels = LAND_CELLS.map((point) => bandOf(point[1]));
  const cells = LAND_CELLS.map((point, i) => {
    const x = 10 + (point[0] + 180) * 2;
    const y = TOP + (83 - point[1]) * 2;
    const fill = colors[levels[i]];
    return { id: `p${i}`, type: "rectangle", x: (x - 2.1).toFixed(1), y: (y - 2.1).toFixed(1), tox: (x + 2.1).toFixed(1), toy: (y + 2.1).toFixed(1), radius: "1", fillcolor: fill, color: fill, showborder: "0" };
  });
  const names = bands.map((band) => band.name);
  const legend: Attrs[] = [
    text("key", "Hours of daylight", LEGEND.x, LEGEND.y, c.title, { fontsize: "12", bold: "1" }),
    ...colors.flatMap((fill, k) => [
      { id: `key${k}`, type: "rectangle", x: String(LEGEND.x + k * LEGEND.step), y: String(LEGEND.y + 14), tox: String(LEGEND.x + 16 + k * LEGEND.step), toy: String(LEGEND.y + 28), radius: "2", fillcolor: fill, color: fill, showborder: "0" },
      text(`keyText${k}`, names[k], LEGEND.x + 22 + k * LEGEND.step, LEGEND.y + 21, c.label),
    ]),
  ];
  const items = [...cells, ...legend];
  const before = [
    colorsCode({ colors, title: c.title, label: c.label }),
    `const size = ${SIZE};`,
    `const names = ${literal(names)};`,
    `const edges = ${literal(edges)};`,
    "",
    LAND_CODE,
    `const cells = Array.from({ length: ${ROWS} }, (_, row) => Array.from({ length: ${COLUMNS} }, (_, col) => [-180 + col * size + size / 2, 83 - row * size]))`,
    "  .flat()",
    "  .filter((point) => onLand(point));",
    "const bandOf = (lat = 0) => edges.filter((edge) => lat >= edge).length;",
    "",
    "const items = [",
    "  ...cells.map((point, i) => {",
    "    const x = 10 + (point[0] + 180) * 2;",
    `    const y = ${TOP} + (83 - point[1]) * 2;`,
    "    const fill = colors[bandOf(point[1])];",
    `    return { id: \`p\${i}\`, type: "rectangle", x: (x - 2.1).toFixed(1), y: (y - 2.1).toFixed(1), tox: (x + 2.1).toFixed(1), toy: (y + 2.1).toFixed(1), radius: "1", fillcolor: fill, color: fill, showborder: "0" };`,
    "  }),",
    `  { id: "key", type: "text", text: "Hours of daylight", x: "${LEGEND.x}", y: "${LEGEND.y}", fontsize: "12", color: title, align: "left", bold: "1" },`,
    "  ...colors.flatMap((fill, k) => [",
    `    { id: \`key\${k}\`, type: "rectangle", x: String(${LEGEND.x} + k * ${LEGEND.step}), y: "${LEGEND.y + 14}", tox: String(${LEGEND.x + 16} + k * ${LEGEND.step}), toy: "${LEGEND.y + 28}", radius: "2", fillcolor: fill, color: fill, showborder: "0" },`,
    `    { id: \`keyText\${k}\`, type: "text", text: names[k], x: String(${LEGEND.x + 22} + k * ${LEGEND.step}), y: "${LEGEND.y + 21}", fontsize: "11", color: label, align: "left" },`,
    "  ]),",
    "];",
  ].join("\n");
  const counts = colors.map((_, k) => levels.filter((level) => level === k).length);
  const midnightSun = LAND_CELLS.filter((point) => point[1] >= set.data.midnightSunFromLat).length;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      alt: `A world map made of ${num(LAND_CELLS.length)} small squares, one for each grid cell that falls on land, coloured by hours of daylight on the June solstice of 2026. Days are shortest in the south, in teal, and longest in the far north, in pink, where ${num(midnightSun)} squares have the midnight sun.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE } },
    },
    table: table(
      `Land cells by hours of daylight on ${new Date(set.data.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}. The grid has ${num(CELLS.length)} cells of 2.6 degrees, and ${num(LAND_CELLS.length)} of them fall on land. The sun does not set on the ${num(midnightSun)} of them north of ${latText(set.data.midnightSunFromLat)}.`,
      ["Hours of daylight", "Latitudes", "Land cells", "Share", "Day length in"],
      bands.map((band, k) => [
        band.name,
        `${latText(band.fromLat)} to ${latText(band.toLat)}`,
        num(counts[k]),
        pct(Math.round((counts[k] / LAND_CELLS.length) * 100)),
        cities
          .filter((city) => bandOf(city.lat) === k)
          .map((city) => `${city.name}: ${city.dayLength}`)
          .join("; "),
      ]),
    ),
    ...cited(set),
  };
};

/* ------------------------------------------------------------------ World Map Projections */

/** Room above the map for the Projection menu, which keeps its size on a phone while the drawing shrinks. */
const BOX: [[number, number], [number, number]] = [
  [10, 56],
  [730, 452],
];

/** The projections in the menu; Mercator cannot show the poles, so it fits the world from 60° S to 84° N. */
const PROJECTIONS: { value: string; label: string; name: string; make: () => GeoProjection }[] = [
  { value: "naturalEarth", label: "Natural Earth", name: "geoNaturalEarth1", make: geoNaturalEarth1 },
  { value: "equalEarth", label: "Equal Earth", name: "geoEqualEarth", make: geoEqualEarth },
  { value: "mercator", label: "Mercator", name: "geoMercator", make: geoMercator },
  { value: "equirectangular", label: "Equirectangular", name: "geoEquirectangular", make: geoEquirectangular },
];

const frameOf = (value: string): GeoPermissibleObjects =>
  value === "mercator"
    ? geoGraticule()
        .extent([
          [-180, -60],
          [180, 84],
        ])
        .outline()
    : { type: "Sphere" };

const fit = (choice: (typeof PROJECTIONS)[number]) => choice.make().fitExtent(BOX, frameOf(choice.value)).clipExtent(BOX);

const PROJECTIONS_CODE = [
  "const projections = [",
  ...PROJECTIONS.map((p) => `  { value: "${p.value}", label: "${p.label}", make: () => d3.${p.name}() },`),
  "];",
  `const frameOf = (value = "") => (value === "mercator" ? d3.geoGraticule().extent([[-180, -60], [180, 84]]).outline() : { type: "Sphere" });`,
  "const fit = (choice = projections[0]) => choice.make().fitExtent(box, frameOf(choice.value)).clipExtent(box);",
].join("\n");

/** Switching the projection, as the Code tab prints it: a menu above the chart redraws every shape. */
const SWITCH_CODE = [
  `const menu = document.createElement("select");`,
  `menu.setAttribute("aria-label", "Projection");`,
  "projections.forEach((p) => menu.add(new Option(p.label, p.value)));",
  "menu.value = projections[0].value;",
  "chart.options.containerElement.before(menu);",
  "menu.onchange = () => {",
  "  draw = d3.geoPath(fit(projections.find((p) => p.value === menu.value)));",
  `  chart.annotations.update("sea", { path: pathOf() });`,
  `  chart.annotations.update("grid", { path: pathOf(graticule) });`,
  "  islands.forEach((s) => chart.annotations.update(s.id, { path: pathOf(s.geometry) }));",
  `  chart.annotations.update("borders", { path: pathOf(borders) });`,
  "};",
  "return () => menu.remove();",
].join("\n");

const worldMapProjections: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["world-map-projections"];
  const [greenland, africa] = set.data.areas;
  const area = unitText(set.copy);
  const times = Math.round((africa.km2 / greenland.km2) * 10) / 10;
  const greenlandTip = `${greenland.name}: ${area(greenland.km2)}. ${africa.name} is ${times} times larger.`;
  const c = globeColors(ctx);
  const colors = countryColors(ctx);
  const pathOf = pathMaker(fit(PROJECTIONS[0]));
  const items = flatItems(c, pathOf, (country) => colors[country % colors.length], (name) => (name === greenland.name ? greenlandTip : name));
  const live: Live = {
    controls: [{ id: "projection", kind: "select", label: "Projection", value: PROJECTIONS[0].value, options: PROJECTIONS.map(({ value, label }) => ({ value, label })) }],
    attach: (chart) => ({
      stop: () => undefined,
      set: (id, value) => {
        const choice = PROJECTIONS.find((p) => p.value === value);
        if (id !== "projection" || !choice) return;
        const next = pathMaker(fit(choice));
        const update = (key: string, path: string) => chart.annotations?.update(key, { path });
        update("sea", next());
        update("grid", next(GRATICULE));
        for (const s of ISLANDS) update(s.id, next(s.geometry));
        update("borders", next(BORDERS));
      },
    }),
  };
  const before = [
    colorsCode({ ocean: c.ocean, grid: c.grid, border: c.border, colors }),
    `const hidden = "${HIDDEN}";`,
    `const box = [${BOX.map((corner) => `[${corner.join(", ")}]`).join(", ")}];`,
    "",
    PROJECTIONS_CODE,
    "let draw = d3.geoPath(fit(projections[0]));",
    GRATICULE_CODE,
    BORDERS_CODE,
    ISLANDS_CODE,
    PATH_OF_CODE,
    `const tipOf = (name = "") => (name === ${JSON.stringify(greenland.name)} ? ${JSON.stringify(greenlandTip)} : name);`,
    "",
    "const items = [",
    flatItemsCode("colors[s.country % colors.length]", "tipOf(s.name)"),
    "];",
  ].join("\n");
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      live,
      alt: `A world map of the countries in the ${PROJECTIONS[0].label} projection, with a grid every 20 degrees. Africa is ${times} times the size of Greenland. The Projection menu redraws the same countries in another projection, and in Mercator Greenland grows to look almost as large as Africa.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE }, live: SWITCH_CODE },
    },
    table: table(
      `How much larger Africa is than Greenland, and how much Mercator enlarges areas away from the equator.`,
      ["Measure", "Value"],
      [
        ...set.data.areas.map((a) => [`Area of ${a.name}`, area(a.km2)]),
        [`${africa.name} compared with ${greenland.name}`, `${times} times as large`],
        ...set.data.mercatorScale.filter((m) => m.lat > 0).map((m) => [`Mercator's enlargement of areas at ${m.lat}°`, `${m.scale} times`]),
      ],
    ),
    ...cited(set),
  };
};

export const globeFlatVariants: Record<string, Builder> = {
  "pixel-map": pixelMap,
  "world-map-projections": worldMapProjections,
};
