import { useState } from "react";
import { Chart } from "./chart/Chart";
import { useApi } from "./use-api";
import { usePhone } from "./use-phone";

/** The answer of /api/growth, as `Growth` describes it in app/main.py. */
interface Growth {
  name: string;
  twh: number;
  times: number;
}

export function App() {
  const [since, setSince] = useState(2018);
  const growth = useApi<Growth[]>(`/api/growth?since=${since}`);
  const phone = usePhone();

  return (
    <main>
      <h1>How many times over solar has grown</h1>
      <div className="card">
        <p>
          <label>
            Since <input type="range" min={2018} max={2023} value={since} onChange={(event) => setSince(Number(event.target.value))} /> {since}
          </label>
        </p>
        {growth && (
          <Chart
            type="mscombidy2d"
            height={420}
            label={`Solar electricity in 2024, and how many times the output of ${since} that is`}
            source={({ paletteColors }) => {
              const colors = paletteColors.split(",");
              // Countries have no order between them, so the growth is a dot for each and not a line.
              return {
                chart: { showValues: "0", numberSuffix: " TWh", sNumberSuffix: "×", sYAxisMinValue: "0", plotFillAlpha: "90" },
                categories: [{ category: growth.map(({ name }) => ({ label: name })) }],
                dataset: [
                  { seriesname: "Made in 2024", data: growth.map(({ twh }, i) => ({ value: twh, color: colors[i % colors.length] })) },
                  { seriesname: `Times the output of ${since}`, parentYAxis: "S", renderAs: "line", lineThickness: "0", color: colors[4], anchorRadius: "7", anchorBgColor: colors[4], showValues: phone ? "0" : "1", data: growth.map(({ times }) => ({ value: times })) },
                ],
              };
            }}
          />
        )}
      </div>
    </main>
  );
}
