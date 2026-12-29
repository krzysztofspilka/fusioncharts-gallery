import { categories, chart, mix, str, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { dragHelp } from "@/lib/builders/drag-help";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { INTERACTIVE_SHAPES } from "@/lib/real-data/interactive";
import { XY_BUBBLES, XY_CLOUDS, XY_ESTIMATES, XY_MEASURED, XY_NAMED, XY_RUNS } from "@/lib/real-data/xy";

/** A demo's dataset from one of the XY tables. Every demo of these builders has one. */
function need<T>(sets: Readonly<Record<string, T>>, slug: string): T {
  const set = sets[slug];
  if (!set) throw new Error(`No real data for "${slug}"`);
  return set;
}

/** An axis name without its unit in brackets, for tooltips that print the unit after the value. */
const plain = (name = "") => name.replace(/\s*\([^)]*\)$/, "");

/** Fixed limits for the horizontal axis of an XY chart, divided into equal steps where the data gives them. */
const xLimits = (span?: { min: number; max: number; steps?: number }) =>
  span
    ? { xAxisMinValue: str(span.min), xAxisMaxValue: str(span.max), ...(span.steps ? { numVDivLines: str(span.steps - 1), adjustVDiv: "0" } : {}) }
    : {};

/** A legend of four or more names sits clear of the corner where FusionCharts prints its trial notice. */
const legendRoom = (names: number) => (names > 3 ? { chartBottomMargin: "26" } : {});

const average = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/** Rounds to a few decimals for the data summary, so averages don't print a long tail. */
const round = (n: number, places = 1) => Math.round(n * 10 ** places) / 10 ** places;

/** Two measures per point in groups: each group in its own colour, every point with both values in its tooltip. */
const scatter: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_CLOUDS, meta.slug);
  const { units, groups } = set.data;
  const fx = unitText({ suffix: units.x });
  const fy = unitText({ suffix: units.y });
  const x = plain(set.copy.xAxis);
  const y = plain(set.copy.yAxis);
  // The three penguins in the colours the study's own charts use: orange, purple and teal.
  const colours = [ctx.palette[2], ctx.palette[1], ctx.palette[4]];
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...xLimits(set.data.xRange),
          plotToolText: `<b>$seriesName</b><br/>${x}: $xDataValue${units.x}<br/>${y}: $yDataValue${units.y}`,
        }),
        dataset: groups.map((g, gi) => ({
          seriesname: g.name,
          anchorSides: "0",
          anchorRadius: "4",
          anchorBorderThickness: "1",
          anchorBgAlpha: "70",
          anchorBgColor: colours[gi % colours.length],
          anchorBorderColor: colours[gi % colours.length],
          data: g.points.map(([px, py]) => ({ x: str(px), y: str(py) })),
        })),
      },
    },
    table: table(
      `${set.copy.caption}: the average and range of each species.`,
      ["Species", "Birds", `Average ${x.toLowerCase()}`, `Average ${y.toLowerCase()}`, `${y}, lightest to heaviest`],
      groups.map((g) => {
        const ys = g.points.map((p) => p[1]);
        return [g.name, str(g.points.length), fx(round(average(g.points.map((p) => p[0])))), fy(Math.round(average(ys))), `${fy(Math.min(...ys))} to ${fy(Math.max(...ys))}`];
      }),
    ),
    ...cited(set),
  };
};

/**
 * Named points in groups, each group in its own colour, for users to select with a dragged box. FusionCharts' menu,
 * whose one item clears the boxes, is left out: the card's Reset button does that.
 */
const selectScatter: Builder = (ctx) => {
  const { meta } = ctx;
  const set = INTERACTIVE_SHAPES["select-scatter"];
  const { units, groups } = set.data;
  const fx = unitText({ suffix: units.x });
  const fy = unitText({ suffix: units.y });
  const x = plain(set.copy.xAxis);
  const y = plain(set.copy.yAxis);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          // Round limits a little past the fastest and busiest showers, so no point sits on the edge.
          xAxisMinValue: "0",
          xAxisMaxValue: "80",
          yAxisMinValue: "0",
          yAxisMaxValue: "160",
          numDivLines: "3",
          numVDivLines: "3",
          adjustDiv: "0",
          showRestoreBtn: "0",
          // The selection box in the theme's violet, so it stands out from the plot in both themes.
          selectBorderColor: ctx.palette[1],
          selectBorderAlpha: "90",
          selectFillColor: ctx.palette[1],
          selectFillAlpha: "12",
        }),
        dataset: groups.map((g) => ({
          seriesname: g.name,
          anchorRadius: "7",
          anchorBorderThickness: "2",
          anchorBgColor: ctx.palette[g.hue],
          anchorBorderColor: ctx.palette[g.hue],
          data: g.points.map((p) => ({ id: p.label, x: str(p.x), y: str(p.y), toolText: `<b>${p.label}</b><br/>${g.name}<br/>${x}: ${fx(p.x)}<br/>${y}: ${fy(p.y)}` })),
        })),
      },
      live: dragHelp("Drag across the plot to select points", "select"),
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Group", "Name", x, y],
      groups.flatMap((g) => g.points.map((p) => [g.name, p.label, fx(p.x), fy(p.y)])),
    ),
    ...cited(set),
  };
};

/** One bubble per item: two measures place it and a third sizes it. Each item has its own colour and legend entry. */
const bubble: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_BUBBLES, meta.slug);
  const { units, items, size } = set.data;
  const fx = unitText({ suffix: units.x });
  const fy = unitText({ suffix: units.y });
  const fz = unitText({ suffix: units.z });
  const x = plain(set.copy.xAxis);
  const y = plain(set.copy.yAxis);
  const colours = [ctx.palette[3], ctx.palette[0], ctx.palette[4], ctx.palette[2], ctx.palette[1]];
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...xLimits(set.data.xRange),
          ...legendRoom(items.length),
          plotFillAlpha: "75",
          drawQuadrant: "0",
        }),
        dataset: items.map((b, i) => ({
          seriesname: b.name,
          color: colours[i % colours.length],
          data: [{ x: str(b.x), y: str(b.y), z: str(b.z), toolText: `<b>${b.name}</b><br/>${x}: ${fx(b.x)}<br/>${y}: ${fy(b.y)}<br/>${size}: ${fz(b.z)}` }],
        })),
      },
    },
    table: table(`${set.copy.caption}.`, ["Lake", x, y, size], items.map((b) => [b.name, fx(b.x), fy(b.y), fz(b.z)])),
    ...cited(set),
  };
};

/**
 * Quartiles as FusionCharts works them out for a box plot: the lower one at position (n + 1) / 4 of the sorted values,
 * the upper one at three times that, between two values where the position falls between them.
 */
function spread(values: readonly number[]) {
  const s = [...values].sort((a, b) => a - b);
  const at = (position: number) => {
    const i = position - 1;
    const lo = Math.floor(i);
    return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo);
  };
  const half = s.length / 2;
  const median = s.length % 2 ? s[Math.floor(half)] : (s[half - 1] + s[half]) / 2;
  return { sorted: s, q1: at((s.length + 1) / 4), median, q3: at((3 * (s.length + 1)) / 4), mean: average(s) };
}

/** Box colours for each group: the upper half of the box in the group's colour, the lower half lighter. */
const boxColours = (ctx: BuildContext, colour: string) => ({ upperBoxColor: colour, lowerBoxColor: mix(surface(ctx.mode), colour, 0.55) });

/** Raw measurements per group; FusionCharts works out the quartiles. Each group has its own colour. */
const boxPlot: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_RUNS, meta.slug);
  const { categories: groups, runs } = set.data;
  const fmt = unitText(set.copy);
  const colours = [ctx.palette[0], ctx.palette[2]];
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), showLegend: "0" }),
        categories: categories(groups),
        dataset: [{ seriesname: plain(set.copy.yAxis), data: runs.map((r, i) => ({ value: r.join(","), ...boxColours(ctx, colours[i % colours.length]) })) }],
      },
    },
    table: table(
      `${set.copy.caption}: the middle half of each group lies between its quartiles.`,
      [set.copy.xAxis ?? "Group", "Plants", "Median", "Middle half", "Shortest to tallest", "Mean"],
      groups.map((g, i) => {
        const s = spread(runs[i]);
        return [g, str(runs[i].length), fmt(round(s.median, 3)), `${fmt(round(s.q1, 3))} to ${fmt(round(s.q3, 3))}`, `${fmt(s.sorted[0])} to ${fmt(s.sorted[s.sorted.length - 1])}`, fmt(round(s.mean, 2))];
      }),
    ),
    ...cited(set),
  };
};

type Margin = { plus?: number; minus?: number };

/** The error values of an estimate: one value when the margin is even, a pair when it is not, none without a margin. */
function margins(e: Margin, axis = ""): Record<string, string> {
  if (e.plus === undefined || e.minus === undefined) return {};
  const key = (name: string) => (axis ? `${axis}${name}` : `${name[0].toLowerCase()}${name.slice(1)}`);
  if (e.plus === e.minus) return { [key("ErrorValue")]: str(e.plus) };
  return { [key("PositiveErrorValue")]: str(e.plus), [key("NegativeErrorValue")]: str(e.minus) };
}

/** A margin as the table and tooltips print it: "± 0.5", or "+12 / −8" when it is uneven. */
const marginText = (e: Margin, fmt: (n: number) => string = str) =>
  e.plus === undefined || e.minus === undefined ? "–" : e.plus === e.minus ? `± ${fmt(e.plus)}` : `+${fmt(e.plus)} / −${fmt(e.minus)}`;

/** One estimate per category with its margin. Each column has its own colour, as every method measures something else. */
const errorBar: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_ESTIMATES, meta.slug);
  const { categories: cats, detail, estimates } = set.data;
  const colours = [ctx.palette[3], ctx.palette[5], ctx.palette[2], ctx.palette[1], ctx.palette[0]];
  const y = plain(set.copy.yAxis);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          errorBarColor: ctx.ink.label,
          errorBarThickness: "2",
          errorBarWidth: "10",
          halfErrorBar: "0",
          plotFillAlpha: "80",
          showLegend: "0",
        }),
        // Each estimate prints under its name, where no whisker crosses it.
        categories: categories(cats.map((c, i) => `${c}{br}${str(estimates[i].value)} ${marginText(estimates[i])}`)),
        dataset: [
          {
            seriesname: y,
            data: estimates.map((e, i) => ({
              value: str(e.value),
              ...margins(e),
              color: colours[i % colours.length],
              toolText: `<b>${detail?.values[i] ?? cats[i]}</b><br/>${y}: ${str(e.value)} ${marginText(e)}`,
            })),
          },
        ],
      },
    },
    table: table(
      `${set.copy.caption} Each estimate with one standard uncertainty.`,
      [set.copy.category ?? "Method", detail?.head ?? "Detail", set.copy.yAxis ?? y, "Uncertainty"],
      cats.map((c, i) => [c, detail?.values[i] ?? c, str(estimates[i].value), marginText(estimates[i])]),
    ),
    ...cited(set),
  };
};

/** One estimate per survey, joined by a line, with whiskers where the range is known. */
const errorLine: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_ESTIMATES, meta.slug);
  const { categories: cats, estimates } = set.data;
  const fmt = unitText(set.copy);
  const y = plain(set.copy.yAxis);
  const colour = ctx.palette[2];
  const range = (e: Margin & { value: number }) => (e.plus === undefined || e.minus === undefined ? null : `${fmt(e.value - e.minus)} to ${fmt(e.value + e.plus)}`);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showLegend: "0",
          lineThickness: "2.5",
          drawAnchors: "1",
          anchorRadius: "6",
          anchorBorderThickness: "2",
          errorBarColor: mix(colour, ctx.ink.text, 0.45),
          errorBarAlpha: "90",
          errorBarThickness: "2",
          errorBarWidth: "12",
          halfErrorBar: "0",
        }),
        categories: categories(cats),
        dataset: [
          {
            seriesname: y,
            color: colour,
            anchorBgColor: colour,
            anchorBorderColor: surface(ctx.mode),
            data: estimates.map((e, i) => ({
              value: str(e.value),
              ...margins(e),
              toolText: [`<b>${cats[i]}</b>`, `${y}: ${fmt(e.value)}`, range(e) ? `Range: ${range(e)}` : "No agreed range", ...(e.remark ? [e.remark] : [])].join("<br/>"),
            })),
          },
        ],
      },
    },
    table: table(
      `${set.copy.caption}: each estimate with its published range.`,
      [set.copy.category ?? "Survey", y, "Range"],
      cats.map((c, i) => [c, fmt(estimates[i].value), range(estimates[i]) ?? "–"]),
    ),
    ...cited(set),
  };
};

/** Three planets almost as large as each other: one letter goes above its error bar and two below theirs. */
const LETTER_PADDING: Record<string, string> = { "TRAPPIST-1 b": "10", "TRAPPIST-1 c": "-36", "TRAPPIST-1 g": "-36" };

/** Points measured in both directions: the error bars show the margin of each measure. Each group has its own colour. */
const errorScatter: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_MEASURED, meta.slug);
  const { units, groups } = set.data;
  const colours = [ctx.palette[2], ctx.palette[3]];
  const x = plain(set.copy.xAxis);
  const y = plain(set.copy.yAxis);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...xLimits(set.data.xRange),
          // Whiskers both ways in both directions: by default FusionCharts draws an even margin on one side only.
          useHorizontalErrorBar: "1",
          useVerticalErrorBar: "1",
          halfHorizontalErrorBar: "0",
          halfVerticalErrorBar: "0",
          errorBarAlpha: "100",
          errorBarThickness: "2",
          anchorRadius: "5",
          showValues: "1",
          valueFontColor: ctx.ink.label,
        }),
        dataset: groups.map((g, gi) => ({
          seriesname: g.name,
          anchorBgColor: colours[gi % colours.length],
          anchorBorderColor: colours[gi % colours.length],
          errorBarColor: colours[gi % colours.length],
          data: g.items.map((p) => ({
            x: str(p.x),
            y: str(p.y),
            ...margins({ plus: p.xPlus, minus: p.xMinus }, "horizontal"),
            verticalErrorValue: str(p.yError),
            displayValue: p.name.slice(-1),
            ...(LETTER_PADDING[p.name] ? { valuePadding: LETTER_PADDING[p.name] } : {}),
            toolText: `<b>${p.name}</b><br/>${x}: ${p.x}${units.x} (+${p.xPlus} / −${p.xMinus})<br/>${y}: ${p.y}${units.y} (± ${p.yError})`,
          })),
        })),
      },
    },
    table: table(
      `${set.copy.caption}, each measure with one standard uncertainty.`,
      ["Planet", "Group", set.copy.xAxis ?? x, set.copy.yAxis ?? y],
      groups.flatMap((g) => g.items.map((p) => [p.name, g.name, `${p.x} +${p.xPlus} / −${p.xMinus}`, `${p.y} ± ${p.yError}`])),
    ),
    ...cited(set),
  };
};

/** One series of named points; FusionCharts fits and draws the least-squares line itself. */
const regression: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_NAMED, meta.slug);
  const { units, points } = set.data;
  const fx = unitText({ suffix: units.x });
  const fy = unitText({ suffix: units.y });
  const x = plain(set.copy.xAxis);
  const y = plain(set.copy.yAxis);
  // Light from a galaxy moving towards us is shifted to blue, and from one moving away to red.
  const towards = ctx.palette[3];
  const away = ctx.palette[5];
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), ...xLimits(set.data.xRange), showLegend: "0" }),
        dataset: [
          {
            seriesname: "Galaxies",
            showRegressionLine: "1",
            regressionLineColor: ctx.palette[1],
            regressionLineThickness: "2",
            // Round points: a lone scatter series is drawn with triangles otherwise.
            anchorSides: "0",
            anchorRadius: "6",
            anchorBorderThickness: "2",
            anchorBgColor: away,
            anchorBorderColor: away,
            data: points.map((p) => ({
              x: str(p.x),
              y: str(p.y),
              ...(p.y < 0 ? { anchorBgColor: towards, anchorBorderColor: towards } : {}),
              toolText: `<b>${p.label}</b><br/>${x}: ${fx(p.x)}<br/>${y}: ${fy(p.y)}`,
            })),
          },
        ],
      },
    },
    table: table(`${set.copy.caption}.`, ["Galaxy", x, y], points.map((p) => [p.label, fx(p.x), fy(p.y)])),
    ...cited(set),
  };
};

/** Points whose value rises and then falls, coloured from cold to warm; FusionCharts fits the curve. */
const polynomial: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_CLOUDS, meta.slug);
  const { units, groups } = set.data;
  const { name, points } = groups[0];
  const fx = unitText({ suffix: units.x });
  const fy = unitText({ suffix: units.y });
  const x = plain(set.copy.xAxis);
  const y = plain(set.copy.yAxis);
  const hi = Math.max(...points.map((p) => p[0]));
  const colour = (t: number) => mix(ctx.palette[3], ctx.palette[2], t / hi);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...xLimits(set.data.xRange),
          decimals: "3",
          yAxisValueDecimals: "2",
          forceYAxisValueDecimals: "1",
          showLegend: "0",
        }),
        dataset: [
          {
            seriesname: name,
            showPolynomialRegressionLine: "1",
            polynomialDegree: "2",
            regressionLineColor: ctx.palette[1],
            regressionLineThickness: "2",
            anchorSides: "0",
            anchorRadius: "6",
            anchorBorderThickness: "2",
            data: points.map(([t, rho]) => ({
              x: str(t),
              y: str(rho),
              anchorBgColor: colour(t),
              anchorBorderColor: colour(t),
              toolText: `<b>${name}</b><br/>${x}: ${fx(t)}<br/>${y}: ${fy(rho)}`,
            })),
          },
        ],
      },
    },
    table: table(`${set.copy.caption}: the density of pure water at 1 atmosphere.`, [x, y], points.map(([t, rho]) => [fx(t), fy(rho)])),
    ...cited(set),
  };
};

/**
 * Runs as Tukey boxes: the quartiles of every run, whiskers to the furthest values within one and a half box heights,
 * the values beyond them as outliers, and the mean of all of them. FusionCharts takes the figures as they are, because
 * it does not pick outliers out itself.
 */
const boxOutliers: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_RUNS, meta.slug);
  const { categories: groups, runs } = set.data;
  const fmt = unitText(set.copy);
  const colours = [ctx.palette[3], ctx.palette[0], ctx.palette[7], ctx.palette[2], ctx.palette[1]];
  const boxes = runs.map((r) => {
    const s = spread(r);
    const reach = 1.5 * (s.q3 - s.q1);
    const inside = s.sorted.filter((v) => v >= s.q1 - reach && v <= s.q3 + reach);
    return { ...s, min: inside[0], max: inside[inside.length - 1], outliers: r.filter((v) => v < s.q1 - reach || v > s.q3 + reach) };
  });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showMean: "1",
          showAllOutliers: "1",
          // Different marks for the mean and the outliers, which would otherwise both be stars.
          meanIconShape: "polygon",
          meanIconSides: "4",
          meanIconRadius: "6",
          meanIconColor: ctx.ink.text,
          meanIconAlpha: "100",
          outlierIconShape: "circle",
          outlierIconRadius: "5",
          outlierIconColor: ctx.tone.loss,
          outlierIconAlpha: "100",
          showLegend: "1",
        }),
        categories: categories(groups),
        dataset: [
          {
            seriesname: plain(set.copy.yAxis),
            // Each box has its own colour, so one swatch would be wrong for most: the legend keeps the mean and the outliers.
            includeInLegend: "0",
            data: boxes.map((b, i) => ({
              min: str(b.min),
              q1: str(b.q1),
              median: str(b.median),
              q3: str(b.q3),
              max: str(b.max),
              mean: str(b.mean),
              ...(b.outliers.length ? { outliers: b.outliers.join(",") } : {}),
              ...boxColours(ctx, colours[i % colours.length]),
            })),
          },
        ],
      },
    },
    table: table(
      `${set.copy.caption}: each experiment's median, middle half, mean and outliers.`,
      [set.copy.xAxis ?? "Group", "Median", "Middle half", "Mean", "Outliers"],
      groups.map((g, i) => {
        const b = boxes[i];
        return [g, fmt(b.median), `${fmt(b.q1)} to ${fmt(b.q3)}`, fmt(round(b.mean)), b.outliers.length ? b.outliers.map((v) => fmt(v)).join(", ") : "None"];
      }),
    ),
    ...cited(set),
  };
};

/** Thousands of points in groups: drag across a crowded area to zoom in. */
const zoomScatter: Builder = (ctx) => {
  const { meta } = ctx;
  const set = need(XY_CLOUDS, meta.slug);
  const { units, groups } = set.data;
  const p = ctx.palette;
  // The main belt in blue; the other classes in the colour of the planet they cross or share an orbit with.
  const colors = [p[3], p[2], p[0], p[7], p[1]].slice(0, groups.length);
  const dot = { anchorSides: "0", anchorRadius: "3", anchorAlpha: "100", anchorBgAlpha: "75", anchorBorderThickness: "0" };
  const literal = (value: unknown) => JSON.stringify(value).replace(/,/g, ", ");
  const pairs = (list: readonly (readonly number[])[]) => {
    const lines: string[] = [];
    for (let i = 0; i < list.length; i += 8) lines.push(`      ${list.slice(i, i + 8).map(([px, py]) => `[${px}, ${py}]`).join(", ")},`);
    return `[\n${lines.join("\n")}\n    ]`;
  };
  const fx = unitText({ suffix: units.x });
  const fy = unitText({ suffix: units.y });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...xLimits(set.data.xRange),
          ...legendRoom(groups.length),
          plotToolText: `<b>$seriesName</b><br/>${plain(set.copy.xAxis)}: $xDataValue${units.x}<br/>${plain(set.copy.yAxis)}: $yDataValue${units.y}`,
        }),
        dataset: groups.map((g, i) => ({
          seriesname: g.name,
          color: colors[i],
          anchorBgColor: colors[i],
          ...dot,
          data: g.points.map(([px, py]) => ({ x: String(px), y: String(py) })),
        })),
      },
      code: {
        before: [
          "const groups = [",
          ...groups.map((g) => `  {\n    name: ${JSON.stringify(g.name)},\n    points: ${pairs(g.points)},\n  },`),
          "];",
          `const colors = ${literal(colors)};`,
          `const dot = ${JSON.stringify(dot)};`,
        ].join("\n"),
        fields: {
          dataset: [
            "groups.map((g, i) => ({",
            "    seriesname: g.name,",
            "    color: colors[i],",
            "    anchorBgColor: colors[i],",
            "    ...dot,",
            "    data: g.points.map(([x, y]) => ({ x: String(x), y: String(y) })),",
            "  }))",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}, ${groups.reduce((n, g) => n + g.points.length, 0).toLocaleString("en-US")} in all, by orbit class.`,
      ["Orbit class", "Asteroids", "Closest to farthest", "Average tilt"],
      groups.map((g) => {
        const xs = g.points.map((pt) => pt[0]);
        return [g.name, g.points.length.toLocaleString("en-US"), `${fx(Math.min(...xs))} to ${fx(Math.max(...xs))}`, fy(round(average(g.points.map((pt) => pt[1]))))];
      }),
    ),
    ...cited(set),
  };
};

/** Demos that reuse a scatter type with their own data. */
export const distributionVariants: Record<string, Builder> = {
  regression,
  polynomial,
  boxoutliers: boxOutliers,
};

export const distributionBuilders: Record<string, Builder> = {
  scatter,
  selectscatter: selectScatter,
  zoomscatter: zoomScatter,
  bubble,
  boxandwhisker2d: boxPlot,
  errorbar2d: errorBar,
  errorline: errorLine,
  errorscatter: errorScatter,
};
