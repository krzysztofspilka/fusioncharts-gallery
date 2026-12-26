import { Category, Chart, ColumnSeries, Tooltip } from "@syncfusion/ej2-charts";

Chart.Inject(ColumnSeries, Category, Tooltip);

const data = [
  { country: "Japan", twh: 96.8, color: "#6355c7" },
  { country: "Germany", twh: 74.1, color: "#ffb400" },
  { country: "Brazil", twh: 70.7, color: "#f7523f" },
  { country: "Spain", twh: 58.3, color: "#00aeef" },
  { country: "Italy", twh: 36, color: "#5ab55e" },
];

export function draw(box, dark) {
  const chart = new Chart({
    theme: dark ? "Material3Dark" : "Material3",
    background: "transparent",
    height: "100%",
    primaryXAxis: { valueType: "Category" },
    primaryYAxis: { title: "TWh" },
    tooltip: { enable: true },
    series: [
      {
        type: "Column",
        name: "TWh",
        dataSource: data,
        xName: "country",
        yName: "twh",
        pointColorMapping: "color",
      },
    ],
  });
  chart.appendTo(box);
  return chart;
}
