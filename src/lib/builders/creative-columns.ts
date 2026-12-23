import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { json, list } from "@/lib/builders/creative-shared";
import { categoricalTable, cited, copyAttrs, needReal, unitText } from "@/lib/real-data";

/* Column & Bar */

/**
 * Thin stems and large dots on the same values: one column series and one line series without a line. The largest
 * value takes a second colour, stem and dot, so the peak stands out.
 */
export const lollipop: Builder = (ctx) => {
  const set = needReal(ctx.meta.slug, "categorical");
  const labels = [...set.data.categories];
  const nums = set.data.series[0].values.map((v) => v ?? 0);
  const peakColor = ctx.palette[2];
  const peak = nums.indexOf(Math.max(...nums));
  const stem = { seriesname: "Stem", color: ctx.palette[0] };
  const dot = {
    seriesname: set.data.series[0].name,
    renderAs: "line",
    lineThickness: "0",
    drawAnchors: "1",
    anchorRadius: "8",
    anchorAlpha: "100",
    anchorBgAlpha: "100",
    anchorBgColor: ctx.palette[0],
    anchorBorderColor: surface(ctx.mode),
    anchorBorderThickness: "2",
  };
  const stems = nums.map((value, i) => ({ value: String(value), ...(i === peak ? { color: peakColor } : {}) }));
  const dots = nums.map((value, i) => ({ value: String(value), ...(i === peak ? { anchorBgColor: peakColor } : {}) }));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          yAxisMinValue: "0",
          showLegend: "0",
          drawCrossLine: "0",
          maxColWidth: "3",
          plotToolText: "<b>$label</b><br/>$dataValue",
        }),
        categories: [{ category: labels.map((label) => ({ label })) }],
        dataset: [
          { ...stem, data: stems },
          { ...dot, data: dots },
        ],
      },
      code: {
        before: [
          `const labels = ${list(labels)};`,
          `const values = ${list(nums)};`,
          `const peakColor = ${json(peakColor)};`,
          "const peak = values.indexOf(Math.max(...values));",
          "const stems = values.map((value, i) => ({ value: String(value), ...(i === peak ? { color: peakColor } : {}) }));",
          "const dots = values.map((value, i) => ({ value: String(value), ...(i === peak ? { anchorBgColor: peakColor } : {}) }));",
        ].join("\n"),
        fields: {
          categories: "[{ category: labels.map((label) => ({ label })) }]",
          dataset: ["[", `    { ...${json(stem)}, data: stems },`, `    { ...${json(dot)}, data: dots },`, "  ]"].join("\n"),
        },
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * Two dots joined by a bar: an invisible stack lifts the bar to the lower value, and two line series draw the dots.
 * The first series holds the lower values and the second the higher ones; the bar's length is the difference.
 */
export const dumbbell: Builder = (ctx) => {
  const set = needReal(ctx.meta.slug, "categorical");
  const [low, high] = set.data.series;
  const labels = [...set.data.categories];
  const lows = low.values.map((v) => v ?? 0);
  const highs = high.values.map((v) => v ?? 0);
  const unit = set.copy.suffix ?? "";
  const lift = { seriesname: "Lift", includeInLegend: "0", alpha: "0", showValues: "0" };
  const bar = { seriesname: "Gap", includeInLegend: "0", color: mix(surface(ctx.mode), ctx.ink.subtext, 0.5) };
  const dot = (seriesname: string, color: string) => ({
    seriesname,
    renderAs: "line",
    color,
    lineThickness: "0",
    drawAnchors: "1",
    anchorRadius: "8",
    anchorAlpha: "100",
    anchorBgAlpha: "100",
    anchorBgColor: color,
    anchorBorderColor: surface(ctx.mode),
    anchorBorderThickness: "2",
  });
  const gap = (i: number) => Math.round((highs[i] - lows[i]) * 10) / 10;
  const summary = labels.map((s, i) => `<b>${s}</b><br/>${low.name}: ${lows[i]}${unit}<br/>${high.name}: ${highs[i]}${unit}<br/>Difference: ${gap(i)}${unit}`);
  const first = dot(low.name, ctx.palette[1]);
  const last = dot(high.name, ctx.palette[0]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showSum: "0",
          drawCrossLine: "0",
          maxColWidth: "4",
        }),
        categories: [{ category: labels.map((label) => ({ label })) }],
        dataset: [
          { ...lift, data: lows.map((v, i) => ({ value: String(v), toolText: summary[i] })) },
          { ...bar, data: highs.map((v, i) => ({ value: String(Math.round((v - lows[i]) * 10) / 10), toolText: summary[i] })) },
          { ...first, data: lows.map((v, i) => ({ value: String(v), toolText: `<b>${labels[i]}</b><br/>${low.name}: ${v}${unit}` })) },
          { ...last, data: highs.map((v, i) => ({ value: String(v), toolText: `<b>${labels[i]}</b><br/>${high.name}: ${v}${unit}` })) },
        ],
      },
      code: {
        before: [
          `const labels = ${list(labels)};`,
          `const lows = ${list(lows)};`,
          `const highs = ${list(highs)};`,
          `const lift = ${json(lift)};`,
          `const bar = ${json(bar)};`,
          `const first = ${json(first)};`,
          `const last = ${json(last)};`,
          `const summary = labels.map((s, i) => \`<b>\${s}</b><br/>${low.name}: \${lows[i]}${unit}<br/>${high.name}: \${highs[i]}${unit}<br/>Difference: \${Math.round((highs[i] - lows[i]) * 10) / 10}${unit}\`);`,
        ].join("\n"),
        fields: {
          categories: "[{ category: labels.map((label) => ({ label })) }]",
          dataset: [
            "[",
            "    { ...lift, data: lows.map((v, i) => ({ value: String(v), toolText: summary[i] })) },",
            "    { ...bar, data: highs.map((v, i) => ({ value: String(Math.round((v - lows[i]) * 10) / 10), toolText: summary[i] })) },",
            `    { ...first, data: lows.map((v, i) => ({ value: String(v), toolText: \`<b>\${labels[i]}</b><br/>${low.name}: \${v}${unit}\` })) },`,
            `    { ...last, data: highs.map((v, i) => ({ value: String(v), toolText: \`<b>\${labels[i]}</b><br/>${high.name}: \${v}${unit}\` })) },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.xAxis ?? "Category", low.name, high.name, "Difference"],
      labels.map((s, i) => [s, `${lows[i]}${unit}`, `${highs[i]}${unit}`, `${gap(i)}${unit}`]),
    ),
    ...cited(set),
  };
};

/**
 * A Marimekko with one series and no percent stacking: each column's height is its value, and its width is the share
 * it is given. Width times height is each column's share of the whole, which the data summary works out.
 */
export const varWidth: Builder = (ctx) => {
  const set = needReal(ctx.meta.slug, "categorical");
  const { widths: given } = set.data;
  if (!given) throw new Error(`"${ctx.meta.slug}" needs column widths`);
  const labels = [...set.data.categories];
  const widths = [...given];
  const heights = set.data.series[0].values.map((v) => v ?? 0);
  const fmt = unitText(set.copy);
  const colors = ctx.palette.slice(0, labels.length);
  const name = set.data.series[0].name;
  const areaName = "Share of area";
  // A value label wider than its column would spill onto the next one; the narrowest columns show theirs on hover.
  const narrow = 8;
  const product = heights.map((h, i) => h * widths[i]);
  const whole = product.reduce((sum, v) => sum + v, 0);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          usePercentDistribution: "0",
          showXAxisPercentValues: "0",
          showSum: "0",
          showValues: "1",
          showLegend: "0",
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "2",
          plotBorderAlpha: "100",
          drawCrossLine: "0",
          // Labels under narrow columns touch, so they take two rows.
          labelDisplay: "stagger",
          staggerLines: "2",
        }),
        categories: [{ category: labels.map((label, i) => ({ label, widthPercent: String(widths[i]) })) }],
        dataset: [
          {
            seriesname: name,
            data: heights.map((v, i) => ({
              value: String(v),
              color: colors[i],
              toolText: `<b>${labels[i]}</b><br/>${name}: ${fmt(v)}<br/>${areaName}: ${widths[i]}%`,
              ...(widths[i] < narrow ? { showValue: "0" } : {}),
            })),
          },
        ],
      },
      code: {
        before: [`const labels = ${list(labels)};`, `const widths = ${list(widths)};`, `const heights = ${list(heights)};`, `const colors = ${list(colors)};`].join("\n"),
        fields: {
          categories: "[{ category: labels.map((label, i) => ({ label, widthPercent: String(widths[i]) })) }]",
          dataset: [
            "[",
            "    {",
            `      seriesname: ${json(name)},`,
            "      data: heights.map((v, i) => ({",
            "        value: String(v),",
            "        color: colors[i],",
            `        toolText: \`<b>\${labels[i]}</b><br/>${name}: ${set.copy.prefix ?? ""}\${v.toLocaleString("en-US")}${set.copy.suffix ?? ""}<br/>${areaName}: \${widths[i]}%\`,`,
            `        ...(widths[i] < ${narrow} ? { showValue: "0" } : {}),`,
            "      })),",
            "    },",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? set.copy.xAxis ?? "Category", name, areaName, "Share of the whole"],
      labels.map((l, i) => [l, fmt(heights[i]), `${widths[i]}%`, `${((100 * product[i]) / whole).toFixed(1)}%`]),
    ),
    ...cited(set),
  };
};
