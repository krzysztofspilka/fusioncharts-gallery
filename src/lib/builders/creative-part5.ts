import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { json, list, longList, MONTHS } from "@/lib/builders/creative-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { LINE_AREA_CREATIVE } from "@/lib/real-data/line-area-creative";
import { XY_CREATIVE } from "@/lib/real-data/xy-creative";

/*
 * Part 5 demos: forms other chart galleries show that this one lacked. Each is a FusionCharts type with its points or
 * series worked out in code, and the Code tab prints the same steps.
 */

/** Evenly spaced ticks from `min` to `max`, for the labels along a scatter chart's x-axis. */
const ticksOf = (min: number, max: number, step: number) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, k) => min + k * step);

const TICKS = "[{ category: ticks.map((x) => ({ label: String(x), x: String(x) })) }]";

/* Vertical Line Chart: a scatter chart whose points are joined in order, so the line can run up the page. */

const PROFILE_DATASET = [
  "layers.map((layer, i) => ({",
  "  seriesname: layer.name,",
  "  color: colors[i],",
  "  anchorbgcolor: colors[i],",
  "  anchorbordercolor: colors[i],",
  '  anchorradius: "5",',
  '  drawline: "1",',
  '  linethickness: "3",',
  "  data: points",
  "    .filter((p) => p.km >= layer.from && p.km <= layer.to)",
  "    .map((p) => ({ x: String(p.c), y: String(p.km), tooltext: `<b>${p.km} km up</b><br>${p.c} °C` })),",
  "}))",
].join("\n");

/** Altitude goes up the side and temperature across, one colour for each layer of the air, each layer's band tinted to match. */
export const verticalLine: Builder = (ctx) => {
  const set = LINE_AREA_CREATIVE["vertical-line-chart"];
  const { points, layers, span } = set.data;
  const p = ctx.palette;
  const colors = [p[3], p[1], p[2]].slice(0, layers.length);
  const ticks = ticksOf(span.min, span.max, 20);
  const zones = layers.map((layer, i) => ({ startvalue: String(layer.from), endvalue: String(layer.to), istrendzone: "1", color: colors[i], alpha: "8", displayvalue: " " }));
  const layerOf = (km: number) => layers.find((l) => km < l.to) ?? layers[layers.length - 1];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          xAxisMinValue: String(span.min),
          xAxisMaxValue: String(span.max),
          yAxisMinValue: "0",
          yAxisMaxValue: String(span.top),
          adjustDiv: "0",
          numDivLines: String(span.top / 10 - 1),
          yAxisValueDecimals: "0",
          showLegend: "1",
          drawCrossLine: "0",
        }),
        categories: [{ category: ticks.map((x) => ({ label: String(x), x: String(x) })) }],
        dataset: layers.map((layer, i) => ({
          seriesname: layer.name,
          color: colors[i],
          anchorbgcolor: colors[i],
          anchorbordercolor: colors[i],
          anchorradius: "5",
          drawline: "1",
          linethickness: "3",
          data: points
            .filter((pt) => pt.km >= layer.from && pt.km <= layer.to)
            .map((pt) => ({ x: String(pt.c), y: String(pt.km), tooltext: `<b>${pt.km} km up</b><br>${pt.c} °C` })),
        })),
        trendlines: [{ line: zones }],
      },
      code: {
        before: [
          "const points = [",
          ...points.map((pt) => `  { km: ${pt.km}, c: ${pt.c} },`),
          "];",
          `const layers = ${json(layers)};`,
          `const colors = ${list(colors)};`,
          `const ticks = ${list(ticks)};`,
        ].join("\n"),
        fields: {
          categories: TICKS,
          dataset: PROFILE_DATASET,
          trendlines: '[{ line: layers.map((layer, i) => ({ startvalue: String(layer.from), endvalue: String(layer.to), istrendzone: "1", color: colors[i], alpha: "8", displayvalue: " " })) }]',
        },
      },
    },
    table: table(
      `${set.copy.caption}: the temperature where each layer starts and ends.`,
      ["Altitude (km)", "Temperature (°C)", "Layer"],
      points.map((pt) => [String(pt.km), String(pt.c), layerOf(pt.km).name]),
    ),
    ...cited(set),
  };
};

/* Positive and Negative Area: one measure split at zero into two area series, each in its own colour. */

const SPLIT_DATASET = [
  "[1, -1].map((sign, k) => ({",
  "  seriesname: names[k],",
  "  color: colors[k],",
  "  data: hours.map((v, i) =>",
  "    sign * v > 0 || sign * (hours[i - 1] ?? 0) > 0 || sign * (hours[i + 1] ?? 0) > 0",
  "      ? {",
  "          value: String(sign * v > 0 ? v : 0),",
  "          tooltext: `${dates[i].getUTCDate()} ${months[dates[i].getUTCMonth()]}<br><b>${Math.floor(minutes[i] / 60)} h ${String(minutes[i] % 60).padStart(2, \"0\")} min</b> of daylight`,",
  "        }",
  '      : { tooltext: " " },',
  "  ),",
  "}))",
].join("\n");

const DAY_CATEGORIES =
  '[{ category: dates.map((d) => ({ label: d.getUTCDate() === 1 ? months[d.getUTCMonth()] : `${d.getUTCDate()} ${months[d.getUTCMonth()]}`, showlabel: d.getUTCDate() === 1 && d.getUTCMonth() % 2 === 0 ? "1" : "0" })) }]';

/**
 * Daylight against 12 hours, every day of the year. Days longer than 12 hours fill above zero in one colour and shorter
 * ones below in another. Each series keeps the day either side of its stretch at zero, so its area closes at the line.
 * Its other days have no value and a blank tooltip, so the shared tooltip under the pointer names one day only.
 */
export const positiveNegativeArea: Builder = (ctx) => {
  const set = LINE_AREA_CREATIVE["positive-negative-area"];
  const { year, minutes, names } = set.data;
  const p = ctx.palette;
  const colors = [p[2], p[3]];
  const dates = minutes.map((_, i) => new Date(Date.UTC(year, 0, 1 + i)));
  const hours = minutes.map((m) => Math.round(((m - 720) / 60) * 100) / 100);
  const day = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const length = (m: number) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
  const dataset = [1, -1].map((sign, k) => ({
    seriesname: names[k],
    color: colors[k],
    data: hours.map((v, i) =>
      sign * v > 0 || sign * (hours[i - 1] ?? 0) > 0 || sign * (hours[i + 1] ?? 0) > 0
        ? { value: String(sign * v > 0 ? v : 0), tooltext: `${day(dates[i])}<br><b>${length(minutes[i])}</b> of daylight` }
        : { tooltext: " " },
    ),
  }));
  // The data summary keeps to the 21st of each month, which takes in both solstices and both equinoxes.
  const rows = dates.flatMap((d, i) => (d.getUTCDate() === 21 ? [[`${day(d)} ${year}`, length(minutes[i]), `${hours[i] > 0 ? "+" : ""}${hours[i].toFixed(2)} h`]] : []));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          decimals: "1",
          drawAnchors: "0",
          showPlotBorder: "1",
          plotBorderThickness: "2",
          plotFillAlpha: "55",
          connectNullData: "0",
          plotColorInTooltip: "0",
          labelDisplay: "none",
          showLegend: "1",
        }),
        // Every other month is named along the axis, so the names have room on a phone.
        categories: [
          { category: dates.map((d) => ({ label: d.getUTCDate() === 1 ? MONTHS[d.getUTCMonth()] : day(d), showlabel: d.getUTCDate() === 1 && d.getUTCMonth() % 2 === 0 ? "1" : "0" })) },
        ],
        dataset,
      },
      code: {
        before: [
          `const year = ${year};`,
          `const minutes = ${longList(minutes)};`,
          `const months = ${list(MONTHS)};`,
          `const names = ${list(names)};`,
          `const colors = ${list(colors)};`,
          "const dates = minutes.map((_, i) => new Date(Date.UTC(year, 0, 1 + i)));",
          "const hours = minutes.map((m) => Math.round(((m - 720) / 60) * 100) / 100);",
        ].join("\n"),
        fields: { categories: DAY_CATEGORIES, dataset: SPLIT_DATASET },
      },
    },
    table: table(`${set.copy.caption}: the 21st of each month.`, ["Date", "Daylight", "Against 12 hours"], rows),
    ...cited(set),
  };
};

/* Connected Scatter: a scatter chart whose points are joined in time order, each one coloured along the years. */

const PATH_DATASET = [
  "[",
  "  {",
  "    seriesname: name,",
  "    color: line,",
  '    drawline: "1",',
  '    linethickness: "2",',
  '    anchorradius: "4",',
  "    data: points.map((p, i) => ({",
  "      x: String(p.x),",
  "      y: String(p.y),",
  "      anchorbgcolor: colors[i],",
  "      anchorbordercolor: colors[i],",
  '      displayvalue: i === points.length - 1 || (p.year % 10 === 0 && points[points.length - 1].year - p.year >= 5) ? String(p.year) : " ",',
  "      tooltext: `<b>${p.year}</b><br>${p.x} years, ${p.y} births per woman`,",
  "    })),",
  "  },",
  "]",
].join("\n");

/**
 * One path through the years: each point's colour moves from the first year's to the last. Every tenth year is named,
 * and so is the last, which takes the place of a tenth year less than five years before it.
 */
export const connectedScatter: Builder = (ctx) => {
  const set = XY_CREATIVE["connected-scatter"];
  const { name, points, span } = set.data;
  const p = ctx.palette;
  const colors = points.map((_, i) => mix(p[3], p[0], i / Math.max(1, points.length - 1)));
  const line = mix(surface(ctx.mode), ctx.ink.subtext, 0.45);
  const ticks = ticksOf(span.x[0], span.x[1], 5);
  const last = points[points.length - 1].year;
  const label = (year: number, i: number) => (i === points.length - 1 || (year % 10 === 0 && last - year >= 5) ? String(year) : " ");
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          xAxisMinValue: String(span.x[0]),
          xAxisMaxValue: String(span.x[1]),
          yAxisMinValue: String(span.y[0]),
          yAxisMaxValue: String(span.y[1]),
          adjustDiv: "0",
          numDivLines: String(Math.round((span.y[1] - span.y[0]) / 0.5) - 1),
          yAxisValueDecimals: "1",
          forceYAxisValueDecimals: "1",
          showValues: "1",
          valueFontSize: "12",
          showLegend: "0",
          drawCrossLine: "0",
        }),
        categories: [{ category: ticks.map((x) => ({ label: String(x), x: String(x) })) }],
        dataset: [
          {
            seriesname: name,
            color: line,
            drawline: "1",
            linethickness: "2",
            anchorradius: "4",
            data: points.map((pt, i) => ({
              x: String(pt.x),
              y: String(pt.y),
              anchorbgcolor: colors[i],
              anchorbordercolor: colors[i],
              displayvalue: label(pt.year, i),
              tooltext: `<b>${pt.year}</b><br>${pt.x} years, ${pt.y} births per woman`,
            })),
          },
        ],
      },
      code: {
        before: [
          `const name = ${json(name)};`,
          "const points = [",
          ...points.map((pt) => `  { year: ${pt.year}, x: ${pt.x}, y: ${pt.y} },`),
          "];",
          `const colors = ${list(colors)};`,
          `const line = "${line}";`,
          `const ticks = ${list(ticks)};`,
        ].join("\n"),
        fields: { categories: TICKS, dataset: PATH_DATASET },
      },
    },
    table: table(
      `${set.copy.caption}, one row per point.`,
      ["Year", set.copy.xAxis ?? "x", set.copy.yAxis ?? "y"],
      points.map((pt) => [String(pt.year), String(pt.x), String(pt.y)]),
    ),
    ...cited(set),
  };
};

/* Quadrant Chart: a scatter chart split into four by FusionCharts' own quadrant lines, each quarter in its own colour. */

const QUADRANT_DATASET = [
  "quarters.map((quarter, q) => ({",
  "  seriesname: quarter,",
  "  color: colors[q],",
  "  anchorbgcolor: colors[q],",
  "  anchorbordercolor: colors[q],",
  '  anchorradius: "6",',
  "  data: items",
  "    .filter((d) => (d.y >= split.y ? 0 : 2) + (d.x >= split.x ? 1 : 0) === q)",
  "    .map((d) => ({",
  "      x: String(d.x), y: String(d.y), displayvalue: d.name,",
  "      ...(labelPadding.has(d.name) ? { valuepadding: labelPadding.get(d.name) } : {}),",
  "      tooltext: `<b>${d.name}</b><br>${d.y} mg vitamin C<br>${d.x} g fiber`,",
  "    })),",
  "}))",
].join("\n");

/** Names keep clear of the nearest dot, the line between the quarters and a quarter's own name: below zero, a name goes under its dot. */
const FRUIT_PADDING: Record<string, string> = { Pineapple: "0", Grapes: "12", Blackberries: "-30", Raspberries: "12" };

/** Which quarter an item falls in: 0 top left, 1 top right, 2 bottom left, 3 bottom right. */
const quarterOf = (d: { x: number; y: number }, split: { x: number; y: number }) => (d.y >= split.y ? 0 : 2) + (d.x >= split.x ? 1 : 0);

/** Split at the median of each measure, so the quarters hold about the same number of items. */
export const quadrantChart: Builder = (ctx) => {
  const set = XY_CREATIVE["quadrant-chart"];
  const { items, split, quarters, span } = set.data;
  const p = ctx.palette;
  const colors = [p[2], p[0], p[11], p[1]];
  // The x-axis may start left of zero, which keeps the bottom-left quarter's name clear of points near zero.
  const ticks = ticksOf(Math.max(0, span.x[0]), span.x[1], 1);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          xAxisMinValue: String(span.x[0]),
          xAxisMaxValue: String(span.x[1]),
          yAxisMinValue: String(span.y[0]),
          yAxisMaxValue: String(span.y[1]),
          adjustDiv: "0",
          numDivLines: String(Math.round((span.y[1] - span.y[0]) / 50) - 1),
          drawQuadrant: "1",
          quadrantXVal: String(split.x),
          quadrantYVal: String(split.y),
          quadrantLabelTL: quarters[0],
          quadrantLabelTR: quarters[1],
          quadrantLabelBL: quarters[2],
          quadrantLabelBR: quarters[3],
          quadrantLineColor: ctx.ink.subtext,
          quadrantLineThickness: "1",
          quadrantLineAlpha: "70",
          quadrantLineIsDashed: "1",
          quadrantLabelFontSize: "13",
          showValues: "1",
          valueFontSize: "11",
          showLegend: "0",
          drawCrossLine: "0",
        }),
        categories: [{ category: ticks.map((x) => ({ label: String(x), x: String(x) })) }],
        dataset: quarters.map((quarter, q) => ({
          seriesname: quarter,
          color: colors[q],
          anchorbgcolor: colors[q],
          anchorbordercolor: colors[q],
          anchorradius: "6",
          data: items
            .filter((d) => quarterOf(d, split) === q)
            .map((d) => ({
              x: String(d.x),
              y: String(d.y),
              displayvalue: d.name,
              ...(FRUIT_PADDING[d.name] ? { valuepadding: FRUIT_PADDING[d.name] } : {}),
              tooltext: `<b>${d.name}</b><br>${d.y} mg vitamin C<br>${d.x} g fiber`,
            })),
        })),
      },
      code: {
        before: [
          "const items = [",
          ...items.map((d) => `  { name: ${json(d.name)}, x: ${d.x}, y: ${d.y} },`),
          "];",
          `const split = ${json(split)};`,
          `const quarters = ${list(quarters)};`,
          `const colors = ${list(colors)};`,
          `const ticks = ${list(ticks)};`,
          `const labelPadding = new Map(Object.entries(${json(FRUIT_PADDING)}));`,
        ].join("\n"),
        fields: { categories: TICKS, dataset: QUADRANT_DATASET },
      },
    },
    table: table(
      `${set.copy.caption}, split at the median of each.`,
      [set.copy.category ?? "Item", set.copy.yAxis ?? "y", set.copy.xAxis ?? "x", "Quarter"],
      items.map((d) => [d.name, String(d.y), String(d.x), quarters[quarterOf(d, split)]]),
    ),
    ...cited(set),
  };
};

/* Scatter with Labels: every point named beside it, one series and one colour for each kind of item. */

const LABELED_DATASET = [
  "kinds.map((kind, k) => ({",
  "  seriesname: kind,",
  "  color: colors[k],",
  "  anchorbgcolor: colors[k],",
  "  anchorbordercolor: colors[k],",
  '  anchorradius: "7",',
  "  data: items",
  "    .filter((d) => d.kind === kind)",
  "    .map((d) => ({",
  "      x: String(d.x),",
  "      y: String(d.y),",
  "      displayvalue: d.name,",
  "      ...(labelPadding.has(d.name) ? { valuepadding: labelPadding.get(d.name) } : {}),",
  "      tooltext: `<b>${d.name}</b><br>${d.x} g/cm³, ${d.y} m/s²`,",
  "    })),",
  "}))",
].join("\n");

/**
 * Labels sit 2 px above their points, where four would touch a neighbour's: Mercury, Venus and Uranus put theirs below
 * the point instead (-30 px clears the point and the label's own height), and Neptune lifts its own clear of Saturn's.
 */
const LABEL_PADDING: Record<string, string> = { Mercury: "-30", Venus: "-30", Uranus: "-30", Neptune: "12" };

/** A dashed line marks a reference value along the x-axis, named under the axis where it crosses. */
export const scatterWithLabels: Builder = (ctx) => {
  const set = XY_CREATIVE["scatter-with-labels"];
  const { items, kinds, reference, span } = set.data;
  const p = ctx.palette;
  const colors = [p[2], p[1], p[4]].slice(0, kinds.length);
  const ticks = ticksOf(span.x[0], span.x[1], 1);
  const line = { startvalue: String(reference.x), displayvalue: reference.label, color: ctx.ink.subtext, thickness: "1.5", dashed: "1" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          xAxisMinValue: String(span.x[0]),
          xAxisMaxValue: String(span.x[1]),
          yAxisMinValue: String(span.y[0]),
          yAxisMaxValue: String(span.y[1]),
          adjustDiv: "0",
          numDivLines: String(Math.round((span.y[1] - span.y[0]) / 5) - 1),
          yAxisValueDecimals: "0",
          showValues: "1",
          valueFontSize: "12",
          showLegend: "1",
          drawCrossLine: "0",
          trendValueFontSize: "12",
        }),
        categories: [{ category: ticks.map((x) => ({ label: String(x), x: String(x) })) }],
        dataset: kinds.map((kind, k) => ({
          seriesname: kind,
          color: colors[k],
          anchorbgcolor: colors[k],
          anchorbordercolor: colors[k],
          anchorradius: "7",
          data: items
            .filter((d) => d.kind === kind)
            .map((d) => ({
              x: String(d.x),
              y: String(d.y),
              displayvalue: d.name,
              ...(LABEL_PADDING[d.name] ? { valuepadding: LABEL_PADDING[d.name] } : {}),
              tooltext: `<b>${d.name}</b><br>${d.x} g/cm³, ${d.y} m/s²`,
            })),
        })),
        vtrendlines: [{ line: [line] }],
      },
      code: {
        before: [
          "const items = [",
          ...items.map((d) => `  { name: ${json(d.name)}, kind: ${json(d.kind)}, x: ${d.x}, y: ${d.y} },`),
          "];",
          `const kinds = ${list(kinds)};`,
          `const colors = ${list(colors)};`,
          `const ticks = ${list(ticks)};`,
          `const line = ${json(line)};`,
          // A Map, as strict TypeScript won't index a plain object by any string.
          `const labelPadding = new Map(Object.entries(${json(LABEL_PADDING)}));`,
        ].join("\n"),
        fields: { categories: TICKS, dataset: LABELED_DATASET, vtrendlines: "[{ line: [line] }]" },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Item", "Kind", set.copy.xAxis ?? "x", set.copy.yAxis ?? "y"],
      items.map((d) => [d.name, d.kind, String(d.x), String(d.y)]),
    ),
    ...cited(set),
  };
};
