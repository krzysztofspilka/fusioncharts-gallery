import { useState } from "react";
import { Chart } from "../chart/Chart";
import { countryHistory } from "../data/sources";
import { SOLAR } from "../data/solar";
import { Choice } from "../ui/controls";

const COUNTRIES = SOLAR.slice(3).map(({ name }) => ({ value: name, label: name }));

export function SolarIsland({ country: first }: { country: string }) {
  const [country, setCountry] = useState(first);
  return (
    <div className="mt-4">
      <Choice label="Country" options={COUNTRIES} value={country} onChange={setCountry} />
      <div className="mt-4">
        <Chart type="column2d" source={countryHistory(country)} height={320} label={`Solar electricity in ${country} by year`} />
      </div>
    </div>
  );
}
