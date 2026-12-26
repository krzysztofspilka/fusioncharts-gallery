import { useState } from "react";
import type { Cell } from "../server/db";
import { Chart } from "./chart/Chart";
import { useApi } from "./use-api";
import { usePhone } from "./use-phone";

const STEPS = [10, 25, 50, 75, 100];

export function App() {
  const [since, setSince] = useState(2014);
  const cells = useApi<Cell[]>(`/api/heat?since=${since}`);
  const phone = usePhone();

  return (
    <main>
      <h1>How close each year came to the best one</h1>
      <div className="card">
        <p>
          <label>
            Since <input type="range" min={2014} max={2020} value={since} onChange={(event) => setSince(Number(event.target.value))} /> {since}
          </label>
        </p>
        {cells && (
          <Chart
            type="heatmap"
            height={420}
            label={`Solar electricity by country and year since ${since}, as a share of each country's best year`}
            source={({ paletteColors, bgColor }) => {
              const colors = paletteColors.split(",");
              const scale = [colors[2], colors[1], colors[6], colors[3], colors[4]];
              return {
                chart: { showValues: phone ? "0" : "1", numberSuffix: "%", plotBorderColor: bgColor, plotBorderThickness: "2", mapByCategory: "0", valueFontColor: "#14161d" },
                dataset: [{ data: cells.map(({ country, year, share }) => ({ rowid: country, columnid: String(year), value: share })) }],
                colorrange: { gradient: "0", color: STEPS.map((max, i) => ({ code: scale[i], minvalue: i ? STEPS[i - 1] : 0, maxvalue: i === STEPS.length - 1 ? 101 : max, label: i ? `${STEPS[i - 1]} to ${max}%` : `Under ${max}%` })) },
              };
            }}
          />
        )}
      </div>
    </main>
  );
}
