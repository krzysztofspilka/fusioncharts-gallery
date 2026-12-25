import { useState } from "react";
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import CandyTheme from "fusioncharts/themes/fusioncharts.theme.candy";
import ReactFC from "react-fusioncharts";
import { solar, years } from "./solar";

ReactFC.fcRoot(FusionCharts, Charts, CandyTheme);

const looks = { Lines: "msspline", Areas: "stackedarea2d", Columns: "stackedcolumn2d" };

const dataSource = {
  chart: {
    theme: "candy",
    caption: "Solar electricity by country",
    subCaption: "Source: Ember",
    numberSuffix: " TWh",
    paletteColors: "#f6bd16,#e8684a,#9270ca,#6dc8ec,#5ad8a6",
    plotFillAlpha: 85,
    showValues: 0,
    drawCrossLine: 1,
  },
  categories: [{ category: years.map((year) => ({ label: String(year) })) }],
  dataset: Object.entries(solar).map(([seriesname, values]) => ({ seriesname, data: values.map((value) => ({ value })) })),
};

export default function App() {
  const [look, setLook] = useState("Areas");
  return (
    <>
      {Object.keys(looks).map((name) => (
        <button key={name} aria-pressed={name === look} onClick={() => setLook(name)}>
          {name}
        </button>
      ))}
      <ReactFC type={looks[look]} width="100%" height="420" dataFormat="json" dataSource={dataSource} />
    </>
  );
}
