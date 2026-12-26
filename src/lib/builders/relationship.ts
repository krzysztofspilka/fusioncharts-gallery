import { numberList } from "@/lib/builders/cartesian";
import { dragHelp } from "@/lib/builders/drag-help";
import { chart, mix, str, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText, type Real } from "@/lib/real-data";
import { INTERACTIVE_SHAPES } from "@/lib/real-data/interactive";
import { PIE_DONUT, PIE_RINGS } from "@/lib/real-data/pie-donut";
import { RELATIONSHIP_SHAPES, type Flows, type Hierarchy } from "@/lib/real-data/relationship";

const hex = (c: string) => c.replace("#", "");

/** A demo's dataset from one of the Pie & Donut tables. Every demo of these builders has one. */
function pieData<T>(sets: Readonly<Record<string, T>>, slug: string): T {
  const set = sets[slug];
  if (!set) throw new Error(`No real data for "${slug}"`);
  return set;
}

/**
 * Slices of a whole, or the stages of a funnel or pyramid, each in a colour that carries meaning. Values that are
 * already shares print as they are; other values print with their share of the whole in the tooltip and the table.
 */
const pie: Builder = (ctx) => {
  const { meta } = ctx;
  const set = pieData(PIE_DONUT, meta.slug);
  const { slices, hues, centre, measure } = set.data;
  const t = meta.type;
  const donut = t === "doughnut2d" || t === "doughnut3d";
  const funnelLike = t === "funnel" || t === "pyramid";
  const fmt = unitText(set.copy);
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  // Shares are worth printing only when the values are not shares already, and stages of a funnel are not parts of a whole.
  const withShare = set.copy.suffix !== "%" && !funnelLike;
  const share = (v: number) => `${((v / total) * 100).toFixed(1)}%`;
  return {
    config: {
      type: t,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showPercentValues: "0",
          showLabels: "1",
          showValues: "1",
          enableSmartLabels: "1",
          manageLabelOverflow: "1",
          enableSlicing: "1",
          plotFillAlpha: "95",
          // The legend works out each slice's share of those drawn; values that are shares already print as they are.
          ...(withShare ? {} : { showValueAsPercentInLegend: "0" }),
          // A funnel or pyramid names every stage beside it, so a legend would only repeat the names.
          // Elsewhere the legend sits clear of the corner where FusionCharts prints its trial notice.
          ...(funnelLike ? { showLegend: "0" } : { chartBottomMargin: "26" }),
          ...(donut ? { doughnutRadius: t === "doughnut3d" ? "62%" : "52%" } : {}),
          // The hole of a 3D donut is a flat oval with room for the figure only; the title says what it counts.
          ...(donut && centre
            ? {
                defaultCenterLabel: t === "doughnut3d" ? centre.value : `${centre.value}{br}${centre.caption}`,
                centerLabelBold: "1",
                centerLabelFontSize: t === "doughnut3d" ? "16" : "13",
                centerLabelColor: ctx.ink.text,
              }
            : {}),
          ...(funnelLike ? { isHollow: "0", labelDistance: "8", is2D: "1", streamlinedData: "1" } : {}),
          ...(t === "pie3d" || t === "doughnut3d" ? { use3DLighting: "0" } : {}),
          // A deep pie seen from above at an angle: the 3D pie and donut otherwise draw nearly flat.
          ...(t === "pie3d" || t === "doughnut3d" ? { pieSliceDepth: "30", pieYScale: "48" } : {}),
        }),
        data: slices.map((s, i) => ({
          label: s.label,
          value: str(s.value),
          color: ctx.palette[hues[i] % ctx.palette.length],
          toolText: `<b>${s.label}</b><br/>${fmt(s.value)}${withShare ? `, ${share(s.value)}` : ""}`,
        })),
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Slice", measure, ...(withShare ? ["Share"] : [])],
      slices.map((s) => [s.label, fmt(s.value), ...(withShare ? [share(s.value)] : [])]),
    ),
    ...cited(set),
  };
};

/** The leaves of a two-level hierarchy, each with its group and value, for the data summary. */
const hierarchyTable = (set: Real<Hierarchy>) => {
  const fmt = unitText(set.copy);
  return table(
    `${set.copy.caption}.`,
    [set.copy.category ?? "Group", set.data.leaf, set.data.measure],
    set.data.groups.flatMap((g) => g.leaves.map((leaf) => [g.label, leaf.label, fmt(leaf.value)])),
  );
};

/**
 * A whole in the centre, its parts in the inner ring and their own parts in the outer ring, each part in its own colour.
 * Neighbouring slices of the outer ring take turns at two strengths of that colour, so the thin ones stay apart.
 */
const multiLevelPie: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = pieData(PIE_RINGS, meta.slug);
  const { label, measure, parts } = set.data;
  const fmt = unitText(set.copy);
  const tenth = (n: number) => Math.round(n * 10) / 10;
  const sizes = parts.map((p) => tenth(p.slices.reduce((a, s) => a + s.value, 0)));
  const total = tenth(sizes.reduce((a, v) => a + v, 0));
  const share = (v: number) => `${((v / total) * 100).toFixed(1)}%`;
  const tip = (part: { label: string; name?: string }, v: number) => `<b>${part.name ?? part.label}</b><br/>${fmt(v)}, ${share(v)} of the whole`;
  const colours = [ctx.palette[3], ctx.palette[5], ctx.palette[0], ctx.palette[7]];
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          pieFillAlpha: "90",
          pieBorderThickness: "2",
          pieBorderColor: surface(mode),
          hoverFillColor: ctx.palette[7],
          showPercentValues: "0",
          showLegend: "0",
        }),
        category: [
          {
            label: `${label}{br}${fmt(total)}`,
            color: mode === "dark" ? "#2a2f3c" : "#e2e6ee",
            value: str(total),
            toolText: `<b>${label}</b><br/>${fmt(total)}`,
            category: parts.map((p, pi) => {
              const colour = colours[pi % colours.length];
              return {
                label: p.label,
                color: colour,
                value: str(sizes[pi]),
                toolText: tip(p, sizes[pi]),
                category: p.slices.map((s, si) => ({ label: s.label, color: colour, alpha: si % 2 ? "55" : "80", value: str(s.value), toolText: tip(s, s.value) })),
              };
            }),
          },
        ],
      },
    },
    table: table(
      `${set.copy.caption}, ${fmt(total)} in all.`,
      [set.copy.category ?? "Group", "Part", measure, "Share"],
      parts.flatMap((p) => p.slices.map((s) => [p.name ?? p.label, s.name ?? s.label, fmt(s.value), share(s.value)])),
    ),
    ...cited(set),
  };
};

/** A whole in the centre and its groups and leaves in two rings round it, each group in its own colour. */
const sunburst: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = RELATIONSHIP_SHAPES.sunburst;
  const rows: Record<string, string>[] = [{ id: "root", parent: "", name: set.data.label }];
  // A ring holds one short word, so a longer name shows whole in the tooltip.
  const named = ({ label, short }: { label: string; short?: string }): Record<string, string> =>
    short ? { name: short, toolText: `<b>${label}</b><br/>$value` } : { name: label };
  set.data.groups.forEach((g, gi) => {
    const id = `p${gi}`;
    const color = ctx.palette[g.hue];
    rows.push({ id, parent: "root", ...named(g), color });
    // Leaves in their group's colour, taking turns at two strengths so neighbours stay apart.
    g.leaves.forEach((leaf, li) =>
      rows.push({ id: `${id}-${li}`, parent: id, ...named(leaf), value: str(leaf.value), color: mix(surface(mode), color, li % 2 ? 0.62 : 0.85) }),
    );
  });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          plotBorderColor: surface(mode),
          plotBorderThickness: "1.5",
          showPlotBorder: "1",
          showLegend: "0",
          valueFontColor: "#ffffff",
          valueFontSize: "11",
          captionPadding: "6",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: rows,
      },
    },
    table: hierarchyTable(set),
    ...cited(set),
  };
};

/** A grid of two kinds of category: each cell counts the names it holds, and its tooltip lists them. */
const heatmap: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = RELATIONSHIP_SHAPES["heat-map"];
  const { rows, columns, cells } = set.data;
  const fmt = unitText(set.copy);
  const counts = cells.map((row) => row.map((names) => (names ? names.split(" ").length : 0)));
  const top = Math.max(...counts.flat());
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  // Four colour stops spread evenly from none to the fullest cell.
  const stop = (k: number) => str(Math.round((top * k) / 4));
  return {
    config: {
      type: meta.type,
      dataSource: {
        // Counts without their unit: the legend prints its stops, and the unit would crowd them.
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          showPlotBorder: "1",
          plotBorderAlpha: "20",
          plotBorderColor: mode === "dark" ? "#0b0c10" : "#ffffff",
          showValues: "1",
          valueFontColor: "#ffffff",
          valueFontBold: "1",
          mapByPercent: "0",
        }),
        rows: { row: rows.map((label) => ({ id: label, label })) },
        columns: { column: columns.map((label) => ({ id: label, label })) },
        dataset: [
          {
            data: rows.flatMap((row, r) =>
              columns.map((column, c) => ({
                rowid: row,
                columnid: column,
                value: str(counts[r][c]),
                // The count alone: the unit is in the tooltip, and would crowd the cell.
                displayValue: str(counts[r][c]),
                tooltext: `<b>${row}, ${column}</b><br/>${fmt(counts[r][c])}${cells[r][c] ? `<br/>${cells[r][c]}` : ""}`,
              })),
            ),
          },
        ],
        colorRange: {
          gradient: "1",
          minValue: "0",
          code: "#1c2541",
          startLabel: "Fewer",
          endLabel: "More",
          color: [
            { code: "#3b5bd9", maxValue: stop(1) },
            { code: "#28d9c5", maxValue: stop(2) },
            { code: "#f5a623", maxValue: stop(3) },
            { code: "#ff6b6b", maxValue: str(top) },
          ],
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Row", ...columns, "Total"],
      [
        ...rows.map((row, r) => [row, ...counts[r].map(fmt), fmt(sum(counts[r]))]),
        ["Total", ...columns.map((_, c) => fmt(sum(counts.map((row) => row[c])))), fmt(sum(counts.flat()))],
      ],
    ),
    ...cited(set),
  };
};

/** Each group as a tile in its own colour, its leaves inside it, stronger the larger they are. */
const treemap: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = RELATIONSHIP_SHAPES["tree-map"];
  const branches = set.data.groups.map((g) => {
    const sum = g.leaves.reduce((a, l) => a + l.value, 0);
    const peak = Math.max(...g.leaves.map((l) => l.value));
    const color = hex(ctx.palette[g.hue]);
    return {
      label: g.label,
      value: str(sum),
      fillcolor: color,
      // Neighbouring leaves take turns at two strengths of the colour, so tiles of one group stay apart.
      data: g.leaves.map((leaf, li) => ({
        label: leaf.label,
        value: str(leaf.value),
        fillcolor: color,
        alpha: str(li % 2 ? 70 : Math.round(85 + 15 * (leaf.value / peak))),
      })),
    };
  });
  const total = branches.reduce((a, b) => a + Number(b.value), 0);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          algorithm: "squarified",
          showChildLabels: "1",
          showParent: "1",
          parentLabelLineHeight: "18",
          horizontalPadding: "1",
          verticalPadding: "1",
          plotBorderThickness: "2",
          plotBorderColor: hex(surface(mode)),
          labelFontColor: "ffffff",
          valueFontColor: "ffffff",
          labelFontSize: "13",
          labelGlow: "0",
          showLegend: "0",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: [{ label: set.data.label, value: str(total), fillcolor: hex(mode === "dark" ? "#1b1e27" : "#e9ecf3"), fontcolor: hex(ctx.ink.text), data: branches }],
      },
    },
    table: hierarchyTable(set),
    ...cited(set),
  };
};

/** Each node in the colour its data gives it: a palette position, or the losses colour. */
const nodeColours = (ctx: BuildContext, set: Real<Flows>) =>
  set.data.nodes.map((label, i) => {
    const hue = set.data.hues[i];
    return { label, color: hue === "loss" ? ctx.tone.loss : ctx.palette[hue] };
  });

/** Every link, with its value and unit in the tooltip. */
const flowLinks = (set: Real<Flows>) => {
  const fmt = unitText(set.copy);
  return set.data.links.map((l) => ({ from: l.from, to: l.to, value: str(l.value), tooltext: `${l.from} to ${l.to}<br/><b>${fmt(l.value)}</b>` }));
};

/** Every link of a flow diagram, for the data summary. */
const flowTable = (set: Real<Flows>) => {
  const fmt = unitText(set.copy);
  return table(`${set.copy.caption}.`, ["From", "To", set.data.measure], set.data.links.map((l) => [l.from, l.to, fmt(l.value)]));
};

const sankey: Builder = (ctx) => {
  const set = RELATIONSHIP_SHAPES["sankey-diagram"];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          orientation: "horizontal",
          nodeLabelPosition: "inside",
          textOutline: "0",
          linkAlpha: "30",
          linkHoverAlpha: "60",
          nodeWidth: "12",
          // Lifts the legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        nodes: nodeColours(ctx, set),
        links: flowLinks(set),
      },
    },
    table: flowTable(set),
    ...cited(set),
  };
};

/** Four stages, links that skip a stage, and losses gathered from every stage. Each link fades from the colour of the node it leaves to that of the one it reaches. */
const advancedSankey: Builder = (ctx) => {
  const set = RELATIONSHIP_SHAPES["advanced-sankey-diagram"];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          orientation: "horizontal",
          nodeLabelPosition: "end",
          textOutline: "0",
          linkColor: "blend",
          linkAlpha: "35",
          linkHoverAlpha: "70",
          nodeWidth: "14",
          nodeSpacing: "14",
          showLegend: "0",
          // Room under the smallest sources, so their labels clear the trial watermark.
          chartBottomMargin: "50",
        }),
        // The names of the last stage stand before their nodes, so they never run past the chart's edge.
        nodes: nodeColours(ctx, set).map((node) => (set.data.links.some((link) => link.from === node.label) ? node : { ...node, labelPosition: "start" })),
        links: flowLinks(set),
      },
    },
    table: flowTable(set),
    ...cited(set),
  };
};

const chord: Builder = (ctx) => {
  const set = RELATIONSHIP_SHAPES["chord-diagram"];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          nodeThickness: "16",
          nodeLabelPosition: "outside",
          textOutline: "0",
          linkAlpha: "40",
          linkHoverAlpha: "75",
          linkBorderAlpha: "0",
          showLegend: "0",
          plotToolText: "$fromLabel → $toLabel<br/><b>$value</b>",
          // Nothing else on the chart says what an arc measures.
          subCaption: "The longer the arc, the more electricity a country received",
        }),
        nodes: nodeColours(ctx, set),
        links: set.data.links.map((l) => ({ from: l.from, to: l.to, value: str(l.value) })),
      },
    },
    table: flowTable(set),
    ...cited(set),
  };
};

/** Nodes users can drag, joined by plain lines: a bridge works both ways, so they have no arrows. */
const dragNode: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = INTERACTIVE_SHAPES["drag-node"];
  const { nodes, links } = set.data;
  const labelOf = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
  const joined = (id: string) => links.flatMap(([from, to]) => (from === id ? [labelOf(to)] : to === id ? [labelOf(from)] : []));
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          is3D: "0",
          showFormBtn: "0",
          // View mode leaves out FusionCharts' menu for adding nodes and links; nodes still drag, and the card resets them.
          viewMode: "1",
          showLegend: "0",
          showYAxisValues: "0",
          showXAxisValues: "0",
          numDivLines: "0",
          divLineAlpha: "0",
          showVDivLines: "0",
          // The theme draws an x-axis line, which has no meaning on a free layout of nodes.
          showXAxisLine: "0",
          // One size under the theme's 13px, so node names stay on one line.
          baseFontSize: "12",
          enableLink: "1",
        }),
        dataset: [
          {
            data: nodes.map((node) => ({
              id: node.id,
              label: node.label,
              x: str(node.x),
              y: str(node.y),
              // Places as circles, and the links between them as planks wide enough for their names.
              ...(node.kind === "place" ? { shape: "circle", radius: "41" } : { shape: "rectangle", width: "96", height: "30" }),
              color: ctx.palette[node.hue],
              alpha: "90",
              labelAlign: "middle",
              toolText: `<b>${node.label}</b><br/>${node.detail}<br/>Joined to ${joined(node.id).length}`,
            })),
          },
        ],
        connectors: [
          {
            stdThickness: "2",
            color: mode === "dark" ? "#5b647a" : "#9aa3b5",
            alpha: "80",
            connector: links.map(([from, to]) => ({ from, to, arrowAtEnd: "0", arrowAtStart: "0" })),
          },
        ],
      },
      live: dragHelp("Drag a place or bridge to move it", "move", "redraw"),
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Node", "Kind", "Joined to"],
      nodes.map((node) => [node.label, node.detail, joined(node.id).join(", ")]),
    ),
    ...cited(set),
  };
};

/* Demos that reuse a relationship type with their own data. */

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * The strongest cell in theme colour mixed with the card: full strength on the light page, and held back on the dark one so
 * white value labels stay readable. Low values sit close to the card, never white on the dark page.
 */
const strong = (ctx: BuildContext, color: string) => (ctx.mode === "dark" ? mix(surface(ctx.mode), color, 0.7) : color);

const heatRange = (ctx: BuildContext, min: number, max: number, low = "Low", high = "High") => {
  const top = strong(ctx, ctx.palette[0]);
  const bottom = mix(surface(ctx.mode), ctx.palette[0], ctx.mode === "dark" ? 0.1 : 0.08);
  return {
    gradient: "1",
    minValue: str(min),
    code: bottom,
    startLabel: low,
    endLabel: high,
    color: [
      { code: mix(bottom, top, 0.5), maxValue: str(Math.round(min + (max - min) * 0.5)) },
      { code: top, maxValue: str(max) },
    ],
  };
};

const heatChart = (ctx: BuildContext, extra: Record<string, unknown>) =>
  chart(ctx, {
    showPlotBorder: "1",
    plotBorderThickness: "2",
    plotBorderAlpha: "100",
    plotBorderColor: surface(ctx.mode),
    mapByPercent: "0",
    ...extra,
  });

const calendar: Builder = (ctx) => {
  const { meta } = ctx;
  const set = RELATIONSHIP_SHAPES["calendar-heat-map"];
  const { start, values } = set.data;
  const fmt = unitText(set.copy);
  const [year, month, day] = start.split("-").map(Number);
  const first = Date.UTC(year, month - 1, day);
  const dateOf = (n: number) => new Date(first + n * 86400000).toISOString().slice(0, 10);
  const weeks = Math.ceil(values.length / 7);
  return {
    config: {
      type: meta.type,
      dataSource: {
        // The unit is in each tooltip; on the cells it would crowd them.
        chart: heatChart(ctx, { ...copyAttrs(set.copy, false), showValues: "0", showLegend: "1", chartBottomMargin: "28" }),
        rows: { row: WEEKDAYS.map((id) => ({ id, label: id })) },
        columns: { column: Array.from({ length: weeks }, (_, w) => ({ id: `w${w}`, label: `W${w + 1}` })) },
        dataset: [
          {
            data: values.map((value, n) => ({ rowid: WEEKDAYS[n % 7], columnid: `w${Math.floor(n / 7)}`, value: str(value), tooltext: `${dateOf(n)}: ${fmt(value)}` })),
          },
        ],
        colorRange: heatRange(ctx, Math.min(...values), Math.max(...values), "Fewer births", "More births"),
      },
      code: {
        before: [
          `const births = ${numberList([...values])};`,
          "",
          `const start = Date.UTC(${year}, ${month - 1}, ${day});`,
          `const weekdays = ${JSON.stringify(WEEKDAYS)};`,
          "const data = births.map((value, day) => {",
          "  const date = new Date(start + day * 86400000).toISOString().slice(0, 10);",
          `  return { rowid: weekdays[day % 7], columnid: \`w\${Math.floor(day / 7)}\`, value: String(value), tooltext: \`\${date}: \${value.toLocaleString("en-US")}${set.copy.suffix ?? ""}\` };`,
          "});",
        ].join("\n"),
        fields: { dataset: "[{ data }]" },
      },
    },
    table: table(
      `${set.copy.caption}, one row a week.`,
      ["Week from", ...WEEKDAYS],
      Array.from({ length: weeks }, (_, w) => [dateOf(w * 7), ...values.slice(w * 7, w * 7 + 7).map(fmt)]),
    ),
    ...cited(set),
  };
};

const correlationMatrix: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = RELATIONSHIP_SHAPES["correlation-matrix"];
  const { measures, matrix } = set.data;
  // Two decimals, with -0.00 printed as 0.00. The Code tab prints the same step.
  const fixed = (r: number) => (Math.round(r * 100) / 100 || 0).toFixed(2);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: heatChart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          valueFontBold: "1",
          valueFontColor: ctx.ink.text,
          showLegend: "1",
          // Every value with two decimals, so 0.60 does not print as 0.6.
          decimals: "2",
          forceDecimals: "1",
          plotToolText: "<b>$rowLabel and $columnLabel</b><br/>Correlation: $dataValue",
        }),
        rows: { row: measures.map((id) => ({ id, label: id })) },
        columns: { column: measures.map((id) => ({ id, label: id })) },
        dataset: [{ data: measures.flatMap((row, i) => measures.map((column, j) => ({ rowid: row, columnid: column, value: fixed(matrix[i][j]) }))) }],
        colorRange: {
          gradient: "1",
          minValue: "-1",
          code: strong(ctx, ctx.palette[5]),
          startLabel: "-1",
          endLabel: "+1",
          // The middle is white on the light page and a dark neutral on the dark one, so no cell glares.
          color: [
            { code: mode === "dark" ? mix(surface(mode), ctx.ink.subtext, 0.16) : "#ffffff", maxValue: "0" },
            { code: strong(ctx, ctx.palette[3]), maxValue: "1" },
          ],
        },
      },
      code: {
        before: [
          `const measures = ${JSON.stringify(measures).replace(/,/g, ", ")};`,
          `const matrix = [\n${matrix.map((row) => `  ${JSON.stringify(row).replace(/,/g, ", ")},`).join("\n")}\n];`,
          "",
          "const data = measures.flatMap((row, i) =>",
          "  measures.map((column, j) => ({",
          "    rowid: row,",
          "    columnid: column,",
          "    value: (Math.round(matrix[i][j] * 100) / 100 || 0).toFixed(2),",
          "  })),",
          ");",
        ].join("\n"),
        fields: { dataset: "[{ data }]" },
      },
    },
    table: table(`${set.copy.caption}: ${set.data.records} birds.`, [set.copy.category ?? "", ...measures], measures.map((m, i) => [m, ...matrix[i].map(fixed)])),
    ...cited(set),
  };
};

const confusion: Builder = (ctx) => {
  const { meta } = ctx;
  const set = RELATIONSHIP_SHAPES["confusion-matrix"];
  const { classes, years } = set.data;
  const lower = (c: string) => c.toLowerCase();
  // The years in each cell: rows are what happened, columns what was forecast.
  const cell = (actual: string, call: string) => years.filter((y) => y.outcome === actual && y.call === call).map((y) => y.year);
  const counts = classes.map((a) => classes.map((p) => cell(a, p).length));
  const correct = classes.reduce((a, _, i) => a + counts[i][i], 0);
  const yearsText = (n: number) => `${n} ${n === 1 ? "year" : "years"}`;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: heatChart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          valueFontBold: "1",
          valueFontColor: ctx.ink.text,
          showLegend: "0",
        }),
        rows: { row: classes.map((c) => ({ id: `a${c}`, label: c })) },
        columns: { column: classes.map((c) => ({ id: `p${c}`, label: c })) },
        dataset: [
          {
            data: classes.flatMap((a, i) =>
              classes.map((p, j) => ({
                rowid: `a${a}`,
                columnid: `p${p}`,
                value: str(counts[i][j]),
                tooltext: `<b>Predicted ${lower(p)}, actual ${lower(a)}</b><br/>${yearsText(counts[i][j])}${counts[i][j] ? `<br/>${cell(a, p).join(" ")}` : ""}`,
              })),
            ),
          },
        ],
        colorRange: heatRange(ctx, 0, Math.max(...counts.flat())),
      },
    },
    table: table(
      `${yearsText(years.length)} of forecasts, ${correct} right (${Math.round((correct / years.length) * 100)}%).`,
      ["Actual", ...classes.map((c) => `Predicted ${lower(c)}`)],
      classes.map((a, i) => [a, ...classes.map((p, j) => (counts[i][j] ? `${counts[i][j]} (${cell(a, p).join(", ")})` : "0"))]),
    ),
    ...cited(set),
  };
};

const verticalSankey: Builder = (ctx) => {
  const set = RELATIONSHIP_SHAPES["vertical-sankey"];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          orientation: "vertical",
          nodeLabelPosition: "inside",
          // Dark text on the coloured nodes, as the theme does for text on its own palette.
          nodeLabelFontColor: "#0D0D10",
          textOutline: "0",
          linkAlpha: "30",
          linkHoverAlpha: "60",
          nodeWidth: "24",
          showLegend: "0",
          // Room under the last stage, so its labels clear the trial watermark.
          chartBottomMargin: "34",
        }),
        nodes: nodeColours(ctx, set),
        links: flowLinks(set),
      },
    },
    table: flowTable(set),
    ...cited(set),
  };
};

const orgChart: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = RELATIONSHIP_SHAPES["org-chart"];
  const { nodes } = set.data;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          viewMode: "1",
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          is3D: "0",
          showFormBtn: "0",
          showLegend: "0",
          showYAxisValues: "0",
          showXAxisValues: "0",
          numDivLines: "0",
          divLineAlpha: "0",
          showVDivLines: "0",
          showXAxisLine: "0",
          showCanvasBorder: "0",
          baseFontColor: "#ffffff",
          plotToolText: "$label",
        }),
        dataset: [
          {
            data: nodes.map((p) => ({
              id: p.id,
              label: p.label,
              x: str(p.x),
              y: str(p.y),
              shape: "rectangle",
              width: "150",
              height: "42",
              color: ctx.palette[p.hue],
              alpha: "100",
            })),
          },
        ],
        connectors: [
          {
            stdThickness: "2",
            color: mode === "dark" ? "#5b647a" : "#9aa3b5",
            alpha: "90",
            connector: nodes.flatMap((p) => (p.parent ? [{ from: p.parent, to: p.id, arrowAtEnd: "0", arrowAtStart: "0" }] : [])),
          },
        ],
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Box", "Part of"],
      nodes.map((p) => [p.label, nodes.find((q) => q.id === p.parent)?.label ?? "None"]),
    ),
    ...cited(set),
  };
};

/** Named categories on a grid, each cell coloured by how strict its category is, from grey to red. */
const riskMatrix: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = RELATIONSHIP_SHAPES["risk-matrix"];
  const { rows, columns, levels, cells } = set.data;
  const base = surface(mode);
  // Status colours, softened so the category printed in each cell stays readable on both page colours.
  const tint = (color: string) => mix(base, color, mode === "dark" ? 0.6 : 0.45);
  const tones = [ctx.tone.neutral, ctx.tone.gain, ctx.tone.warn, ctx.tone.loss];
  const at = (row: string, column: string) => cells.find((c) => c.row === row && c.column === column);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: heatChart(ctx, {
          ...copyAttrs(set.copy),
          mapByCategory: "1",
          showValues: "1",
          valueFontBold: "1",
          valueFontColor: ctx.ink.text,
          showLegend: "1",
          plotToolText: "$toolText",
        }),
        rows: { row: rows.map((id) => ({ id, label: id })) },
        columns: { column: columns.map((id) => ({ id, label: id })) },
        dataset: [
          {
            data: cells.map((c) => ({
              rowid: c.row,
              columnid: c.column,
              categoryid: c.level,
              // The category is printed in the cell, so colour is not the only signal.
              displayValue: c.category,
              toolText: `<b>Category ${c.category}</b><br/>${c.rule}${c.example ? `<br/>Example: ${c.example}` : ""}`,
            })),
          },
        ],
        colorRange: { color: levels.map((level, i) => ({ label: level, code: tint(tones[Math.min(i, tones.length - 1)]) })) },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.yAxis ?? "Row", ...columns],
      rows.map((row) => [
        row,
        ...columns.map((column) => {
          const c = at(row, column);
          return c ? `${c.category} (${c.level.toLowerCase()})` : "–";
        }),
      ]),
    ),
    ...cited(set),
  };
};

export const relationshipVariants: Record<string, Builder> = {
  calendar,
  correlation: correlationMatrix,
  confusion,
  vsankey: verticalSankey,
  "advanced-sankey": advancedSankey,
  orgchart: orgChart,
  risk: riskMatrix,
};

export const relationshipBuilders: Record<string, Builder> = {
  pie2d: pie,
  pie3d: pie,
  doughnut2d: pie,
  doughnut3d: pie,
  funnel: pie,
  pyramid: pie,
  multilevelpie: multiLevelPie,
  sunburst,
  heatmap,
  treemap,
  sankey,
  chord,
  dragnode: dragNode,
};
