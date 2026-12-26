const slider = document.querySelector("#year");

/** Reads a color from tokens.css, so the chart and the page always match. */
const color = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

/** The chart's settings and its data, for the year on the slider. */
function dataSource() {
  const at = YEARS.indexOf(Number(slider.value));
  return {
    chart: {
      theme: "fusion",
      bgColor: color("--card"),
      baseFont: "system-ui, sans-serif",
      baseFontColor: color("--muted-foreground"),
      toolTipBgColor: color("--popover"),
      toolTipColor: color("--popover-foreground"),
      toolTipBorderColor: color("--border"),
      plotBorderColor: color("--card"),
      showPlotBorder: "1",
      numberSuffix: " TWh",
      showPercentValues: "0",
      is2D: "1",
      showLabels: "0",
      showValues: "0",
      showLegend: "1",
      legendItemFont: "system-ui, sans-serif",
      legendItemFontColor: color("--foreground"),
      legendItemFontSize: "12",
    },
    data: SOLAR.map(({ name, twh }, i) => ({ label: name, value: twh[at], color: color(`--chart-${i + 1}`) })).sort((a, b) => a.value - b.value),
  };
}

const chart = new FusionCharts({ type: "pyramid", renderAt: "chart", width: "100%", height: 420, dataFormat: "json", dataSource: dataSource() });
chart.render();

function update() {
  document.querySelector("output").value = slider.value;
  chart.setChartData(dataSource(), "json");
}

slider.addEventListener("input", update);
// Draw again when the page switches between light and dark.
new MutationObserver(update).observe(document.documentElement, { attributeFilter: ["class"] });
