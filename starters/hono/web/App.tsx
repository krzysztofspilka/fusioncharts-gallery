import { hc, type InferResponseType } from "hono/client";
import { useEffect, useState } from "react";
import type { App as Api } from "../server/app";
import { Chart } from "./chart/Chart";

const { solar } = hc<Api>("/").api;
type Solar = InferResponseType<typeof solar.$get, 200>;

export function App() {
  const [from, setFrom] = useState(2014);
  const [data, setData] = useState<Solar>();

  useEffect(() => {
    let current = true;
    solar.$get({ query: { from: String(from) } }).then(async (response) => {
      if (response.ok && current) setData(await response.json());
    });
    return () => {
      current = false;
    };
  }, [from]);

  return (
    <main>
      <h1>Solar electricity, stacked by country</h1>
      <div className="card">
        <p>
          <label>
            From <input type="range" min={2014} max={2022} value={from} onChange={(event) => setFrom(Number(event.target.value))} /> {from}
          </label>
        </p>
        {data && (
          <Chart
            type="stackedarea2d"
            height={420}
            label={`Solar electricity in eight countries from ${from}`}
            source={{
              chart: { numberSuffix: " TWh", showValues: "0", plotFillAlpha: "85" },
              categories: [{ category: data.years.map((year) => ({ label: String(year) })) }],
              dataset: data.countries.map(({ name, twh }) => ({ seriesname: name, data: twh.map((value) => ({ value })) })),
            }}
          />
        )}
      </div>
    </main>
  );
}
