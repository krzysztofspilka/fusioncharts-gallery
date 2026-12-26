import FusionCharts from "fusioncharts";
import Widgets from "fusioncharts/fusioncharts.widgets";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import type { ComponentType } from "react";
import wrapper from "react-fusioncharts";

// Vite hands over a CommonJS package whole, with the component under `default`. Other bundlers unpack it first.
const ReactFC = (wrapper as unknown as { default?: typeof wrapper }).default ?? wrapper;
ReactFC.fcRoot(FusionCharts, Widgets, FusionTheme);

interface Props {
  /** A FusionCharts type, such as "angulargauge". */
  type: string;
  width: string;
  height: string;
  dataFormat: "json";
  dataSource: object;
}

/** The official component, with types for the props this app uses. */
export const FusionChart = ReactFC as unknown as ComponentType<Props>;
