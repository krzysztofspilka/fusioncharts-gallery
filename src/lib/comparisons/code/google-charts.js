export async function draw(box, dark) {
  await google.charts.load("current", { packages: ["corechart"] });

  const data = google.visualization.arrayToDataTable([
    ["Country", "TWh", { role: "style" }],
    ["Japan", 96.8, "#4285f4"],
    ["Germany", 74.1, "#ea4335"],
    ["Brazil", 70.7, "#fbbc04"],
    ["Spain", 58.3, "#34a853"],
    ["Italy", 36, "#a142f4"],
  ]);

  const ink = dark ? "#c7cad9" : "#3a3f55";
  const chart = new google.visualization.ColumnChart(box);
  chart.draw(data, {
    backgroundColor: "transparent",
    chartArea: { left: 56, top: 16, right: 8, bottom: 32 },
    legend: "none",
    hAxis: { textStyle: { color: ink } },
    vAxis: {
      title: "TWh",
      minValue: 0,
      textStyle: { color: ink },
      titleTextStyle: { color: ink },
      gridlines: { color: dark ? "#2b2f3d" : "#e4e6ee" },
      minorGridlines: { count: 0 },
      baselineColor: ink,
    },
  });
  return chart;
}
