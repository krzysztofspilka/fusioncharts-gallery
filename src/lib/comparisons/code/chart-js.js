import Chart from "chart.js/auto";

export function draw(canvas, dark) {
  Chart.defaults.color = dark ? "#b7bbd6" : "#3a3f55";
  Chart.defaults.borderColor = dark ? "#262a36" : "#e4e6ee";

  return new Chart(canvas, {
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
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { title: { display: true, text: "TWh" } } },
    },
  });
}
