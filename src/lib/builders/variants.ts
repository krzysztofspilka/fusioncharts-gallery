import { categories, chart, money, PALETTE, str, surface, table, values, type Builder } from "@/lib/builders/shared";

const negative: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Month",
          yAxisName: "Net profit / loss",
          numberPrefix: "$",
          formatNumberScale: "1",
          setAdaptiveYMin: "0",
          showValues: "1",
          placeValuesInside: "0",
          valueFontBold: "1",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: d.netProfit.map((p) => ({ label: p.label, value: str(p.value), color: p.value >= 0 ? PALETTE[6] : PALETTE[4] })),
      },
    },
    table: table("Monthly net profit / loss.", ["Month", "Net profit / loss"], d.netProfit.map((p) => [p.label, money(p.value)])),
  };
};

const labels: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Channel",
          yAxisName: "Revenue",
          numberPrefix: "$",
          formatNumberScale: "1",
          showValues: "1",
          placeValuesInside: "1",
          rotateValues: "0",
          valueFontColor: "#ffffff",
          valueFontBold: "1",
          valueFontSize: "12",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: d.single.map((s) => ({ label: s.label, value: str(s.value) })),
      },
    },
    table: table("Revenue by acquisition channel.", ["Channel", "Revenue"], d.single.map((s) => [s.label, money(s.value)])),
  };
};

const rotated: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Country",
          yAxisName: "Revenue",
          numberPrefix: "$",
          formatNumberScale: "1",
          labelDisplay: "rotate",
          slantLabel: "1",
          labelStep: "1",
          showValues: "0",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: d.countryRevenue.map((c) => ({ label: c.label, value: str(c.value) })),
      },
    },
    table: table("Revenue by country (12 markets).", ["Country", "Revenue"], d.countryRevenue.map((c) => [c.label, money(c.value)])),
  };
};

const styled: Builder = (ctx) => {
  const { meta, d, mode, skin } = ctx;
  const total = d.single.reduce((a, s) => a + s.value, 0);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberPrefix: "$",
          showPercentInTooltip: "1",
          showPercentValues: "1",
          showLabels: "1",
          enableSmartLabels: "1",
          manageLabelOverflow: "1",
          enableSlicing: "1",
          startingAngle: "235",
          usePlotGradientColor: "1",
          plotGradientColor: "#ffffff",
          plotFillAngle: "120",
          plotFillAlpha: "98",
          slicingDistance: "14",
          showPlotBorder: "1",
          plotBorderColor: surface(mode),
          plotBorderThickness: "1",
          smartLineThickness: "1",
          smartLineColor: skin.labelFontColor,
          smartLineAlpha: "60",
          labelDistance: "6",
          plotToolText: "<b>$label</b><br/>$value, $percentValue",
        }),
        data: d.single.map((s, i) => ({ label: s.label, value: str(s.value), ...(i === 0 ? { isSliced: "1" } : {}) })),
      },
    },
    table: table(
      "Share of revenue by channel.",
      ["Channel", "Revenue", "Share"],
      d.single.map((s) => [s.label, money(s.value), `${((s.value / total) * 100).toFixed(1)}%`]),
    ),
  };
};

const trendZones: Builder = (ctx) => {
  const { meta, d } = ctx;
  const u = d.uptime;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Quarter",
          yAxisName: "Uptime",
          numberSuffix: "%",
          yAxisMinValue: "95",
          yAxisMaxValue: "100",
          lineThickness: "2.5",
          anchorRadius: "4",
          anchorBorderThickness: "2",
          plotToolText: "<b>$seriesName</b><br/>$label: $dataValue%",
        }),
        categories: categories(u.categories),
        dataset: [{ seriesname: "Service uptime", data: values(u.data) }],
        trendlines: [
          {
            line: [
              { startValue: "99.9", endValue: "100", isTrendZone: "1", color: PALETTE[6], alpha: "12", displayValue: "SLA target", valueOnRight: "1" },
              { startValue: "99", endValue: "99.9", isTrendZone: "1", color: PALETTE[3], alpha: "10", displayValue: "At risk", valueOnRight: "1" },
            ],
          },
        ],
      },
    },
    table: table(
      "Service uptime per quarter against the SLA band.",
      ["Quarter", "Uptime", "SLA band"],
      u.categories.map((q, i) => {
        const v = u.data[i];
        return [q, `${v}%`, v >= 99.9 ? "On target" : v >= 99 ? "At risk" : "Below"];
      }),
    ),
  };
};

const pyramid: Builder = (ctx) => {
  const { meta, d } = ctx;
  const p = d.population;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          xAxisName: "Age band",
          yAxisName: "Population",
          plotSpacePercent: "10",
          showValues: "0",
          formatNumberScale: "1",
          numberScaleUnit: "K,M",
          numberScaleValue: "1000,1000",
          plotToolText: "<b>$seriesName, $label</b><br/>$dataValue",
        }),
        categories: categories(p.bands),
        dataset: [
          {
            seriesname: "Male",
            color: PALETTE[2],
            data: p.male.map((v, i) => ({ value: str(-v), toolText: `<b>Male, ${p.bands[i]}</b><br/>${v.toLocaleString("en-US")}` })),
          },
          {
            seriesname: "Female",
            color: PALETTE[4],
            data: p.female.map((v, i) => ({ value: str(v), toolText: `<b>Female, ${p.bands[i]}</b><br/>${v.toLocaleString("en-US")}` })),
          },
        ],
      },
    },
    table: table(
      "Population by age band and gender (absolute counts).",
      ["Age band", "Male", "Female"],
      p.bands.map((b, i) => [b, p.male[i].toLocaleString("en-US"), p.female[i].toLocaleString("en-US")]),
    ),
  };
};

export const variantBuilders: Record<string, Builder> = {
  negative,
  labels,
  rotated,
  styled,
  trendzones: trendZones,
  pyramid,
};
