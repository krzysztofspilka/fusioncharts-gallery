import { useEffect, useState } from "react";
import { chartTheme, watchTheme } from "./chart-theme";
import { FusionChart } from "./FusionChart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

const TYPES = { column2d: "Columns", bar2d: "Bars", pie2d: "Pie", doughnut2d: "Doughnut" };

export function App() {
  const [type, setType] = useState("column2d");
  const [theme, setTheme] = useState(() => chartTheme(document.body));
  useEffect(() => watchTheme(document.body, () => setTheme(chartTheme(document.body))), []);

  const round = type === "pie2d" || type === "doughnut2d";
  const source = {
    // A round chart names its slices in the legend, where a phone has room for them.
    chart: { ...theme, numberSuffix: " TWh", showValues: "0", showLabels: round ? "0" : "1", showLegend: "1", legendItemFontSize: "12", plotBorderColor: theme.bgColor },
    data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[YEARS.indexOf(LAST_YEAR)] })),
  };
  return (
    <main>
      <h1>Solar electricity in {LAST_YEAR}, four ways</h1>
      <div className="card">
        <p style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {Object.entries(TYPES).map(([id, name]) => (
            <button key={id} type="button" aria-pressed={id === type} onClick={() => setType(id)}>
              {name}
            </button>
          ))}
        </p>
        <FusionChart type={type} width="100%" height="400" dataFormat="json" dataSource={source} />
      </div>
    </main>
  );
}
