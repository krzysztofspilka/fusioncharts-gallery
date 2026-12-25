import { keepPreviousData, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Chart } from "./chart/Chart";
import { queryClient, trpc } from "./trpc";

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Compare />
    </QueryClientProvider>
  );
}

function Compare() {
  const [before, setBefore] = useState(2019);
  const [after, setAfter] = useState(2024);
  const { data: years = [] } = useQuery(trpc.years.queryOptions());
  // Hover over `data`: its type comes from the server's code.
  const { data } = useQuery(trpc.compare.queryOptions({ before, after }, { placeholderData: keepPreviousData }));

  const picker = (label: string, value: number, pick: (year: number) => void) => (
    <label>
      {label}{" "}
      <select value={value} onChange={(event) => pick(Number(event.target.value))}>
        {years.map((year) => (
          <option key={year}>{year}</option>
        ))}
      </select>
    </label>
  );

  return (
    <main>
      <h1>Solar electricity, then and now</h1>
      <div className="card">
        <p>
          {picker("Compare", before, setBefore)} {picker("with", after, setAfter)}
        </p>
        {data && (
          <Chart
            type="msbar2d"
            height={420}
            label={`Solar electricity by country in ${before} and ${after}`}
            source={({ paletteColors }) => {
              const [, teal, , , pink] = paletteColors.split(",");
              return {
                chart: { numberSuffix: " TWh" },
                categories: [{ category: data.map(({ name }) => ({ label: name })) }],
                dataset: [
                  { seriesname: String(before), color: pink, data: data.map((country) => ({ value: country.before })) },
                  { seriesname: String(after), color: teal, data: data.map((country) => ({ value: country.after })) },
                ],
              };
            }}
          />
        )}
      </div>
    </main>
  );
}
