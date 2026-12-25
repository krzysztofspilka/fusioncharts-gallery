import { useState } from "react";
import { Chart } from "./Chart";
import { LAST_YEAR, SOLAR, YEARS, solarIn } from "./solar";

// Some people ask their system for less motion. They get charts that stand still, and so does the screenshot test.
const animation = matchMedia("(prefers-reduced-motion: reduce)").matches ? "0" : "1";
const look = { numberSuffix: " TWh", showValues: "0", animation };

export function App() {
  const [country, setCountry] = useState("Spain");
  const at = SOLAR.findIndex(({ name }) => name === country);

  return (
    <main style={{ display: "grid", gap: "1rem" }}>
      <h1>Solar electricity by country</h1>
      <section className="card">
        <h2>Every country in {LAST_YEAR}</h2>
        <p>Click a bar to pick a country</p>
        <Chart
          type="bar2d"
          label={`Solar electricity by country in ${LAST_YEAR}`}
          source={{ chart: look, data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[twh.length - 1] })) }}
          onSelect={({ label }) => setCountry(label)}
        />
      </section>
      <section className="card">
        <h2>{country}, year by year</h2>
        <Chart
          type="column2d"
          label={`Solar electricity in ${country} by year`}
          source={(theme) => ({
            chart: { ...look, paletteColors: theme.paletteColors.split(",")[at] },
            data: YEARS.map((year, i) => ({ label: String(year), value: solarIn(country).twh[i] })),
          })}
        />
      </section>
      <p>Source: Ember, checked against IRENA</p>
    </main>
  );
}
