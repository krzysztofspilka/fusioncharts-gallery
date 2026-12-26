import $ from "jquery";
import "@progress/kendo-ui";

const data = [
  { country: "Japan", twh: 96.8, color: "#ff6358" },
  { country: "Germany", twh: 74.1, color: "#ffd246" },
  { country: "Brazil", twh: 70.7, color: "#78d237" },
  { country: "Spain", twh: 58.3, color: "#28b4c8" },
  { country: "Italy", twh: 36, color: "#aa46be" },
];

export function draw(box, dark) {
  const ink = dark ? "#c7cad9" : "#3a3f55";
  return $(box)
    .kendoChart({
      dataSource: { data },
      chartArea: { background: "transparent" },
      seriesDefaults: { type: "column" },
      series: [{ field: "twh", categoryField: "country", colorField: "color" }],
      categoryAxis: { labels: { color: ink } },
      valueAxis: { title: { text: "TWh", color: ink }, labels: { color: ink } },
      tooltip: { visible: true, template: ({ category, value }) => `${category}: ${value} TWh` },
    })
    .data("kendoChart");
}
