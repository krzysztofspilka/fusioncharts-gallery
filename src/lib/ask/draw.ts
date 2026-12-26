import type { Pack } from "@/lib/catalog/types";
import { placesOf, type MapPlaces } from "@/lib/ask/places";
import type { Drawing, Series, Table, Unit } from "@/lib/ask/types";
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { DATA_PALETTE, NOVA_THEME } from "@/lib/skins";

/** Turns a drawing into the FusionCharts configuration that shows it. It sets only what the chart needs, so the code reads well. */

type Attrs = Record<string, unknown>;

export interface Drawn {
  type: string;
  packs: Pack[];
  map: string | null;
  dataSource: Attrs;
}

const same = (a: Unit, b: Unit) => a.prefix === b.prefix && a.suffix === b.suffix;
/** The unit every series shares, if they do. */
const unitOf = (series: readonly Series[]): Unit => (series.every((s) => same(s.unit, series[0].unit)) ? series[0].unit : { prefix: "", suffix: "" });
const units = ({ prefix, suffix }: Unit, side = "") => ({ ...(prefix && { [side ? `${side}NumberPrefix` : "numberPrefix"]: prefix }), ...(suffix && { [side ? `${side}NumberSuffix` : "numberSuffix"]: suffix }),
  // Numbers already in billions are not shortened again, to "2.4KB".
  ...(/^\s?(?:[KMBT]n?|TWh)$/.test(suffix) && { [side ? `${side}FormatNumberScale` : "formatNumberScale"]: "0" }) });
const cell = (value: number | null): Attrs => (value === null ? {} : { value: String(value) });

/** The table in the order the reader asked for, cut to its top rows. */
export function arranged({ table, order, top }: Drawing): Table {
  const rows = table.labels.map((_, i) => i);
  const first = table.series[0].values;
  const at = (i: number) => first[i] ?? Number.NEGATIVE_INFINITY;
  if (order === "name") rows.sort((a, b) => table.labels[a].localeCompare(table.labels[b]));
  else if (order) rows.sort((a, b) => (order === "down" ? at(b) - at(a) : at(a) - at(b)));
  const kept = top ? rows.slice(0, top) : rows;
  return {
    dimension: table.dimension,
    labels: kept.map((i) => table.labels[i]),
    series: table.series.map((s) => ({ ...s, values: kept.map((i) => s.values[i]) })),
    ...(table.targets && { targets: kept.map((i) => table.targets![i]) }),
  };
}

/** Shades of one color, from full to pale, for the slices of a chart that needs one color each. */
function shades(color: string, count: number, dark: boolean): string[] {
  const to = dark ? [20, 22, 29] : [255, 255, 255];
  const from = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
  return Array.from({ length: count }, (_, i) => {
    const t = count > 1 ? (i / (count - 1)) * 0.62 : 0;
    return `#${from.map((c, k) => Math.round(c + (to[k] - c) * t).toString(16).padStart(2, "0")).join("")}`;
  });
}

const PARTS = new Set(["pie", "doughnut", "funnel", "pyramid"]);
export const HAS_AXES = new Set(["column", "bar", "line", "area", "combo", "pareto", "waterfall"]);

/** The chart as FusionCharts takes it, without the settings that were left empty. */
export function draw(drawing: Drawing): Drawn {
  const drawn = build(drawing);
  const chart = Object.fromEntries(Object.entries(drawn.dataSource.chart as Attrs).filter(([, value]) => value !== undefined));
  return { ...drawn, dataSource: { ...drawn.dataSource, chart } };
}

function build(drawing: Drawing): Drawn {
  const { kind, title, mode, solid, stacked, smooth, line } = drawing;
  const table = arranged(drawing);
  const { labels, series, dimension } = table;
  const many = series.length > 1;
  const unit = unitOf(series);
  const three = solid ? "3d" : "2d";

  // One color for each series, or one for each bar or slice when there is a single series.
  const spread = (!many && ["column", "bar", "pareto"].includes(kind)) || PARTS.has(kind);
  const need = spread ? labels.length : series.length;
  const own = drawing.colors;
  const palette = own ? (own.length === 1 && PARTS.has(kind) ? shades(own[0], need, mode === "dark") : own) : spread ? DATA_PALETTE : null;

  const credit: Attrs = drawing.sources ? { subcaption: `${drawing.sources.length > 1 ? "Sources" : "Source"}: ${drawing.sources.map(({ label }) => label).join(" and ")}` } : {};
  const chart: Attrs = {
    caption: title,
    ...credit,
    theme: NOVA_THEME[mode],
    showBorder: "0",
    ...(palette && { paletteColors: palette.join(",") }),
    ...units(unit),
    showValues: drawing.values ? "1" : "0",
  };
  const axes: Attrs = { ...(dimension && { xAxisName: dimension }), ...(!many && series[0].name !== "Value" && { yAxisName: series[0].name }) };
  const data = labels.map((label, i) => ({ label, ...cell(series[0].values[i]) }));
  const category = [{ category: labels.map((label) => ({ label })) }];
  const dataset = series.map((s) => ({ seriesname: s.name, data: s.values.map(cell) }));
  const legend = { showLegend: drawing.legend ? "1" : "0" };

  const level = line && (line.value === "average" ? average(series[0].values) : line.value);
  const trendlines = line && level !== null && HAS_AXES.has(kind) ? { trendlines: [{ line: [{ startvalue: String(level), displayvalue: line.label, color: mode === "dark" ? "#f5a623" : "#b86e00", thickness: "2", dashed: "1", valueOnRight: "1" }] }] } : {};

  const one = (type: string, packs: Pack[], extra: Attrs = {}): Drawn => ({ type, packs, map: null, dataSource: { chart: { ...chart, ...extra }, data, ...trendlines } });
  const several = (type: string, packs: Pack[], extra: Attrs = {}): Drawn => ({ type, packs, map: null, dataSource: { chart: { ...chart, ...(dimension && { xAxisName: dimension }), ...legend, ...extra }, categories: category, dataset, ...trendlines } });
  const curve = smooth ? "spline" : "";

  switch (kind) {
    case "column":
    case "bar":
      if (!many) return one(`${kind}${three}`, ["charts"], axes);
      return several(`${stacked ? "stacked" : "ms"}${kind}${three}`, ["charts"]);
    case "line":
      return many ? several(`ms${curve || "line"}`, ["charts"]) : one(curve || "line", ["charts"], axes);
    case "area":
      if (!many) return one(smooth ? "splinearea" : "area2d", ["charts"], axes);
      return several(stacked ? "stackedarea2d" : `ms${curve}area`, ["charts"]);
    case "combo": {
      const [first, ...others] = series;
      return {
        type: "mscombidy2d",
        packs: ["charts"],
        map: null,
        dataSource: {
          chart: { caption: title, ...credit, theme: NOVA_THEME[mode], showBorder: "0", ...(palette && { paletteColors: palette.join(",") }), ...(dimension && { xAxisName: dimension }), pYAxisName: first.name, sYAxisName: others.map((s) => s.name).join(", "), ...units(first.unit), ...units(others[0]?.unit ?? unit, "s"), showValues: drawing.values ? "1" : "0", ...legend },
          categories: category,
          dataset: dataset.map((set, i) => (i === 0 ? { ...set, renderAs: "column" } : { ...set, renderAs: "line", parentYAxis: "S" })),
          ...trendlines,
        },
      };
    }
    case "pie":
    case "doughnut":
      return one(`${kind}${three}`, ["charts"], { showLabels: "1", showPercentValues: unit.suffix === "%" ? "0" : "1", showValues: "1", ...legend });
    case "funnel":
    case "pyramid":
      return one(kind, ["widgets"], { is2D: solid ? "0" : "1", showLabels: "1", showValues: "1", ...legend });
    case "radar":
      return several("radar", ["powercharts"], { xAxisName: undefined, plotFillAlpha: "24" });
    case "waterfall":
      return one("waterfall2d", ["powercharts"], { ...axes, sumLabel: "Total", positiveColor: own?.[0] ?? "#3dd68c", negativeColor: own?.[1] ?? "#ff6b9d" });
    case "pareto":
      return one(`pareto${three}`, ["charts"], axes);
    case "heatmap":
      return heatmap(table, chart, mode === "dark", own?.[0]);
    case "scatter":
      return scatter(table, chart, palette);
    case "sankey":
    case "chord":
      return flow(table, kind, title, mode, own, units(unit));
    case "gauge":
      return gauge(table, title, mode, own?.[0]);
    case "map":
      return map(table, { ...chart, ...(!drawing.legend && legend) }, mode, own?.[0]);
  }
}

const numbers = (values: readonly (number | null)[]) => values.filter((v): v is number => v !== null);
export const average = (values: readonly (number | null)[]): number => {
  const list = numbers(values);
  return Number((list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)).toPrecision(4));
};

function heatmap({ labels, series }: Table, chart: Attrs, dark: boolean, color = "#6d4bff"): Drawn {
  const all = numbers(series.flatMap((s) => s.values));
  const id = (i: number) => String(i + 1);
  return {
    type: "heatmap",
    packs: ["powercharts"],
    map: null,
    dataSource: {
      chart: { ...chart, paletteColors: undefined, showValues: all.length <= 80 ? "1" : "0" },
      rows: { row: series.map((s, i) => ({ id: id(i), label: s.name })) },
      columns: { column: labels.map((label, i) => ({ id: id(i), label })) },
      dataset: [{ data: series.flatMap((s, r) => s.values.flatMap((value, c) => (value === null ? [] : [{ rowid: id(r), columnid: id(c), value: String(value) }]))) }],
      colorrange: { gradient: "1", minvalue: String(Math.min(...all)), code: dark ? "#1d1836" : "#ece8ff", color: [{ maxvalue: String(Math.max(...all)), code: color }] },
    },
  };
}

function scatter({ labels, series, dimension }: Table, chart: Attrs, palette: readonly string[] | null): Drawn {
  const [x, ...ys] = series.length > 1 ? series : [{ ...series[0], name: dimension || "Row", values: labels.map((label, i) => (Number.isFinite(Number(label)) ? Number(label) : i + 1)) }, series[0]];
  return {
    type: "scatter",
    packs: ["charts"],
    map: null,
    dataSource: {
      chart: { ...chart, paletteColors: palette?.join(","), xAxisName: x.name, yAxisName: ys.length === 1 ? ys[0].name : undefined, showLegend: ys.length > 1 ? "1" : "0" },
      dataset: ys.map((y) => ({ seriesname: y.name, data: y.values.flatMap((value, i) => (value === null || x.values[i] === null ? [] : [{ x: String(x.values[i]), y: String(value), ...(series.length > 1 && !/^\d+$/.test(labels[i]) && { toolText: `${labels[i]}: $xDataValue, $yDataValue` }) }])) })),
    },
  };
}

function flow(table: Table, kind: "sankey" | "chord", title: string, mode: Drawing["mode"], colors: string[] | null, unit: Attrs): Drawn {
  // Without a "to" column, every column of numbers is a place the rows flow to.
  const links = table.targets
    ? table.labels.map((from, i) => ({ from, to: table.targets![i], value: table.series[0].values[i] }))
    : table.labels.flatMap((from, i) => table.series.map((s) => ({ from, to: s.name, value: s.values[i] })));
  const kept = links.filter((link) => link.value !== null && link.value > 0 && link.from !== link.to);
  const names = [...new Set(kept.flatMap((link) => [link.from, link.to]))];
  return {
    type: kind,
    packs: ["powercharts"],
    map: null,
    dataSource: {
      chart: { caption: title, theme: NOVA_THEME[mode], showBorder: "0", paletteColors: (colors ?? DATA_PALETTE).join(","), ...unit, ...(kind === "sankey" && { orientation: "horizontal", linkColor: "blend" }) },
      nodes: names.map((label) => ({ label })),
      links: kept.map(({ from, to, value }) => ({ from, to, value: String(value) })),
    },
  };
}

function gauge({ series }: Table, title: string, mode: Drawing["mode"], color = "#7c5cff"): Drawn {
  const { unit, values } = series[0];
  const value = values[0] ?? 0;
  const step = 10 ** Math.floor(Math.log10(Math.max(1, Math.abs(value))));
  const top = unit.suffix === "%" || (value >= 0 && value <= 100) ? Math.max(100, value) : Math.ceil((value * 1.2) / step) * step;
  return {
    type: "angulargauge",
    packs: ["widgets"],
    map: null,
    dataSource: {
      chart: { caption: title, theme: NOVA_THEME[mode], showBorder: "0", lowerLimit: String(Math.min(0, value)), upperLimit: String(top), ...units(unit), showValue: "1", gaugeInnerRadius: "72%" },
      colorRange: { color: [{ minValue: String(Math.min(0, value)), maxValue: String(value), code: color }, { minValue: String(value), maxValue: String(top), code: mode === "dark" ? "#2a2740" : "#e7e4f4" }] },
      dials: { dial: [{ value: String(value), showValue: "1" }] },
    },
  };
}

/** Rows with more names a map knows than any other, or a null when none of them is a place. */
export const mapFor = (table: Table): MapPlaces | null => placesOf(table.labels);

function map({ labels, series }: Table, chart: Attrs, mode: Drawing["mode"], color = "#7c5cff"): Drawn {
  const { map: name, ids } = placesOf(labels) ?? { map: "world" as const, ids: labels.map(() => null) };
  const dark = mode === "dark";
  const rows = labels.flatMap((label, i) => (ids[i] && series[0].values[i] !== null ? [{ id: ids[i], label, value: series[0].values[i] as number }] : []));
  const all = rows.map((row) => row.value);
  const colorrange = { gradient: "1", minvalue: String(Math.min(...all, 0)), code: dark ? "#2b2350" : "#ddd6ff", color: [{ maxvalue: String(Math.max(...all, 1)), code: color }] };
  return {
    type: name,
    packs: ["maps"],
    map: name,
    dataSource: {
      chart: { ...chart, paletteColors: undefined, showValues: undefined, showLabels: "0", showCanvasBorder: "0", nullEntityColor: dark ? "#1b1a26" : "#eeedf3", entityBorderColor: dark ? "#0e0c18" : "#ffffff", entityFillAlpha: "100", entityToolText: "$lName: $value", ...mapHover(mode) },
      colorrange,
      data: rows.map(({ id, value }) => ({ id, value: String(value), ...hoverFill(rangeColor(value, colorrange), mode) })),
    },
  };
}
