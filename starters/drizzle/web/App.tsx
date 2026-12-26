import { useState } from "react";
import type { Step } from "../server/db";
import { Chart } from "./chart/Chart";
import { useApi } from "./use-api";
import { usePhone } from "./use-phone";

const COUNTRIES = ["Germany", "Spain", "Italy", "Brazil"];

export function App() {
  const [country, setCountry] = useState("Germany");
  const steps = useApi<Step[]>(`/api/steps/${country}`);
  const phone = usePhone();

  return (
    <main>
      <h1>What each year added</h1>
      <div className="card">
        <p>
          {COUNTRIES.map((name) => (
            <label key={name} style={{ display: "inline-block" }}>
              <input type="radio" name="country" checked={name === country} onChange={() => setCountry(name)} /> {name}
            </label>
          ))}
        </p>
        {steps && (
          <Chart
            type="waterfall2d"
            height={420}
            label={`Solar electricity in ${country}: the first year, and what each year after it added`}
            source={({ paletteColors }) => {
              const colors = paletteColors.split(",");
              return {
                chart: { numberSuffix: " TWh", showValues: phone ? "0" : "1", showSumAtEnd: "0", numVisiblePlot: steps.length },
                // The first column is the first year itself. The rest are the steps up or down from there.
                data: steps.map(({ year, twh, added }, i) => ({
                  label: String(year),
                  value: added ?? twh,
                  displayValue: added !== null && added > 0 ? `+${added}` : `${added ?? twh}`,
                  color: colors[i % colors.length],
                })),
              };
            }}
          />
        )}
      </div>
    </main>
  );
}
