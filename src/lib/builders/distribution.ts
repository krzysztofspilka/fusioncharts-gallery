import { categories, chart, PALETTE, str, table, type Builder } from "@/lib/builders/shared";

const GROUPS = ["Enterprise", "Mid-market", "SMB"];

const scatter: Builder = (ctx) => {
  const { meta, d } = ctx;
  const groups = GROUPS.map((name, gi) => ({
    name,
    points: d.xy.filter((_, i) => i % 3 === gi).map((p) => ({ x: p.x, y: Math.round((p.y + gi * 0.9) * 10) / 10 })),
  }));
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Monthly spend ($K)",
          yAxisName: "Conversion (%)",
          xAxisMinValue: "0",
          yAxisMinValue: "0",
          plotToolText: "<b>$seriesName</b><br/>$$xDataValue K, $yDataValue%",
        }),
        dataset: groups.map((g, gi) => ({
          seriesname: g.name,
          anchorRadius: "7",
          anchorBorderThickness: "2",
          anchorBgColor: PALETTE[gi],
          anchorBorderColor: PALETTE[gi],
          data: g.points.map((p, i) => ({ ...(meta.type === "selectscatter" ? { id: `${g.name}-${i}` } : {}), x: str(p.x), y: str(p.y) })),
        })),
      },
    },
    table: table(
      "Monthly spend versus conversion rate by segment.",
      ["Segment", "Spend ($K)", "Conversion (%)"],
      groups.flatMap((g) => g.points.map((p) => [g.name, str(p.x), p.y.toFixed(1)])),
    ),
  };
};

const bubble: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Spend ($K)",
          yAxisName: "ROI (x)",
          xAxisMinValue: "0",
          yAxisMinValue: "0",
          xAxisMaxValue: str(Math.ceil((Math.max(...d.bubble.map((b) => b.x)) * 1.25) / 10) * 10),
          yAxisMaxValue: str(Math.ceil(Math.max(...d.bubble.map((b) => b.y)) * 1.25)),
          plotFillAlpha: "80",
          drawQuadrant: "0",
          plotToolText: "<b>$seriesName</b><br/>Spend $xDataValueK, ROI $yDataValuex, Reach $zDataValueK",
        }),
        dataset: d.bubble.map((b, i) => ({
          seriesname: b.name,
          color: PALETTE[i % PALETTE.length],
          data: [{ x: str(b.x), y: str(b.y), z: str(b.z) }],
        })),
      },
    },
    table: table(
      "Channel spend, ROI and reach.",
      ["Channel", "Spend ($K)", "ROI (x)", "Reach (K)"],
      d.bubble.map((b) => [b.name, str(b.x), b.y.toFixed(1), str(b.z)]),
    ),
  };
};

const boxPlot: Builder = (ctx) => {
  const { meta, d } = ctx;
  const boxes = d.multi.categories.map((q, i) => {
    const mid = Math.round(d.multi.series[0].data[i] / 10_000);
    const spread = [-21, -8, 0, 8, 25].map((o) => mid + Math.round(o * (1 + i * 0.1)));
    return { name: q, v: spread };
  });
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { xAxisName: "Quarter", yAxisName: "Deal size ($K)", numberPrefix: "$", numberSuffix: "K" }),
        categories: categories(boxes.map((b) => b.name)),
        dataset: [{ seriesname: "Deals", data: boxes.map((b) => ({ value: b.v.join(",") })) }],
      },
    },
    table: table(
      "Deal-size distribution per quarter.",
      ["Quarter", "Min", "Q1", "Median", "Q3", "Max"],
      boxes.map((b) => [b.name, ...b.v.map((v) => `$${v}K`)]),
    ),
  };
};

const errorBar: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Variant",
          yAxisName: "Conversion rate",
          numberSuffix: "%",
          errorBarColor: ctx.skin.labelFontColor,
          errorBarThickness: "2",
          errorBarWidth: "8",
          halfErrorBar: "0",
          showValues: "1",
          plotToolText: "<b>$label</b><br/>Conversion: $dataValue%",
        }),
        categories: categories(d.errorBars.map((e) => e.label)),
        dataset: [{ seriesname: "Conversion", data: d.errorBars.map((e) => ({ value: str(e.value), errorValue: str(e.err) })) }],
      },
    },
    table: table(
      "A/B/n conversion rate with confidence interval per variant.",
      ["Variant", "Conversion", "± CI"],
      d.errorBars.map((e) => [e.label, `${e.value}%`, `±${e.err}`]),
    ),
  };
};

const errorLine: Builder = (ctx) => {
  const { meta, d } = ctx;
  const e = d.errorTrend;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Month",
          yAxisName: "Response time (ms)",
          numberSuffix: " ms",
          lineThickness: "2.5",
          anchorRadius: "4",
          errorBarColor: ctx.skin.labelFontColor,
          errorBarAlpha: "70",
          errorBarWidth: "8",
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue ms ± $errorDataValue",
        }),
        categories: categories(e.categories),
        dataset: e.series.map((s) => ({
          seriesname: s.name,
          data: s.data.map((v, i) => ({ value: str(v), errorValue: str(s.err[i]) })),
        })),
      },
    },
    table: table(
      "Mean response time with standard deviation by month.",
      ["Month", ...e.series.map((s) => s.name)],
      e.categories.map((m, i) => [m, ...e.series.map((s) => `${s.data[i]} ± ${s.err[i]} ms`)]),
    ),
  };
};

const errorScatter: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Line speed (units / min)",
          yAxisName: "Yield (%)",
          numberSuffix: "%",
          xAxisMinValue: "10",
          yAxisMinValue: "40",
          errorBarColor: ctx.skin.labelFontColor,
          errorBarAlpha: "70",
          anchorRadius: "6",
          plotToolText: "<b>$seriesName</b><br/>Speed $xDataValue, Yield $yDataValue",
        }),
        dataset: d.errorPoints.map((s, i) => ({
          seriesname: s.name,
          anchorBgColor: PALETTE[i],
          anchorBorderColor: PALETTE[i],
          data: s.points.map(([x, y, h, v]) => ({
            x: str(x),
            y: str(y),
            horizontalErrorValue: str(h),
            verticalErrorValue: str(v),
          })),
        })),
      },
    },
    table: table(
      "Line speed against yield, with measurement error.",
      ["Line", "Speed", "Yield", "± speed", "± yield"],
      d.errorPoints.flatMap((s) => s.points.map(([x, y, h, v]) => [s.name, str(x), `${y}%`, `±${h}`, `±${v}%`])),
    ),
  };
};

export const distributionBuilders: Record<string, Builder> = {
  scatter,
  selectscatter: scatter,
  zoomscatter: scatter,
  bubble,
  boxandwhisker2d: boxPlot,
  errorbar2d: errorBar,
  errorline: errorLine,
  errorscatter: errorScatter,
};
