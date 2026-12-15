import { bands, categories, chart, PALETTE, str, table, values, type BuildContext, type Builder } from "@/lib/builders/shared";
import type { FeedSpec } from "@/lib/realtime";

const kpiTable = (ctx: BuildContext, value = ctx.d.gauge.value, label = ctx.d.gauge.label) =>
  table("Single KPI against its range.", ["Metric", "Value", "Range"], [[label, `${value}%`, `${ctx.d.gauge.min}–${ctx.d.gauge.max}%`]]);

const gaugeFeed = (start: number): FeedSpec => ({
  intervalMs: 1500,
  withLabel: false,
  series: [{ start, min: 35, max: 99, step: 6 }],
});

const angular: Builder = (ctx) => {
  const { meta, d, skin } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: str(d.gauge.min),
          upperLimit: str(d.gauge.max),
          numberSuffix: "%",
          showValue: "1",
          valueBelowPivot: "1",
          gaugeInnerRadius: "62%",
          majorTMNumber: "6",
          majorTMColor: skin.labelFontColor,
          majorTMAlpha: "40",
          tickValueDistance: "10",
          showGaugeBorder: "0",
          pivotRadius: "8",
          pivotFillColor: skin.valueFontColor,
        }),
        colorRange: { color: bands },
        dials: { dial: [{ value: str(d.gauge.value), bgColor: skin.valueFontColor, baseWidth: "8", radius: "82%" }] },
      },
    },
    table: kpiTable(ctx),
  };
};

const linear: Builder = (ctx) => {
  const { meta, d, skin } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: str(d.gauge.min),
          upperLimit: str(d.gauge.max),
          numberSuffix: "%",
          valueFontBold: "1",
          pointerOnLatestValue: "1",
          gaugeRoundRadius: "5",
          ticksBelowGauge: "1",
          majorTMNumber: "5",
          minorTMNumber: "0",
          majorTMColor: skin.labelFontColor,
          chartTopMargin: "16",
          chartBottomMargin: "16",
          showGaugeBorder: "0",
        }),
        colorRange: { color: bands },
        pointers: { pointer: [{ value: str(d.gauge.value) }] },
      },
    },
    table: kpiTable(ctx),
  };
};

const thermometer: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: str(d.gauge.min),
          upperLimit: str(d.gauge.max),
          numberSuffix: "%",
          thmFillColor: PALETTE[0],
          showGaugeBorder: "0",
          valueFontBold: "1",
        }),
        value: str(d.gauge.value),
      },
    },
    table: kpiTable(ctx),
  };
};

const bullet: Builder = (ctx) => {
  const { meta, d } = ctx;
  const vertical = meta.type === "vbullet";
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: str(d.gauge.min),
          upperLimit: str(d.gauge.max),
          numberSuffix: "%",
          showValue: "1",
          valueFontBold: "1",
          targetColor: PALETTE[7],
          targetThickness: "3",
          plotFillColor: PALETTE[0],
          plotFillPercent: vertical ? "45" : "55",
          showGaugeBorder: "0",
          chartTopMargin: "12",
          chartBottomMargin: "12",
          plotToolText: "SLA attainment: <b>$value%</b> vs target 90%",
        }),
        colorRange: { color: bands },
        value: str(d.gauge.value),
        target: "90",
      },
    },
    table: table("KPI measure against target.", ["Metric", "Value", "Target", "Range"], [[d.gauge.label, `${d.gauge.value}%`, "90%", `${d.gauge.min}–${d.gauge.max}%`]]),
  };
};

const led: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: str(d.gauge.min),
          upperLimit: str(d.gauge.max),
          numberSuffix: "%",
          showValue: "1",
          valueFontBold: "1",
          ledSize: "9",
          ledGap: "4",
          useSameFillColor: "0",
          useSameFillBgColor: "1",
          showGaugeBorder: "0",
          majorTMNumber: "6",
          chartTopMargin: "12",
          chartBottomMargin: "12",
        }),
        colorRange: { color: bands },
        value: str(d.gauge.value),
      },
    },
    table: kpiTable(ctx),
  };
};

const radialBar: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberSuffix: "%",
          upperLimit: "100",
          showLegend: "1",
          showValues: "1",
          valueFontBold: "1",
          plotToolText: "<b>$label</b><br/>$value% of OKRs complete",
        }),
        data: d.radial.map((r) => ({ label: r.label, value: str(r.value) })),
      },
    },
    table: table("OKR completion by team.", ["Team", "Complete"], d.radial.map((r) => [r.label, `${r.value}%`])),
  };
};

const sparkline: Builder = (ctx) => {
  const { meta, d, mode, skin } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberPrefix: "$",
          numberSuffix: "K",
          setAdaptiveYMin: "1",
          showOpenValue: "1",
          showCloseValue: "1",
          showHighLowValue: "1",
          highColor: PALETTE[6],
          lowColor: PALETTE[4],
          openColor: skin.labelFontColor,
          closeColor: PALETTE[0],
          lineColor: PALETTE[0],
          lineThickness: "2",
          anchorRadius: "2",
          periodLength: "4",
          periodColor: mode === "dark" ? "#1c2541" : "#eef1f7",
          periodAlpha: "12",
        }),
        dataset: [{ data: values(d.sparkLine) }],
      },
    },
    table: table("Monthly revenue trend (12 points).", ["Month", "Revenue"], d.sparkLine.map((v, i) => [`M${i + 1}`, `$${v}K`])),
  };
};

const sparkColumn: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberSuffix: "K",
          setAdaptiveYMin: "1",
          showHighLowValue: "1",
          plotFillColor: PALETTE[0],
          plotFillAlpha: "85",
          highColor: PALETTE[6],
          lowColor: PALETTE[4],
          periodLength: "4",
          periodColor: mode === "dark" ? "#1c2541" : "#eef1f7",
          periodAlpha: "12",
        }),
        dataset: [{ data: values(d.sparkColumn) }],
      },
    },
    table: table("Weekly signups (12 points).", ["Week", "Signups"], d.sparkColumn.map((v, i) => [`W${i + 1}`, `${v}K`])),
  };
};

const winLoss: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          winColor: PALETTE[6],
          lossColor: PALETTE[4],
          drawColor: PALETTE[3],
          scoreLessColor: mode === "dark" ? "#5b647a" : "#c7cdd9",
          plotFillAlpha: "90",
          showValue: "0",
        }),
        dataset: [{ data: d.winLoss.map((o) => ({ value: o })) }],
      },
    },
    table: table(
      "Weekly target outcome (met / missed / tied).",
      ["Week", "Outcome"],
      d.winLoss.map((o, i) => [`W${i + 1}`, o === "W" ? "Met" : o === "L" ? "Missed" : "Tied"]),
    ),
  };
};

const bulb: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: "0",
          upperLimit: "100",
          numberSuffix: "%",
          showValue: "1",
          valueFontBold: "1",
          is3D: "0",
          placeValuesInside: "1",
          plotToolText: "Health score: <b>$value%</b>",
        }),
        colorRange: {
          color: [
            { minValue: "0", maxValue: "60", code: PALETTE[7], label: "Critical" },
            { minValue: "60", maxValue: "85", code: PALETTE[3], label: "Degraded" },
            { minValue: "85", maxValue: "100", code: PALETTE[6], label: "Healthy" },
          ],
        },
        value: str(d.gauge.value),
      },
      feed: gaugeFeed(d.gauge.value),
    },
    table: kpiTable(ctx, d.gauge.value, "Service health score"),
  };
};

const cylinder: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          lowerLimit: "0",
          upperLimit: "100",
          numberSuffix: "%",
          cylFillColor: PALETTE[2],
          cylGlassColor: "#ffffff",
          cylRadius: "60",
          showValue: "1",
          valueFontBold: "1",
          showTickMarks: "1",
          showTickValues: "1",
          majorTMNumber: "6",
        }),
        value: str(d.storageLevel.value),
      },
      feed: { intervalMs: 1500, withLabel: false, series: [{ start: d.storageLevel.value, min: 20, max: 95, step: 5 }] },
    },
    table: kpiTable(ctx, d.storageLevel.value, d.storageLevel.label),
  };
};

const BLANK = (n: number) => Array.from({ length: n }, () => "");

function streaming(ctx: BuildContext, series: { name: string; data: number[]; feed: FeedSpec["series"][number]; secondary?: boolean }[], extra: Record<string, unknown>) {
  const { meta, d } = ctx;
  const stacked = meta.type.includes("stacked");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numDisplaySets: "16",
          showRealTimeValue: "0",
          labelDisplay: "rotate",
          slantLabel: "1",
          showLegend: series.length > 1 ? "1" : "0",
          ...(meta.type === "realtimeline" || meta.type === "realtimelinedy" ? { lineThickness: "2.5", anchorRadius: "3" } : {}),
          ...(meta.type.includes("area") ? { plotFillAlpha: "45", drawAnchors: "0" } : {}),
          ...(stacked ? { showSum: "0" } : {}),
          ...extra,
        }),
        categories: categories(BLANK(d.realtime.points)),
        dataset: series.map((s) => ({ seriesname: s.name, ...(s.secondary ? { parentYAxis: "S" } : {}), data: values(s.data) })),
      },
      feed: { intervalMs: 2000, withLabel: true, series: series.map((s) => s.feed) },
    },
    table: table(
      "Starting window of the live stream (new points arrive every 2 seconds).",
      ["Point", ...series.map((s) => s.name)],
      series[0].data.map((_, i) => [str(i + 1), ...series.map((s) => s.data[i].toLocaleString("en-US"))]),
    ),
  };
}

const realtimeSingle: Builder = (ctx) => {
  const r = ctx.d.realtime;
  return streaming(ctx, [{ name: "Active sessions", data: r.sessions, feed: { start: r.sessions.at(-1) ?? 350, min: 220, max: 480, step: 30 } }], {
    yAxisName: "Active sessions",
  });
};

const realtimeStacked: Builder = (ctx) => {
  const r = ctx.d.realtime;
  const web = r.sessions.map((v) => Math.round(v * 0.62));
  const mobile = r.sessions.map((v, i) => v - web[i]);
  return streaming(
    ctx,
    [
      { name: "Web", data: web, feed: { start: web.at(-1) ?? 220, min: 140, max: 300, step: 20 } },
      { name: "Mobile", data: mobile, feed: { start: mobile.at(-1) ?? 140, min: 80, max: 200, step: 15 } },
    ],
    { yAxisName: "Active sessions" },
  );
};

const realtimeDual: Builder = (ctx) => {
  const r = ctx.d.realtime;
  return streaming(
    ctx,
    [
      { name: "Active sessions", data: r.sessions, feed: { start: r.sessions.at(-1) ?? 350, min: 220, max: 480, step: 30 } },
      { name: "Latency (ms)", data: r.latency, secondary: true, feed: { start: r.latency.at(-1) ?? 150, min: 110, max: 240, step: 12 } },
    ],
    { pYAxisName: "Active sessions", sYAxisName: "Latency", sNumberSuffix: " ms" },
  );
};

const withFeed = (base: Builder): Builder => (ctx) => {
  const demo = base(ctx);
  return { ...demo, config: { ...demo.config, feed: gaugeFeed(ctx.d.gauge.value) } };
};

export const gaugeBuilders: Record<string, Builder> = {
  angulargauge: angular,
  hlineargauge: linear,
  thermometer,
  hbullet: bullet,
  vbullet: bullet,
  hled: led,
  vled: led,
  radialbar: radialBar,
  sparkline,
  sparkcolumn: sparkColumn,
  sparkwinloss: winLoss,
  bulb,
  cylinder,
  realtimeline: realtimeSingle,
  realtimearea: realtimeSingle,
  realtimecolumn: realtimeSingle,
  realtimestackedarea: realtimeStacked,
  realtimestackedcolumn: realtimeStacked,
  realtimelinedy: realtimeDual,
};

export const realtimeVariant = (base: Builder | undefined): Builder | undefined => (base ? withFeed(base) : undefined);
