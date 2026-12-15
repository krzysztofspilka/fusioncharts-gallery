import { ganttDate, shortDate } from "@/lib/data";
import { categories, chart, money, PALETTE, str, table, values, type Builder } from "@/lib/builders/shared";

const candlestick: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Session",
          yAxisName: "Price",
          numberPrefix: "$",
          bearBorderColor: PALETTE[4],
          bearFillColor: PALETTE[4],
          bullBorderColor: PALETTE[6],
          bullFillColor: PALETTE[6],
          plotToolText: "O $open, H $high, L $low, C $close",
        }),
        categories: [{ category: d.ohlc.map((_, i) => ({ label: `S${i + 1}`, x: str(i + 1) })) }],
        dataset: [{ data: d.ohlc.map((o, i) => ({ x: str(i + 1), open: str(o.o), high: str(o.h), low: str(o.l), close: str(o.c) })) }],
      },
    },
    table: table(
      "Open / high / low / close per session.",
      ["Session", "Open", "High", "Low", "Close"],
      d.ohlc.map((o, i) => [`S${i + 1}`, `$${o.o}`, `$${o.h}`, `$${o.l}`, `$${o.c}`]),
    ),
  };
};

const kagi: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Trading day",
          yAxisName: "Close",
          numberPrefix: "$",
          reversalPercentage: "2",
          rallyColor: PALETTE[6],
          declineColor: PALETTE[4],
          rallyThickness: "3",
          declineThickness: "1.5",
          showValues: "0",
          labelStep: "5",
        }),
        data: d.kagi.map((p) => ({ label: p.label, value: str(p.value) })),
      },
    },
    table: table("Daily closing price (40 sessions).", ["Day", "Close"], d.kagi.map((p) => [p.label, `$${p.value.toFixed(2)}`])),
  };
};

const waterfall: Builder = (ctx) => {
  const { meta, d, skin } = ctx;
  const net = d.waterfall.reduce((a, s) => a + s.value, 0);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          yAxisName: "USD",
          numberPrefix: "$",
          showValues: "1",
          connectorColor: skin.labelFontColor,
          connectorAlpha: "40",
          plotFillAlpha: "90",
          showSumAtEnd: "0",
        }),
        data: [
          ...d.waterfall.map((s) => ({ label: s.label, value: str(s.value), color: s.value >= 0 ? PALETTE[6] : PALETTE[7] })),
          { label: "Net profit", isSum: "1", color: PALETTE[0] },
        ],
      },
    },
    table: table("Additive bridge from revenue to net profit.", ["Step", "Amount"], [
      ...d.waterfall.map((s) => [s.label, money(s.value)]),
      ["Net profit", money(net)],
    ]),
  };
};

const zoomLine: Builder = (ctx) => {
  const { meta, d } = ctx;
  const l = d.long;
  const dual = meta.type === "zoomlinedy";
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Month",
          numberPrefix: "$",
          lineThickness: "2",
          ...(dual ? { pYAxisName: "Revenue", sYAxisName: "Conversion rate", sNumberSuffix: "%" } : { yAxisName: "Revenue" }),
        }),
        categories: categories(l.categories),
        dataset: dual
          ? [
              { seriesname: "Online revenue", data: values(l.online) },
              { seriesname: "Conversion %", parentYAxis: "S", data: values(l.conversion) },
            ]
          : [
              { seriesname: "Online", data: values(l.online) },
              { seriesname: "Stores", data: values(l.stores) },
            ],
      },
    },
    table: table(
      "Monthly revenue over 24 months.",
      dual ? ["Month", "Online revenue", "Conversion"] : ["Month", "Online", "Stores"],
      l.categories.map((m, i) => (dual ? [m, money(l.online[i]), `${l.conversion[i]}%`] : [m, money(l.online[i]), money(l.stores[i])])),
    ),
  };
};

const timeSeries: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: { theme: mode === "dark" ? "candy" : "fusion" },
        caption: { text: "" },
        extensions: { customrangeselector: { enabled: "0" } },
        yaxis: [{ plot: { value: "Active users", type: "line" }, title: "Active users" }],
      },
      timeseries: {
        schema: [
          { name: "Date", type: "date", format: "%Y-%m-%d" },
          { name: "Active users", type: "number" },
        ],
        rows: d.timeSeries,
        plot: "Active users",
      },
    },
    table: table("Active users over time (first 8 of 120 rows).", ["Date", "Active users"], d.timeSeries.slice(0, 8).map(([date, v]) => [date, str(v)])),
  };
};

const gantt: Builder = (ctx) => {
  const { meta, d, mode, skin } = ctx;
  const headerBg = mode === "dark" ? "#1b1e27" : "#f1f3f8";
  const headerFg = mode === "dark" ? "#e8ebf2" : "#14161d";
  const grid = mode === "dark" ? "#2a2f3c" : "#e2e6ee";
  const months = [
    ["01/01/2026", "01/31/2026", "Jan"],
    ["02/01/2026", "02/28/2026", "Feb"],
    ["03/01/2026", "03/31/2026", "Mar"],
    ["04/01/2026", "04/30/2026", "Apr"],
    ["05/01/2026", "05/31/2026", "May"],
    ["06/01/2026", "06/30/2026", "Jun"],
  ];
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          dateFormat: "mm/dd/yyyy",
          ganttPaneDuration: "6",
          ganttPaneDurationUnit: "m",
          ganttWidthPercent: "78",
          categoryBgColor: headerBg,
          gridColor: grid,
          gridResizeBarColor: grid,
          gridResizeBarThickness: "1",
          altHGridColor: mode === "dark" ? "#ffffff" : "#0b0c10",
          altHGridAlpha: "4",
          canvasBorderAlpha: "0",
          showTaskName: "0",
          taskBarRoundRadius: "3",
        }),
        categories: [
          {
            bgColor: headerBg,
            fontColor: headerFg,
            fontSize: "12",
            isBold: "1",
            align: "center",
            category: [
              { start: "01/01/2026", end: "03/31/2026", label: "Q1 2026", bgColor: headerBg, fontColor: headerFg },
              { start: "04/01/2026", end: "06/30/2026", label: "Q2 2026", bgColor: headerBg, fontColor: headerFg },
            ],
          },
          {
            bgColor: headerBg,
            fontColor: skin.labelFontColor,
            fontSize: "11",
            align: "center",
            category: months.map(([start, end, label]) => ({ start, end, label, bgColor: headerBg, fontColor: skin.labelFontColor })),
          },
        ],
        processes: {
          headerText: "Workstream",
          headerBgColor: headerBg,
          headerFontColor: headerFg,
          headerFontSize: "12",
          headerVAlign: "middle",
          headerAlign: "left",
          bgColor: headerBg,
          fontColor: skin.valueFontColor,
          fontSize: "12",
          align: "left",
          process: d.gantt.map((t, i) => ({ label: t.process, id: str(i + 1), bgColor: headerBg, fontColor: skin.valueFontColor })),
        },
        tasks: {
          task: d.gantt.map((t, i) => ({
            processId: str(i + 1),
            label: t.task,
            start: ganttDate(t.start),
            end: ganttDate(t.end),
            id: `t${i + 1}`,
            color: PALETTE[[0, 2, 3, 6][i % 4]],
          })),
        },
      },
    },
    table: table("Tasks by workstream.", ["Workstream", "Task", "Start", "End"], d.gantt.map((t) => [t.process, t.task, shortDate(t.start), shortDate(t.end)])),
  };
};

export const timeBuilders: Record<string, Builder> = {
  candlestick,
  kagi,
  waterfall2d: waterfall,
  zoomline: zoomLine,
  zoomlinedy: zoomLine,
  timeseries: timeSeries,
  gantt,
};
