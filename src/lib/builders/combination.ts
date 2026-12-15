import { categories, chart, money, pct, table, values, type BuildContext, type Builder } from "@/lib/builders/shared";

const line = { lineThickness: "2.5", anchorRadius: "4", anchorBorderThickness: "2" };
const tip = { plotToolText: "<b>$seriesName</b><br/>$label: $dataValue" };
const flat3d = { use3DLighting: "0", showCanvasBg: "0", canvasBgAlpha: "0", showCanvasBase: "0" };

const is3d = (type: string) => type.includes("3d");

function monthly(ctx: BuildContext, dual: boolean, dataset: Record<string, unknown>[]) {
  const { meta, d } = ctx;
  return {
    type: meta.type,
    dataSource: {
      chart: chart(ctx, {
        xAxisName: "Month",
        ...(dual
          ? { pYAxisName: "Revenue", sYAxisName: "Conversion rate", sNumberSuffix: "%", sYAxisMinValue: "0", sYAxisMaxValue: "5", setAdaptiveSYMin: "0" }
          : { yAxisName: "Revenue" }),
        numberPrefix: "$",
        ...(is3d(meta.type) ? flat3d : {}),
        ...tip,
      }),
      categories: categories(d.combo.categories),
      dataset,
    },
  };
}

const comboTable = (ctx: BuildContext, cols: ("revenue" | "target" | "margin" | "conversion")[]) => {
  const c = ctx.d.combo;
  const names = { revenue: "Revenue", target: "Target", margin: "Gross margin", conversion: "Conversion %" };
  return table(
    "Monthly revenue, target, margin and conversion.",
    ["Month", ...cols.map((k) => names[k])],
    c.categories.map((m, i) => [m, ...cols.map((k) => (k === "conversion" ? pct(c.conversion[i]) : money(c[k][i])))]),
  );
};

const combi2d: Builder = (ctx) => {
  const c = ctx.d.combo;
  return {
    config: monthly(ctx, false, [
      { seriesname: "Revenue", data: values(c.revenue) },
      { seriesname: "Target", renderAs: "line", ...line, data: values(c.target) },
    ]),
    table: comboTable(ctx, ["revenue", "target"]),
  };
};

const combi3d: Builder = (ctx) => {
  const c = ctx.d.combo;
  return {
    config: monthly(ctx, false, [
      { seriesname: "Revenue", data: values(c.revenue) },
      { seriesname: "Target", renderAs: "line", ...line, data: values(c.target) },
      { seriesname: "Gross margin", renderAs: "area", alpha: "45", data: values(c.margin) },
    ]),
    table: comboTable(ctx, ["revenue", "target", "margin"]),
  };
};

const combiDual: Builder = (ctx) => {
  const c = ctx.d.combo;
  const columns = ctx.meta.type === "mscombidy2d" ? [{ seriesname: "Revenue", data: values(c.revenue) }] : [
    { seriesname: "Revenue", data: values(c.revenue) },
    { seriesname: "Gross margin", data: values(c.margin) },
  ];
  return {
    config: monthly(ctx, true, [
      ...columns,
      { seriesname: "Conversion %", parentYAxis: "S", renderAs: "line", ...line, data: values(c.conversion) },
    ]),
    table: comboTable(ctx, ctx.meta.type === "mscombidy2d" ? ["revenue", "conversion"] : ["revenue", "margin", "conversion"]),
  };
};

const columnLine3d: Builder = (ctx) => {
  const c = ctx.d.combo;
  return {
    config: monthly(ctx, false, [
      { seriesname: "Revenue", data: values(c.revenue) },
      { seriesname: "Gross margin", data: values(c.margin) },
      { seriesname: "Target", renderAs: "line", ...line, data: values(c.target) },
    ]),
    table: comboTable(ctx, ["revenue", "margin", "target"]),
  };
};

const splineDual: Builder = (ctx) => {
  const c = ctx.d.combo;
  return {
    config: monthly(ctx, true, [
      { seriesname: "Revenue", ...line, data: values(c.revenue) },
      { seriesname: "Conversion %", parentYAxis: "S", ...line, data: values(c.conversion) },
    ]),
    table: comboTable(ctx, ["revenue", "conversion"]),
  };
};

function quarterly(ctx: BuildContext, dual: boolean, extra: Record<string, unknown>) {
  const { meta, d } = ctx;
  return {
    type: meta.type,
    dataSource: {
      chart: chart(ctx, {
        xAxisName: "Quarter",
        ...(dual
          ? { pYAxisName: "Revenue", sYAxisName: "Margin", sNumberSuffix: "%", sYAxisMinValue: "0", sYAxisMaxValue: "30", setAdaptiveSYMin: "0" }
          : { yAxisName: "Revenue" }),
        numberPrefix: "$",
        ...(is3d(meta.type) ? flat3d : {}),
        ...tip,
      }),
      categories: categories(d.multi.categories),
      ...extra,
    },
  };
}

const regionsTable = (ctx: BuildContext, last: "target" | "margin") => {
  const m = ctx.d.multi;
  return table(
    `Revenue by region per quarter, with ${last === "target" ? "the revenue target" : "gross margin %"}.`,
    ["Quarter", ...m.series.map((s) => s.name), last === "target" ? "Target" : "Margin"],
    m.categories.map((q, i) => [q, ...m.series.map((s) => money(s.data[i])), last === "target" ? money(m.target[i]) : pct(m.margin[i])]),
  );
};

const stackedLine: Builder = (ctx) => {
  const m = ctx.d.multi;
  return {
    config: quarterly(ctx, false, {
      dataset: [
        ...m.series.map((s) => ({ seriesname: s.name, data: values(s.data) })),
        { seriesname: "Target", renderAs: "line", ...line, data: values(m.target) },
      ],
    }),
    table: regionsTable(ctx, "target"),
  };
};

const stackedLineDual: Builder = (ctx) => {
  const m = ctx.d.multi;
  return {
    config: quarterly(ctx, true, {
      dataset: [
        ...m.series.map((s) => ({ seriesname: s.name, ...(ctx.meta.type === "stackedarea2dlinedy" ? { alpha: "70" } : {}), data: values(s.data) })),
        { seriesname: "Margin %", renderAs: "line", parentYAxis: "S", ...line, data: values(m.margin) },
      ],
    }),
    table: regionsTable(ctx, "margin"),
  };
};

const stackedGroupedLine: Builder = (ctx) => {
  const m = ctx.d.multi;
  return {
    config: quarterly(ctx, true, {
      dataset: m.series.map((s) => {
        const fresh = s.data.map((v) => Math.round(v * 0.6));
        return {
          dataset: [
            { seriesname: `${s.name} (new)`, data: values(fresh) },
            { seriesname: `${s.name} (expansion)`, data: values(s.data.map((v, i) => v - fresh[i])) },
          ],
        };
      }),
      lineset: [{ seriesname: "Margin %", ...line, data: values(m.margin) }],
    }),
    table: regionsTable(ctx, "margin"),
  };
};

const multiAxis: Builder = (ctx) => {
  const { meta, d } = ctx;
  const a = d.multiAxis;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { xAxisName: "Month", ...line, ...tip }),
        categories: categories(a.categories),
        axis: [
          { title: "Revenue", titlePos: "left", numberPrefix: "$", numberSuffix: "K", dataset: [{ seriesname: "Revenue", data: values(a.revenue) }] },
          { title: "Orders", titlePos: "left", dataset: [{ seriesname: "Orders", data: values(a.orders) }] },
          { title: "Conversion", axisOnLeft: "0", titlePos: "right", numberSuffix: "%", dataset: [{ seriesname: "Conversion %", data: values(a.conversion) }] },
        ],
      },
    },
    table: table(
      "Monthly revenue, orders and conversion rate.",
      ["Month", "Revenue", "Orders", "Conversion"],
      a.categories.map((m, i) => [m, `$${a.revenue[i]}K`, a.orders[i].toLocaleString("en-US"), pct(a.conversion[i])]),
    ),
  };
};

function longChannels(ctx: BuildContext, dual: boolean, extra: Record<string, unknown>) {
  const { meta, d } = ctx;
  return {
    type: meta.type,
    dataSource: {
      chart: chart(ctx, {
        xAxisName: "Month",
        ...(dual
          ? { pYAxisName: "Revenue", sYAxisName: "Conversion rate", sNumberSuffix: "%", sYAxisMinValue: "0", sYAxisMaxValue: "6", setAdaptiveSYMin: "0" }
          : { yAxisName: "Revenue" }),
        numberPrefix: "$",
        numVisiblePlot: "12",
        scrollheight: "8",
        flatScrollBars: "1",
        scrollShowButtons: "0",
        ...tip,
      }),
      categories: categories(d.long.categories),
      ...extra,
    },
  };
}

const longTable = (ctx: BuildContext, withConversion: boolean) => {
  const l = ctx.d.long;
  return table(
    "Monthly revenue by sales channel over 24 months.",
    ["Month", "Online", "Stores", ...(withConversion ? ["Conversion"] : [])],
    l.categories.map((m, i) => [m, money(l.online[i]), money(l.stores[i]), ...(withConversion ? [pct(l.conversion[i])] : [])]),
  );
};

const scrollCombi: Builder = (ctx) => {
  const l = ctx.d.long;
  return {
    config: longChannels(ctx, false, {
      dataset: [
        { seriesname: "Online", data: values(l.online) },
        { seriesname: "Stores", renderAs: "line", ...line, data: values(l.stores) },
      ],
    }),
    table: longTable(ctx, false),
  };
};

const scrollCombiDual: Builder = (ctx) => {
  const l = ctx.d.long;
  return {
    config: longChannels(ctx, true, {
      dataset: [
        { seriesname: "Online", data: values(l.online) },
        { seriesname: "Stores", data: values(l.stores) },
        { seriesname: "Conversion %", parentYAxis: "S", renderAs: "line", ...line, data: values(l.conversion) },
      ],
    }),
    table: longTable(ctx, true),
  };
};

const scrollStackedGrouped = (withLine: boolean): Builder => (ctx) => {
  const l = ctx.d.long;
  const split = (data: number[]) => {
    const fresh = data.map((v) => Math.round(v * 0.55));
    return [values(fresh), values(data.map((v, i) => v - fresh[i]))];
  };
  const [onlineNew, onlineRepeat] = split(l.online);
  const [storesNew, storesRepeat] = split(l.stores);
  return {
    config: longChannels(ctx, withLine, {
      dataset: [
        { dataset: [{ seriesname: "Online (new)", data: onlineNew }, { seriesname: "Online (repeat)", data: onlineRepeat }] },
        { dataset: [{ seriesname: "Stores (new)", data: storesNew }, { seriesname: "Stores (repeat)", data: storesRepeat }] },
      ],
      ...(withLine ? { lineset: [{ seriesname: "Conversion %", ...line, data: values(l.conversion) }] } : {}),
    }),
    table: longTable(ctx, withLine),
  };
};

export const combinationBuilders: Record<string, Builder> = {
  mscombi2d: combi2d,
  mscombi3d: combi3d,
  mscombidy2d: combiDual,
  mscombidy3d: combiDual,
  mscolumnline3d: columnLine3d,
  mscolumn3dlinedy: combiDual,
  mssplinedy: splineDual,
  stackedcolumn2dline: stackedLine,
  stackedcolumn3dline: stackedLine,
  stackedcolumn2dlinedy: stackedLineDual,
  stackedcolumn3dlinedy: stackedLineDual,
  stackedarea2dlinedy: stackedLineDual,
  msstackedcolumn2dlinedy: stackedGroupedLine,
  msstackedcolumn2dsplinedy: stackedGroupedLine,
  multiaxisline: multiAxis,
  scrollcombi2d: scrollCombi,
  scrollcombidy2d: scrollCombiDual,
  scrollmsstackedcolumn2d: scrollStackedGrouped(false),
  scrollmsstackedcolumn2dlinedy: scrollStackedGrouped(true),
};
