const { years, countries } = JSON.parse(document.querySelector("#table").textContent);

/** Reads a color from tokens.css, so the chart and the page always match. */
const color = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

/** One line for each country. The chart turns its axis over, so first place is at the top. */
function dataSource() {
  return {
    chart: {
      theme: "fusion",
      bgColor: color("--card"),
      canvasBgColor: color("--card"),
      baseFont: "system-ui, sans-serif",
      baseFontColor: color("--muted-foreground"),
      toolTipBgColor: color("--popover"),
      toolTipColor: color("--popover-foreground"),
      toolTipBorderColor: color("--border"),
      divLineColor: color("--border"),
      legendItemFont: "system-ui, sans-serif",
      legendItemFontColor: color("--foreground"),
      legendIconAlpha: "100",
      // An empty row above first place and below the last keeps their lines whole.
      yAxisMinValue: "0",
      yAxisMaxValue: String(countries.length + 1),
      numDivLines: String(countries.length),
      showLimits: "0",
      numberPrefix: "#",
      lineThickness: "3",
      drawAnchors: "1",
      anchorRadius: "5",
      showValues: "0",
      plotToolText: "<b>$seriesName</b><br>$dataValue in $label",
    },
    categories: [{ category: years.map((year) => ({ label: String(year) })) }],
    dataset: countries.map(({ country, places }, i) => {
      const own = color(`--chart-${i + 1}`);
      return { seriesName: country, color: own, anchorBgColor: own, anchorBorderColor: color("--card"), data: places.map((value) => ({ value })) };
    }),
  };
}

const chart = new FusionCharts({ type: "inversemsline", renderAt: "chart", width: "100%", height: "100%", dataFormat: "json", dataSource: dataSource() });
chart.render();
// Color it again when the page switches between light and dark.
new MutationObserver(() => chart.setChartData(dataSource(), "json")).observe(document.documentElement, { attributeFilter: ["class"] });
