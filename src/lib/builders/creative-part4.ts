import { chart, mix, table, type Attrs, type Builder } from "@/lib/builders/shared";
import { json, list } from "@/lib/builders/creative-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { GAUGES_CREATIVE } from "@/lib/real-data/gauges-creative";
import { PROJECT_CREATIVE } from "@/lib/real-data/project-creative";
import { TIME_FINANCE_CREATIVE } from "@/lib/real-data/time-finance-creative";
import { XY_CREATIVE } from "@/lib/real-data/xy-creative";

/*
 * Part 4 demos built from real chart types: each works out its positions, hidden helper series or frames in code,
 * and prints the same steps in the Code tab.
 */

/* Stacked Waterfall: a stacked column chart whose first, see-through series lifts each step to where it starts. */

interface Block {
  name: string;
  color: string;
  /** The block's bottom and top on the value axis. */
  from: number;
  to: number;
  tip: string;
  legend: boolean;
}

interface Piece extends Block {
  /** Where the piece starts: it grows up from here, or down for a negative size. */
  base: number;
  size: number;
}

const sum = (values: readonly number[]) => values.reduce((total, v) => total + v, 0);
const round = (v: number) => Math.round(v * 100) / 100;
const money = (v: number, plus = false) => `${v < 0 ? "-" : plus ? "+" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;

/**
 * The same steps as the printed code. Every part moves the running total in turn, so money in climbs and money out
 * falls, and each step's parts make one floating column. A stacked column grows up from zero for positive values and
 * down from zero for negative ones, so a column that crosses zero is split there, and a see-through lift moves the rest
 * away from zero to where it starts.
 */
function waterfallStacks(steps: readonly { label: string; parts: readonly { name: string; value: number; color: string }[] }[], total: { label: string; detail: string; color: string }) {
  let level = 0;
  const columns = steps.map((step) => {
    const start = level;
    const blocks = step.parts.map((part): Block => {
      const from = level;
      level = round(level + part.value);
      const tip = `<b>${step.label}</b><br>${part.name}: ${money(part.value, true)} billion<br>Running total: ${money(level)} billion`;
      return { name: part.name, color: part.color, from: Math.min(from, level), to: Math.max(from, level), tip, legend: step.parts.length > 1 };
    });
    const change = money(level - start, true);
    return { label: `${step.label}{br}${change}`, summary: `<b>${step.label}</b><br>${change} billion<br>Running total: ${money(level)} billion`, blocks };
  });
  const tip = `<b>${total.label}</b><br>${total.detail}: ${money(level, true)} billion`;
  const end: Block = { name: total.label, color: total.color, from: Math.min(level, 0), to: Math.max(level, 0), tip, legend: false };
  columns.push({ label: `${total.label}{br}${money(level, true)}`, summary: tip, blocks: [end] });
  return columns.map((column) => {
    const pieces = column.blocks.flatMap((b): Piece[] => [
      ...(b.to > 0 ? [{ ...b, base: Math.max(b.from, 0), size: round(b.to - Math.max(b.from, 0)) }] : []),
      ...(b.from < 0 ? [{ ...b, base: Math.min(b.to, 0), size: round(b.from - Math.min(b.to, 0)), legend: b.legend && b.to <= 0 }] : []),
    ]);
    const up = pieces.filter((p) => p.size > 0).sort((a, b) => a.base - b.base);
    const down = pieces.filter((p) => p.size < 0).sort((a, b) => b.base - a.base);
    return { label: column.label, summary: column.summary, lift: up.length ? up[0].base : down[0].base, pieces: [...up, ...down] };
  });
}

const WATERFALL_CODE = [
  "const round = (v = 0) => Math.round(v * 100) / 100;",
  'const money = (v = 0, plus = false) => `${v < 0 ? "-" : plus ? "+" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;',
  "let level = 0;",
  "const columns = steps.map((step) => {",
  "  const start = level;",
  "  const blocks = step.parts.map((part) => {",
  "    const from = level;",
  "    level = round(level + part.value);",
  "    const tip = `<b>${step.label}</b><br>${part.name}: ${money(part.value, true)} billion<br>Running total: ${money(level)} billion`;",
  "    return { name: part.name, color: part.color, from: Math.min(from, level), to: Math.max(from, level), tip, legend: step.parts.length > 1 };",
  "  });",
  "  const change = money(level - start, true);",
  "  return { label: `${step.label}{br}${change}`, summary: `<b>${step.label}</b><br>${change} billion<br>Running total: ${money(level)} billion`, blocks };",
  "});",
  "const tip = `<b>${total.label}</b><br>${total.detail}: ${money(level, true)} billion`;",
  "const end = { name: total.label, color: total.color, from: Math.min(level, 0), to: Math.max(level, 0), tip, legend: false };",
  "columns.push({ label: `${total.label}{br}${money(level, true)}`, summary: tip, blocks: [end] });",
  "const stacks = columns.map((column) => {",
  "  const pieces = column.blocks.flatMap((b) => [",
  "    ...(b.to > 0 ? [{ ...b, base: Math.max(b.from, 0), size: round(b.to - Math.max(b.from, 0)) }] : []),",
  "    ...(b.from < 0 ? [{ ...b, base: Math.min(b.to, 0), size: round(b.from - Math.min(b.to, 0)), legend: b.legend && b.to <= 0 }] : []),",
  "  ]);",
  "  const up = pieces.filter((p) => p.size > 0).sort((a, b) => a.base - b.base);",
  "  const down = pieces.filter((p) => p.size < 0).sort((a, b) => b.base - a.base);",
  "  return { label: column.label, summary: column.summary, lift: up.length ? up[0].base : down[0].base, pieces: [...up, ...down] };",
  "});",
].join("\n");

const WATERFALL_DATASET = [
  "[",
  '    { seriesname: "Lift", includeinlegend: "0", alpha: "0", showhovereffect: "0", data: stacks.map((s) => ({ value: s.lift ? String(s.lift) : "", alpha: "0", tooltext: s.summary })) },',
  "    ...stacks.flatMap((s, i) =>",
  "      s.pieces.map((p) => ({",
  "        seriesname: p.name,",
  "        color: p.color,",
  '        includeinlegend: p.legend ? "1" : "0",',
  '        data: stacks.map((_, j) => (j === i ? { value: String(p.size), tooltext: p.tip } : {})),',
  "      })),",
  "    ),",
  "  ]",
].join("\n");

/** A year of US federal revenue and spending: each step is money in or out, and its stack shows what makes it up. */
export const stackedWaterfall: Builder = (ctx) => {
  const set = TIME_FINANCE_CREATIVE["stacked-waterfall"];
  const { total } = set.data;
  // Money in takes the cool colours and money out the warm ones; the total is neutral grey.
  const gains = [ctx.palette[0], ctx.palette[4], ctx.palette[3], ctx.palette[1]];
  const losses = [ctx.palette[2], ctx.palette[5], ctx.palette[6], ctx.palette[7], ctx.tone.loss, mix(ctx.tone.loss, "#ffffff", 0.45)];
  let gain = 0;
  let loss = 0;
  const steps = set.data.steps.map((step) => ({
    label: step.label,
    parts: step.parts.map((part) => ({ ...part, color: part.value < 0 ? losses[loss++ % losses.length] : gains[gain++ % gains.length] })),
  }));
  const end = { ...total, color: ctx.palette[11] };
  const stacks = waterfallStacks(steps, end);
  // A round axis from the lowest column to the highest, with a little room, in steps of a power of ten.
  const top = Math.max(0, ...stacks.map((s) => Math.max(s.lift, 0) + sum(s.pieces.map((p) => Math.max(p.size, 0)))));
  const bottom = Math.min(0, ...stacks.map((s) => Math.min(s.lift, 0) + sum(s.pieces.map((p) => Math.min(p.size, 0)))));
  const step = 10 ** Math.floor(Math.log10(top - bottom));
  const max = Math.ceil((top * 1.04) / step) * step;
  const min = Math.floor((bottom * 1.04) / step) * step;
  let running = 0;
  const rows = steps.flatMap((s) =>
    s.parts.map((part) => {
      running = round(running + part.value);
      return [s.label, part.name, money(part.value, true), money(running)];
    }),
  );
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          yAxisMinValue: String(min),
          yAxisMaxValue: String(max),
          adjustDiv: "0",
          numDivLines: String((max - min) / step - 1),
          showSum: "0",
          showValues: "0",
          plotSpacePercent: "30",
          labelDisplay: "wrap",
          drawCrossLine: "0",
          showLegend: "1",
          // Hiding a part would move every block above it, so the legend only names the parts.
          interactiveLegend: "0",
          // Ten parts fit two to a row on a phone at this size.
          legendItemFontSize: "13",
          legendIconScale: "0.8",
          showZeroPlane: "1",
          zeroPlaneColor: ctx.ink.subtext,
          zeroPlaneThickness: "2",
          zeroPlaneAlpha: "90",
        }),
        categories: [{ category: stacks.map((s) => ({ label: s.label })) }],
        dataset: [
          {
            seriesname: "Lift",
            includeinlegend: "0",
            alpha: "0",
            showhovereffect: "0",
            data: stacks.map((s) => ({ value: s.lift ? String(s.lift) : "", alpha: "0", tooltext: s.summary })),
          },
          ...stacks.flatMap((s, i) =>
            s.pieces.map(
              (p): Attrs => ({
                seriesname: p.name,
                color: p.color,
                includeinlegend: p.legend ? "1" : "0",
                data: stacks.map((_, j) => (j === i ? { value: String(p.size), tooltext: p.tip } : {})),
              }),
            ),
          ),
        ],
      },
      code: {
        before: [
          "const steps = [",
          ...steps.flatMap((s) => [
            "  {",
            `    label: ${json(s.label)},`,
            "    parts: [",
            ...s.parts.map((p) => `      { name: ${json(p.name)}, value: ${p.value}, color: ${json(p.color)} },`),
            "    ],",
            "  },",
          ]),
          "];",
          `const total = { label: ${json(end.label)}, detail: ${json(end.detail)}, color: ${json(end.color)} };`,
          "",
          WATERFALL_CODE,
        ].join("\n"),
        fields: { categories: "[{ category: stacks.map((s) => ({ label: s.label })) }]", dataset: WATERFALL_DATASET },
      },
    },
    table: table(
      `Each part of every step in billions of dollars, with the running total after it. The last row is the ${end.label.toLowerCase()}.`,
      ["Step", "Part", "Change", "Running total"],
      [...rows, [end.label, end.detail, "\u2014", money(running)]],
    ),
    ...cited(set),
  };
};

/* Network Waterfall: a stacked bar chart whose first, see-through series pushes each request to its start time. */

const NETWORK_DATASET = [
  "[",
  '    { seriesname: "Start", includeinlegend: "0", alpha: "0", showhovereffect: "0", data: requests.map((r) => ({ value: String(r.start), alpha: "0", tooltext: " " })) },',
  "    ...phases.map((phase, k) => ({",
  "      seriesname: phase,",
  "      color: colors[k],",
  "      data: requests.map((r) => {",
  "        const from = Math.round((r.start + r.phases.slice(0, k).reduce((total, v) => total + v, 0)) * 10) / 10;",
  "        return { value: String(r.phases[k]), tooltext: `<b>${r.file}</b><br>${phase}: ${r.phases[k]} ms<br>From ${from} to ${Math.round((from + r.phases[k]) * 10) / 10} ms` };",
  "      }),",
  "    })),",
  "  ]",
].join("\n");

/** One real visit to Tim Berners-Lee's 1989 proposal: the page, then its four diagrams side by side. */
export const networkWaterfall: Builder = (ctx) => {
  const set = PROJECT_CREATIVE["network-waterfall"];
  const { requests, phases } = set.data;
  const colors = [mix(ctx.tone.neutral, ctx.mode === "dark" ? "#14161d" : "#ffffff", 0.35), mix(ctx.palette[7], "#FFD166", 0.45), ctx.palette[3]];
  const tenth = (v: number) => Math.round(v * 10) / 10;
  const ends = requests.map((r) => tenth(r.start + sum(r.phases)));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showSum: "0",
          showValues: "0",
          plotSpacePercent: "40",
          drawCrossLine: "0",
          showLegend: "1",
        }),
        categories: [{ category: requests.map((r) => ({ label: r.file })) }],
        dataset: [
          { seriesname: "Start", includeinlegend: "0", alpha: "0", showhovereffect: "0", data: requests.map((r) => ({ value: String(r.start), alpha: "0", tooltext: " " })) },
          ...phases.map((phase, k) => ({
            seriesname: phase,
            color: colors[k],
            data: requests.map((r) => {
              const from = tenth(r.start + sum(r.phases.slice(0, k)));
              return { value: String(r.phases[k]), tooltext: `<b>${r.file}</b><br>${phase}: ${r.phases[k]} ms<br>From ${from} to ${tenth(from + r.phases[k])} ms` };
            }),
          })),
        ],
      },
      code: {
        before: [
          "const requests = [",
          ...requests.map((r) => `  { file: ${JSON.stringify(r.file)}, start: ${r.start}, phases: ${list(r.phases)} },`),
          "];",
          `const phases = ${list(phases)};`,
          `const colors = ${list(colors)};`,
        ].join("\n"),
        fields: { categories: "[{ category: requests.map((r) => ({ label: r.file })) }]", dataset: NETWORK_DATASET },
      },
    },
    table: table(
      `Each request of one visit to ${set.data.page}, in milliseconds from the start of the page. The last one ended at ${Math.max(...ends)} ms.`,
      ["Request", "Starts", ...phases, "Ends"],
      requests.map((r, i) => [r.file, `${r.start} ms`, ...r.phases.map((v) => `${v} ms`), `${ends[i]} ms`]),
    ),
    ...cited(set),
  };
};

/* Strip Plot: a scatter chart, one row per group, each dot nudged up or down a little so dots do not hide each other. */

/** How far each dot moves up or down, in turn along its row, so equal values sit side by side instead of on top of each other. */
const STRIP_NUDGES = [-0.16, 0, 0.16];

export const stripPlot: Builder = (ctx) => {
  const set = XY_CREATIVE["strip-plot"];
  const { rows, span } = set.data;
  const unit = set.copy.suffix;
  const p = ctx.palette;
  const colors = [p[1], p[0], p[2], p[3], p[5]].slice(0, rows.length);
  const dataset = rows.map((row, i) => ({
    seriesname: row.name,
    color: colors[i],
    anchorbgcolor: colors[i],
    anchorbordercolor: colors[i],
    anchorbgalpha: "60",
    anchorradius: "5",
    data: row.values.map((v, k) => ({
      x: String(v),
      y: (rows.length - i + STRIP_NUDGES[k % 3]).toFixed(2),
      tooltext: `<b>${row.name} final</b><br>${v}${unit}`,
    })),
  }));
  const ticks = Array.from({ length: Math.round((span.max - span.min) * 2) + 1 }, (_, k) => span.min + k / 2);
  // Each row's name is a trend line without a line, so it stays beside its row at any chart height; a pale line marks the row.
  const rowLines = rows.flatMap((row, i) => [
    { startvalue: String(rows.length - i), displayvalue: " ", color: ctx.mode === "dark" ? "#2A2F3E" : "#E3E7F0", thickness: "1" },
    { startvalue: String(rows.length - i), displayvalue: row.name, color: ctx.ink.label, thickness: "0" },
  ]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          chartLeftMargin: "14",
          xAxisMinValue: String(span.min),
          xAxisMaxValue: String(span.max),
          yAxisMinValue: "0.4",
          yAxisMaxValue: String(rows.length + 0.6),
          showYAxisValues: "0",
          adjustDiv: "0",
          numDivLines: "0",
          showLegend: "0",
          drawCrossLine: "0",
          trendValueFontSize: "13",
        }),
        categories: [{ verticallinealpha: "20", category: ticks.map((x) => ({ label: `${x}${unit}`, x: String(x), showverticalline: "1" })) }],
        dataset,
        trendlines: [{ line: rowLines }],
      },
      code: {
        before: [
          "const rows = [",
          ...rows.map((row) => `  { name: ${JSON.stringify(row.name)}, values: ${list(row.values)} },`),
          "];",
          `const colors = ${list(colors)};`,
          `const nudges = ${list(STRIP_NUDGES)};`,
        ].join("\n"),
        fields: {
          dataset: [
            "rows.map((row, i) => ({",
            "    seriesname: row.name,",
            "    color: colors[i],",
            "    anchorbgcolor: colors[i],",
            "    anchorbordercolor: colors[i],",
            '    anchorbgalpha: "60",',
            '    anchorradius: "5",',
            "    data: row.values.map((v, k) => ({",
            "      x: String(v),",
            "      y: (rows.length - i + nudges[k % 3]).toFixed(2),",
            `      tooltext: \`<b>\${row.name} final</b><br>\${v}${unit}\`,`,
            "    })),",
            "  }))",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: every finishing time, fastest first.`,
      [set.copy.category ?? "Final", "Fastest", "Slowest", "Every time"],
      rows.map((row) => [row.name, `${row.values[0]}${unit}`, `${row.values[row.values.length - 1]}${unit}`, row.values.join(", ")]),
    ),
    ...cited(set),
  };
};

/* Forest Plot: an error scatter chart with horizontal error lines, one row per measurement and the combined value last. */

const FOREST_DATASET = [
  "rows.map((r, i) => ({",
  "    seriesname: r.name,",
  "    color: colors[i],",
  "    anchorbgcolor: colors[i],",
  "    anchorbordercolor: colors[i],",
  '    anchorsides: r.combined ? "4" : "20",',
  '    anchorradius: r.combined ? "9" : "6",',
  "    horizontalerrorbarcolor: colors[i],",
  "    data: [",
  "      {",
  "        x: String(r.value),",
  "        y: String(rows.length - i),",
  "        horizontalerrorvalue: String(r.uncertainty),",
  "        tooltext: `<b>${r.name}</b><br>${r.value} ± ${r.uncertainty}`,",
  "      },",
  "    ],",
  "  }))",
].join("\n");

/** Each measurement in its own colour, so its row, its marker and its error line read as one; the combined value is a diamond. */
export const forestPlot: Builder = (ctx) => {
  const set = XY_CREATIVE["forest-plot"];
  const { studies, combined, span } = set.data;
  const rows = [...studies.map((s) => ({ ...s, combined: false })), { ...combined, combined: true }];
  const p = ctx.palette;
  const colors = [p[3], p[0], p[2], p[1], p[4], p[5]].slice(0, rows.length);
  const ticks = Array.from({ length: Math.round((span.max - span.min) * 1000) + 1 }, (_, k) => Number((span.min + k / 1000).toFixed(3)));
  const line = { startvalue: String(combined.value), displayvalue: combined.name, color: ctx.ink.subtext, thickness: "1.5", dashed: "1" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          chartLeftMargin: "14",
          xAxisMinValue: String(span.min),
          xAxisMaxValue: String(span.max),
          yAxisMinValue: "0.3",
          yAxisMaxValue: String(rows.length + 0.7),
          showYAxisValues: "0",
          adjustDiv: "0",
          numDivLines: "0",
          useHorizontalErrorBar: "1",
          useVerticalErrorBar: "0",
          halfHorizontalErrorBar: "0",
          horizontalErrorBarThickness: "2",
          horizontalErrorBarAlpha: "100",
          showLegend: "0",
          drawCrossLine: "0",
          trendValueFontSize: "12",
        }),
        categories: [{ category: ticks.map((x) => ({ label: x.toFixed(3), x: String(x) })) }],
        dataset: rows.map((r, i) => ({
          seriesname: r.name,
          color: colors[i],
          anchorbgcolor: colors[i],
          anchorbordercolor: colors[i],
          anchorsides: r.combined ? "4" : "20",
          anchorradius: r.combined ? "9" : "6",
          horizontalerrorbarcolor: colors[i],
          data: [
            {
              x: String(r.value),
              y: String(rows.length - i),
              horizontalerrorvalue: String(r.uncertainty),
              tooltext: `<b>${r.name}</b><br>${r.value} ± ${r.uncertainty}`,
            },
          ],
        })),
        // Each row's name is a trend line without a line, so it stays beside its row at any chart height.
        trendlines: [{ line: rows.map((r, i) => ({ startvalue: String(rows.length - i), displayvalue: r.name, color: ctx.ink.label, thickness: "0" })) }],
        vtrendlines: [{ line: [line] }],
      },
      code: {
        before: [
          "const rows = [",
          ...rows.map((r) => `  { name: ${JSON.stringify(r.name)}, value: ${r.value}, uncertainty: ${r.uncertainty}, combined: ${r.combined} },`),
          "];",
          `const colors = ${list(colors)};`,
          `const label = "${ctx.ink.label}";`,
          `const ticks = ${list(ticks)};`,
          `const line = ${JSON.stringify(line)};`,
        ].join("\n"),
        fields: {
          dataset: FOREST_DATASET,
          trendlines: '[{ line: rows.map((r, i) => ({ startvalue: String(rows.length - i), displayvalue: r.name, color: label, thickness: "0" })) }]',
          vtrendlines: "[{ line: [line] }]",
          categories: "[{ category: ticks.map((x) => ({ label: x.toFixed(3), x: String(x) })) }]",
        },
      },
    },
    table: table(
      `${set.copy.caption}: each measurement with one standard uncertainty.`,
      [set.copy.category ?? "Measurement", set.copy.xAxis ?? "Value", "Uncertainty"],
      rows.map((r) => [r.name, String(r.value), `± ${r.uncertainty}`]),
    ),
    ...cited(set),
  };
};

/*
 * Compass: an angular gauge that runs a full circle, with two needles. The ticks and letters are annotations placed
 * from the gauge's centre ($gaugeCenterX and $gaugeCenterY), so they stay on the dial wherever the chart puts it.
 */

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

const COMPASS_CODE = [
  "const opposite = (heading + 180) % 360;",
  "const pointOf = (degrees = 0) => points[Math.round(degrees / 45) % 8];",
  'const from = (macro = "", offset = 0) => `${macro}${offset < 0 ? "-" : "+"}${Math.abs(offset).toFixed(1)}`;',
  "const marks = Array.from({ length: 24 }, (_, i) => {",
  "  const a = (i * 15 * Math.PI) / 180;",
  "  const major = i % 6 === 0;",
  "  const named = i % 3 === 0;",
  "  const inner = named ? 122 : 127;",
  "  const tick = {",
  '    id: `tick${i}`, type: "line", x: from("$gaugeCenterX", 132 * Math.sin(a)), y: from("$gaugeCenterY", -132 * Math.cos(a)),',
  '    tox: from("$gaugeCenterX", inner * Math.sin(a)), toy: from("$gaugeCenterY", -inner * Math.cos(a)), color: label, thickness: major ? "3" : "1",',
  "  };",
  "  const letter = {",
  '    id: `point${i}`, type: "text", text: points[i / 3], x: from("$gaugeCenterX", 104 * Math.sin(a)), y: from("$gaugeCenterY", -104 * Math.cos(a)),',
  '    fontsize: major ? "19" : "12", bold: major ? "1" : "0", color: i === 0 ? north : label, align: "center", valign: "middle",',
  "  };",
  "  return named ? [tick, letter] : [tick];",
  "}).flat();",
  "const reading = {",
  '  id: "reading", type: "text", text: `${heading}° ${pointOf(heading)}`, x: "$gaugeCenterX", y: "$gaugeCenterY+50",',
  '  fontsize: "15", bold: "1", color: ink, align: "center", valign: "middle",',
  "};",
  "const named = {",
  '  id: "named", type: "text", text: names.heading, x: "$gaugeCenterX", y: "$gaugeCenterY+70",',
  '  fontsize: "12", color: label, align: "center", valign: "middle",',
  "};",
].join("\n");

export const compass: Builder = (ctx) => {
  const set = GAUGES_CREATIVE.compass;
  const { heading, labels: names } = set.data;
  const dark = ctx.mode === "dark";
  const label = ctx.ink.label;
  const north = ctx.tone.loss;
  const ink = ctx.ink.text;
  const ring = mix(ctx.palette[1], dark ? "#14161d" : "#ffffff", dark ? 0.6 : 0.78);
  const needle = ctx.tone.loss;
  const tail = mix(ctx.tone.neutral, dark ? "#14161d" : "#ffffff", 0.2);
  const opposite = (heading + 180) % 360;
  const pointOf = (degrees = 0) => POINTS[Math.round(degrees / 45) % 8];
  const from = (macro = "", offset = 0) => `${macro}${offset < 0 ? "-" : "+"}${Math.abs(offset).toFixed(1)}`;
  const marks = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 * Math.PI) / 180;
    const major = i % 6 === 0;
    const named = i % 3 === 0;
    const inner = named ? 122 : 127;
    const tick = {
      id: `tick${i}`,
      type: "line",
      x: from("$gaugeCenterX", 132 * Math.sin(a)),
      y: from("$gaugeCenterY", -132 * Math.cos(a)),
      tox: from("$gaugeCenterX", inner * Math.sin(a)),
      toy: from("$gaugeCenterY", -inner * Math.cos(a)),
      color: label,
      thickness: major ? "3" : "1",
    };
    const letter = {
      id: `point${i}`,
      type: "text",
      text: POINTS[i / 3],
      x: from("$gaugeCenterX", 104 * Math.sin(a)),
      y: from("$gaugeCenterY", -104 * Math.cos(a)),
      fontsize: major ? "19" : "12",
      bold: major ? "1" : "0",
      color: i === 0 ? north : label,
      align: "center",
      valign: "middle",
    };
    return named ? [tick, letter] : [tick];
  }).flat();
  const reading = { id: "reading", type: "text", text: `${heading}° ${pointOf(heading)}`, x: "$gaugeCenterX", y: "$gaugeCenterY+50", fontsize: "15", bold: "1", color: ink, align: "center", valign: "middle" };
  const named = { id: "named", type: "text", text: names.heading, x: "$gaugeCenterX", y: "$gaugeCenterY+70", fontsize: "12", color: label, align: "center", valign: "middle" };
  const dial = (value: number, color: string, tooltext: string) => ({ value: String(value), radius: "117", basewidth: "18", topwidth: "1", rearextension: "0", bgcolor: color, bordercolor: color, showvalue: "0", tooltext });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: "0",
          upperLimit: "360",
          gaugeStartAngle: "90",
          gaugeEndAngle: "-270",
          gaugeOuterRadius: "150",
          gaugeInnerRadius: "134",
          gaugeFillMix: "{light-0}",
          showGaugeBorder: "0",
          showValue: "0",
          showTickValues: "0",
          showTickMarks: "0",
          majorTMNumber: "0",
          minorTMNumber: "0",
          adjustTM: "0",
          pivotRadius: "10",
          pivotFillColor: ink,
          pivotFillMix: "",
          showToolTip: "1",
        }),
        colorrange: { color: [{ minvalue: "0", maxvalue: "360", code: ring }] },
        dials: { dial: [dial(heading, needle, `${names.heading}: ${heading}°, ${pointOf(heading)}`), dial(opposite, tail, `${names.opposite}: ${opposite}°, ${pointOf(opposite)}`)] },
        annotations: { autoScale: "0", groups: [{ id: "compass", items: [...marks, reading, named] }] },
      },
      code: {
        before: [
          `const heading = ${heading};`,
          `const names = ${json(names)};`,
          `const points = ${list(POINTS)};`,
          `const label = "${label}";`,
          `const north = "${north}";`,
          `const ink = "${ink}";`,
          `const needle = "${needle}";`,
          `const tail = "${tail}";`,
          "",
          COMPASS_CODE,
        ].join("\n"),
        fields: {
          dials: [
            "{",
            "    dial: [",
            '      { value: String(heading), radius: "117", basewidth: "18", topwidth: "1", rearextension: "0", bgcolor: needle, bordercolor: needle, showvalue: "0", tooltext: `${names.heading}: ${heading}°, ${pointOf(heading)}` },',
            '      { value: String(opposite), radius: "117", basewidth: "18", topwidth: "1", rearextension: "0", bgcolor: tail, bordercolor: tail, showvalue: "0", tooltext: `${names.opposite}: ${opposite}°, ${pointOf(opposite)}` },',
            "    ],",
            "  }",
          ].join("\n"),
          annotations: '{ autoScale: "0", groups: [{ id: "compass", items: [...marks, reading, named] }] }',
        },
      },
    },
    table: table(`${set.copy.caption}, in degrees clockwise from north.`, ["Needle", "Direction", "Compass point"], [
      [names.heading, `${heading}°`, pointOf(heading)],
      [names.opposite, `${opposite}°`, pointOf(opposite)],
    ]),
    ...cited(set),
  };
};
