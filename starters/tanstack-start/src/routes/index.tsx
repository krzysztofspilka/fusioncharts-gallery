import { createFileRoute, Link } from "@tanstack/react-router";
import { Chart } from "../chart/Chart";
import { SOLAR, solarIn, YEARS } from "../solar";

const titleFor = (country: string) => `${country}: solar electricity by year`;

export const Route = createFileRoute("/")({
  // People edit addresses by hand, so a name that is not in the data becomes one that is.
  validateSearch: (search) => ({ country: solarIn(String(search.country)).name }),
  loaderDeps: ({ search }) => ({ country: search.country }),
  loader: ({ deps }) => solarIn(deps.country),
  head: ({ loaderData }) => ({ meta: [{ title: loaderData && titleFor(loaderData.name) }] }),
  component: CountryPage,
});

function CountryPage() {
  const { name, twh } = Route.useLoaderData();
  const title = titleFor(name);
  const source = {
    chart: { numberSuffix: " TWh", showValues: "0" },
    data: YEARS.map((year, i) => ({ label: String(year), value: twh[i] })),
  };
  return (
    <main>
      <h1>{title}</h1>
      <div className="card">
        <nav aria-label="Countries" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem", marginBottom: "1rem" }}>
          {SOLAR.map((country) => (
            <Link key={country.code} to="/" search={{ country: country.name }} style={{ color: "inherit" }} activeProps={{ style: { fontWeight: 700 } }}>
              {country.name}
            </Link>
          ))}
        </nav>
        <Chart type="column2d" source={source} height={360} label={title} />
      </div>
    </main>
  );
}
