import axios from "axios";
import { useEffect, useState } from "react";
import { Chart } from "../chart/Chart";
import type { ChartTheme } from "../chart/chart-theme";
import { Choice } from "../ui/controls";
import { getCountry, type CountryData } from "./api";

const COUNTRIES = [
  { value: "china", label: "China" },
  { value: "japan", label: "Japan" },
  { value: "brazil", label: "Brazil" },
  { value: "atlantis", label: "Atlantis" },
];

export function CountryChart() {
  const [country, setCountry] = useState("brazil");
  const [data, setData] = useState<CountryData | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    // Picking another country stops a request that is still on its way.
    const request = new AbortController();
    getCountry(country, request.signal)
      .then((loaded) => {
        setData(loaded);
        setProblem("");
      })
      .catch((error: Error) => {
        if (!axios.isCancel(error)) setProblem(error.message);
      });
    return () => request.abort();
  }, [country]);

  const source = ({ paletteColors }: ChartTheme) => {
    const colors = paletteColors.split(",");
    return { chart: { numberSuffix: " TWh", showValues: "0" }, data: data?.years.map((year, i) => ({ label: String(year), value: data.twh[i], color: colors[i % colors.length] })) };
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 text-foreground">
      <Choice label="Country" options={COUNTRIES} value={country} onChange={setCountry} />
      <p role="status" className={problem ? "mt-4 rounded-lg border border-border bg-secondary px-4 py-3 text-sm" : "sr-only"}>
        {problem}
      </p>
      <h3 className="mb-3 mt-4 font-semibold">{data ? `Solar electricity in ${data.name}` : "Loading"}</h3>
      {data ? <Chart type="column2d" source={source} height={340} label={`Solar electricity in ${data.name} by year`} /> : <div aria-busy="true" className="h-85 animate-pulse rounded-lg bg-secondary" />}
    </div>
  );
}
