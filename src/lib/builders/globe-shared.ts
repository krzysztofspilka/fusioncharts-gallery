import { geoGraticule, geoOrthographic, geoPath, type GeoPermissibleObjects, type GeoProjection } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import worldData from "world-atlas/countries-110m.json";
import { tidy, WIDTH } from "@/lib/builders/drawing";
import { mix, surface, type Attrs, type BuildContext, type LiveChart, type Package } from "@/lib/builders/shared";

/*
 * The parts every globe and world map shares. d3-geo projects the free world-atlas country shapes (Natural Earth,
 * 1:110m, which simplifies disputed borders) to SVG paths, one per island. Where the edge of a globe or a flat map
 * cuts an island into pieces, the pieces stay in the island's path, written with a space between them: FusionCharts
 * draws stray lines across a filled path whose pieces are written back to back ("ZM"), and keeping every piece means
 * no piece of land comes and goes as a globe turns. These modules, their packages and the shapes load only when a
 * globe or map page opens.
 */

type Countries = GeometryCollection<{ name: string }>;
const world = worldData as unknown as Topology<{ countries: Countries; land: GeometryCollection }>;
export const COUNTRIES = feature(world, world.objects.countries).features as Feature<Polygon | MultiPolygon, { name: string }>[];
export const BORDERS = mesh(world, world.objects.countries, (a, b) => a !== b);
export const GRATICULE = geoGraticule().step([20, 20])();

export interface Island {
  id: string;
  name: string;
  /** The index of the island's country in COUNTRIES. */
  country: number;
  geometry: Polygon;
}

/** One shape per island, named after its country. */
export const ISLANDS: Island[] = COUNTRIES.flatMap((country, i) => {
  const polygons = country.geometry.type === "MultiPolygon" ? country.geometry.coordinates : [country.geometry.coordinates];
  return polygons.map((coordinates, j) => ({ id: `c${i}_${j}`, name: country.properties.name, country: i, geometry: { type: "Polygon", coordinates } as Polygon }));
});

export const GEO_PACKAGES: Package[] = [
  { name: "d3-geo", module: `import * as d3 from "d3-geo";`, scripts: ["https://cdn.jsdelivr.net/npm/d3-array@3", "https://cdn.jsdelivr.net/npm/d3-geo@3"] },
  { name: "topojson-client", module: `import * as topojson from "topojson-client";`, scripts: ["https://cdn.jsdelivr.net/npm/topojson-client@3"] },
  {
    name: "world-atlas",
    module: `import world from "world-atlas/countries-110m.json";`,
    scripts: [],
    fetch: { url: "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json", as: "world" },
  },
];

/** A path far outside the drawing, for shapes on the far side of a globe. */
export const HIDDEN = "M-9,-9L-9,-8.9";

/**
 * Room at the top of every globe and map for the chart's caption and source line, in drawing units. The caption keeps
 * its pixel size while the drawing scales, so this fits a chart 560 px wide.
 */
export const CAPTION_ROOM = 56;

export const RADIUS = 186;
/** The middle of a globe: centred across the drawing, and just below the caption. */
export const CENTER = [WIDTH / 2, CAPTION_ROOM + 6 + RADIUS] as const;

/** Colours from the site palette, with darker sea, land, borders and grid lines in dark mode. */
export function globeColors(ctx: BuildContext) {
  const dark = ctx.mode === "dark";
  return {
    ocean: dark ? "#1A2136" : "#EAEFFA",
    /** Plain land under markers, so the markers carry the colour. */
    land: dark ? "#343D5C" : "#CDD3EA",
    border: dark ? "#14161D" : "#FFFFFF",
    grid: dark ? "#2B3453" : "#D3DBEE",
    label: ctx.ink.subtext,
    title: ctx.ink.label,
    /** Five steps from low to high, from pale cyan through blue and violet to pink: colourful, and still in order. */
    steps: [mix(ctx.palette[4], surface(ctx.mode), 0.55), mix(ctx.palette[3], surface(ctx.mode), 0.25), ctx.palette[1], ctx.palette[6], ctx.palette[5]],
  };
}

export type GlobeColors = ReturnType<typeof globeColors>;

export const orthographic = (rotation: [number, number]) =>
  geoOrthographic().translate([CENTER[0], CENTER[1]]).scale(RADIUS).clipAngle(90).precision(0.5).rotate(rotation);

/** SVG paths for a projection, rounded to one decimal, with a space between closed pieces. */
export function pathMaker(projection: GeoProjection) {
  const draw = geoPath(projection);
  return (geometry: GeoPermissibleObjects = { type: "Sphere" }) => {
    const path = draw(geometry);
    return path ? tidy(path).replace(/Z(?=M)/g, "Z ") : HIDDEN;
  };
}

/** The text items of a drawn legend or note. */
export const text = (id: string, value: string, x: number, y: number, color: string, extra: Attrs = {}): Attrs => ({
  id,
  type: "text",
  text: value,
  x: String(x),
  y: String(y),
  fontsize: "11",
  color,
  align: "left",
  ...extra,
});

/*
 * Code the Code tab prints. It is valid JavaScript and strict TypeScript at once, with the packages untyped: arrays
 * from the packages are spread into plain arrays, so their callbacks get a type, and helpers type their parameters
 * through default values.
 */

export const GRATICULE_CODE = "const graticule = d3.geoGraticule().step([20, 20])();";
export const BORDERS_CODE = "const borders = topojson.mesh(world, world.objects.countries, (a = {}, b = {}) => a !== b);";

export const ISLANDS_CODE = [
  "const countries = [...topojson.feature(world, world.objects.countries).features];",
  "const islands = countries.flatMap((country, i) => {",
  `  const polygons = country.geometry.type === "MultiPolygon" ? [...country.geometry.coordinates] : [country.geometry.coordinates];`,
  "  return polygons.map((coordinates, j) => ({ id: `c${i}_${j}`, name: country.properties.name, country: i, geometry: { type: \"Polygon\", coordinates } }));",
  "});",
].join("\n");

/** An orthographic projection turned by `rotation`, which the code defines first. */
export const GLOBE_PROJECTION_CODE = [
  `const projection = d3.geoOrthographic().translate([${CENTER[0]}, ${CENTER[1]}]).scale(radius).clipAngle(90).precision(0.5).rotate(rotation);`,
  "const draw = d3.geoPath(projection);",
].join("\n");

export const PATH_OF_CODE = [
  `const pathOf = (geometry = { type: "Sphere" }) => {`,
  "  const path = draw(geometry);",
  `  return path ? path.replace(/(\\.\\d)\\d+/g, "$1").replace(/Z(?=M)/g, "Z ") : hidden;`,
  "};",
].join("\n");

/** The sea, grid, land and borders of a globe as items, with `fill` and `tip` as code for each island `s`. */
export const globeItemsCode = (fill: string, tip: string) =>
  [
    `  { id: "ocean", type: "circle", x: "${CENTER[0]}", y: "${CENTER[1]}", radius: String(radius), fillcolor: ocean, color: ocean, showborder: "0" },`,
    `  { id: "grid", type: "path", path: pathOf(graticule), fillcolor: grid, thickness: "0.8" },`,
    `  ...islands.map((s) => ({ id: s.id, type: "path", path: pathOf(s.geometry), fillcolor: ${fill}, color: ${fill}, thickness: "0.3", tooltext: ${tip} })),`,
    `  { id: "borders", type: "path", path: pathOf(borders), fillcolor: border, thickness: "0.6" },`,
  ].join("\n");

/** The same items, built here. */
export function globeItems(c: GlobeColors, pathOf: ReturnType<typeof pathMaker>, fill: (s: Island) => string, tip: (s: Island) => string): Attrs[] {
  return [
    { id: "ocean", type: "circle", x: String(CENTER[0]), y: String(CENTER[1]), radius: String(RADIUS), fillcolor: c.ocean, color: c.ocean, showborder: "0" },
    { id: "grid", type: "path", path: pathOf(GRATICULE), fillcolor: c.grid, thickness: "0.8" },
    ...ISLANDS.map((s) => ({ id: s.id, type: "path", path: pathOf(s.geometry), fillcolor: fill(s), color: fill(s), thickness: "0.3", tooltext: tip(s) })),
    { id: "borders", type: "path", path: pathOf(BORDERS), fillcolor: c.border, thickness: "0.6" },
  ];
}

/** A value as the Code tab prints it: JSON, with a space after each comma of an array. */
export const literal = (value: string | number | (string | number)[]) =>
  Array.isArray(value) ? `[${value.map((v) => JSON.stringify(v)).join(", ")}]` : JSON.stringify(value);

/** The colour constants a drawing's code starts with. */
export const colorsCode = (c: Record<string, string | string[]>) =>
  Object.entries(c)
    .map(([name, value]) => `const ${name} = ${literal(value)};`)
    .join("\n");

/** The land as one shape per island with its bounds, and a test for points on it that skips far-off islands first. */
export const LAND_CODE = [
  "const land = [...topojson.feature(world, world.objects.land).features[0].geometry.coordinates].map((coordinates) => {",
  `  const geometry = { type: "Polygon", coordinates };`,
  "  return { geometry, bounds: d3.geoBounds(geometry) };",
  "});",
  "const onLand = (point = [0, 0]) =>",
  "  land.some(",
  "    ({ geometry, bounds: [[west, south], [east, north]] }) =>",
  "      point[1] >= south &&",
  "      point[1] <= north &&",
  "      (west <= east ? point[0] >= west && point[0] <= east : point[0] >= west || point[0] <= east) &&",
  "      d3.geoContains(geometry, point),",
  "  );",
].join("\n");

/* ------------------------------------------------------------------ Dragging a globe */

/** Where a marker goes while it is on the far side of a globe: off the drawing. */
export const OFF = -60;

/** The middle of the view, for a projection's current rotation. */
export function centerOf(projection: GeoProjection): [number, number] {
  const [lambda, phi] = projection.rotate();
  return [-lambda, -phi];
}

export const FACING_CODE = [
  "const center = () => [-projection.rotate()[0], -projection.rotate()[1]];",
  "const facing = (point = [0, 0]) => d3.geoDistance(point, center()) < Math.PI / 2;",
].join("\n");

/** Redrawing the land of a globe after it turns, as the Code tab prints it. */
export const LAND_REDRAW_CODE = [
  "islands.forEach((s) => chart.annotations.update(s.id, { path: pathOf(s.geometry) }));",
  `chart.annotations.update("grid", { path: pathOf(graticule) });`,
  `chart.annotations.update("borders", { path: pathOf(borders) });`,
];

/** The same for the site. */
export function redrawLand(chart: LiveChart, pathOf: ReturnType<typeof pathMaker>) {
  for (const s of ISLANDS) chart.annotations?.update(s.id, { path: pathOf(s.geometry) });
  chart.annotations?.update("grid", { path: pathOf(GRATICULE) });
  chart.annotations?.update("borders", { path: pathOf(BORDERS) });
}

/** Moves recomputed items into place: every attribute but the id. */
export function updateItems(chart: LiveChart, items: Attrs[]) {
  for (const { id, ...attrs } of items) chart.annotations?.update(String(id), Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, String(v)])));
}

/**
 * Dragging a globe to turn it, as the Code tab prints it. `redraw` lines run at most once a frame and start by turning
 * the projection to `view`; `setup`, `down`, `start` and `stop` add lines for demos that do more, such as a timer.
 */
export function dragCode(redraw: string[], more: { setup?: string[]; down?: string[]; start?: string[]; stop?: string[] } = {}) {
  const indent = (rows: string[] = [], by = "  ") => rows.map((row) => by + row);
  return [
    "const box = chart.options.containerElement;",
    "let view = [...rotation];",
    "let from = [0, 0, 0, 0];",
    "let dragging = false;",
    "let frame = 0;",
    ...(more.setup ?? []),
    "const redraw = () => {",
    "  frame = 0;",
    ...indent(redraw),
    "};",
    `box.style.touchAction = "none";`,
    "box.onpointerdown = (e) => {",
    "  dragging = true;",
    ...indent(more.down),
    "  from = [e.clientX, e.clientY, view[0], view[1]];",
    "  box.setPointerCapture(e.pointerId);",
    "};",
    "box.onpointermove = (e) => {",
    "  if (!dragging) return;",
    `  const step = (57.3 / radius) * (${WIDTH} / box.clientWidth);`,
    "  view = [from[2] + (e.clientX - from[0]) * step, Math.max(-85, Math.min(85, from[3] - (e.clientY - from[1]) * step))];",
    "  if (!frame) frame = requestAnimationFrame(redraw);",
    "};",
    "box.onpointerup = () => {",
    "  dragging = false;",
    "};",
    ...(more.start ?? []),
    "return () => {",
    "  cancelAnimationFrame(frame);",
    ...indent(more.stop),
    "  box.onpointerdown = null;",
    "  box.onpointermove = null;",
    "  box.onpointerup = null;",
    "};",
  ].join("\n");
}

/**
 * The same dragging for the site: a drag starts from the projection's angle at that moment, and `redraw` gets the new
 * angle at most once a frame. Returns how to stop it.
 */
export function dragToTurn(box: HTMLElement, projection: GeoProjection, redraw: (view: [number, number]) => void) {
  let view: [number, number] = [0, 0];
  let from = [0, 0, 0, 0];
  let dragging = false;
  let frame = 0;
  box.style.touchAction = "none";
  box.style.cursor = "grab";
  box.onpointerdown = (e) => {
    dragging = true;
    const [lambda, phi] = projection.rotate();
    from = [e.clientX, e.clientY, lambda, phi];
    box.setPointerCapture(e.pointerId);
  };
  box.onpointermove = (e) => {
    if (!dragging) return;
    const step = (57.3 / RADIUS) * (WIDTH / box.clientWidth);
    view = [from[2] + (e.clientX - from[0]) * step, Math.max(-85, Math.min(85, from[3] - (e.clientY - from[1]) * step))];
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        redraw(view);
      });
  };
  box.onpointerup = () => {
    dragging = false;
  };
  return () => {
    cancelAnimationFrame(frame);
    box.onpointerdown = null;
    box.onpointermove = null;
    box.onpointerup = null;
    box.style.touchAction = "";
    box.style.cursor = "";
  };
}
