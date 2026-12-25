"use client";

import { Chart } from "../chart/Chart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

const source = {
  chart: { numberSuffix: " TWh", showValues: "0" },
  data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[YEARS.indexOf(LAST_YEAR)] })),
};

/** Nothing here is about themes. The chart reads its colors from the page. */
export function SolarChart() {
  return <Chart type="column2d" source={source} height={360} label={`Solar electricity by country in ${LAST_YEAR}`} />;
}
