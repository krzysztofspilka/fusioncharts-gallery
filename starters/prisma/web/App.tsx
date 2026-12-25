import { useState } from "react";
import type { Regions } from "../server/db";
import { Chart } from "./chart/Chart";
import { useApi } from "./use-api";

export function App() {
  const [since, setSince] = useState(2016);
  const regions = useApi<Regions>(`/api/regions?since=${since}`);
  const years = regions?.[0].countries[0].output.map(({ year }) => String(year)) ?? [];

  return (
    <main>
      <h1>Solar electricity, by region and country</h1>
      <div className="card">
        <p>
          <label>
            Since <input type="range" min={2014} max={2020} value={since} onChange={(event) => setSince(Number(event.target.value))} /> {since}
          </label>
        </p>
        {regions && (
          <Chart
            type="msstackedcolumn2d"
            height={420}
            label={`Solar electricity since ${since}: a column for each region, stacked by country`}
            source={{
              chart: { numberSuffix: " TWh", showValues: "0", showSum: "0" },
              categories: [{ category: years.map((label) => ({ label })) }],
              // One column for each region, and one layer in it for each country.
              dataset: regions.map(({ countries }) => ({ dataset: countries.map(({ name, output }) => ({ seriesname: name, data: output.map(({ twh }) => ({ value: twh })) })) })),
            }}
          />
        )}
      </div>
    </main>
  );
}
