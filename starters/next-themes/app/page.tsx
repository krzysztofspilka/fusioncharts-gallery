import { SolarChart } from "./SolarChart";
import { ThemeSwitch } from "./ThemeSwitch";
import { LAST_YEAR } from "./solar";

export default function Page() {
  return (
    <main>
      <h1>Solar electricity in {LAST_YEAR}</h1>
      <div className="card">
        <ThemeSwitch />
        <SolarChart />
      </div>
    </main>
  );
}
