import { BINNING, binned, numberList } from "@/lib/builders/cartesian";
import { categories, chart, mix, str, surface, table, values, type Builder, type DataTable } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText, type Copy, type Real } from "@/lib/real-data";
import { COMBINATION, COMBINATION_AXES, COMBINATION_GROUPED, type Combo, type Rate } from "@/lib/real-data/combination";
import { SCROLL_COMBI, SCROLL_STACKS } from "@/lib/real-data/scroll";
import { XY_BINNED } from "@/lib/real-data/xy";

const line = { lineThickness: "2.5", anchorRadius: "4", anchorBorderThickness: "2" };
const tip = { plotToolText: "<b>$seriesName</b><br/>$label: $dataValue" };
const flat3d = { use3DLighting: "0", showCanvasBg: "0", canvasBgAlpha: "0", showCanvasBase: "0" };

const is3d = (type: string) => type.includes("3d");

/** Colours that carry meaning, as palette positions by series name: the sun in gold, wind in blue, fossil fuels in grey. */
const HUE: Record<string, number> = {
  Wind: 3,
  Solar: 7,
  "Fossil and other": 11,
  Nuclear: 1,
  Renewables: 0,
  "Battery-electric": 0,
  "New battery-electric cars": 0,
  "Petrol, diesel and hybrid": 11,
  "Chicks added": 7,
  "Birds from earlier seasons": 4,
  "Population after the season": 0,
  "Distance from the Sun": 3,
  "Daylight in Edinburgh": 7,
};

/** A legend whose names run long reaches the corner where FusionCharts prints its trial notice, so it moves up. */
const clearLegend = (names: readonly string[]) => (names.join("").length > 40 ? { chartBottomMargin: "26" } : {});

/** A demo's dataset from one of the combination tables. Every demo of these builders has one. */
function need<T>(sets: Readonly<Record<string, T>>, slug: string): T {
  const set = sets[slug];
  if (!set) throw new Error(`No real data for "${slug}"`);
  return set;
}

/** The two value axes of a dual-axis chart: the main one takes the copy's name and limits, the second the rate's. */
function dualAttrs(copy: Copy, rate: Rate): Record<string, string> {
  return {
    ...(copy.yAxis ? { pYAxisName: copy.yAxis } : {}),
    ...(copy.range ? { pYAxisMinValue: String(copy.range.min), pYAxisMaxValue: String(copy.range.max) } : {}),
    sYAxisName: rate.axis,
    ...(rate.suffix ? { sNumberSuffix: rate.suffix } : {}),
    ...(rate.range ? { sYAxisMinValue: String(rate.range.min), sYAxisMaxValue: String(rate.range.max), setAdaptiveSYMin: "0" } : {}),
  };
}

/** The data summary of a combination: one column per series, then the rate on the second axis, each with its unit. */
function comboTable(set: Real<Combo>): DataTable {
  const { categories: cats, series, rate } = set.data;
  const fmt = unitText(set.copy);
  return table(
    `${set.copy.caption}.`,
    [set.copy.xAxis ?? "Category", ...series.map((s) => s.name), ...(rate ? [rate.name] : [])],
    cats.map((c, i) => [c, ...series.map((s) => fmt(s.values[i])), ...(rate ? [unitText(rate)(rate.values[i])] : [])]),
  );
}

/**
 * Columns, lines and areas on the main axis, each drawn as its data says, and a line on the second axis where the
 * data has a rate. Series with a meaning take its colour; the rate takes the first colour no series uses.
 */
const combo: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(COMBINATION, meta.slug);
  const { categories: cats, series, rate } = set.data;
  const hues = series.map((s, i) => HUE[s.name] ?? i);
  const rateHue = rate ? (HUE[rate.name] ?? [0, 1, 5, 2].find((h) => !hues.includes(h)) ?? 5) : 0;
  // Spline charts draw every series as a curve; the other types need to be told which series aren't columns.
  const spline = meta.type === "mssplinedy";
  const combined = meta.type.startsWith("mscombi");
  const look = (plot: Combo["series"][number]["plot"]) =>
    plot === "line"
      ? { ...(spline ? {} : { renderAs: "line" }), ...line }
      : plot === "area"
        ? combined
          ? // FusionCharts draws an area over the columns, so it stays pale enough for them to show through.
            { renderAs: "area", alpha: "28" }
          : { alpha: "70" }
        : {};
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(rate ? dualAttrs(set.copy, rate) : {}),
          ...(is3d(meta.type) ? flat3d : {}),
          // The curves stay within their data rather than overshoot it.
          ...(spline ? { minimizeTendency: "1" } : {}),
          ...clearLegend([...series.map((s) => s.name), ...(rate ? [rate.name] : [])]),
          ...tip,
        }),
        categories: categories(cats),
        dataset: [
          ...series.map((s, i) => ({ seriesname: s.name, color: ctx.palette[hues[i]], ...look(s.plot), data: values(s.values) })),
          ...(rate ? [{ seriesname: rate.name, parentYAxis: "S", ...look("line"), color: ctx.palette[rateHue], data: values(rate.values) }] : []),
        ],
      },
    },
    table: comboTable(set),
    ...cited(set),
  };
};

/** Theme palette positions for the groups of a grouped chart, in order. */
const GROUP_HUES = [3, 0, 2, 5];

/**
 * Stacks side by side in each category, with a line on the second axis. Each group has its own hue: its first stack
 * in full colour at the bottom, and the rest paler above it.
 */
const groupedCombo: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = need(COMBINATION_GROUPED, meta.slug);
  const { categories: cats, groups, rate } = set.data;
  const base = surface(mode);
  const colour = (g: number, s: number) => (s === 0 ? ctx.palette[GROUP_HUES[g]] : mix(base, ctx.palette[GROUP_HUES[g]], 0.5));
  const name = (group: string, stack: string) => `${group}, ${stack.toLowerCase()}`;
  const fmt = unitText(set.copy);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...dualAttrs(set.copy, rate),
          ...(meta.type.includes("spline") ? { minimizeTendency: "1" } : {}),
          chartBottomMargin: "26",
          ...tip,
        }),
        categories: categories(cats),
        dataset: groups.map((g, gi) => ({
          dataset: g.stacks.map((s, si) => ({ seriesname: name(g.name, s.name), color: colour(gi, si), data: values(s.values) })),
        })),
        lineset: [{ seriesname: rate.name, color: ctx.palette[6], ...line, data: values(rate.values) }],
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.xAxis ?? "Category", ...groups.flatMap((g) => g.stacks.map((s) => name(g.name, s.name))), rate.name],
      cats.map((c, i) => [c, ...groups.flatMap((g) => g.stacks.map((s) => fmt(s.values[i]))), unitText(rate)(rate.values[i])]),
    ),
    ...cited(set),
  };
};

/** One line per measure, each on its own axis with its own unit: the last axis sits on the right. */
const multiAxis: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(COMBINATION_AXES, meta.slug);
  const { categories: cats, axes } = set.data;
  const last = axes.length - 1;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), ...line, ...tip }),
        categories: categories(cats),
        axis: axes.map((a, i) => ({
          title: a.title,
          ...(i === last ? { axisOnLeft: "0", titlePos: "right" } : { titlePos: "left" }),
          numberSuffix: a.suffix,
          dataset: [{ seriesname: a.series.name, data: values(a.series.values) }],
        })),
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.xAxis ?? "Category", ...axes.map((a) => a.series.name)],
      cats.map((c, i) => [c, ...axes.map((a) => unitText(a)(a.series.values[i]))]),
    ),
    ...cited(set),
  };
};

/** Colours that carry meaning in the scrolling combinations: gold sunshine, and a line that stands out from its columns. */
const SCROLL_HUES: Record<string, number> = {
  "Sunshine in the month": 7,
  "12-month average": 1,
  Teams: 3,
  Matches: 0,
  "Goals per match": 2,
};

/** A value with a fixed number of decimals, or a dash where there is none. */
const decimal = (v: number | null, places: number) => (v === null ? "–" : v.toFixed(places));

/**
 * About a dozen categories at a time, two dozen when there are hundreds; then only every third label shows, slanted.
 * FusionCharts counts columns side by side, so a category of two columns is two plots. A legend of three or more names
 * sits clear of the corner where FusionCharts prints its trial notice.
 */
const scrolling = (count: number, columns: number, legend: number) => ({
  numVisiblePlot: String((count > 100 ? 24 : 12) * columns),
  scrollheight: "8",
  flatScrollBars: "1",
  scrollShowButtons: "0",
  ...(count > 100 ? { labelDisplay: "rotate", slantLabel: "1" } : {}),
  ...(legend > 2 ? { chartBottomMargin: "26" } : {}),
});

const scrollCategories = (cats: readonly string[]) =>
  cats.length > 100 ? [{ category: cats.map((label, i) => ({ label, ...(i % 3 ? { showLabel: "0" } : {}) })) }] : categories(cats);

/** Columns and lines on one axis, and a rate on a second axis where the data has one. */
const scrollCombi: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(SCROLL_COMBI, meta.slug);
  const { categories: cats, series, rate, detail } = set.data;
  const fmt = unitText(set.copy);
  const colour = (name: string, i: number) => ctx.palette[SCROLL_HUES[name] ?? i];
  // A category with a second figure, such as a tournament's goals, gives it in every tooltip.
  const tipFor = (i: number, name: string, value: string) => ({ toolText: `<b>${cats[i]}</b><br/>${name}: ${value}${detail ? `<br/>${detail.head}: ${detail.values[i]}` : ""}` });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(rate
            ? {
                pYAxisName: set.copy.yAxis ?? "",
                sYAxisName: rate.axis,
                sYAxisMinValue: String(rate.range.min),
                sYAxisMaxValue: String(rate.range.max),
                setAdaptiveSYMin: "0",
                sDecimals: String(rate.decimals),
                forceSDecimals: "1",
              }
            : {}),
          ...scrolling(cats.length, series.filter((s) => s.plot === "column").length, series.length + (rate ? 1 : 0)),
          ...tip,
        }),
        categories: scrollCategories(cats),
        dataset: [
          ...series.map((s, si) => ({
            seriesname: s.name,
            color: colour(s.name, si),
            ...(s.plot === "line" ? { renderAs: "line", ...line, anchorBgColor: colour(s.name, si) } : {}),
            data: s.values.map((v, i) => (v === null ? {} : { value: str(v), ...(detail ? tipFor(i, s.name, fmt(v)) : {}) })),
          })),
          ...(rate
            ? [
                {
                  seriesname: rate.name,
                  parentYAxis: "S",
                  renderAs: "line",
                  ...line,
                  color: colour(rate.name, series.length),
                  anchorBgColor: colour(rate.name, series.length),
                  data: rate.values.map((v, i) => (v === null ? {} : { value: str(v), ...(detail ? tipFor(i, rate.name, v.toFixed(rate.decimals)) : {}) })),
                },
              ]
            : []),
        ],
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.xAxis ?? "Category", ...series.map((s) => s.name), ...(rate ? [rate.name] : []), ...(detail ? [detail.head] : [])],
      cats.map((c, i) => [
        c,
        ...series.map((s) => fmt(s.values[i])),
        ...(rate ? [decimal(rate.values[i], rate.decimals)] : []),
        ...(detail ? [detail.values[i]] : []),
      ]),
    ),
    ...cited(set),
  };
};

/**
 * Stacks side by side in every category, one group per stack, with a line on a second axis in the variant that has
 * one. Each stack keeps one colour in every group: full strength in the first group and lighter in the second.
 */
const scrollStackedGrouped =
  (withLine: boolean): Builder =>
  (ctx) => {
    const { meta, mode } = ctx;
    const set = need(SCROLL_STACKS, meta.slug);
    const { categories: cats, groups, line: rate } = set.data;
    const fmt = unitText(set.copy);
    const hues = [ctx.palette[3], ctx.palette[2], ctx.palette[0], ctx.palette[7]];
    const colour = (gi: number, si: number) => (gi === 0 ? hues[si % hues.length] : mix(surface(mode), hues[si % hues.length], 0.55));
    const lined = withLine && rate ? rate : undefined;
    return {
      config: {
        type: meta.type,
        dataSource: {
          chart: chart(ctx, {
            ...copyAttrs(set.copy),
            ...(lined
              ? {
                  pYAxisName: set.copy.yAxis ?? "",
                  sYAxisName: lined.axis,
                  sNumberSuffix: lined.suffix,
                  sYAxisMinValue: String(lined.range.min),
                  sYAxisMaxValue: String(lined.range.max),
                  setAdaptiveSYMin: "0",
                }
              : {}),
            decimals: "1",
            ...scrolling(cats.length, groups.length, groups.reduce((n, g) => n + g.stacks.length, lined ? 1 : 0)),
            ...tip,
          }),
          categories: categories(cats),
          dataset: groups.map((g, gi) => ({ dataset: g.stacks.map((s, si) => ({ seriesname: s.name, color: colour(gi, si), data: values(s.values) })) })),
          // A rising line is good news here, so it is green.
          ...(lined ? { lineset: [{ seriesname: lined.name, color: ctx.tone.gain, anchorBgColor: ctx.tone.gain, ...line, data: values(lined.values) }] } : {}),
        },
      },
      table: table(
        `${set.copy.caption}.`,
        [set.copy.xAxis ?? "Category", ...groups.flatMap((g) => g.stacks.map((s) => s.name)), ...(lined ? [lined.name] : [])],
        cats.map((c, i) => [c, ...groups.flatMap((g) => g.stacks.map((s) => fmt(s.values[i]))), ...(lined ? [unitText(lined)(lined.values[i])] : [])]),
      ),
      ...cited(set),
    };
  };

/** The histogram's ranges with the normal curve that has the same mean and spread, worked out here; the chart only draws it. */
const histogramNormal: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = need(XY_BINNED, meta.slug);
  const b = set.data;
  const bins = binned(b);
  const n = b.values.length;
  const mean = b.values.reduce((a, v) => a + v, 0) / n;
  const sd = Math.sqrt(b.values.reduce((a, v) => a + (v - mean) ** 2, 0) / n);
  // Expected count in each range: the normal density at the range's middle, times the count and the range width.
  const curve = bins.map((_, i) => {
    const mid = b.start + (i + 0.5) * b.width;
    return (n * b.width * Math.exp(-((mid - mean) ** 2) / (2 * sd * sd))) / (sd * Math.sqrt(2 * Math.PI));
  });
  const y = (set.copy.yAxis ?? "Count").replace(/\s*\([^)]*\)$/, "");
  const tenth = (v: number) => Math.round((v / b.per) * 10) / 10;
  // Rain in blue, and the curve in a colour that stands out from it.
  const countStyle = { seriesname: y, color: ctx.palette[3] };
  const curveStyle = { seriesname: "Normal curve", renderAs: "spline", color: ctx.palette[2], lineThickness: "2.5", drawAnchors: "0" };
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          plotSpacePercent: "0",
          showPlotBorder: "1",
          plotBorderThickness: "1",
          plotBorderAlpha: "100",
          plotBorderColor: surface(mode),
          showValues: "0",
          plotToolText: `<b>$seriesName</b>, $label${b.unit}<br/>$dataValue`,
        }),
        categories: categories(bins.map((r) => r.label)),
        dataset: [
          { ...countStyle, data: bins.map((r) => ({ value: str(r.count) })) },
          { ...curveStyle, data: curve.map((v) => ({ value: v.toFixed(1) })) },
        ],
      },
      code: {
        before: [
          `const values = ${numberList([...b.values])};`,
          "",
          BINNING(b),
          "",
          "const mean = values.reduce((sum, v) => sum + v, 0) / values.length;",
          "const sd = Math.sqrt(values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length);",
          "const curve = counts.map((_, i) => {",
          "  const mid = start + (i + 0.5) * width;",
          "  return (values.length * width * Math.exp(-((mid - mean) ** 2) / (2 * sd * sd))) / (sd * Math.sqrt(2 * Math.PI));",
          "});",
        ].join("\n"),
        fields: {
          categories: "[{ category: counts.map((_, i) => ({ label: label(i) })) }]",
          dataset: [
            "[",
            `    { ...${JSON.stringify(countStyle)}, data: counts.map((count) => ({ value: String(count) })) },`,
            `    { ...${JSON.stringify(curveStyle)}, data: curve.map((value) => ({ value: value.toFixed(1) })) },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: ${n} ${y.toLowerCase()} in ranges of ${b.width / b.per}${b.unit}, against the normal curve for a mean of ${tenth(mean)}${b.unit} and a spread of ${tenth(sd)}${b.unit}.`,
      [set.copy.category ?? "Range", y, "Normal curve"],
      bins.map((r, i) => [`${r.label}${b.unit}`, str(r.count), curve[i].toFixed(1)]),
    ),
    ...cited(set),
  };
};

export const combinationVariants: Record<string, Builder> = {
  histnormal: histogramNormal,
};

export const combinationBuilders: Record<string, Builder> = {
  mscombi2d: combo,
  mscombi3d: combo,
  mscombidy2d: combo,
  mscombidy3d: combo,
  mscolumnline3d: combo,
  mscolumn3dlinedy: combo,
  mssplinedy: combo,
  stackedcolumn2dline: combo,
  stackedcolumn3dline: combo,
  stackedcolumn2dlinedy: combo,
  stackedcolumn3dlinedy: combo,
  stackedarea2dlinedy: combo,
  msstackedcolumn2dlinedy: groupedCombo,
  msstackedcolumn2dsplinedy: groupedCombo,
  multiaxisline: multiAxis,
  scrollcombi2d: scrollCombi,
  scrollcombidy2d: scrollCombi,
  scrollmsstackedcolumn2d: scrollStackedGrouped(false),
  scrollmsstackedcolumn2dlinedy: scrollStackedGrouped(true),
};
