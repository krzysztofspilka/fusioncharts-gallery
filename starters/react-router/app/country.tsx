import { data, NavLink } from "react-router";
import type { Route } from "./+types/country";
import { Chart } from "./chart/Chart";
import { SOLAR, YEARS } from "./solar";

/** Runs on the server, so the browser gets one country's figures and not the whole file. */
export function loader({ params }: Route.LoaderArgs) {
  const country = SOLAR.find(({ name }) => name === params.country);
  if (!country) throw data(null, { status: 404, statusText: "No such country" });
  return { country, years: YEARS, names: SOLAR.map(({ name }) => name) };
}

export default function CountryPage({ loaderData: { country, years, names } }: Route.ComponentProps) {
  const title = `${country.name}: solar electricity by year`;
  const source = {
    chart: { numberSuffix: " TWh", showValues: "0" },
    data: years.map((year, i) => ({ label: String(year), value: country.twh[i] })),
  };
  return (
    <main>
      <title>{title}</title>
      <h1>{title}</h1>
      <div className="card">
        <nav aria-label="Countries" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem", marginBottom: "1rem" }}>
          {names.map((name) => (
            <NavLink key={name} to={`/countries/${name}`} style={({ isActive }) => ({ color: "inherit", fontWeight: isActive ? 700 : 400 })}>
              {name}
            </NavLink>
          ))}
        </nav>
        <Chart type="column2d" source={source} height={360} label={title} />
      </div>
    </main>
  );
}
