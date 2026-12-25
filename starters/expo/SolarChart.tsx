"use dom";

import { Chart } from "./chart/Chart";
import { solarIn, YEARS } from "./solar";
import "./tokens.css";

interface Props {
  country: string;
  dark: boolean;
  /** Runs in the app, so it is async: the tap travels from the page to the phone. */
  onYear: (year: number) => Promise<void>;
  dom?: import("expo/dom").DOMProps;
}

/** A web page of its own inside the app, where the FusionCharts library feels at home. */
export default function SolarChart({ country, dark, onYear }: Props) {
  return (
    <div className={dark ? "dark" : undefined} style={{ background: "var(--card)" }}>
      <Chart
        type="column2d"
        height={360}
        label={`Solar electricity in ${country} from ${YEARS[0]} to ${YEARS.at(-1)}`}
        source={({ paletteColors }) => {
          const colors = paletteColors.split(",");
          return { chart: { numberSuffix: " TWh", showValues: "0" }, data: solarIn(country).twh.map((value, i) => ({ label: String(YEARS[i]), value, color: colors[i % colors.length] })) };
        }}
        onSelect={({ index }) => void onYear(YEARS[index])}
      />
    </div>
  );
}
