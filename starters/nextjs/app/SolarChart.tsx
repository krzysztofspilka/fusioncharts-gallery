"use client";

import { useState } from "react";
import { Chart } from "../chart/Chart";
import type { Country } from "./solar";

export function SolarChart({ countries, years }: { countries: Country[]; years: number[] }) {
  const [picked, setPicked] = useState(0);
  const { name, twh } = countries[picked];
  const source = {
    chart: { numberSuffix: " TWh", showValues: "0" },
    data: years.map((year, i) => ({ label: String(year), value: twh[i] })),
  };
  return (
    <div className="card">
      <p>
        <label>
          Country{" "}
          <select value={picked} onChange={(event) => setPicked(Number(event.target.value))}>
            {countries.map((country, i) => (
              <option key={country.code} value={i}>
                {country.name}
              </option>
            ))}
          </select>
        </label>
      </p>
      <Chart type="column2d" source={source} height={360} label={`Solar electricity in ${name} by year`} />
    </div>
  );
}
