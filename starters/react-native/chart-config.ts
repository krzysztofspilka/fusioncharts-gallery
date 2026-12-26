import { LIGHT } from "./look";
import { SOLAR, YEARS } from "./solar";

export interface SolarChartProps {
  year: number;
  look: typeof LIGHT;
}

/** The same chart for a phone and for the web: what it is, how it looks and what it shows. */
export function chartConfig({ year, look }: SolarChartProps) {
  return {
    type: "pie3d",
    width: "100%",
    height: "380",
    dataFormat: "json",
    dataSource: {
      chart: {
        theme: "fusion",
        baseFont: "system-ui, sans-serif",
        legendItemFont: "system-ui, sans-serif",
        legendItemFontSize: "13",
        legendNumColumns: "2",
        legendItemFontColor: look.text,
        toolTipBgColor: look.card,
        toolTipColor: look.text,
        toolTipBorderColor: look.border,
        bgColor: look.card,
        numberSuffix: " TWh",
        decimals: "0",
        showLabels: "0",
        showValues: "0",
        showLegend: "1",
        enableRotation: "1",
      },
      data: SOLAR.map(({ name, twh }, i) => ({ label: name, value: twh[YEARS.indexOf(year)], color: look.series[i] })),
    },
  };
}
