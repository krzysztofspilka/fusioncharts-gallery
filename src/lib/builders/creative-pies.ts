import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { json, list } from "@/lib/builders/creative-shared";
import { categoricalTable, cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_CREATIVE } from "@/lib/real-data/custom-creative";
import { PIE_DONUT_CREATIVE } from "@/lib/real-data/pie-donut-creative";

/* Pie & Donut */

/**
 * A donut with one more slice, as large as all the others together and invisible: the real slices fill the top half.
 * The four seasons go round in order, each in its own colour: green spring, gold summer, orange autumn and blue winter.
 */
export const semiDonut: Builder = (ctx) => {
  const set = PIE_DONUT_CREATIVE["semi-circle-donut"];
  const { labels, values, centre } = set.data;
  const unit = set.copy.suffix;
  const p = ctx.palette;
  const colors = [p[0], p[7], p[2], p[3]].slice(0, labels.length);
  const total = values.reduce((sum, v) => sum + v, 0).toFixed(2);
  const share = values.map((v) => ((100 * v) / Number(total)).toFixed(1));
  const center = [
    { id: "total", type: "text", text: centre.value, x: "$canvasCenterX", y: "$canvasCenterY - 34", fontSize: "22", bold: "1", color: ctx.ink.text },
    { id: "caption", type: "text", text: centre.caption, x: "$canvasCenterX", y: "$canvasCenterY - 12", fontSize: "13", color: ctx.ink.subtext },
  ];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showLegend: "0",
          startingAngle: "0",
          showLabels: "1",
          showValues: "1",
          showPercentValues: "0",
          enableSlicing: "0",
          enableRotation: "0",
          showHoverEffect: "0",
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "2",
          plotBorderAlpha: "100",
          // A negative margin moves the centre down, so the visible half sits in the frame instead of above an empty half.
          chartBottomMargin: "-120",
          doughnutHoleBorderAlpha: "0",
          labelFontSize: "13",
        }),
        data: [
          ...labels.map((label, i) => ({
            label,
            value: String(values[i]),
            color: colors[i],
            // The center names the unit, which leaves the ring more room on a phone.
            displayValue: `${label}, ${values[i]}`,
            toolText: `<b>${label}</b><br/>${values[i]}${unit}, ${share[i]}% of the year`,
          })),
          { label: " ", value: total, alpha: "0", borderAlpha: "0", showLabel: "0", showValue: "0", toolText: `<b>${centre.caption}</b><br/>${total}${unit}` },
        ],
        annotations: { groups: [{ items: center }] },
      },
      code: {
        before: [
          `const seasons = ${list(labels)};`,
          `const days = ${list(values)};`,
          `const colors = ${list(colors)};`,
          "const total = days.reduce((sum, v) => sum + v, 0).toFixed(2);",
          "const share = days.map((v) => ((100 * v) / Number(total)).toFixed(1));",
          "const center = [",
          `  { id: "total", type: "text", text: ${json(centre.value)}, x: "$canvasCenterX", y: "$canvasCenterY - 34", fontSize: "22", bold: "1", color: ${json(ctx.ink.text)} },`,
          `  { id: "caption", type: "text", text: ${json(centre.caption)}, x: "$canvasCenterX", y: "$canvasCenterY - 12", fontSize: "13", color: ${json(ctx.ink.subtext)} },`,
          "];",
        ].join("\n"),
        fields: {
          data: [
            "[",
            "    ...seasons.map((label, i) => ({",
            "      label,",
            "      value: String(days[i]),",
            "      color: colors[i],",
            `      displayValue: \`\${label}, \${days[i]}\`,`,
            `      toolText: \`<b>\${label}</b><br/>\${days[i]}${unit}, \${share[i]}% of the year\`,`,
            "    })),",
            `    { label: " ", value: total, alpha: "0", borderAlpha: "0", showLabel: "0", showValue: "0", toolText: \`<b>${centre.caption}</b><br/>\${total}${unit}\` },`,
            "  ]",
          ].join("\n"),
          annotations: "{ groups: [{ items: center }] }",
        },
      },
    },
    table: table(
      `${set.copy.caption}: each season's length, ${total}${unit} in all.`,
      [set.copy.category ?? "Season", "Length", "Share of the year"],
      labels.map((s, i) => [s, unitText(set.copy)(values[i]), `${share[i]}%`]),
    ),
    ...cited(set),
  };
};

const ROSE_POINTS = 180;

/**
 * A radar with 180 points around the circle, 15 for each month. Each series is the month's value on its own 15 points and zero on
 * the rest, so it draws a wedge. The radar runs anticlockwise, so the months are counted from the other end to go clockwise.
 * The wedges run from blue in the darkest months to orange in the sunniest, through teal and gold.
 */
export const rose: Builder = (ctx) => {
  const set = CUSTOM_CREATIVE["nightingale-rose"];
  const months = [...set.data.categories];
  const { name, values: sun } = set.data.series[0];
  const unit = set.copy.suffix;
  const hi = Math.max(...sun);
  const stops = [ctx.palette[3], ctx.palette[4], ctx.palette[7], ctx.palette[2]];
  const colors = sun.map((v) => {
    const t = (3 * v) / hi;
    const k = Math.min(2, Math.floor(t));
    return mix(stops[k], stops[k + 1], t - k);
  });
  const turn = (i: number) => (ROSE_POINTS - i) % ROSE_POINTS;
  const monthAt = (i: number) => Math.floor(turn(i) / 15);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showLegend: "0",
          showValues: "0",
          drawAnchors: "1",
          anchorAlpha: "0",
          anchorRadius: "3",
          plotFillAlpha: "100",
          showPlotBorder: "0",
          radarSpikeAlpha: "0",
          radarBorderAlpha: "0",
          showYAxisValues: "0",
          yAxisMinValue: "0",
          yAxisMaxValue: String(Math.ceil(hi / 60) * 60),
          numDivLines: "3",
          drawCrossLine: "0",
        }),
        categories: [{ category: Array.from({ length: ROSE_POINTS }, (_, i) => ({ label: turn(i) % 15 === 7 ? months[monthAt(i)] : "" })) }],
        dataset: months.map((month, k) => ({
          seriesname: month,
          color: colors[k],
          data: Array.from({ length: ROSE_POINTS }, (_, i) => ({ value: monthAt(i) === k ? String(sun[k]) : "0", toolText: `<b>${month}</b><br/>${name}: ${sun[k]}${unit}` })),
        })),
      },
      code: {
        before: [
          `const months = ${list(months)};`,
          `const sun = ${list(sun)};`,
          `const colors = ${list(colors)};`,
          `const points = ${ROSE_POINTS};`,
          "const turn = (i = 0) => (points - i) % points;",
          "const monthAt = (i = 0) => Math.floor(turn(i) / 15);",
        ].join("\n"),
        fields: {
          categories: '[{ category: Array.from({ length: points }, (_, i) => ({ label: turn(i) % 15 === 7 ? months[monthAt(i)] : "" })) }]',
          dataset: [
            "months.map((month, k) => ({",
            "    seriesname: month,",
            "    color: colors[k],",
            `    data: Array.from({ length: points }, (_, i) => ({ value: monthAt(i) === k ? String(sun[k]) : "0", toolText: \`<b>\${month}</b><br/>${name}: \${sun[k]}${unit}\` })),`,
            "  }))",
          ].join("\n"),
        },
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/**
 * A 10 by 10 heat map in category mode: cells are filled in reading order, one for each percent. Dark energy is
 * purple, dark matter grey, as nobody has seen it, and the ordinary matter we can see is gold.
 */
export const waffle: Builder = (ctx) => {
  const set = PIE_DONUT_CREATIVE["waffle-chart"];
  const { labels: parts, values: shares } = set.data;
  const p = ctx.palette;
  const colors = [p[1], p[11], p[7]].slice(0, parts.length);
  const owner = shares.flatMap((s, k) => Array.from({ length: s }, () => k));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          mapByCategory: "1",
          showValues: "0",
          showPlotBorder: "1",
          plotBorderThickness: "3",
          plotBorderAlpha: "100",
          plotBorderColor: surface(ctx.mode),
          showXAxisLine: "0",
          showLegend: "1",
          // Lifts the legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
          plotToolText: "$toolText",
        }),
        rows: { row: Array.from({ length: 10 }, (_, r) => ({ id: `r${r}`, label: " " })) },
        columns: { column: Array.from({ length: 10 }, (_, c) => ({ id: `c${c}`, label: " " })) },
        dataset: [
          {
            data: owner.map((k, cell) => ({
              rowid: `r${Math.floor(cell / 10)}`,
              columnid: `c${cell % 10}`,
              categoryid: `${parts[k]} ${shares[k]}%`,
              toolText: `<b>${parts[k]}</b><br/>${shares[k]}% of the universe`,
            })),
          },
        ],
        colorRange: { color: parts.map((label, k) => ({ label: `${label} ${shares[k]}%`, code: colors[k] })) },
      },
      code: {
        before: [
          `const parts = ${list(parts)};`,
          `const shares = ${list(shares)};`,
          `const colors = ${list(colors)};`,
          "const owner = shares.flatMap((s, k) => Array.from({ length: s }, () => k));",
        ].join("\n"),
        fields: {
          rows: '{ row: Array.from({ length: 10 }, (_, r) => ({ id: `r${r}`, label: " " })) }',
          columns: '{ column: Array.from({ length: 10 }, (_, c) => ({ id: `c${c}`, label: " " })) }',
          dataset: [
            "[",
            "    {",
            "      data: owner.map((k, cell) => ({",
            "        rowid: `r${Math.floor(cell / 10)}`,",
            "        columnid: `c${cell % 10}`,",
            "        categoryid: `${parts[k]} ${shares[k]}%`,",
            "        toolText: `<b>${parts[k]}</b><br/>${shares[k]}% of the universe`,",
            "      })),",
            "    },",
            "  ]",
          ].join("\n"),
          colorRange: "{ color: parts.map((label, k) => ({ label: `${label} ${shares[k]}%`, code: colors[k] })) }",
        },
      },
    },
    table: table(`${set.copy.caption}, in percent of its total energy.`, [set.copy.category ?? "Part", "Share"], parts.map((s, k) => [s, `${shares[k]}%`])),
    ...cited(set),
  };
};
