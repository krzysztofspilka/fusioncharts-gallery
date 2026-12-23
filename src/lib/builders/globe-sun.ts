import { geoCircle, geoDistance, geoEquirectangular, type GeoProjection } from "d3-geo";
import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { mix, surface, table, type Attrs, type BuildContext, type Builder } from "@/lib/builders/shared";
import { flatItems, flatItemsCode } from "@/lib/builders/globe-flat";
import { cited, copyAttrs } from "@/lib/real-data";
import { CUSTOM_GLOBE } from "@/lib/real-data/custom-globe";
import {
  BORDERS_CODE,
  CAPTION_ROOM,
  centerOf,
  colorsCode,
  dragCode,
  dragToTurn,
  FACING_CODE,
  GEO_PACKAGES,
  GLOBE_PROJECTION_CODE,
  globeColors,
  globeItems,
  globeItemsCode,
  GRATICULE_CODE,
  HIDDEN,
  ISLANDS_CODE,
  LAND_REDRAW_CODE,
  OFF,
  orthographic,
  PATH_OF_CODE,
  pathMaker,
  RADIUS,
  redrawLand,
  updateItems,
} from "@/lib/builders/globe-shared";

/*
 * Day and night on a globe and on a flat map, at the moment of a solstice. The sun's position comes from the date and
 * time (the NOAA formulas for the sun's declination and the equation of time), and the night is a circle of 90 degrees
 * around the point opposite the sun, drawn see-through in layers so that twilight fades in.
 */

type Point = [number, number];
type Moment = (typeof CUSTOM_GLOBE)["day-and-night-globe"];

/** The point where the sun is overhead, as longitude and latitude in degrees. */
function sunAt(date: Date): Point {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const angle = ((2 * Math.PI) / 365) * ((date.getTime() - start) / 864e5 - 0.5);
  const tilt =
    0.006918 -
    0.399912 * Math.cos(angle) +
    0.070257 * Math.sin(angle) -
    0.006758 * Math.cos(2 * angle) +
    0.000907 * Math.sin(2 * angle) -
    0.002697 * Math.cos(3 * angle) +
    0.00148 * Math.sin(3 * angle);
  const minutes = 229.18 * (0.000075 + 0.001868 * Math.cos(angle) - 0.032077 * Math.sin(angle) - 0.014615 * Math.cos(2 * angle) - 0.040849 * Math.sin(2 * angle));
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const lon = -15 * (hours - 12 + minutes / 60);
  return [lon - 360 * Math.round(lon / 360), (tilt * 180) / Math.PI];
}

const SUN_CODE = [
  "const sunAt = (date = new Date()) => {",
  "  const start = Date.UTC(date.getUTCFullYear(), 0, 1);",
  "  const angle = ((2 * Math.PI) / 365) * ((date.getTime() - start) / 864e5 - 0.5);",
  "  const tilt =",
  "    0.006918 -",
  "    0.399912 * Math.cos(angle) +",
  "    0.070257 * Math.sin(angle) -",
  "    0.006758 * Math.cos(2 * angle) +",
  "    0.000907 * Math.sin(2 * angle) -",
  "    0.002697 * Math.cos(3 * angle) +",
  "    0.00148 * Math.sin(3 * angle);",
  "  const minutes = 229.18 * (0.000075 + 0.001868 * Math.cos(angle) - 0.032077 * Math.sin(angle) - 0.014615 * Math.cos(2 * angle) - 0.040849 * Math.sin(2 * angle));",
  "  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;",
  "  const lon = -15 * (hours - 12 + minutes / 60);",
  "  return [lon - 360 * Math.round(lon / 360), (tilt * 180) / Math.PI];",
  "};",
].join("\n");

/**
 * The night layers' sizes, in degrees around the point opposite the sun: the sun is below the horizon inside 90, and
 * each layer after that marks it a twilight limit deeper, down to 18 degrees below inside 72.
 */
const radiiOf = (set: Moment) => set.data.depths.map((depth) => 90 - depth);

/** The night layers' paths. */
function nightLayers(pathOf: ReturnType<typeof pathMaker>, sun: Point, radii: number[]) {
  const deepest = Math.min(...radii);
  return radii.map((radius, k) => ({
    id: `night${k}`,
    path: pathOf(
      geoCircle()
        .center([sun[0] + 180, -sun[1]])
        .radius(radius)
        .precision(2)(),
    ),
    tip: radius > deepest ? "Twilight" : "Night",
  }));
}

const nightCode = (radii: number[]) =>
  [
    `const radii = [${radii.join(", ")}];`,
    "const nightLayers = (sun = [0, 0]) =>",
    "  radii.map((radius, k) => ({",
    "    id: `night${k}`,",
    "    path: pathOf(d3.geoCircle().center([sun[0] + 180, -sun[1]]).radius(radius).precision(2)()),",
    `    tip: radius > ${Math.min(...radii)} ? "Twilight" : "Night",`,
    "  }));",
  ].join("\n");

/** Where the sun marker goes; on a globe it leaves the drawing while the sun is on the far side. */
const spotOf = (projection: GeoProjection, sun: Point, globe: boolean) => {
  const [x, y] = globe && geoDistance(sun, centerOf(projection)) >= Math.PI / 2 ? [OFF, OFF] : projection(sun)!;
  return { x: x.toFixed(1), y: y.toFixed(1) };
};

/** A moment's time and day in words, such as "20:50 UTC on 21 December 2026". */
const whenText = (date: Date) =>
  `${date.toISOString().slice(11, 16)} UTC on ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`;

/** The moment as the drawing prints it, such as "Sun at 20:50 UTC on 21 December 2026". */
const momentText = (date: Date) => `Sun at ${whenText(date)}`;

const spotCode = (globe: boolean) =>
  [
    "const spotOf = (sun = [0, 0]) => {",
    globe ? `  const [x, y] = facing(sun) ? projection(sun) : [${OFF}, ${OFF}];` : "  const [x, y] = projection(sun);",
    "  return { x: x.toFixed(1), y: y.toFixed(1) };",
    "};",
  ].join("\n");

/** Where the moment is printed: under the drawing on the right, clear of the caption and the globe. */
const MOMENT_AT = { x: 730, y: 446 };

/** Sea, land, night and sun colours from the site palette, with darker versions in dark mode. */
function dayColors(ctx: BuildContext) {
  const dark = ctx.mode === "dark";
  const base = surface(ctx.mode);
  const ocean = mix(ctx.palette[3], base, dark ? 0.62 : 0.74);
  return {
    ...globeColors(ctx),
    ocean,
    land: mix(ctx.palette[0], base, dark ? 0.45 : 0.38),
    grid: mix(ocean, dark ? "#ffffff" : base, dark ? 0.1 : 0.45),
    night: dark ? "#000000" : "#0B1026",
    shade: dark ? "26" : "17",
    sun: mix(ctx.palette[7], "#FFE680", 0.55),
  };
}

type DayColors = ReturnType<typeof dayColors>;

/** The night layers, the sun and the moment, which turning a globe moves. */
function skyItems(c: DayColors, projection: GeoProjection, pathOf: ReturnType<typeof pathMaker>, sun: Point, radii: number[], moment: string, globe: boolean): Attrs[] {
  return [
    ...nightLayers(pathOf, sun, radii).map((layer) => ({ id: layer.id, type: "path", path: layer.path, fillcolor: c.night, color: c.night, alpha: c.shade, thickness: "0.1", tooltext: layer.tip })),
    { id: "sun", type: "circle", ...spotOf(projection, sun, globe), radius: "8", fillcolor: c.sun, color: c.sun, showborder: "1", bordercolor: c.border, borderthickness: "2", tooltext: "The sun is overhead here" },
    { id: "time", type: "text", text: moment, x: String(MOMENT_AT.x), y: String(MOMENT_AT.y), fontsize: "12", color: c.label, align: "right" },
  ];
}

const skyItemsCode = (moment: string) =>
  [
    `  ...nightLayers(sun).map((layer) => ({ id: layer.id, type: "path", path: layer.path, fillcolor: night, color: night, alpha: shade, thickness: "0.1", tooltext: layer.tip })),`,
    `  { id: "sun", type: "circle", ...spotOf(sun), radius: "8", fillcolor: sunColor, color: sunColor, showborder: "1", bordercolor: border, borderthickness: "2", tooltext: "The sun is overhead here" },`,
    `  { id: "time", type: "text", text: ${JSON.stringify(moment)}, x: "${MOMENT_AT.x}", y: "${MOMENT_AT.y}", fontsize: "12", color: label, align: "right" },`,
  ].join("\n");

const colorLines = (c: DayColors) =>
  colorsCode({ ocean: c.ocean, land: c.land, border: c.border, grid: c.grid, night: c.night, shade: c.shade, sunColor: c.sun, label: c.label });

/** Places to check against the sun in the data table. */
const PLACES: [string, number, number][] = [
  ["North Pole", 0, 90],
  ["Tromsø", 18.96, 69.65],
  ["Reykjavik", -21.94, 64.15],
  ["London", -0.1, 51.5],
  ["New York", -74, 40.7],
  ["Los Angeles", -118.2, 34.1],
  ["São Paulo", -46.6, -23.5],
  ["Lagos", 3.4, 6.5],
  ["Dubai", 55.3, 25.2],
  ["Mumbai", 72.9, 19.1],
  ["Tokyo", 139.7, 35.7],
  ["Sydney", 151.2, -33.9],
  ["South Pole", 0, -90],
];

const degrees = (value: number, plus: string, minus: string) => `${Math.abs(value).toFixed(1)}° ${value < 0 ? minus : plus}`;

function daylightTable(set: Moment, date: Date, sun: Point) {
  return table(
    `Daylight at the moment of the ${set.data.name}, ${whenText(date)}. The sun is overhead at ${degrees(sun[1], "N", "S")}, ${degrees(sun[0], "E", "W")}.`,
    ["Place", "Sun", "Sun's height"],
    PLACES.map(([name, lon, lat]) => {
      const height = 90 - (geoDistance([lon, lat], sun) * 180) / Math.PI;
      return [name, height > 0 ? "Day" : height > -18 ? "Twilight" : "Night", `${Math.abs(height).toFixed(1)}° ${height < 0 ? "below" : "above"} the horizon`];
    }),
  );
}

/* ------------------------------------------------------------------ Day and Night Globe */

/** The line from day to night faces you: the middle of the globe is 45 degrees east of the sun. */
const viewOf = (sun: Point): Point => [-(sun[0] + 45), -20];

const dayAndNightGlobe: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["day-and-night-globe"];
  const c = dayColors(ctx);
  const date = new Date(set.data.at);
  const radii = radiiOf(set);
  const moment = momentText(date);
  const sun = sunAt(date);
  const projection = orthographic(viewOf(sun));
  const pathOf = pathMaker(projection);
  const items = [...globeItems(c, pathOf, () => c.land, (s) => s.name), ...skyItems(c, projection, pathOf, sun, radii, moment, true)];
  const before = [
    colorLines(c),
    `const radius = ${RADIUS};`,
    `const hidden = "${HIDDEN}";`,
    `const moment = new Date("${set.data.at}");`,
    "",
    SUN_CODE,
    "const sun = sunAt(moment);",
    "const rotation = [-(sun[0] + 45), -20];",
    GLOBE_PROJECTION_CODE,
    GRATICULE_CODE,
    BORDERS_CODE,
    ISLANDS_CODE,
    PATH_OF_CODE,
    FACING_CODE,
    nightCode(radii),
    spotCode(true),
    "",
    "const items = [",
    globeItemsCode("land", "s.name"),
    skyItemsCode(moment),
    "];",
  ].join("\n");
  const live = dragCode([
    "projection.rotate(view);",
    ...LAND_REDRAW_CODE,
    "nightLayers(sun).forEach((layer) => chart.annotations.update(layer.id, { path: layer.path }));",
    `chart.annotations.update("sun", spotOf(sun));`,
  ]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      live: {
        attach: (chart, box) => {
          const turning = orthographic(viewOf(sun));
          const pathOf = pathMaker(turning);
          const stop = dragToTurn(box, turning, (view) => {
            turning.rotate(view);
            redrawLand(chart, pathOf);
            updateItems(chart, skyItems(c, turning, pathOf, sun, radii, moment, true));
          });
          return { stop };
        },
      },
      alt: `A globe at the moment of the ${set.data.name} in 2026, with a see-through dark shape over the half of the world where it is night, fading through twilight at its edge. A sun marks where the sun is overhead, ${degrees(sun[1], "N", "S")}, and the Arctic stays dark all day. Drag the globe to turn it.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE }, live },
    },
    table: daylightTable(set, date, sun),
    ...cited(set),
  };
};

/* ------------------------------------------------------------------ Day and Night Map */

/** The map fills the width under the caption, two degrees of longitude to every three units. */
const MAP_BOX: [[number, number], [number, number]] = [
  [10, CAPTION_ROOM + 4],
  [730, CAPTION_ROOM + 364],
];

const dayAndNightMap: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["day-and-night-map"];
  const c = dayColors(ctx);
  const date = new Date(set.data.at);
  const radii = radiiOf(set);
  const moment = momentText(date);
  const sun = sunAt(date);
  const projection = geoEquirectangular().fitExtent(MAP_BOX, { type: "Sphere" });
  const pathOf = pathMaker(projection);
  const items = [...flatItems(c, pathOf, () => c.land), ...skyItems(c, projection, pathOf, sun, radii, moment, false)];
  const before = [
    colorLines(c),
    `const hidden = "${HIDDEN}";`,
    `const moment = new Date("${set.data.at}");`,
    "",
    SUN_CODE,
    "const sun = sunAt(moment);",
    `const projection = d3.geoEquirectangular().fitExtent([${MAP_BOX.map((corner) => `[${corner.join(", ")}]`).join(", ")}], { type: "Sphere" });`,
    "const draw = d3.geoPath(projection);",
    GRATICULE_CODE,
    BORDERS_CODE,
    ISLANDS_CODE,
    PATH_OF_CODE,
    nightCode(radii),
    spotCode(false),
    "",
    "const items = [",
    flatItemsCode("land"),
    skyItemsCode(moment),
    "];",
  ].join("\n");
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      alt: `A flat world map at the moment of the ${set.data.name} in 2026, with a see-through dark shape over the places where it is night, fading through twilight at its edge. A sun marks where the sun is overhead, over the Arabian Peninsula. The night stops short of the Arctic, where the sun does not set at all that day.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE } },
    },
    table: daylightTable(set, date, sun),
    ...cited(set),
  };
};

export const globeSunVariants: Record<string, Builder> = {
  "day-and-night-globe": dayAndNightGlobe,
  "day-and-night-map": dayAndNightMap,
};
