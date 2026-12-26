import * as echarts from "echarts";

export function draw(box, dark) {
  const chart = echarts.init(box, dark ? "dark" : "default");
  chart.setOption({
    backgroundColor: "transparent",
    tooltip: {},
    grid: { top: 40, right: 8, bottom: 28, left: 40 },
    xAxis: { data: ["Japan", "Germany", "Brazil", "Spain", "Italy"] },
    yAxis: { name: "TWh" },
    series: [
      {
        type: "bar",
        colorBy: "data",
        data: [96.8, 74.1, 70.7, 58.3, 36],
      },
    ],
  });
  return chart;
}
