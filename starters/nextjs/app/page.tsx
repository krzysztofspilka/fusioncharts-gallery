import { SolarChart } from "./SolarChart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

/** Runs on the server. The text and the data arrive with the page, not in a JavaScript file. */
export default function Page() {
  const total = SOLAR.reduce((sum, { twh }) => sum + twh[YEARS.indexOf(LAST_YEAR)], 0);
  return (
    <main>
      <h1>Solar electricity by country</h1>
      <p>
        These {SOLAR.length} countries made {Math.round(total).toLocaleString("en-US")} terawatt-hours in {LAST_YEAR}.
      </p>
      <SolarChart countries={SOLAR} years={YEARS} />
    </main>
  );
}
