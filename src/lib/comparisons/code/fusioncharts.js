import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import NovaDark from "fusioncharts/themes/fusioncharts.theme.nova-dark";
import NovaLight from "fusioncharts/themes/fusioncharts.theme.nova-light";

Charts(FusionCharts);
NovaDark(FusionCharts);
NovaLight(FusionCharts);

export function draw(box, dark) {
  return new FusionCharts({
    type: "column2d",
    renderAt: box,
    width: "100%",
    height: "100%",
    containerBackgroundOpacity: 0,
    dataSource: {
      chart: {
        theme: dark ? "nova-dark" : "nova-light",
        yAxisName: "TWh",
        paletteColors: "#6d4bff, #28d9c5, #5b8def, #f5a623, #ff6b9d",
        bgAlpha: 0,
        showBorder: 0,
        chartLeftMargin: 0,
        chartRightMargin: 0,
        yAxisNamePadding: 0,
        labelFontSize: 11,
      },
      data: [
        { label: "Japan", value: 96.8 },
        { label: "Germany", value: 74.1 },
        { label: "Brazil", value: 70.7 },
        { label: "Spain", value: 58.3 },
        { label: "Italy", value: 36 },
      ],
    },
  }).render();
}
