import {
  categories,
  chart,
  flat3d,
  mix,
  multiTable,
  str,
  surface,
  table,
  values,
  type BuildContext,
  type Builder,
  type Live,
} from "@/lib/builders/shared";
import { dragHelp } from "@/lib/builders/drag-help";
import { categoricalTable, cited, copyAttrs, needReal, points, realData, sample, unitText, type Categorical, type Real } from "@/lib/real-data";
import { INTERACTIVE_SHAPES } from "@/lib/real-data/interactive";
import { RELATIONSHIP_SHAPES } from "@/lib/real-data/relationship";
import { XY_BINNED, type Binned } from "@/lib/real-data/xy";

const SINGLE_3D = new Set(["column3d", "bar3d", "pareto3d", "mscolumn3d", "msbar3d", "stackedcolumn3d", "stackedbar3d"]);

const depth = (type: string) => (SINGLE_3D.has(type) ? flat3d : {});

const lineStyle = { lineThickness: "2.5", anchorRadius: "5", anchorBorderThickness: "2" };
const areaStyle = { plotFillAlpha: "45", lineThickness: "2", drawAnchors: "0" };

const channelBars: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(meta.type.startsWith("pareto") ? { lineThickness: "2.5", showSecondaryLimits: "1" } : {}),
          // Ten or more names under columns would wrap mid-word, so they slant.
          ...(set.data.categories.length > 9 && !meta.type.startsWith("bar") ? { labelDisplay: "rotate", slantLabel: "1" } : {}),
          ...depth(meta.type),
        }),
        data: points(set),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/** A dashed line across the chart at the dataset's reference value, such as parity or an average, labelled on the right. */
const referenceLine = (ctx: BuildContext, target: Categorical["target"]) =>
  target
    ? {
        trendlines: [
          { line: [{ startValue: str(target.value), displayValue: target.label, color: ctx.palette[1], thickness: "2", dashed: "1", dashLen: "6", dashGap: "4", valueOnRight: "1" }] },
        ],
      }
    : {};

/**
 * One series over time: a line, an area or a smooth version of either. The highest and lowest values are marked and
 * labelled in two colours, and a reference value in the data draws as a dashed line.
 */
const monthlySeries: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const area = meta.type === "area2d" || meta.type === "splinearea";
  const list = set.data.series[0].values.map((v) => v ?? Number.NaN);
  const high = list.indexOf(Math.max(...list.filter((v) => !Number.isNaN(v))));
  const low = list.indexOf(Math.min(...list.filter((v) => !Number.isNaN(v))));
  const fmt = unitText(set.copy);
  const mark = (color: string, v: number | null) => ({
    anchorAlpha: "100",
    anchorBgAlpha: "100",
    anchorRadius: "6",
    anchorBgColor: color,
    anchorBorderColor: color,
    showValue: "1",
    displayValue: fmt(v),
  });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(area ? { ...areaStyle, drawAnchors: "1", anchorAlpha: "0" } : lineStyle),
          ...tight(meta.type),
          // Thirty-one days need every other label, or they crowd.
          ...(set.data.categories.length > 16 ? { labelStep: "2" } : {}),
        }),
        data: points(set, (v, i) => (i === high ? mark(ctx.palette[2], v) : i === low ? mark(ctx.palette[3], v) : {})),
        ...referenceLine(ctx, set.data.target),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const LINE_LIKE = new Set(["msline", "msspline", "msstepline", "inversemsline", "dragline"]);
const AREA_LIKE = new Set(["msarea", "mssplinearea", "stackedarea2d", "inversemsarea", "dragarea"]);

/** Colours that carry meaning, as palette positions by series name: the sun in gold, wind in blue, coal in grey. */
const MEANING: Record<string, number> = {
  Wind: 3,
  Solar: 7,
  "Wind and solar": 0,
  Coal: 11,
  Gas: 2,
  Nuclear: 1,
  "Bioenergy and hydro": 4,
  "Oil and other": 5,
  Cultural: 1,
  Natural: 0,
  Mixed: 7,
};

/** The demos whose series take their colour from MEANING. */
const MEANINGFUL = new Set(["multi-series-area", "stacked-area", "100-stacked-area", "marimekko"]);

/** Each series' colour: its meaning where the demo has one, else none, so the theme's palette applies. */
const hues = (ctx: BuildContext, series: readonly { name: string }[]) =>
  series.map((s) => (MEANINGFUL.has(ctx.meta.slug) && s.name in MEANING ? { color: ctx.palette[MEANING[s.name]] } : {}));

/**
 * Enough decimals for the most precise value, kept when a value ends in zero, so 6.30 m doesn't print as 6.3 m. The
 * table formats its values the same way.
 */
function precision(set: Real<Categorical>) {
  const places = Math.max(0, ...set.data.series.flatMap((s) => s.values.map((v) => (v === null ? 0 : (String(v).split(".")[1]?.length ?? 0)))));
  const fmt = (n: number | null) =>
    n === null ? "–" : `${set.copy.prefix ?? ""}${n.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places })}${set.copy.suffix ?? ""}`;
  // A fixed axis prints as many decimals as its step needs, so 45 s doesn't print as 45.00 s.
  const range = set.copy.range;
  const step = range?.steps ? (range.max - range.min) / range.steps : undefined;
  const axis = step === undefined ? {} : { yAxisValueDecimals: String(String(step).split(".")[1]?.length ?? 0) };
  return { attrs: places > 1 ? { decimals: String(places), forceDecimals: "1", ...axis } : {}, table: places > 1 ? categoricalTable(set, fmt) : categoricalTable(set) };
}

/** Spline curves stay within their data rather than overshoot it, so a day never shows more than 24 hours of light. */
const tight = (type: string) => (type.includes("spline") ? { minimizeTendency: "1" } : {});

/** A legend whose names run long reaches the corner where FusionCharts prints its trial notice, so it moves up. */
const clearLegend = (series: readonly { name: string }[]) => (series.map((s) => s.name).join("").length > 40 ? { chartBottomMargin: "26" } : {});

/** Several series over shared categories: real data where the demo has it, else generated quarterly revenue. */
function regionSeries(ctx: BuildContext, extra: Record<string, unknown> = {}) {
  const { meta, d } = ctx;
  const real = realData(meta.slug, "categorical");
  const set =
    real ??
    sample(
      { xAxis: "Quarter", yAxis: "Revenue", prefix: "$", scale: true },
      { kind: "categorical", categories: d.multi.categories, series: d.multi.series.map((s) => ({ name: s.name, values: s.data })) },
    );
  // Lines and areas keep the precision of their values, such as 6.30 m; columns print theirs as they are.
  const exact = real && (LINE_LIKE.has(meta.type) || AREA_LIKE.has(meta.type)) ? precision(real) : undefined;
  const colours = hues(ctx, set.data.series);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(LINE_LIKE.has(meta.type) ? lineStyle : {}),
          ...(AREA_LIKE.has(meta.type) ? areaStyle : {}),
          ...depth(meta.type),
          ...(exact ? { ...exact.attrs, ...tight(meta.type), ...clearLegend(set.data.series) } : {}),
          ...extra,
        }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s, i) => ({ seriesname: s.name, ...colours[i], data: values(s.values) })),
      },
    },
    table: exact ? exact.table : real ? categoricalTable(real) : multiTable("Revenue by region across quarters.", "Quarter", d.multi.categories, d.multi.series),
    ...cited(set),
  };
}

const multiSeries: Builder = (ctx) => regionSeries(ctx);

const stacked: Builder = (ctx) => regionSeries(ctx, { showSum: "1" });

/** FusionCharts draws a radar's axes anticlockwise from the top, so the first stays on top and the rest turn round to read clockwise. */
const clockwise = <T>(list: readonly T[]): T[] => [list[0], ...list.slice(1).reverse()];

const RADAR_HINT: Live = {
  controls: [{ id: "hint", kind: "hint", label: "Hover a dot or a legend name", gesture: "move" }],
  attach: () => ({ stop: () => undefined }),
};

/**
 * Two decathlon world records as two shapes in contrasting colours, each with a firm outline and a dot on every event
 * over a light fill, so both outlines stay clear where the shapes overlap. Each event's name takes the colour of the
 * athlete who scored more there. A dot's tooltip gives the mark behind its points and the gap to the other athlete, and
 * pointing at a name in the legend fades the other shape. The rings' values are left off, as they would sit on the shapes.
 */
const radar: Builder = (ctx) => {
  const set = RELATIONSHIP_SHAPES.radar;
  const { categories: events, series } = set.data;
  const hues = [ctx.palette[2], ctx.palette[1]];
  // On a light card the names take a deeper shade of their colour, which keeps them at 4.5:1 contrast.
  const ink = hues.map((hue) => (ctx.mode === "light" ? mix(hue, ctx.ink.text, 0.25) : hue));
  const pts = unitText(set.copy);
  const leader = (i: number) => (series[0].values[i] >= series[1].values[i] ? 0 : 1);
  const tip = (k: number, i: number) => {
    const own = series[k];
    const other = series[1 - k];
    const gap = own.values[i] - other.values[i];
    const against = gap === 0 ? `Level with ${other.surname}` : `${pts(Math.abs(gap))} ${gap > 0 ? "ahead of" : "behind"} ${other.surname}`;
    return `<b>${events[i]}</b><br>${own.name}<br>${own.marks[i]} for ${pts(own.values[i])}<br>${against}`;
  };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showYAxisValues: "0",
          plotFillAlpha: "30",
          showPlotBorder: "1",
          plotBorderThickness: "3",
          plotBorderAlpha: "100",
          drawAnchors: "1",
          anchorAlpha: "100",
          anchorRadius: "5",
          anchorBorderThickness: "2",
          anchorHoverRadius: "8",
          labelFontBold: "1",
          plotHighlightEffect: "fadeout|alpha=8",
        }),
        categories: [{ category: clockwise(events.map((label, i) => ({ label, fontColor: ink[leader(i)] }))) }],
        dataset: series.map((s, k) => ({
          seriesname: s.name,
          color: hues[k],
          plotBorderColor: hues[k],
          data: clockwise(s.values.map((v, i) => ({ value: str(v), toolText: tip(k, i) }))),
        })),
      },
      live: RADAR_HINT,
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category, ...series.map((s) => s.name)],
      [
        ...events.map((event, i) => [event, ...series.map((s) => `${s.marks[i]}, ${pts(s.values[i])}`)]),
        ["Total", ...series.map((s) => pts(s.values.reduce((sum, v) => sum + v, 0)))],
      ],
    ),
    ...cited(set),
  };
};

/** Each column is as wide as its total, which prints under its name in place of FusionCharts' own running percentages. */
const marimekko: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { categories: names, series } = set.data;
  const fmt = unitText(set.copy);
  const totals = names.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));
  const colours = hues(ctx, series);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), showValues: "0", showXAxisPercentValues: "0" }),
        categories: categories(names.map((name, i) => `${name}{br}${fmt(totals[i])}`)),
        dataset: series.map((s, k) => ({
          seriesname: s.name,
          ...colours[k],
          data: s.values.map((v, i) => ({ value: str(v ?? 0), toolText: `<b>${s.name}</b>, ${names[i]}<br/>${fmt(v)} (${(((v ?? 0) / totals[i]) * 100).toFixed(1)}%)` })),
        })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * Groups of stacked bars. One dimension gets its own hue from the theme palette and the other is told apart by shade:
 * stacks from light to dark within a group, or every group but the last paler than its stack's hue.
 */
const stackedGrouped: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = needReal(meta.slug, "stack-groups");
  const { categories: cats, groups, colourBy, hues } = set.data;
  const fmt = unitText(set.copy);
  const base = surface(mode);
  const deepest = Math.max(...groups.map((g) => g.stacks.length));
  const colour = (g: number, s: number) =>
    colourBy === "group"
      ? mix(base, ctx.palette[hues[g]], 0.45 + (0.55 * s) / Math.max(1, deepest - 1))
      : mix(base, ctx.palette[hues[s]], 0.5 + (0.5 * g) / Math.max(1, groups.length - 1));
  const total = (stacks: (typeof groups)[number]["stacks"], i: number) => stacks.reduce((sum, s) => sum + (s.values[i] ?? 0), 0);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showSum: "1",
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(cats),
        dataset: groups.map((g, gi) => ({
          dataset: g.stacks.map((s, si) => ({ seriesname: `${g.name} ${s.name.toLowerCase()}`, color: colour(gi, si), data: values(s.values) })),
        })),
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.xAxis ?? "Category", ...groups.flatMap((g) => [...g.stacks.map((s) => `${g.name} ${s.name.toLowerCase()}`), `${g.name} total`])],
      cats.map((c, i) => [c, ...groups.flatMap((g) => [...g.stacks.map((s) => fmt(s.values[i])), fmt(total(g.stacks, i))])]),
    ),
    ...cited(set),
  };
};

/**
 * Series drawn in the same slot. FusionCharts draws each later series narrower and on top, so the data lists the
 * benchmark first and the result last. The benchmark is a wide, pale frame with a solid edge; the result is a narrow,
 * solid column inside it that prints its values, so the overlap reads at a glance whichever is the larger.
 */
const overlapped: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { categories: cats, series } = set.data;
  const front = series.length - 1;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showPlotBorder: "1",
          // Set, the gap between slots also lifts FusionCharts' cap on the width of overlapped columns.
          plotSpacePercent: "30",
          // A halo round each value, so the benchmark's edge can't cross the digits where the two are close.
          textOutline: "1",
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(cats),
        dataset: series.map((s, i) => {
          // The result keeps the first hue; each benchmark behind it takes the next.
          const color = ctx.palette[i === front ? 0 : i + 1];
          return i === front
            ? { seriesname: s.name, color, alpha: "100", plotBorderAlpha: "0", showValues: "1", data: values(s.values) }
            : {
                seriesname: s.name,
                color,
                alpha: "30",
                plotBorderColor: color,
                plotBorderThickness: "2",
                plotBorderAlpha: "100",
                data: values(s.values),
              };
        }),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const logColumn: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), logBase: "10" }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s) => ({ seriesname: s.name, data: values(s.values) })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const logLine: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          logBase: "10",
          adjustLogDiv: "1",
          // Values reach hundreds of trillions, so the scale goes one step past billions.
          numberScaleUnit: "K,M,B,T",
          numberScaleValue: "1000,1000,1000,1000",
          ...lineStyle,
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s) => ({ seriesname: s.name, data: values(s.values) })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const logStacked: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), logBase: "10" }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s) => ({ seriesname: s.name, data: values(s.values) })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/** A reversed value axis, so the lowest values sit highest. */
const inverse: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const exact = LINE_LIKE.has(meta.type) || AREA_LIKE.has(meta.type) ? precision(set) : { attrs: {}, table: categoricalTable(set) };
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(LINE_LIKE.has(meta.type) ? lineStyle : {}),
          ...(AREA_LIKE.has(meta.type) ? areaStyle : {}),
          ...exact.attrs,
        }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s) => ({ seriesname: s.name, data: values(s.values) })),
      },
    },
    table: exact.table,
    ...cited(set),
  };
};

/**
 * Measured values that stay put, and a last series users drag to try their own. It starts on the measured values, or
 * where they end, and is drawn in its own colour, orange in both themes.
 *
 * Only that series shows what to grab: its values above its columns, whose top edge is the handle, or large dots on its
 * line or area. The measured series keeps its dots for tooltips, invisible. The axis-limit menu FusionCharts adds is
 * left out: the card's toolbar says what to drag and resets the chart.
 */
const draggable: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { series } = set.data;
  const last = series.length - 1;
  const line = LINE_LIKE.has(meta.type);
  const area = AREA_LIKE.has(meta.type);
  const handles = (editable: boolean, color: string) =>
    editable
      ? { drawAnchors: "1", anchorRadius: "6", anchorBorderThickness: "2", anchorBgColor: color, anchorBorderColor: surface(ctx.mode) }
      : { drawAnchors: "1", anchorAlpha: "0" };
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...(line ? lineStyle : {}),
          ...(area ? areaStyle : {}),
          allowAxisChange: "0",
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(set.data.categories),
        dataset: series.map((s, i) => {
          const editable = i === last;
          const color = editable ? ctx.palette[2] : ctx.palette[MEANING[s.name] ?? 3];
          return {
            seriesname: s.name,
            allowDrag: editable ? "1" : "0",
            color,
            ...(line || area ? handles(editable, color) : { showValues: editable ? "1" : "0" }),
            // The path starts on the measured line, so it is drawn thinner and dashed on top of it.
            ...(line ? (editable ? { dashed: "1", lineThickness: "2" } : { lineThickness: "4" }) : {}),
            ...(editable && area ? { alpha: "35" } : {}),
            data: values(s.values),
          };
        }),
      },
      live: dragHelp(line || area ? "Drag an orange dot up or down" : "Drag the top of an orange column", "drag"),
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * Colours that carry meaning in the scrolling charts, as palette positions by series name: the cold Arctic in blue and
 * the tropics in orange, Venus in gold and Mars in red-orange, and medals in their own colours.
 */
const SCROLL_HUES: Record<string, number> = {
  "Tromsø (69.6° N)": 3,
  "Singapore (1.3° N)": 2,
  "Melting point": 7,
  "Boiling point": 2,
  Venus: 7,
  Mars: 2,
  "Consultative parties": 3,
  "Non-consultative parties": 4,
  "1st shell (K)": 3,
  "2nd shell (L)": 4,
  "3rd shell (M)": 0,
  "4th shell (N)": 7,
  Gold: 7,
  Silver: 11,
  Bronze: 2,
};

/** Many categories in a fixed plot with a scrollbar: about a dozen at a time, more when there are dozens to see. */
const scroll: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { categories: cats, series, detail } = set.data;
  const isStacked = meta.type.includes("stacked");
  const line = meta.type === "scrollline2d";
  const area = meta.type === "scrollarea2d";
  const fmt = unitText(set.copy);
  const visible = cats.length > 40 ? 20 : cats.length > 30 ? 18 : 12;
  // Short names such as element symbols stay upright under their columns; longer ones slant rather than stand on end.
  const upright = Math.max(...cats.map((c) => c.length)) <= 3;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          // Side-by-side columns count one plot each, so two series need twice as many; bars and stacks count categories.
          numVisiblePlot: String(meta.type === "scrollcolumn2d" ? visible * series.length : visible),
          scrollheight: "8",
          flatScrollBars: "1",
          scrollShowButtons: "0",
          ...(isStacked ? { showSum: "1" } : {}),
          ...(line ? { ...lineStyle, canvasPadding: "16" } : {}),
          ...(area ? { ...areaStyle, plotFillAlpha: "55" } : {}),
          ...(upright ? { rotateLabels: "0" } : { slantLabel: "1" }),
          // A legend of three or more names sits clear of the corner where FusionCharts prints its trial notice.
          ...(series.length > 2 ? { chartBottomMargin: "26" } : {}),
          plotToolText: "<b>$label</b><br/>$seriesName: $dataValue",
        }),
        categories: categories(cats),
        dataset: series.map((s, si) => {
          const colour = ctx.palette[SCROLL_HUES[s.name] ?? si];
          return {
            seriesname: s.name,
            color: colour,
            ...(line ? { anchorBgColor: colour, anchorBorderColor: colour } : {}),
            // A category with a second name, such as an element's, gives it in the tooltip.
            data: s.values.map((v, i) =>
              v === null ? {} : { value: str(v), ...(detail ? { toolText: `<b>${cats[i]}</b>, ${detail.values[i]}<br/>${s.name}: ${fmt(v)}` } : {}) },
            ),
          };
        }),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/* Demos that reuse a cartesian type with their own data. */

const share = (v: number, total: number) => `${Math.round((v / total) * 100)}%`;

/**
 * 100% stacked series: each tooltip names the amount, the column's total and the share. Shares under 5% are too thin
 * for a label, so only their tooltip gives them.
 */
function stack100(cats: readonly string[], series: { name: string; data: readonly number[] }[], fmt: (n: number) => string, unit = "") {
  const totals = cats.map((_, i) => series.reduce((a, s) => a + s.data[i], 0));
  return series.map((s) => ({
    seriesname: s.name,
    data: s.data.map((v, i) => ({
      value: str(v),
      toolText: `<b>${s.name}</b>, ${cats[i]}<br/>${fmt(v)} of ${fmt(totals[i])}${unit ? ` ${unit}` : ""} (${share(v, totals[i])})`,
      ...(v / totals[i] < 0.05 ? { showValue: "0" } : {}),
    })),
  }));
}

/** The series of a real dataset as stack100 takes them, with a missing value counted as none. */
const amounts = (set: Real<Categorical>) => set.data.series.map((s) => ({ name: s.name, data: s.values.map((v) => v ?? 0) }));

/** The chart prints each value's share, so the unit stays off the axis and the labels. */
const shares = { stack100Percent: "1", showValues: "1", showPercentValues: "1", decimals: "0" };

const stack100Column: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy, false), ...shares }),
        categories: categories(set.data.categories),
        dataset: stack100(set.data.categories, amounts(set), (n) => unitText(set.copy)(n)),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/** Parts as shares of each whole: each row fills the bar, and the tooltip gives the row's full name. */
const stack100Bar: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const fmt = unitText(set.copy);
  const measure = set.copy.yAxis ?? "Share";
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy, false), ...shares }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s) => ({
          seriesname: s.name,
          data: s.values.map((v, i) => ({ value: str(v ?? 0), toolText: `<b>${s.name}</b><br/>${set.data.categories[i]}${set.data.detail ? `<br/>${set.data.detail.values[i]}` : ""}<br/>${measure}: ${fmt(v)}` })),
        })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const PATTERNS = ["circle", "line"];

const patterned: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          usePattern: "1",
          showPlotBorder: "1",
          plotBorderThickness: "1.5",
          plotBorderAlpha: "100",
          plotToolText: "<b>$seriesName</b>, $label<br/>$dataValue",
        }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s, i) => ({
          seriesname: s.name,
          patterntype: PATTERNS[i],
          color: ctx.palette[i],
          plotBorderColor: ctx.palette[i],
          patternBgAlpha: "18",
          data: values(s.values),
        })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/** Amounts drawn as shares of each period's total; the tooltip gives the amount, the total and the share. */
const stack100Area: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const colours = hues(ctx, set.data.series);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          stack100Percent: "1",
          showValues: "0",
          decimals: "0",
          plotFillAlpha: "85",
          drawAnchors: "0",
          ...clearLegend(set.data.series),
        }),
        categories: categories(set.data.categories),
        dataset: stack100(set.data.categories, amounts(set), unitText(set.copy)).map((s, i) => ({ ...s, ...colours[i] })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * The ranges of a histogram, the count in each and the labels of its values. There is no histogram type: the ranges
 * are worked out first.
 */
function binned(b: Binned) {
  const counts = Array.from({ length: b.bins }, () => 0);
  const members: string[][] = counts.map(() => []);
  b.values.forEach((v, k) => {
    const i = Math.min(b.bins - 1, Math.max(0, Math.floor((v - b.start) / b.width)));
    counts[i] += 1;
    members[i].push(b.labels[k]);
  });
  return counts.map((count, i) => ({ label: `${(b.start + i * b.width) / b.per}–${(b.start + (i + 1) * b.width) / b.per}`, count, members: members[i] }));
}

/** Raw values as code, twelve to a line, for the Code tab. */
const numberList = (list: number[]) => {
  const lines: string[] = [];
  for (let i = 0; i < list.length; i += 12) lines.push(`  ${list.slice(i, i + 12).join(", ")},`);
  return `[\n${lines.join("\n")}\n]`;
};

/** The same ranges as code, after the raw values as `values`, with `label(i)` for the name of each range. */
const BINNING = (b: Binned) =>
  [
    `const start = ${b.start};`,
    `const width = ${b.width};`,
    `const counts = Array.from({ length: ${b.bins} }, () => 0);`,
    "values.forEach((v) => {",
    `  counts[Math.min(${b.bins - 1}, Math.max(0, Math.floor((v - start) / width)))] += 1;`,
    "});",
    `const label = (i = 0) => \`\${(start + i * width) / ${b.per}}–\${(start + (i + 1) * width) / ${b.per}}\`;`,
  ].join("\n");

/** Counts in each range, the longer ranges in deeper colours, with the raw values and the ranges in the Code tab. */
const histogram: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = XY_BINNED[meta.slug];
  if (!set) throw new Error(`No real data for "${meta.slug}"`);
  const b = set.data;
  const bins = binned(b);
  const y = (set.copy.yAxis ?? "Count").replace(/\s*\([^)]*\)$/, "");
  const colors = bins.map((_, i) => mix(ctx.palette[4], ctx.palette[1], i / Math.max(1, bins.length - 1)));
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
          showValues: "1",
        }),
        data: bins.map((r, i) => ({ label: r.label, value: str(r.count), color: colors[i], toolText: `<b>${r.label}${b.unit}</b><br/>${y}: ${r.count}` })),
      },
      code: {
        before: [
          `const values = ${numberList([...b.values])};`,
          "",
          BINNING(b),
          `const colors = ${JSON.stringify(colors).replace(/,/g, ", ")};`,
          "const data = counts.map((count, i) => ({",
          "  label: label(i),",
          "  value: String(count),",
          "  color: colors[i],",
          `  toolText: \`<b>\${label(i)}${b.unit}</b><br/>${y}: \${count}\`,`,
          "}));",
        ].join("\n"),
        fields: { data: "data" },
      },
    },
    table: table(
      `${set.copy.caption}: ${b.values.length} in all, by range.`,
      [set.copy.category ?? "Range", y, "In this range"],
      bins.map((r) => [`${r.label}${b.unit}`, str(r.count), r.members.join(", ")]),
    ),
    ...cited(set),
  };
};

/** Parent columns that each open a chart of their parts, with a Back button to return. */
const drillDown: Builder = (ctx) => {
  const { meta } = ctx;
  const set = INTERACTIVE_SHAPES["drill-down-column"];
  const { partName, parts, parents } = set.data;
  const fmt = unitText(set.copy);
  const total = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
  const level = (set.copy.xAxis ?? "column").toLowerCase();
  // Each level's axis ends above its tallest column, with room for the figure on top.
  const axis = (max: number) => ({ yAxisMinValue: "0", yAxisMaxValue: str(max), numDivLines: "5", adjustDiv: "0" });
  const partChart = (p: (typeof parents)[number]) =>
    chart(ctx, {
      ...copyAttrs(set.copy),
      ...axis(120),
      caption: `${p.label} by ${partName.toLowerCase()}`,
      subCaption: `${p.span}. Back returns to every ${level}`,
      xAxisName: partName,
      showValues: "1",
      plotToolText: "<b>$label</b><br/>$dataValue",
    });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...axis(300),
          // The source line carries the hint too, as nothing else says the columns open.
          subCaption: `Click a column to see each ${partName.toLowerCase()}`,
          showValues: "1",
          plotToolText: `<b>$label</b><br/>$dataValue<br/>Click for each ${partName.toLowerCase()}`,
        }),
        data: parents.map((p) => ({ label: p.label, value: str(total(p.values)), color: ctx.palette[p.hue], link: `newchart-json-${p.id}` })),
        linkeddata: parents.map((p) => ({
          id: p.id,
          linkedchart: {
            chart: partChart(p),
            data: p.values.map((v, i) => ({ label: parts[i].label, value: str(v), color: ctx.palette[parts[i].hue] })),
          },
        })),
      },
      // FusionCharts draws the Back button as plain HTML outside the theme, so it gets the theme's colours here.
      link: {
        overlayButton: {
          message: "Back",
          font: "Arial, Helvetica, sans-serif",
          fontSize: "12",
          fontColor: ctx.ink.text,
          bgColor: ctx.mode === "dark" ? "#12141F" : "#FFFFFF",
          borderColor: ctx.mode === "dark" ? "#2A2D42" : "#E7E8F3",
          padding: "6",
          bold: "0",
        },
      },
    },
    table: table(
      `${set.copy.caption}. Each ${level}'s column opens its parts.`,
      [set.copy.category ?? "Group", "Years", ...parts.map((p) => p.label), "All"],
      parents.map((p) => [p.label, p.span, ...p.values.map(fmt), fmt(total(p.values))]),
    ),
    ...cited(set),
  };
};

/* Part 2: column, bar and line demos. */

/**
 * Counts either side of zero: the side against is stored as negative numbers, so it draws to the left. Each bar prints
 * its value without the sign. Stronger answers take a deeper shade of their side's colour, and a side with one series
 * takes the deep shade. Labels too wide for their bar show on hover only.
 */
const diverging: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { categories: questions, series: answers, detail } = set.data;
  const fmt = unitText(set.copy);
  const size = (v: number | null) => fmt(v === null ? null : Math.abs(v));
  const side = (s: Categorical["series"][number]) => Math.sign(s.values.find((v) => v) ?? 1);
  const alone = (s: Categorical["series"][number]) => answers.filter((other) => side(other) === side(s)).length === 1;
  // A value under a tenth of the largest one would print wider than its bar.
  const largest = Math.max(...answers.flatMap((a) => a.values.map((v) => Math.abs(v ?? 0))));
  const base = surface(mode);
  // Milder answers in a lighter shade of the same colour, so the strength of feeling reads as depth of colour.
  const color = (side: number, strong: boolean) => {
    const hue = side < 0 ? ctx.palette[5] : ctx.palette[3];
    return strong ? hue : mix(base, hue, 0.5);
  };
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          // Disagreement is stored as negative numbers, so the axis would print minus signs; each bar prints its share instead.
          showYAxisValues: "0",
          showValues: "1",
          placeValuesInside: "1",
          valueFontColor: ctx.ink.text,
          plotToolText: "$toolText",
        }),
        categories: categories(questions),
        dataset: answers.map((a) => ({
          seriesname: a.name,
          color: color(side(a), a.name.startsWith("Strongly") || alone(a)),
          data: a.values.map((v, i) => ({
            value: str(v ?? 0),
            displayValue: Math.abs(v ?? 0) < largest / 10 ? " " : size(v),
            toolText: `<b>${a.name}</b><br/>${detail?.values[i] ?? questions[i]}: ${size(v)}`,
          })),
        })),
        trendlines: [{ line: [{ startValue: "0", color: ctx.ink.label, thickness: "1.5" }] }],
      },
    },
    table: categoricalTable(set, size),
    ...cited(set),
  };
};

/** Columns against one reference line: those that reach it keep the first colour, the rest take another. */
const target: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const line = set.data.target;
  if (!line) throw new Error(`"${meta.slug}" needs a target`);
  const fmt = unitText(set.copy);
  const gap = (v: number | null) => Math.round(((v ?? 0) - line.value) * 10) / 10;
  const against = (v: number | null) => `${gap(v) >= 0 ? "+" : "-"}${fmt(Math.abs(gap(v)))}`;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, copyAttrs(set.copy)),
        data: points(set, (v, i) => ({
          color: ctx.palette[gap(v) >= 0 ? 0 : 2],
          toolText: `<b>${set.data.categories[i]}</b><br/>${fmt(v)}, ${against(v)} against ${line.label}`,
        })),
        trendlines: [{ line: [{ startValue: str(line.value), displayValue: line.label, color: ctx.palette[5], thickness: "2", dashed: "1", dashLen: "6", dashGap: "4" }] }],
      },
    },
    table: table(
      `${set.copy.caption}, against ${line.label}.`,
      [set.copy.xAxis ?? "Category", set.data.series[0].name, `Against ${line.label}`],
      set.data.categories.map((c, i) => [c, fmt(set.data.series[0].values[i]), against(set.data.series[0].values[i])]),
    ),
    ...cited(set),
  };
};

/** The largest column in a strong colour, with its value printed; the rest step back in a pale one. */
const highlight: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = needReal(meta.slug, "categorical");
  const list = set.data.series[0].values.map((v) => v ?? 0);
  const best = list.indexOf(Math.max(...list));
  // Pale enough to step back, dark enough to stay visible on both page colours.
  const pale = mix(surface(mode), ctx.ink.subtext, mode === "dark" ? 0.42 : 0.32);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          plotToolText: `<b>$label</b><br/>${set.data.series[0].name}: $dataValue`,
        }),
        data: points(set, (_, i) => ({ color: i === best ? ctx.palette[0] : pale, ...(i === best ? {} : { showValue: "0" }) })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * A process against limits worked out from its first ten readings: the mean, and three standard deviations either
 * side. Readings outside the limits are marked. A limit below the axis, such as one under zero, isn't drawn.
 */
const control: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const days = set.data.categories;
  const name = set.data.series[0].name;
  const readings = set.data.series[0].values.map((v) => v ?? 0);
  const baseline = readings.slice(0, 10);
  const mean = baseline.reduce((sum, v) => sum + v, 0) / baseline.length;
  const sd = Math.sqrt(baseline.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (baseline.length - 1));
  const upper = mean + 3 * sd;
  const lower = mean - 3 * sd;
  const lowerShown = lower > (set.copy.range?.min ?? -Infinity);
  // Aurora colours: the line in green, and the readings outside the limits, with the limits, in magenta.
  const outside = { anchorBgColor: ctx.palette[6], anchorBorderColor: ctx.palette[6], anchorRadius: "7" };
  const limit = { color: ctx.palette[6], thickness: "1.5", dashed: "1", dashLen: "5", dashGap: "4", valueOnRight: "1" };
  const center = { color: ctx.ink.label, thickness: "1.5", valueOnRight: "1" };
  const lines = [
    { startValue: upper.toFixed(1), displayValue: "Upper limit", ...limit },
    { startValue: mean.toFixed(1), displayValue: "Mean", ...center },
    ...(lowerShown ? [{ startValue: lower.toFixed(1), displayValue: "Lower limit", ...limit }] : []),
  ];
  const fmt = unitText(set.copy);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          color: ctx.palette[0],
          // The theme hides points until hover; here every point matters.
          drawAnchors: "1",
          anchorAlpha: "100",
          anchorRadius: "4",
          anchorBgColor: ctx.palette[0],
          plotToolText: `<b>$label</b><br/>${name}: $dataValue`,
        }),
        data: readings.map((value, i) => ({ label: days[i], value: str(value), ...(value > upper || value < lower ? outside : {}) })),
        trendlines: [{ line: lines }],
      },
      code: {
        before: [
          `const days = ${JSON.stringify(days).replace(/,/g, ", ")};`,
          `const readings = ${JSON.stringify(readings).replace(/,/g, ", ")};`,
          "",
          "const baseline = readings.slice(0, 10);",
          "const mean = baseline.reduce((sum, v) => sum + v, 0) / baseline.length;",
          "const sd = Math.sqrt(baseline.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (baseline.length - 1));",
          "const upper = mean + 3 * sd;",
          "const lower = mean - 3 * sd;",
          "",
          `const outside = ${JSON.stringify(outside)};`,
          "const data = readings.map((value, i) => ({",
          "  label: days[i],",
          "  value: String(value),",
          "  ...(value > upper || value < lower ? outside : {}),",
          "}));",
          "",
          `const limit = ${JSON.stringify(limit)};`,
          `const center = ${JSON.stringify(center)};`,
        ].join("\n"),
        fields: {
          data: "data",
          trendlines: [
            "[",
            "    {",
            "      line: [",
            '        { startValue: upper.toFixed(1), displayValue: "Upper limit", ...limit },',
            '        { startValue: mean.toFixed(1), displayValue: "Mean", ...center },',
            ...(lowerShown ? ['        { startValue: lower.toFixed(1), displayValue: "Lower limit", ...limit },'] : []),
            "      ],",
            "    },",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: mean ${mean.toFixed(1)}, limits ${lower.toFixed(1)} to ${upper.toFixed(1)}, from the first ten readings.`,
      [set.copy.xAxis ?? "Day", name, "Within limits"],
      readings.map((v, i) => [days[i], fmt(v), v > upper || v < lower ? "No" : "Yes"]),
    ),
    ...cited(set),
  };
};

/** Lines whose legend fades every other line while the pointer is over a name, so one can be followed through. */
const legendHighlight: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          legendCaption: "Point at a name to follow its line",
          ...clearLegend(set.data.series),
          lineThickness: "2.5",
          plotHighlightEffect: "fadeout",
          plotToolText: "<b>$seriesName</b>, $label<br/>$dataValue",
        }),
        categories: categories(set.data.categories),
        dataset: set.data.series.map((s) => ({ seriesname: s.name, data: values(s.values) })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * A line that breaks where a value doesn't exist, rather than joining across the gap or dropping to zero. A vertical
 * line in the middle of each gap gives the reason, from the category's detail.
 */
const missing: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { categories: cats, series, detail } = set.data;
  const list = series[0].values;
  const gap = { vline: "true", color: ctx.ink.subtext, thickness: "1", dashed: "1", dashLen: "4", dashGap: "4", labelPosition: "0.04", labelHAlign: "left" };
  // Each run of missing values gets one marker in its middle: on the point for an odd run, between two for an even one.
  const marks = new Map<number, { linePosition: string; label: string }>();
  for (let i = 0; i < list.length; i++) {
    if (list[i] !== null || (i > 0 && list[i - 1] === null)) continue;
    let end = i;
    while (end + 1 < list.length && list[end + 1] === null) end += 1;
    const middle = (i + end) / 2;
    marks.set(Math.floor(middle), { linePosition: String(middle - Math.floor(middle)), label: detail?.values[i] ?? "No value" });
  }
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          connectNullData: "0",
          color: ctx.palette[0],
          lineThickness: "2.5",
          drawAnchors: "1",
          anchorAlpha: "100",
          anchorRadius: "4",
          anchorBgColor: ctx.palette[0],
        }),
        // A missing value has no value at all; FusionCharts never draws it as zero.
        data: cats.flatMap((label, i) => {
          const v = list[i];
          const point = v === null ? { label } : { label, value: str(v), toolText: `<b>${label}</b><br/>${detail ? `${detail.head}: ${detail.values[i]}` : str(v)}` };
          const mark = marks.get(i);
          return mark ? [point, { ...gap, ...mark }] : [point];
        }),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

export const cartesianVariants: Record<string, Builder> = {
  stack100column: stack100Column,
  stack100bar: stack100Bar,
  patterned,
  stack100area: stack100Area,
  histogram,
  drilldown: drillDown,
  diverging,
  target,
  highlight,
  control,
  legendhighlight: legendHighlight,
  missing,
};

/** Exported for the histogram with a normal curve, which uses the same ranges. */
export { binned, BINNING, numberList };

export const cartesianBuilders: Record<string, Builder> = {
  column2d: channelBars,
  bar2d: channelBars,
  column3d: channelBars,
  bar3d: channelBars,
  pareto2d: channelBars,
  pareto3d: channelBars,
  line: monthlySeries,
  area2d: monthlySeries,
  spline: monthlySeries,
  splinearea: monthlySeries,
  mscolumn2d: multiSeries,
  msbar2d: multiSeries,
  mscolumn3d: multiSeries,
  msbar3d: multiSeries,
  msline: multiSeries,
  msarea: multiSeries,
  msspline: multiSeries,
  mssplinearea: multiSeries,
  msstepline: multiSeries,
  stackedcolumn2d: stacked,
  stackedbar2d: stacked,
  stackedcolumn3d: stacked,
  stackedbar3d: stacked,
  stackedarea2d: multiSeries,
  radar,
  marimekko,
  msstackedcolumn2d: stackedGrouped,
  msstackedbar2d: stackedGrouped,
  overlappedcolumn2d: overlapped,
  overlappedbar2d: overlapped,
  logmscolumn2d: logColumn,
  logmsline: logLine,
  logstackedcolumn2d: logStacked,
  inversemscolumn2d: inverse,
  inversemsline: inverse,
  inversemsarea: inverse,
  dragcolumn2d: draggable,
  dragline: draggable,
  dragarea: draggable,
  scrollcolumn2d: scroll,
  scrollbar2d: scroll,
  scrollline2d: scroll,
  scrollarea2d: scroll,
  scrollstackedcolumn2d: scroll,
  scrollstackedbar2d: scroll,
};
