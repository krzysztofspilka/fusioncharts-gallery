import { useState } from "react";
import { Chart } from "./chart/Chart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

export function App() {
  const [year, setYear] = useState(LAST_YEAR);
  const source = {
    chart: { numberSuffix: " TWh", showValues: "0" },
    data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[YEARS.indexOf(year)] })),
  };
  return (
    <main>
      <h1>Solar electricity by country</h1>
      <div className="card">
        <p>
          <label>
            Year <input type="range" min={YEARS[0]} max={LAST_YEAR} value={year} onChange={(event) => setYear(Number(event.target.value))} /> {year}
          </label>
        </p>
        <Chart type="column2d" source={source} height={360} label={`Solar electricity by country in ${year}`} />
      </div>
    </main>
  );
}
