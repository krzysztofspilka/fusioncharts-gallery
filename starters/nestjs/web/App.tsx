import { useEffect, useState } from "react";
import type { Ranking } from "../src/solar/solar.service";
import { Chart } from "./chart/Chart";
import type { ChartTheme } from "./chart/chart-theme";

export function App() {
  const [year, setYear] = useState(2024);
  const [ranking, setRanking] = useState<Ranking>();

  useEffect(() => {
    const request = new AbortController();
    fetch(`/api/solar?year=${year}`, { signal: request.signal })
      .then((response) => response.json())
      .then(setRanking)
      .catch(() => {}); // The reader moved on to another year.
    return () => request.abort();
  }, [year]);

  // The columns take the palette, and the line that adds them up takes one of its colors.
  const source = ({ paletteColors }: ChartTheme) => {
    const line = paletteColors.split(",")[4];
    return {
      chart: { numberSuffix: " TWh", showValues: "0", lineColor: line, anchorBgColor: line, anchorBorderColor: line },
      data: ranking?.countries.map(({ name, twh }) => ({ label: name, value: twh })),
    };
  };

  return (
    <main>
      <h1>Solar electricity in eight countries</h1>
      <div className="card">
        <p>
          <label>
            Year <input type="range" min={2014} max={2024} value={year} onChange={(event) => setYear(Number(event.target.value))} /> {year}
          </label>
        </p>
        {ranking && (
          <Chart
            type="pareto2d"
            height={420}
            label={`Solar electricity by country in ${ranking.year}, and the share they make together`}
            source={source}
          />
        )}
      </div>
    </main>
  );
}
