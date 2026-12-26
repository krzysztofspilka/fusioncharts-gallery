import { Chart } from "@antv/g2";

export function draw(box, dark) {
  const chart = new Chart({ container: box, autoFit: true });
  chart.options({
    type: "interval",
    theme: { type: dark ? "classicDark" : "classic" },
    data: [
      { country: "Japan", twh: 96.8 },
      { country: "Germany", twh: 74.1 },
      { country: "Brazil", twh: 70.7 },
      { country: "Spain", twh: 58.3 },
      { country: "Italy", twh: 36 },
    ],
    encode: { x: "country", y: "twh", color: "country" },
    axis: { x: { title: false }, y: { title: "TWh" } },
    legend: false,
  });
  chart.render();
  return chart;
}
