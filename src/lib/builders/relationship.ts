import { chart, money, PALETTE, str, surface, table, type Builder } from "@/lib/builders/shared";

const hex = (c: string) => c.replace("#", "");

const pie: Builder = (ctx) => {
  const { meta, d } = ctx;
  const t = meta.type;
  const donut = t === "doughnut2d" || t === "doughnut3d";
  const funnelLike = t === "funnel" || t === "pyramid";
  const total = d.single.reduce((sum, s) => sum + s.value, 0);
  return {
    config: {
      type: t,
      dataSource: {
        chart: chart(ctx, {
          numberPrefix: "$",
          showPercentInTooltip: "1",
          showPercentValues: "1",
          showLabels: "1",
          enableSmartLabels: "1",
          manageLabelOverflow: "1",
          enableSlicing: "1",
          plotFillAlpha: "95",
          ...(donut ? { doughnutRadius: "52%" } : {}),
          ...(funnelLike ? { isHollow: "0", labelDistance: "8", is2D: "1", streamlinedData: "1" } : {}),
          ...(t === "pie3d" || t === "doughnut3d" ? { use3DLighting: "0" } : {}),
          plotToolText: "<b>$label</b><br/>$value, $percentValue",
        }),
        data: d.single.map((s) => ({ label: s.label, value: str(s.value) })),
      },
    },
    table: table(
      "Share of revenue by channel.",
      ["Channel", "Revenue", "Share"],
      d.single.map((s) => [s.label, money(s.value), `${((s.value / total) * 100).toFixed(1)}%`]),
    ),
  };
};

const hierarchyTable = (ctx: Parameters<Builder>[0]) =>
  table(
    "Revenue by product and plan.",
    ["Product", "Plan", "Revenue"],
    ctx.d.hierarchy.children.flatMap((b) => b.children.map((leaf) => [b.label, leaf.label, money(leaf.value)])),
  );

const multiLevelPie: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  const h = d.hierarchy;
  const total = h.children.reduce((s, b) => s + b.children.reduce((a, l) => a + l.value, 0), 0);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberPrefix: "$",
          pieFillAlpha: "90",
          pieBorderThickness: "2",
          pieBorderColor: surface(mode),
          hoverFillColor: PALETTE[5],
          showPercentValues: "0",
          plotToolText: "<b>$label</b><br/>$$valueK",
          showLegend: "0",
        }),
        category: [
          {
            label: h.label,
            color: mode === "dark" ? "#2a2f3c" : "#e2e6ee",
            value: str(Math.round(total / 1000)),
            category: h.children.map((b, bi) => ({
              label: b.label,
              color: PALETTE[bi % PALETTE.length],
              value: str(Math.round(b.children.reduce((a, l) => a + l.value, 0) / 1000)),
              category: b.children.map((leaf) => ({
                label: leaf.label,
                color: PALETTE[bi % PALETTE.length],
                alpha: "70",
                value: str(Math.round(leaf.value / 1000)),
              })),
            })),
          },
        ],
      },
    },
    table: hierarchyTable(ctx),
  };
};

const sunburst: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  const h = d.hierarchy;
  const rows: Record<string, string>[] = [{ id: "root", parent: "", name: h.label }];
  h.children.forEach((b, bi) => {
    const id = `p${bi}`;
    rows.push({ id, parent: "root", name: b.label, color: PALETTE[bi % PALETTE.length] });
    b.children.forEach((leaf, li) => rows.push({ id: `${id}-${li}`, parent: id, name: leaf.label, value: str(leaf.value) }));
  });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberPrefix: "$",
          plotBorderColor: surface(mode),
          plotBorderThickness: "1.5",
          showPlotBorder: "1",
          showLegend: "0",
          valueFontColor: "#ffffff",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: rows,
      },
    },
    table: hierarchyTable(ctx),
  };
};

const heatmap: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  const m = d.matrix;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Time block",
          yAxisName: "Weekday",
          showPlotBorder: "1",
          plotBorderAlpha: "20",
          plotBorderColor: mode === "dark" ? "#0b0c10" : "#ffffff",
          showValues: "1",
          valueFontColor: "#ffffff",
          valueFontBold: "1",
          mapByPercent: "0",
          plotToolText: "<b>$rowLabel, $columnLabel</b><br/>$dataValue sessions",
        }),
        rows: { row: m.rows.map((label) => ({ id: label, label })) },
        columns: { column: m.columns.map((label) => ({ id: label, label })) },
        dataset: [{ data: m.rows.flatMap((row, r) => m.columns.map((col, c) => ({ rowid: row, columnid: col, value: str(m.values[r][c]) }))) }],
        colorRange: {
          gradient: "1",
          minValue: "0",
          code: "#1c2541",
          startLabel: "Low",
          endLabel: "High",
          color: [
            { code: "#3b5bd9", maxValue: "35" },
            { code: "#28d9c5", maxValue: "65" },
            { code: "#f5a623", maxValue: "85" },
            { code: "#ff6b6b", maxValue: "100" },
          ],
        },
      },
    },
    table: table("Sessions by weekday and time block.", ["Weekday", ...m.columns], m.rows.map((row, r) => [row, ...m.values[r].map(str)])),
  };
};

const treemap: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  const branches = d.hierarchy.children.map((b, bi) => {
    const sum = b.children.reduce((a, l) => a + l.value, 0);
    const peak = Math.max(...b.children.map((l) => l.value));
    const color = hex(PALETTE[bi % PALETTE.length]);
    return {
      label: b.label,
      value: str(sum),
      fillcolor: color,
      data: b.children.map((leaf) => ({
        label: leaf.label,
        value: str(leaf.value),
        fillcolor: color,
        alpha: str(Math.round(60 + 40 * (leaf.value / peak))),
      })),
    };
  });
  const total = branches.reduce((a, b) => a + Number(b.value), 0);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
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
          numberPrefix: "$",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: [{ label: d.hierarchy.label, value: str(total), fillcolor: hex(mode === "dark" ? "#1b1e27" : "#e9ecf3"), data: branches }],
      },
    },
    table: hierarchyTable(ctx),
  };
};

const sankey: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { orientation: "horizontal", nodeLabelPosition: "inside", textOutline: "0", linkAlpha: "30", linkHoverAlpha: "60", nodeWidth: "12" }),
        nodes: d.flow.nodes.map((label, i) => ({ label, color: PALETTE[i % PALETTE.length] })),
        links: d.flow.links.map((l) => ({ from: l.from, to: l.to, value: str(l.value) })),
      },
    },
    table: table("Acquisition flow between stages.", ["From", "To", "Users"], d.flow.links.map((l) => [l.from, l.to, l.value.toLocaleString("en-US")])),
  };
};

const chord: Builder = (ctx) => {
  const { meta, d } = ctx;
  const p = d.planMoves;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          nodeThickness: "16",
          nodeLabelPosition: "outside",
          textOutline: "0",
          linkAlpha: "40",
          linkHoverAlpha: "75",
          linkBorderAlpha: "0",
          showLegend: "0",
          plotToolText: "$fromLabel → $toLabel<br/><b>$value</b> customers",
        }),
        nodes: p.nodes.map((label, i) => ({ label, color: PALETTE[i % PALETTE.length] })),
        links: p.links.map((l) => ({ from: l.from, to: l.to, value: str(l.value) })),
      },
    },
    table: table("Customers moving between plans this quarter.", ["From", "To", "Customers"], p.links.map((l) => [l.from, l.to, str(l.value)])),
  };
};

const dragNode: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  const n = d.network;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          is3D: "0",
          showFormBtn: "0",
          viewMode: "0",
          showLegend: "0",
          showYAxisValues: "0",
          showXAxisValues: "0",
          numDivLines: "0",
          divLineAlpha: "0",
          showVDivLines: "0",
          enableLink: "1",
        }),
        dataset: [
          {
            data: n.nodes.map((node, i) => ({
              id: node.id,
              label: node.label,
              x: str(node.x),
              y: str(node.y),
              radius: str(node.radius + 14),
              shape: "circle",
              color: PALETTE[i % PALETTE.length],
              alpha: "90",
              labelAlign: "middle",
            })),
          },
        ],
        connectors: [
          {
            stdThickness: "2",
            color: mode === "dark" ? "#5b647a" : "#9aa3b5",
            alpha: "80",
            connector: n.links.map(([from, to]) => ({ from, to, arrowAtEnd: "1", arrowAtStart: "0" })),
          },
        ],
      },
    },
    table: table(
      "Service map: node positions and connections.",
      ["Node", "Position (x, y)", "Connects to"],
      n.nodes.map((node) => [
        node.label,
        `${node.x}, ${node.y}`,
        n.links
          .filter(([from]) => from === node.id)
          .map(([, to]) => n.nodes.find((x) => x.id === to)?.label ?? to)
          .join(", ") || "None",
      ]),
    ),
  };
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
