/** Reads a color from tokens.css, so the chart and the page always match. */
const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A phone gets smaller words and no totals, so they fit above their years. */
const phone = matchMedia("(max-width: 40rem)");

/** A FusionCharts theme made of the page's own colors. The C# side asks for it by its name. */
const registerTheme = () =>
  FusionCharts.register("theme", {
    name: "page",
    theme: {
      base: {
        chart: {
          bgColor: color("--card"),
          bgAlpha: "100",
          canvasBgColor: color("--card"),
          canvasBgAlpha: "100",
          showBorder: "0",
          showCanvasBorder: "0",
          showShadow: "0",
          baseFont: "system-ui, sans-serif",
          baseFontSize: phone.matches ? "10" : "12",
          baseFontColor: color("--muted-foreground"),
          paletteColors: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => color(`--chart-${i}`)).join(),
          usePlotGradientColor: "0",
          plotBorderColor: color("--card"),
          plotBorderAlpha: "100",
          plotBorderThickness: "2",
          showValues: "0",
          showSum: phone.matches ? "0" : "1",
          showXAxisPercentValues: "0",
          divLineAlpha: "0",
          showAlternateHGridColor: "0",
          legendShadow: "0",
          legendBorderAlpha: "0",
          legendBgAlpha: "0",
          legendItemFontColor: color("--foreground"),
          legendIconScale: "1",
          toolTipBgColor: color("--popover"),
          toolTipColor: color("--popover-foreground"),
          toolTipBorderColor: color("--border"),
        },
      },
    },
  });

registerTheme();
// Draw again when the page switches between light and dark.
new MutationObserver(() => {
  registerTheme();
  const chart = FusionCharts("solar");
  chart.setChartData(chart.getChartData("json"), "json");
}).observe(document.documentElement, { attributeFilter: ["class"] });
