import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs";
import { NuqsAdapter } from "nuqs/adapters/react";
import { useState } from "react";
import { Chart } from "../chart/Chart";
import { SOLAR, YEARS, solarIn } from "../data/solar";
import { Action, Choice, Range } from "../ui/controls";

const TYPES = [
  { value: "column2d", label: "Columns" },
  { value: "spline", label: "Line" },
  { value: "area2d", label: "Area" },
] as const;
const COUNTRIES = SOLAR.slice(3).map(({ name }) => name);

/** The whole view lives in the address: /page?country=Italy&chart=area2d&from=2018 */
const view = {
  country: parseAsStringLiteral(COUNTRIES).withDefault("Spain"),
  chart: parseAsStringLiteral(TYPES.map(({ value }) => value)).withDefault("column2d"),
  from: parseAsInteger.withDefault(YEARS[0]),
};

export function SharedView() {
  return (
    <NuqsAdapter>
      <View />
    </NuqsAdapter>
  );
}

function View() {
  const [{ country, chart, from }, setView] = useQueryStates(view, { history: "replace" });
  const [copied, setCopied] = useState(false);
  const { twh } = solarIn(country);
  const rows = YEARS.map((year, i) => ({ label: String(year), value: twh[i] })).filter(({ label }) => Number(label) >= from);

  const copy = async () => {
    await navigator.clipboard.writeText(location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 text-foreground">
      <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <Choice label="Country" options={COUNTRIES.map((name) => ({ value: name, label: name }))} value={country} onChange={(next) => setView({ country: next })} />
        <Choice label="Chart type" options={TYPES} value={chart} onChange={(next) => setView({ chart: next })} />
        <Range label="From" value={from} min={YEARS[0]} max={YEARS[YEARS.length - 3]} onChange={(next) => setView({ from: next })} />
        <Action onClick={copy}>{copied ? "Copied" : "Copy link"}</Action>
      </div>
      <Chart type={chart} source={{ chart: { numberSuffix: " TWh", showValues: "0" }, data: rows }} height={340} label={`Solar electricity in ${country} from ${from}`} />
    </div>
  );
}
