import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import type { ComponentType } from "react";
import wrapper from "react-fusioncharts";

// Vite hands over a CommonJS package whole, with the component under `default`. Other bundlers unpack it first.
const ReactFC = (wrapper as unknown as { default?: typeof wrapper }).default ?? wrapper;
ReactFC.fcRoot(FusionCharts, Charts, FusionTheme);

interface Props {
  /** A FusionCharts type, such as "column2d". */
  type: string;
  width: string;
  height: string;
  dataFormat: "json";
  dataSource: object;
}

/** The official component, with types for the props this app uses. */
export const FusionChart = ReactFC as unknown as ComponentType<Props>;
