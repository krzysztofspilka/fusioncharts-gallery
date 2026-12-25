import { keepPreviousData, QueryClient, QueryClientProvider, queryOptions, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { dataUrl } from "../data/url";
import { Choice } from "../ui/controls";
import { YearTable, type Year } from "./YearTable";

const COUNTRIES = ["germany", "spain", "italy", "france"].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));

const countryQuery = (country: string) =>
  queryOptions({
    queryKey: ["solar", country],
    queryFn: async ({ signal }) => {
      const response = await fetch(dataUrl(`solar/${country}.json`), { signal });
      if (!response.ok) throw new Error(`The data did not load: ${response.status}`);
      return (await response.json()) as { name: string; years: number[]; twh: number[] };
    },
    // One row for each year, with what it added over the year before.
    select: ({ name, years, twh }) => ({ name, rows: years.map((year, i): Year => ({ year, twh: twh[i], added: i ? Math.round((twh[i] - twh[i - 1]) * 10) / 10 : 0 })).slice(1) }),
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });

export function SolarExplorer() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Explorer />
    </QueryClientProvider>
  );
}

function Explorer() {
  const [country, setCountry] = useState("spain");
  const { data, error } = useQuery(countryQuery(country));

  return (
    <div className="text-foreground">
      <div className="mb-4">
        <Choice label="Country" options={COUNTRIES} value={country} onChange={setCountry} />
      </div>
      {error ? <p role="alert">{error.message}</p> : data ? <YearTable country={data.name} rows={data.rows} /> : <div aria-busy="true" className="h-125 animate-pulse rounded-xl bg-secondary" />}
    </div>
  );
}
