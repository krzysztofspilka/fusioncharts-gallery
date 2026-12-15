import {
  categories,
  chart,
  flat3d,
  money,
  multiTable,
  num,
  str,
  table,
  values,
  type BuildContext,
  type Builder,
} from "@/lib/builders/shared";

const SINGLE_3D = new Set(["column3d", "bar3d", "pareto3d", "mscolumn3d", "msbar3d", "stackedcolumn3d", "stackedbar3d"]);

const depth = (type: string) => (SINGLE_3D.has(type) ? flat3d : {});

const lineStyle = { lineThickness: "2.5", anchorRadius: "4", anchorBorderThickness: "2" };
const areaStyle = { plotFillAlpha: "45", lineThickness: "2", drawAnchors: "0" };

const channelBars: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Channel",
          yAxisName: "Revenue",
          numberPrefix: "$",
          ...(meta.type.startsWith("pareto") ? { lineThickness: "2.5", showSecondaryLimits: "1" } : {}),
          ...depth(meta.type),
        }),
        data: d.single.map((s) => ({ label: s.label, value: str(s.value) })),
      },
    },
    table: table("Revenue by acquisition channel.", ["Channel", "Revenue"], d.single.map((s) => [s.label, money(s.value)])),
  };
};

const monthlySeries: Builder = (ctx) => {
  const { meta, d } = ctx;
  const area = meta.type === "area2d" || meta.type === "splinearea";
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { xAxisName: "Month", yAxisName: "Revenue", numberPrefix: "$", ...(area ? areaStyle : lineStyle) }),
        data: d.monthly.categories.map((label, i) => ({ label, value: str(d.monthly.data[i]) })),
      },
    },
    table: table("Monthly revenue.", ["Month", "Revenue"], d.monthly.categories.map((m, i) => [m, money(d.monthly.data[i])])),
  };
};

const LINE_LIKE = new Set(["msline", "msspline", "msstepline", "inversemsline", "dragline"]);
const AREA_LIKE = new Set(["msarea", "mssplinearea", "stackedarea2d", "inversemsarea", "dragarea"]);

function regionSeries(ctx: BuildContext, extra: Record<string, unknown> = {}) {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Quarter",
          yAxisName: "Revenue",
          numberPrefix: "$",
          ...(LINE_LIKE.has(meta.type) ? lineStyle : {}),
          ...(AREA_LIKE.has(meta.type) ? areaStyle : {}),
          ...depth(meta.type),
          ...extra,
        }),
        categories: categories(d.multi.categories),
        dataset: d.multi.series.map((s) => ({ seriesname: s.name, data: values(s.data) })),
      },
    },
    table: multiTable("Revenue by region across quarters.", "Quarter", d.multi.categories, d.multi.series),
  };
}

const multiSeries: Builder = (ctx) => regionSeries(ctx);

const stacked: Builder = (ctx) => regionSeries(ctx, { showSum: "1" });

const radar: Builder = (ctx) => regionSeries(ctx, { radarFillAlpha: "12", xAxisName: "", yAxisName: "" });

const marimekko: Builder = (ctx) =>
  regionSeries(ctx, { yAxisName: "Revenue share", showValues: "0", plotToolText: "<b>$seriesName</b>, $label<br/>$dataValue ($percentValue)" });

const stackedGrouped: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Quarter",
          yAxisName: "Revenue",
          numberPrefix: "$",
          showSum: "1",
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(d.multi.categories),
        dataset: d.multi.series.map((s) => {
          const fresh = s.data.map((v) => Math.round(v * 0.6));
          return {
            dataset: [
              { seriesname: `${s.name} (new)`, data: values(fresh) },
              { seriesname: `${s.name} (expansion)`, data: values(s.data.map((v, i) => v - fresh[i])) },
            ],
          };
        }),
      },
    },
    table: table(
      "Revenue by region and motion across quarters.",
      ["Quarter", ...d.multi.series.flatMap((s) => [`${s.name} new`, `${s.name} expansion`])],
      d.multi.categories.map((q, i) => [
        q,
        ...d.multi.series.flatMap((s) => {
          const fresh = Math.round(s.data[i] * 0.6);
          return [money(fresh), money(s.data[i] - fresh)];
        }),
      ]),
    ),
  };
};

const overlapped: Builder = (ctx) => {
  const { meta, d } = ctx;
  const o = d.overlapped;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { xAxisName: "Quarter", yAxisName: "Revenue", numberPrefix: "$", plotToolText: "<b>$seriesName</b><br/>$label: $dataValue" }),
        categories: categories(o.categories),
        dataset: [
          { seriesname: "Target", data: values(o.target) },
          { seriesname: "Actual", data: values(o.actual) },
        ],
      },
    },
    table: multiTable("Quarterly revenue, target against actual.", "Quarter", o.categories, [
      { name: "Target", data: o.target },
      { name: "Actual", data: o.actual },
    ]),
  };
};

const logColumn: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { xAxisName: "Quarter", yAxisName: "Requests / sec (log scale)", logBase: "10", formatNumberScale: "1" }),
        categories: categories(d.logTiers.categories),
        dataset: d.logTiers.series.map((s) => ({ seriesname: s.name, data: values(s.data) })),
      },
    },
    table: multiTable("Requests per second by tier across quarters.", "Quarter", d.logTiers.categories, d.logTiers.series, num),
  };
};

const logLine: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Quarter",
          yAxisName: "Requests / sec (log scale)",
          logBase: "10",
          adjustLogDiv: "1",
          formatNumberScale: "1",
          ...lineStyle,
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(d.logTiers.categories),
        dataset: d.logTiers.series.map((s) => ({ seriesname: s.name, data: values(s.data) })),
      },
    },
    table: multiTable("Requests per second by tier across quarters.", "Quarter", d.logTiers.categories, d.logTiers.series, num),
  };
};

const logStacked: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { xAxisName: "Quarter", yAxisName: "Storage (TB, log scale)", logBase: "10", numberSuffix: " TB" }),
        categories: categories(d.storage.categories),
        dataset: d.storage.series.map((s) => ({ seriesname: s.name, data: values(s.data) })),
      },
    },
    table: multiTable("Storage by tier across quarters (TB).", "Quarter", d.storage.categories, d.storage.series, num),
  };
};

const inverse: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Month",
          yAxisName: "Response time (ms), lower is better",
          numberSuffix: " ms",
          ...(LINE_LIKE.has(meta.type) ? lineStyle : {}),
          ...(AREA_LIKE.has(meta.type) ? areaStyle : {}),
        }),
        categories: categories(d.latency.categories),
        dataset: d.latency.series.map((s) => ({ seriesname: s.name, data: values(s.data) })),
      },
    },
    table: multiTable("Median response time by month (ms).", "Month", d.latency.categories, d.latency.series, (n) => `${n} ms`),
  };
};

const draggable: Builder = (ctx) => {
  const { meta, d } = ctx;
  const c = d.combo;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Month",
          yAxisName: "Revenue",
          numberPrefix: "$",
          ...(LINE_LIKE.has(meta.type) ? lineStyle : {}),
          ...(AREA_LIKE.has(meta.type) ? { ...areaStyle, drawAnchors: "1", anchorRadius: "5" } : {}),
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
        }),
        categories: categories(c.categories),
        dataset: [
          { seriesname: "Actual", allowDrag: "0", data: values(c.revenue) },
          { seriesname: "Plan (drag to edit)", allowDrag: "1", data: values(c.target) },
        ],
      },
    },
    table: multiTable("Monthly revenue: actual and editable plan.", "Month", c.categories, [
      { name: "Actual", data: c.revenue },
      { name: "Plan", data: c.target },
    ]),
  };
};

const scroll: Builder = (ctx) => {
  const { meta, d } = ctx;
  const l = d.long;
  const isStacked = meta.type.includes("stacked");
  const line = meta.type === "scrollline2d";
  const area = meta.type === "scrollarea2d";
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Month",
          yAxisName: "Revenue",
          numberPrefix: "$",
          numVisiblePlot: "12",
          scrollheight: "8",
          flatScrollBars: "1",
          scrollShowButtons: "0",
          ...(isStacked ? { showSum: "0" } : {}),
          ...(line ? lineStyle : {}),
          ...(area ? areaStyle : {}),
        }),
        categories: categories(l.categories),
        dataset: [
          { seriesname: "Online", data: values(l.online) },
          { seriesname: "Stores", data: values(l.stores) },
        ],
      },
    },
    table: multiTable("Monthly revenue by sales channel over 24 months.", "Month", l.categories, [
      { name: "Online", data: l.online },
      { name: "Stores", data: l.stores },
    ]),
  };
};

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
