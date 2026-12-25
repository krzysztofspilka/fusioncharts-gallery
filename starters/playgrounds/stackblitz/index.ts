import "./style.css";

// index.html loads it from the FusionCharts CDN. In your own app, install fusioncharts from npm.
declare const FusionCharts: any;

type Country = "Japan" | "Germany" | "Brazil" | "Spain" | "Italy";

// Solar electricity made each year from 2014, in terawatt-hours. Source: Ember.
const solar: Record<Country, number[]> = {
  Japan: [23.5, 34.5, 43.3, 53.5, 61.2, 67.4, 75.7, 84.2, 91.1, 96.4, 96.8],
  Germany: [35.5, 38.1, 37.6, 38.8, 44.3, 45.2, 49.5, 49.3, 60.3, 63.9, 74.1],
  Brazil: [0, 0.1, 0.1, 0.8, 3.5, 6.7, 10.7, 16.8, 30.1, 50.6, 70.7],
  Spain: [13.7, 13.9, 13.6, 14.4, 12.7, 15.1, 20.7, 27.1, 35.7, 48.6, 58.3],
  Italy: [22.3, 22.9, 22.1, 24.4, 22.7, 23.7, 24.9, 25, 28.1, 30.7, 36],
};
const colors = ["#5b8ff9", "#5ad8a6", "#f6bd16", "#e8684a", "#9270ca", "#6dc8ec"];

const yearsOf = (country: Country) => ({
  chart: { theme: "candy", caption: `Solar electricity in ${country}`, subCaption: "Source: Ember", numberSuffix: " TWh", showValues: 0 },
  data: solar[country].map((value, i) => ({ label: String(2014 + i), value, color: colors[i % colors.length] })),
});

FusionCharts.ready(() => {
  const chart = new FusionCharts({ type: "column2d", renderAt: "chart", width: "100%", height: 420, dataFormat: "json", dataSource: yearsOf("Brazil") });
  chart.render();

  const buttons = (Object.keys(solar) as Country[]).map((country) => {
    const button = document.createElement("button");
    button.textContent = country;
    button.setAttribute("aria-pressed", String(country === "Brazil"));
    button.addEventListener("click", () => {
      buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      chart.setJSONData(yearsOf(country));
    });
    return button;
  });
  document.getElementById("countries")!.append(...buttons);
});
