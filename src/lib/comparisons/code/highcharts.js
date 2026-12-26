import Highcharts from "highcharts";

export function draw(box, dark) {
  return Highcharts.chart(box, {
    chart: { type: "column", backgroundColor: "transparent" },
    palette: { colorScheme: dark ? "dark" : "light" },
    title: { text: undefined },
    legend: { enabled: false },
    xAxis: { categories: ["Japan", "Germany", "Brazil", "Spain", "Italy"] },
    yAxis: { title: { text: "TWh" } },
    series: [
      {
        name: "TWh",
        colorByPoint: true,
        data: [96.8, 74.1, 70.7, 58.3, 36],
      },
    ],
  });
}
