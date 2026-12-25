import { useState } from "react";
import type { Answer } from "../server/db";
import { Chart } from "./chart/Chart";
import { useApi } from "./use-api";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Six colors of the palette that are easy to tell apart. */
const COLORS = [0, 1, 2, 3, 4, 6];

export function App() {
  const [since, setSince] = useState(1970);
  const answer = useApi<Answer>(`/api/days?since=${since}`);
  const decades = [...new Set(answer?.rows.map(({ decade }) => decade))];

  return (
    <main>
      <h1>How much longer than 24 hours a day is</h1>
      <div className="card">
        <p>
          <label>
            Since <input type="range" min={1970} max={2010} step={10} value={since} onChange={(event) => setSince(Number(event.target.value))} /> {since}
          </label>
        </p>
        {answer && (
          <>
            <Chart
              type="msspline"
              height={360}
              label="Average length of a day over 24 hours, by month, with a line for each decade"
              source={({ paletteColors }) => ({
                chart: { numberSuffix: " ms", showValues: "0", lineThickness: "3", drawAnchors: "0" },
                categories: [{ category: MONTHS.map((label) => ({ label })) }],
                dataset: decades.map((decade) => ({
                  seriesname: `${decade}s`,
                  // A decade keeps its color when the slider moves.
                  color: paletteColors.split(",")[COLORS[(decade - 1970) / 10]],
                  data: answer.rows.filter((row) => row.decade === decade).map(({ ms }) => ({ value: ms })),
                })),
              })}
            />
            <p>
              {answer.days.toLocaleString("en-US")} days averaged in {answer.took} ms
            </p>
          </>
        )}
      </div>
    </main>
  );
}
