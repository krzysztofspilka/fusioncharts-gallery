const rows = JSON.parse(document.querySelector("#rows").textContent);

/** Reads a color from tokens.css, so the chart and the page always match. */
const color = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

/** A phone gets a taller chart with smaller names, so they fit their tiles. */
const phone = matchMedia("(max-width: 40rem)");

/** A tile's size is the electricity, and its color is the growth on the year before. */
function dataSource() {
  return {
    chart: {
      theme: "fusion",
      algorithm: "squarified",
      bgColor: color("--card"),
      baseFont: "system-ui, sans-serif",
      baseFontColor: color("--muted-foreground"),
      toolTipBgColor: color("--popover"),
      toolTipColor: color("--popover-foreground"),
      toolTipBorderColor: color("--border"),
      plotBorderColor: color("--card"),
      plotBorderThickness: "2",
      showParent: "0",
      showChildLabels: "1",
      showNavigationBar: "0",
      chartTopMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      labelFont: "system-ui, sans-serif",
      labelFontColor: "#14161d",
      labelFontSize: phone.matches ? "11" : "14",
      labelGlow: "0",
      legendCaption: "Growth on the year before",
      legendCaptionFont: "system-ui, sans-serif",
      legendCaptionFontSize: "13",
      legendCaptionFontColor: color("--muted-foreground"),
      legendItemFont: "system-ui, sans-serif",
      legendItemFontColor: color("--foreground"),
      plotToolText: "<b>$label</b><br>$dataValue TWh<br>$sValue% growth",
    },
    data: [{ label: "Solar electricity", fillColor: color("--card"), data: rows.map(({ country, twh, growth }) => ({ label: country, value: twh, sValue: Math.round(growth) })) }],
    colorRange: {
      mapByPercent: "0",
      gradient: "1",
      minValue: "0",
      code: color("--chart-3"),
      startLabel: "0%",
      endLabel: "100%",
      color: [
        { code: color("--chart-2"), maxValue: "20" },
        { code: color("--chart-4"), maxValue: "40" },
        { code: color("--chart-5"), maxValue: "100" },
      ],
    },
  };
}

let chart;
function draw() {
  chart?.dispose();
  chart = new FusionCharts({ type: "treemap", renderAt: "chart", width: "100%", height: "100%", dataFormat: "json", dataSource: dataSource() });
  chart.render();
}

draw();
// Draw again when the page switches between light and dark.
new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["class"] });
