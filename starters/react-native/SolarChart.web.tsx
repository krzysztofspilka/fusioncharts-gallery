import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import type { ComponentType } from "react";
import ReactFC from "react-fusioncharts";
import { chartConfig, type SolarChartProps } from "./chart-config";

ReactFC.fcRoot(FusionCharts, Charts, FusionTheme);
const FusionChart = ReactFC as unknown as ComponentType<ReturnType<typeof chartConfig>>;

/** In a browser there is no web view to put the chart in, so the React component draws it right on the page. */
export function SolarChart(props: SolarChartProps) {
  return <FusionChart {...chartConfig(props)} />;
}
