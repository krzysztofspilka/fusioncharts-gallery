import { geoDistance, geoInterpolate, type GeoProjection } from "d3-geo";
import { novaTokens } from "@/lib/skins";
import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { mix, num, surface, table, type Attrs, type Builder, type Live } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_GLOBE } from "@/lib/real-data/custom-globe";
import { dotOnLand } from "@/lib/builders/globe-land";
import {
  BORDERS_CODE,
  CENTER,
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
  LAND_CODE,
  LAND_REDRAW_CODE,
  literal,
  OFF,
  orthographic,
  PATH_OF_CODE,
  pathMaker,
  RADIUS,
  redrawLand,
  text,
  updateItems,
  type GlobeColors,
} from "@/lib/builders/globe-shared";

/*
 * Globes with markers that turn when dragged: land as dots, flight arcs, bubbles and columns. Each marker is worked out
 * again for the new angle; markers on the far side move off the drawing, and arcs are cut where they pass behind.
 */

type Point = [number, number];

const [CX, CY] = CENTER;

const isFacing = (point: Point, center: Point) => geoDistance(point, center) < Math.PI / 2;

/** Where a place is drawn, or off the drawing while it is on the far side. */
const spotOf = (projection: GeoProjection, point: Point): Point => (isFacing(point, centerOf(projection)) ? projection(point)! : [OFF, OFF]);

/** Moves a projected point away from the globe's centre, `height` times as far: the top of a column or an arc. */
const lift = (point: Point, height: number): Point => [CX + (point[0] - CX) * height, CY + (point[1] - CY) * height];

const LIFT_CODE = `const lift = (point = [0, 0], height = 1) => [${CX} + (point[0] - ${CX}) * height, ${CY} + (point[1] - ${CY}) * height];`;

/** The shared code of the globes with land: colours, projection, countries and paths. */
const globeCode = (c: GlobeColors, rotation: Point, extra: string[] = []) =>
  [
    colorsCode({ ocean: c.ocean, land: c.land, border: c.border, grid: c.grid, title: c.title, label: c.label }),
    ...extra,
    `const radius = ${RADIUS};`,
    `const hidden = "${HIDDEN}";`,
    `const rotation = [${rotation.join(", ")}];`,
    "",
    GLOBE_PROJECTION_CODE,
    GRATICULE_CODE,
    BORDERS_CODE,
    ISLANDS_CODE,
    PATH_OF_CODE,
    FACING_CODE,
  ].join("\n");

const GLOBE_ITEMS_CODE = globeItemsCode("land", "s.name");

const lines = (rows: string[]) => rows.join("\n");

/** Turning a globe with land and markers: the site's version of the printed drag code. */
function turnWithMarkers(start: Point, markers: (projection: GeoProjection) => Attrs[]): Live {
  return {
    attach: (chart, box) => {
      const projection = orthographic(start);
      const pathOf = pathMaker(projection);
      const stop = dragToTurn(box, projection, (view) => {
        projection.rotate(view);
        redrawLand(chart, pathOf);
        updateItems(chart, markers(projection));
      });
      return { stop };
    },
  };
}

/** The printed drag code for a globe with land, with `markers` as the code that lists the markers to move. */
const markerDragCode = (markers: string) => dragCode(["projection.rotate(view);", ...LAND_REDRAW_CODE, `${markers}.forEach(({ id, ...attrs }) => chart.annotations.update(id, attrs));`]);

/* ------------------------------------------------------------------ Dotted Globe */

const COUNT = 5000;
const TURN = Math.PI * (3 - Math.sqrt(5));
/** Points spread evenly over the sphere (a Fibonacci lattice), as longitude and latitude, so each stands for an equal area. */
const POINTS = Array.from({ length: COUNT }, (_, i): Point => [((((i * TURN * 180) / Math.PI) % 360) + 540) % 360 - 180, (Math.asin(1 - (2 * (i + 0.5)) / COUNT) * 180) / Math.PI]);

/** Colour bands by latitude, north to south. */
const bandOf = (lat: number) => Math.max(0, Math.min(3, Math.floor((60 - lat) / 30)));
const DOTS = POINTS.filter((_, i) => dotOnLand(i)).map((point) => ({ point, band: bandOf(point[1]) }));

/** The middle of the globe at the start. */
const DOT_ROTATION: Point = [-20, -15];

/** Dot colours, north to south, from the dark palette because the ball is dark in both themes. */
const dotColors = () => {
  const p = novaTokens("dark").palette;
  return [p[1], p[3], p[4], p[0]];
};

/** A small hexagon, which reads as a dot at this size and can share one path with the other dots of its colour. */
const hexagon = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => `${k ? "L" : "M"}${(x + r * Math.cos((k * Math.PI) / 3)).toFixed(1)},${(y + r * Math.sin((k * Math.PI) / 3)).toFixed(1)}`).join("") + "Z";

/** One path per colour band, holding the dots that face you, smaller towards the edge. */
function bandItems(projection: GeoProjection, colors: string[]): Attrs[] {
  const center = centerOf(projection);
  return colors.map((color, band) => {
    const path = DOTS.filter((d) => d.band === band && isFacing(d.point, center))
      .map((d) => {
        const [x, y] = projection(d.point)!;
        const depth = Math.sqrt(Math.max(0, 1 - ((x - CX) ** 2 + (y - CY) ** 2) / RADIUS ** 2));
        return hexagon(x, y, 1 + 1.5 * depth);
      })
      .join(" ");
    return { id: `band${band}`, type: "path", path: path || HIDDEN, fillcolor: color, color, thickness: "0.1" };
  });
}

/** The facts the dots stand for, and how many fall on land. */
function landTable(facing: number) {
  const { earthKm2, oceanKm2, landKm2, landShare } = CUSTOM_GLOBE["dotted-globe"].data;
  const km2 = unitText({ suffix: " km²" });
  const share = unitText({ suffix: "%" });
  return table(
    "How the dots measure land: each stands for an equal patch of Earth's surface.",
    ["Measure", "Value"],
    [
      ["Dots spread evenly over the globe", num(COUNT)],
      ["Dots on land", num(DOTS.length)],
      ["Share of the dots on land", share(Math.round((DOTS.length / COUNT) * 1000) / 10)],
      ["Share of Earth's surface that is land", share(landShare)],
      ["Earth's surface", km2(earthKm2)],
      ["Ocean", km2(oceanKm2)],
      ["Land", km2(landKm2)],
      ["Area each dot stands for", km2(Math.round(earthKm2 / COUNT))],
      ["Dots on land facing you at the start", num(facing)],
    ],
  );
}

const dottedGlobe: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["dotted-globe"];
  const dark = ctx.mode === "dark";
  const ball = dark ? "#1A2136" : "#1F2540";
  const rim = dark ? "#2B3453" : "#1F2540";
  const colors = dotColors();
  const projection = orthographic(DOT_ROTATION);
  const facingCount = DOTS.filter((d) => isFacing(d.point, centerOf(projection))).length;
  const items: Attrs[] = [
    { id: "ball", type: "circle", x: String(CX), y: String(CY), radius: String(RADIUS), fillcolor: ball, color: ball, showborder: "1", bordercolor: rim, borderthickness: "1" },
    ...bandItems(projection, colors),
  ];
  const before = lines([
    colorsCode({ ball, rim, colors }),
    `const radius = ${RADIUS};`,
    `const hidden = "${HIDDEN}";`,
    `const rotation = [${DOT_ROTATION.join(", ")}];`,
    `const count = ${COUNT};`,
    "const turn = Math.PI * (3 - Math.sqrt(5));",
    "",
    `const projection = d3.geoOrthographic().translate([${CX}, ${CY}]).scale(radius).clipAngle(90).precision(0.5).rotate(rotation);`,
    FACING_CODE,
    LAND_CODE,
    "const points = Array.from({ length: count }, (_, i) => [((((i * turn * 180) / Math.PI) % 360) + 540) % 360 - 180, (Math.asin(1 - (2 * (i + 0.5)) / count) * 180) / Math.PI]);",
    "const bandOf = (lat = 0) => Math.max(0, Math.min(3, Math.floor((60 - lat) / 30)));",
    "const dots = points.filter((point) => onLand(point)).map((point) => ({ point, band: bandOf(point[1]) }));",
    "const hexagon = (x = 0, y = 0, r = 1) =>",
    '  Array.from({ length: 6 }, (_, k) => `${k ? "L" : "M"}${(x + r * Math.cos((k * Math.PI) / 3)).toFixed(1)},${(y + r * Math.sin((k * Math.PI) / 3)).toFixed(1)}`).join("") + "Z";',
    "const bands = () =>",
    "  colors.map((color, band) => {",
    "    const path = dots",
    "      .filter((d) => d.band === band && facing(d.point))",
    "      .map((d) => {",
    "        const [x, y] = projection(d.point);",
    `        const depth = Math.sqrt(Math.max(0, 1 - ((x - ${CX}) ** 2 + (y - ${CY}) ** 2) / radius ** 2));`,
    "        return hexagon(x, y, 1 + 1.5 * depth);",
    "      })",
    `      .join(" ");`,
    `    return { id: \`band\${band}\`, type: "path", path: path || hidden, fillcolor: color, color, thickness: "0.1" };`,
    "  });",
    "",
    "const items = [",
    `  { id: "ball", type: "circle", x: "${CX}", y: "${CY}", radius: String(radius), fillcolor: ball, color: ball, showborder: "1", bordercolor: rim, borderthickness: "1" },`,
    "  ...bands(),",
    "];",
  ]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      live: {
        attach: (chart, box) => {
          const turning = orthographic(DOT_ROTATION);
          const stop = dragToTurn(box, turning, (rotation) => {
            turning.rotate(rotation);
            updateItems(chart, bandItems(turning, colors));
          });
          return { stop };
        },
      },
      alt: `A dark globe showing Europe and Africa, with the land drawn as about ${num(Math.round(facingCount / 50) * 50)} small dots in bands of colour from violet in the north to green in the south. The ${num(COUNT)} dots of the whole globe each stand for the same area, and ${num(DOTS.length)} of them fall on land, close to land's real share of ${Math.round(set.data.landShare)}%. Drag it to turn it.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE }, live: dragCode(["projection.rotate(view);", "bands().forEach(({ id, ...attrs }) => chart.annotations.update(id, attrs));"]) },
    },
    table: landTable(facingCount),
    ...cited(set),
  };
};

/* ------------------------------------------------------------------ Globe with Bubbles */

const BUBBLE_ROTATION: Point = [-40, -30];
/** Circle radius for visitors in millions, so that the circle's area, not its width, follows the value. */
const radiusOf = (value: number) => Math.sqrt(value) * 9;
const SIZE_KEY = [1, 3, 6];

const globeWithBubbles: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["globe-with-bubbles"];
  const { regions } = set.data;
  const c = globeColors(ctx);
  const visitors = unitText(set.copy);
  const regionColors = [ctx.palette[1], ctx.palette[5], ctx.palette[2]];
  const museums = set.data.museums.map(({ name, lon, lat, region, visitors }) => ({ name, lon, lat, region: regions.indexOf(region), visitors }));
  // Largest first, so small circles stay on top.
  const order = [...museums].sort((a, b) => b.visitors - a.visitors);
  const bubbles = (projection: GeoProjection): Attrs[] =>
    order.map((s, i) => {
      const [x, y] = spotOf(projection, [s.lon, s.lat]);
      const color = regionColors[s.region];
      return {
        id: `b${i}`,
        type: "circle",
        x: x.toFixed(1),
        y: y.toFixed(1),
        radius: radiusOf(s.visitors).toFixed(1),
        fillcolor: color,
        color,
        fillalpha: "75",
        showborder: "1",
        bordercolor: c.border,
        borderthickness: "1",
        tooltext: `${s.name}: ${visitors(s.visitors)} visitors`,
      };
    });
  const projection = orthographic(BUBBLE_ROTATION);
  const legend: Attrs[] = [
    text("regionsTitle", "Region", 600, 90, c.title, { fontsize: "12", bold: "1" }),
    ...regions.flatMap((name, k) => [
      { id: `region${k}`, type: "circle", x: "606", y: String(112 + k * 22), radius: "6", fillcolor: regionColors[k], color: regionColors[k], showborder: "0" },
      text(`regionText${k}`, name, 618, 112 + k * 22, c.label),
    ]),
    text("sizeTitle", "Visitors in 2025", 600, 200, c.title, { fontsize: "12", bold: "1" }),
    ...SIZE_KEY.flatMap((value, k) => [
      { id: `size${k}`, type: "circle", x: "622", y: String(232 + k * 50), radius: radiusOf(value).toFixed(1), fillcolor: c.land, color: c.land, showborder: "1", bordercolor: c.label, borderthickness: "1" },
      text(`sizeText${k}`, `${value} million`, 654, 232 + k * 50, c.label),
    ]),
  ];
  const items = [...globeItems(c, pathMaker(projection), () => c.land, (s) => s.name), ...bubbles(projection), ...legend];
  const before = lines([
    globeCode(c, BUBBLE_ROTATION, [`const regions = ${literal([...regions])};`, `const regionColors = ${literal(regionColors)};`]),
    "const radiusOf = (value = 0) => Math.sqrt(value) * 9;",
    "const museums = [",
    ...museums.map((s) => `  { name: ${JSON.stringify(s.name)}, lon: ${s.lon}, lat: ${s.lat}, region: ${s.region}, visitors: ${s.visitors} },`),
    "];",
    "const order = [...museums].sort((a, b) => b.visitors - a.visitors);",
    "const bubbles = () =>",
    "  order.map((s, i) => {",
    `    const [x, y] = facing([s.lon, s.lat]) ? projection([s.lon, s.lat]) : [${OFF}, ${OFF}];`,
    "    const color = regionColors[s.region];",
    "    return {",
    "      id: `b${i}`,",
    `      type: "circle",`,
    "      x: x.toFixed(1),",
    "      y: y.toFixed(1),",
    "      radius: radiusOf(s.visitors).toFixed(1),",
    "      fillcolor: color,",
    "      color,",
    `      fillalpha: "75",`,
    `      showborder: "1",`,
    "      bordercolor: border,",
    `      borderthickness: "1",`,
    "      tooltext: `${s.name}: ${s.visitors} million visitors`,",
    "    };",
    "  });",
    "const legend = [",
    `  { id: "regionsTitle", type: "text", text: "Region", x: "600", y: "90", fontsize: "12", color: title, align: "left", bold: "1" },`,
    "  ...regions.flatMap((name, k) => [",
    `    { id: \`region\${k}\`, type: "circle", x: "606", y: String(112 + k * 22), radius: "6", fillcolor: regionColors[k], color: regionColors[k], showborder: "0" },`,
    `    { id: \`regionText\${k}\`, type: "text", text: name, x: "618", y: String(112 + k * 22), fontsize: "11", color: label, align: "left" },`,
    "  ]),",
    `  { id: "sizeTitle", type: "text", text: "Visitors in 2025", x: "600", y: "200", fontsize: "12", color: title, align: "left", bold: "1" },`,
    `  ...${literal(SIZE_KEY)}.flatMap((value, k) => [`,
    `    { id: \`size\${k}\`, type: "circle", x: "622", y: String(232 + k * 50), radius: radiusOf(value).toFixed(1), fillcolor: land, color: land, showborder: "1", bordercolor: label, borderthickness: "1" },`,
    `    { id: \`sizeText\${k}\`, type: "text", text: \`\${value} million\`, x: "654", y: String(232 + k * 50), fontsize: "11", color: label, align: "left" },`,
    "  ]),",
    "];",
    "",
    "const items = [",
    GLOBE_ITEMS_CODE,
    "  ...bubbles(),",
    "  ...legend,",
    "];",
  ]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      live: turnWithMarkers(BUBBLE_ROTATION, bubbles),
      alt: `A globe centred on the Middle East with a circle on each of ${museums.length} of the world's most-visited art museums. The circle's area shows visitors in 2025, and its colour shows the region. The ${order[0].name.split(",")[0]} has the largest circle, with ${visitors(order[0].visitors)} visitors. Drag the globe to turn it; circles on the far side are hidden.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE }, live: markerDragCode("bubbles()") },
    },
    table: table(
      `Visitors to ${museums.length} of the world's most-visited art museums in 2025, most first.`,
      ["Museum", "Region", "Visitors in 2025"],
      order.map((s) => [s.name, regions[s.region], visitors(s.visitors)]),
    ),
    ...cited(set),
  };
};

/* ------------------------------------------------------------------ Globe with 3D Columns */

const COLUMN_ROTATION: Point = [-15, -32];
/** Metres per colour step: five steps cover the tallest building, 828 m. */
const STEP_M = 170;

const globeWith3dColumns: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["globe-with-3d-columns"];
  const metres = unitText(set.copy);
  const c = globeColors(ctx);
  const tops = c.steps.map((step) => mix(step, "#ffffff", 0.35));
  const towers = set.data.towers.map(({ city, building, lon, lat, height }) => ({ name: city, building, lon, lat, value: height }));
  const tipOf = (s: (typeof towers)[number]) => (s.building ? `${s.name}, ${s.building}: ${metres(s.value)}` : `${s.name}: ${metres(s.value)}`);
  // One slot per city, filled back to front with the columns that face you, so nearer columns are drawn over farther ones.
  const columns = (projection: GeoProjection): Attrs[] => {
    const center = centerOf(projection);
    const shown = towers.filter((s) => isFacing([s.lon, s.lat], center)).sort((a, b) => geoDistance([b.lon, b.lat], center) - geoDistance([a.lon, a.lat], center));
    return towers.flatMap((_, i) => {
      const s = shown[i];
      const base: Point = s ? projection([s.lon, s.lat])! : [OFF, OFF];
      const top = s ? lift(base, 1 + s.value / 1500) : [OFF, OFF];
      const step = s ? Math.min(4, Math.floor(s.value / STEP_M)) : 0;
      const tip = s ? tipOf(s) : "";
      return [
        { id: `col${i}`, type: "line", x: base[0].toFixed(1), y: base[1].toFixed(1), tox: top[0].toFixed(1), toy: top[1].toFixed(1), color: c.steps[step], thickness: "7", tooltext: tip },
        { id: `cap${i}`, type: "circle", x: top[0].toFixed(1), y: top[1].toFixed(1), radius: "3.5", fillcolor: tops[step], color: tops[step], showborder: "0", tooltext: tip },
      ];
    });
  };
  const projection = orthographic(COLUMN_ROTATION);
  const legend: Attrs[] = [
    text("key", "Height in metres", 610, 130, c.title, { fontsize: "12", bold: "1" }),
    ...c.steps.flatMap((fill, k) => [
      { id: `key${k}`, type: "rectangle", x: "610", y: String(146 + k * 26), tox: "628", toy: String(164 + k * 26), fillcolor: fill, color: fill, showborder: "0" },
      text(`keyText${k}`, `${k * STEP_M} to ${k * STEP_M + STEP_M}`, 636, 155 + k * 26, c.label),
    ]),
  ];
  const items = [...globeItems(c, pathMaker(projection), () => c.land, (s) => s.name), ...columns(projection), ...legend];
  const before = lines([
    globeCode(c, COLUMN_ROTATION, [`const steps = ${literal(c.steps)};`, `const tops = ${literal(tops)};`]),
    LIFT_CODE,
    "const towers = [",
    ...towers.map((s) => `  { name: ${JSON.stringify(s.name)}, building: ${JSON.stringify(s.building)}, lon: ${s.lon}, lat: ${s.lat}, value: ${s.value} },`),
    "];",
    "const columns = () => {",
    "  const shown = towers.filter((s) => facing([s.lon, s.lat])).sort((a, b) => d3.geoDistance([b.lon, b.lat], center()) - d3.geoDistance([a.lon, a.lat], center()));",
    "  return towers.flatMap((_, i) => {",
    "    const s = shown[i];",
    `    const base = s ? projection([s.lon, s.lat]) : [${OFF}, ${OFF}];`,
    `    const top = s ? lift(base, 1 + s.value / 1500) : [${OFF}, ${OFF}];`,
    `    const step = s ? Math.min(4, Math.floor(s.value / ${STEP_M})) : 0;`,
    '    const tip = s ? (s.building ? `${s.name}, ${s.building}: ${s.value} m` : `${s.name}: ${s.value} m`) : "";',
    "    return [",
    `      { id: \`col\${i}\`, type: "line", x: base[0].toFixed(1), y: base[1].toFixed(1), tox: top[0].toFixed(1), toy: top[1].toFixed(1), color: steps[step], thickness: "7", tooltext: tip },`,
    `      { id: \`cap\${i}\`, type: "circle", x: top[0].toFixed(1), y: top[1].toFixed(1), radius: "3.5", fillcolor: tops[step], color: tops[step], showborder: "0", tooltext: tip },`,
    "    ];",
    "  });",
    "};",
    "const legend = [",
    `  { id: "key", type: "text", text: "Height in metres", x: "610", y: "130", fontsize: "12", color: title, align: "left", bold: "1" },`,
    "  ...steps.flatMap((fill, k) => [",
    `    { id: \`key\${k}\`, type: "rectangle", x: "610", y: String(146 + k * 26), tox: "628", toy: String(164 + k * 26), fillcolor: fill, color: fill, showborder: "0" },`,
    `    { id: \`keyText\${k}\`, type: "text", text: \`\${k * ${STEP_M}} to \${k * ${STEP_M} + ${STEP_M}}\`, x: "636", y: String(155 + k * 26), fontsize: "11", color: label, align: "left" },`,
    "  ]),",
    "];",
    "",
    "const items = [",
    GLOBE_ITEMS_CODE,
    "  ...columns(),",
    "  ...legend,",
    "];",
  ]);
  const [tallest] = towers;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      live: turnWithMarkers(COLUMN_ROTATION, columns),
      alt: `A globe centred on the eastern Mediterranean with a column standing on each of ${towers.length} cities. Its length and colour show the height of the city's tallest building. ${tallest.name} has the tallest column, for the ${metres(tallest.value)} ${tallest.building}. Drag the globe to turn it; columns on the far side are hidden.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE }, live: markerDragCode("columns()") },
    },
    table: table(
      `The tallest completed building in ${towers.length} cities, to its architectural top, tallest first.`,
      ["City", "Building", "Height"],
      [...towers].sort((a, b) => b.value - a.value).map((s) => [s.name, s.building ?? "–", metres(s.value)]),
    ),
    ...cited(set),
  };
};

/* ------------------------------------------------------------------ Globe with Flight Arcs */

/** Over the North Pacific, so the longest leg, from Nagoya to Hawaii, faces you. */
const ARC_ROTATION: Point = [-175, -30];
const WIDTH_KEY = [10, 50, 100];

/** The arc between two places as path commands: raised highest in the middle, cut where it is behind the globe. */
function arcPath(projection: GeoProjection, from: Point, to: Point) {
  const middle = centerOf(projection);
  const along = geoInterpolate(from, to);
  const distance = geoDistance(from, to);
  let path = "";
  let drawing = false;
  for (let i = 0; i <= 50; i++) {
    const point = along(i / 50);
    const height = 1 + 0.18 * distance * Math.sin((Math.PI * i) / 50);
    const away = geoDistance(point, middle);
    if (away > Math.PI / 2 && height * Math.sin(away) < 1) {
      drawing = false;
      continue;
    }
    const [x, y] = lift(projection(point)!, height);
    path += `${drawing ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    drawing = true;
  }
  return path || HIDDEN;
}

const ARC_CODE = lines([
  "const arcPath = (from = [0, 0], to = [0, 0]) => {",
  "  const middle = center();",
  "  const along = d3.geoInterpolate(from, to);",
  "  const distance = d3.geoDistance(from, to);",
  `  let path = "";`,
  "  let drawing = false;",
  "  for (let i = 0; i <= 50; i++) {",
  "    const point = along(i / 50);",
  "    const height = 1 + 0.18 * distance * Math.sin((Math.PI * i) / 50);",
  "    const away = d3.geoDistance(point, middle);",
  "    if (away > Math.PI / 2 && height * Math.sin(away) < 1) {",
  "      drawing = false;",
  "      continue;",
  "    }",
  "    const [x, y] = lift(projection(point), height);",
  '    path += `${drawing ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;',
  "    drawing = true;",
  "  }",
  "  return path || hidden;",
  "};",
]);

/** Line width for hours in the air. */
const widthOf = (hours: number) => (1 + hours / 20).toFixed(1);

/** A flight time such as "117:52" in minutes. */
const minutesOf = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Minutes as words, such as "117 h 52 min". */
const durationOf = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

const globeWithFlightArcs: Builder = (ctx) => {
  const set = CUSTOM_GLOBE["globe-with-flight-arcs"];
  const { legs } = set.data;
  const c = globeColors(ctx);
  // A colour for each year of the journey: legs 1 to 8 flew in 2015, the rest in 2016.
  const years = [...new Set(legs.map((l) => l.start.slice(0, 4)))];
  const colors = [ctx.palette[2], ctx.palette[3]];
  const colorOf = (start: string) => colors[years.indexOf(start.slice(0, 4))];
  const dot = surface(ctx.mode);
  const km = unitText({ suffix: " km" });
  // Every stop once: the end of each leg, the last being the start and finish.
  const places = legs.map((l, i) => ({ name: l.to, lon: l.toLon, lat: l.toLat, color: i === legs.length - 1 ? c.title : colorOf(l.start) }));
  const markers = (projection: GeoProjection): Attrs[] => [
    ...legs.map((l, i) => ({
      id: `a${i}`,
      type: "path",
      path: arcPath(projection, [l.fromLon, l.fromLat], [l.toLon, l.toLat]),
      fillcolor: colorOf(l.start),
      thickness: widthOf(l.hours),
      tooltext: `Leg ${l.leg}, ${l.from} to ${l.to}: ${durationOf(minutesOf(l.time))}, ${km(l.km)}`,
    })),
    ...places.map((s, i) => {
      const [x, y] = spotOf(projection, [s.lon, s.lat]);
      return { id: `stop${i}`, type: "circle", x: x.toFixed(1), y: y.toFixed(1), radius: "4", fillcolor: dot, color: dot, showborder: "1", bordercolor: s.color, borderthickness: "2", tooltext: s.name };
    }),
  ];
  const projection = orthographic(ARC_ROTATION);
  const legend: Attrs[] = [
    text("yearsTitle", "Year", 600, 110, c.title, { fontsize: "12", bold: "1" }),
    ...years.flatMap((year, k) => [
      { id: `year${k}`, type: "line", x: "600", y: String(134 + k * 22), tox: "630", toy: String(134 + k * 22), color: colors[k], thickness: "3" },
      text(`yearText${k}`, year, 640, 134 + k * 22, c.label),
    ]),
    text("key", "Hours in the air", 600, 210, c.title, { fontsize: "12", bold: "1" }),
    ...WIDTH_KEY.flatMap((hours, k) => [
      { id: `key${k}`, type: "line", x: "600", y: String(236 + k * 24), tox: "630", toy: String(236 + k * 24), color: c.label, thickness: widthOf(hours) },
      text(`keyText${k}`, `${hours} h`, 640, 236 + k * 24, c.label),
    ]),
  ];
  const items = [...globeItems(c, pathMaker(projection), () => c.land, (s) => s.name), ...markers(projection), ...legend];
  const before = lines([
    globeCode(c, ARC_ROTATION, [`const years = ${literal(years)};`, `const colors = ${literal(colors)};`, `const dot = "${dot}";`]),
    LIFT_CODE,
    "const legs = [",
    ...legs.map(
      (l) =>
        `  { leg: ${l.leg}, from: ${JSON.stringify(l.from)}, fromLon: ${l.fromLon}, fromLat: ${l.fromLat}, to: ${JSON.stringify(l.to)}, toLon: ${l.toLon}, toLat: ${l.toLat}, start: "${l.start}", time: "${l.time}", hours: ${l.hours}, km: ${l.km} },`,
    ),
    "];",
    "const colorOf = (start = \"\") => colors[years.indexOf(start.slice(0, 4))];",
    "const places = legs.map((l, i) => ({ name: l.to, lon: l.toLon, lat: l.toLat, color: i === legs.length - 1 ? title : colorOf(l.start) }));",
    "const widthOf = (hours = 0) => (1 + hours / 20).toFixed(1);",
    "const durationOf = (time = \"\") => {",
    `  const [hours, minutes] = time.split(":").map(Number);`,
    "  return `${hours} h ${minutes} min`;",
    "};",
    ARC_CODE,
    "const markers = () => [",
    "  ...legs.map((l, i) => ({",
    "    id: `a${i}`,",
    `    type: "path",`,
    "    path: arcPath([l.fromLon, l.fromLat], [l.toLon, l.toLat]),",
    "    fillcolor: colorOf(l.start),",
    "    thickness: widthOf(l.hours),",
    '    tooltext: `Leg ${l.leg}, ${l.from} to ${l.to}: ${durationOf(l.time)}, ${l.km.toLocaleString("en-US")} km`,',
    "  })),",
    "  ...places.map((s, i) => {",
    `    const [x, y] = facing([s.lon, s.lat]) ? projection([s.lon, s.lat]) : [${OFF}, ${OFF}];`,
    `    return { id: \`stop\${i}\`, type: "circle", x: x.toFixed(1), y: y.toFixed(1), radius: "4", fillcolor: dot, color: dot, showborder: "1", bordercolor: s.color, borderthickness: "2", tooltext: s.name };`,
    "  }),",
    "];",
    "const legend = [",
    `  { id: "yearsTitle", type: "text", text: "Year", x: "600", y: "110", fontsize: "12", color: title, align: "left", bold: "1" },`,
    "  ...years.flatMap((year, k) => [",
    `    { id: \`year\${k}\`, type: "line", x: "600", y: String(134 + k * 22), tox: "630", toy: String(134 + k * 22), color: colors[k], thickness: "3" },`,
    `    { id: \`yearText\${k}\`, type: "text", text: year, x: "640", y: String(134 + k * 22), fontsize: "11", color: label, align: "left" },`,
    "  ]),",
    `  { id: "key", type: "text", text: "Hours in the air", x: "600", y: "210", fontsize: "12", color: title, align: "left", bold: "1" },`,
    `  ...${literal(WIDTH_KEY)}.flatMap((hours, k) => [`,
    `    { id: \`key\${k}\`, type: "line", x: "600", y: String(236 + k * 24), tox: "630", toy: String(236 + k * 24), color: label, thickness: widthOf(hours) },`,
    `    { id: \`keyText\${k}\`, type: "text", text: \`\${hours} h\`, x: "640", y: String(236 + k * 24), fontsize: "11", color: label, align: "left" },`,
    "  ]),",
    "];",
    "",
    "const items = [",
    GLOBE_ITEMS_CODE,
    "  ...markers(),",
    "  ...legend,",
    "];",
  ]);
  const longest = [...legs].sort((a, b) => b.hours - a.hours)[0];
  const minutes = legs.reduce((sum, l) => sum + minutesOf(l.time), 0);
  const date = (start: string) => new Date(`${start}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      packages: GEO_PACKAGES,
      live: turnWithMarkers(ARC_ROTATION, markers),
      alt: `A globe over the North Pacific with the ${legs.length} legs of the first flight around the world on solar power alone, flown in ${years.join(" and ")}. Each arc joins one stop to the next, wider for more hours in the air, and its colour shows the year. The longest leg, from ${longest.from} to ${longest.to} in Hawaii, lasted ${durationOf(minutesOf(longest.time))}. Drag the globe to follow the rest of the route; parts of arcs behind the globe are hidden.`,
      code: { before, fields: { annotations: ANNOTATIONS_CODE }, live: markerDragCode("markers()") },
    },
    table: table(
      `The ${legs.length} legs of the first flight around the world on solar power alone, with the distance flown on each.`,
      ["Leg", "From", "To", "Take-off (UTC)", "Flight time", "Distance flown"],
      [
        ...legs.map((l) => [String(l.leg), l.from, l.to, date(l.start), durationOf(minutesOf(l.time)), km(l.km)]),
        ["All", legs[0].from, legs[legs.length - 1].to, date(legs[0].start), durationOf(minutes), km(legs.reduce((sum, l) => sum + l.km, 0))],
      ],
    ),
    ...cited(set),
  };
};

export const globePointVariants: Record<string, Builder> = {
  "dotted-globe": dottedGlobe,
  "globe-with-flight-arcs": globeWithFlightArcs,
  "globe-with-bubbles": globeWithBubbles,
  "globe-with-3d-columns": globeWith3dColumns,
};
