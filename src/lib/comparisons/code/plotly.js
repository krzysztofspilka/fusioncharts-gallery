import Plotly from "plotly.js-basic-dist-min";

export function draw(box, dark) {
  const trace = {
    type: "bar",
    x: ["Japan", "Germany", "Brazil", "Spain", "Italy"],
    y: [96.8, 74.1, 70.7, 58.3, 36],
    marker: { color: ["#636efa", "#ef553b", "#00cc96", "#ab63fa", "#ffa15a"] },
  };
  const layout = {
    margin: { t: 16, r: 16, b: 40, l: 56 },
    font: { color: dark ? "#c7cad9" : "#3a3f55" },
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    yaxis: { title: { text: "TWh" }, gridcolor: dark ? "#2b2f3d" : "#e4e6ee" },
  };
  return Plotly.newPlot(box, [trace], layout, { responsive: true, displayModeBar: false });
}
