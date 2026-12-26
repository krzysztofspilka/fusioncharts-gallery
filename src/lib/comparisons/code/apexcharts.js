import ApexCharts from "apexcharts";

export function draw(box, dark) {
  const chart = new ApexCharts(box, {
    chart: { type: "bar", height: "100%", background: "transparent", toolbar: { show: false } },
    theme: { mode: dark ? "dark" : "light" },
    plotOptions: { bar: { distributed: true } },
    dataLabels: { enabled: false },
    legend: { show: false },
    yaxis: { title: { text: "TWh" } },
    series: [
      {
        name: "TWh",
        data: [
          { x: "Japan", y: 96.8 },
          { x: "Germany", y: 74.1 },
          { x: "Brazil", y: 70.7 },
          { x: "Spain", y: 58.3 },
          { x: "Italy", y: 36 },
        ],
      },
    ],
  });
  chart.render();
  return chart;
}
