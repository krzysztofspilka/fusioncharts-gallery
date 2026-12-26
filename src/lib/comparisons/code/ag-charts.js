import { AgCharts, AllCommunityModule, ModuleRegistry } from "ag-charts-community";

ModuleRegistry.registerModules([AllCommunityModule]);

const colors = ["#5090dc", "#ffa03a", "#459d55", "#34bfe1", "#e1cc00"];

export function draw(container, dark) {
  return AgCharts.create({
    container,
    theme: dark ? "ag-default-dark" : "ag-default",
    background: { visible: false },
    data: [
      { country: "Japan", twh: 96.8, fill: colors[0] },
      { country: "Germany", twh: 74.1, fill: colors[1] },
      { country: "Brazil", twh: 70.7, fill: colors[2] },
      { country: "Spain", twh: 58.3, fill: colors[3] },
      { country: "Italy", twh: 36, fill: colors[4] },
    ],
    series: [
      {
        type: "bar",
        xKey: "country",
        yKey: "twh",
        yName: "TWh",
        itemStyler: ({ datum }) => ({ fill: datum.fill }),
      },
    ],
    axes: {
      x: { type: "category" },
      y: { type: "number", title: { text: "TWh" } },
    },
  });
}
