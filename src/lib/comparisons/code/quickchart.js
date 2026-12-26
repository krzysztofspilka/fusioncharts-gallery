export function draw(dark) {
  const ink = dark ? "#c7cad9" : "#3a3f55";
  const line = dark ? "#2b2f3d" : "#e4e6ee";

  const chart = {
    type: "bar",
    data: {
      labels: ["Japan", "Germany", "Brazil", "Spain", "Italy"],
      datasets: [
        {
          data: [96.8, 74.1, 70.7, 58.3, 36],
          backgroundColor: ["#36a2eb", "#ff6384", "#ff9f40", "#ffcd56", "#4bc0c0"],
        },
      ],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: ink }, grid: { color: line } },
        y: { ticks: { color: ink }, grid: { color: line }, title: { display: true, text: "TWh", color: ink } },
      },
    },
  };

  const url = new URL("https://quickchart.io/chart");
  url.search = new URLSearchParams({
    version: "4",
    width: "480",
    height: "300",
    devicePixelRatio: "2",
    backgroundColor: "transparent",
    chart: JSON.stringify(chart),
  });
  return url.href;
}
