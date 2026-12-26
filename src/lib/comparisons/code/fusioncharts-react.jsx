import ReactFC from "react-fusioncharts";
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import NovaDark from "fusioncharts/themes/fusioncharts.theme.nova-dark";
import NovaLight from "fusioncharts/themes/fusioncharts.theme.nova-light";

ReactFC.fcRoot(FusionCharts, Charts, NovaDark, NovaLight);

const data = [
  { label: "Japan", value: 96.8 },
  { label: "Germany", value: 74.1 },
  { label: "Brazil", value: 70.7 },
  { label: "Spain", value: 58.3 },
  { label: "Italy", value: 36 },
];

export function SolarChart({ dark }) {
  const chart = {
    theme: dark ? "nova-dark" : "nova-light",
    yAxisName: "TWh",
    paletteColors: "#6d4bff, #28d9c5, #5b8def, #f5a623, #ff6b9d",
    bgAlpha: 0,
    showBorder: 0,
    chartLeftMargin: 0,
    chartRightMargin: 0,
    yAxisNamePadding: 0,
    labelFontSize: 11,
  };
  return (
    <ReactFC
      type="column2d"
      width="100%"
      height="100%"
      containerBackgroundOpacity={0}
      dataSource={{ chart, data }}
    />
  );
}
