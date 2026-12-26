/** Reads a color from tokens.css, so the charts and the page always match. */
const color = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

/** A small area without axes. The rows come from the tile, where the partial put them. */
const dataSource = ({ dataset }) => ({
  chart: {
    theme: "fusion",
    bgColor: color("--card"),
    canvasBgColor: color("--card"),
    baseFont: "system-ui, sans-serif",
    toolTipBgColor: color("--popover"),
    toolTipColor: color("--popover-foreground"),
    toolTipBorderColor: color("--border"),
    paletteColors: color(`--chart-${dataset.color}`),
    plotFillAlpha: "40",
    showPlotBorder: "1",
    plotBorderColor: color(`--chart-${dataset.color}`),
    plotBorderAlpha: "100",
    plotBorderThickness: "2",
    drawAnchors: "0",
    showLabels: "0",
    showYAxisValues: "0",
    numDivLines: "0",
    divLineAlpha: "0",
    showZeroPlane: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
    chartTopMargin: "0",
    chartBottomMargin: "30",
    canvasPadding: "0",
    plotToolText: "$label: <b>$value TWh</b>",
  },
  data: JSON.parse(dataset.outputs),
});

const tiles = [...document.querySelectorAll("[data-outputs]")];
const charts = tiles.map((tile) => new FusionCharts({ type: "splinearea", renderAt: tile, width: "100%", height: "100%", dataFormat: "json", dataSource: dataSource(tile) }));
for (const chart of charts) chart.render();

// Color them again when the page switches between light and dark.
new MutationObserver(() => charts.forEach((chart, i) => chart.setChartData(dataSource(tiles[i]), "json"))).observe(document.documentElement, { attributeFilter: ["class"] });
