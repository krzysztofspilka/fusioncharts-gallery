// Solar electricity made each year from 2014, in terawatt-hours. Source: Ember.
const solar = {
  China: [23.5, 39.5, 66.5, 117.8, 176.9, 224, 261.1, 327, 427.3, 584.2, 839],
  "United States": [28.9, 39, 54.9, 77.3, 93.4, 106.9, 130.7, 164.4, 205.1, 238.9, 303.8],
  Japan: [23.5, 34.5, 43.3, 53.5, 61.2, 67.4, 75.7, 84.2, 91.1, 96.4, 96.8],
  Germany: [35.5, 38.1, 37.6, 38.8, 44.3, 45.2, 49.5, 49.3, 60.3, 63.9, 74.1],
  Brazil: [0, 0.1, 0.1, 0.8, 3.5, 6.7, 10.7, 16.8, 30.1, 50.6, 70.7],
  Spain: [13.7, 13.9, 13.6, 14.4, 12.7, 15.1, 20.7, 27.1, 35.7, 48.6, 58.3],
};

const sharesIn = (year) => ({
  chart: {
    theme: "candy",
    caption: "Solar electricity by country",
    subCaption: "Six countries compared. Source: Ember",
    defaultCenterLabel: String(year),
    numberSuffix: " TWh",
    showPercentValues: 1,
    showLegend: 0,
    decimals: 0,
    paletteColors: "#5ad8a6,#5b8ff9,#f6bd16,#e8684a,#9270ca,#6dc8ec",
  },
  data: Object.entries(solar).map(([label, values]) => ({ label, value: values[year - 2014] })),
});

FusionCharts.ready(() => {
  const slider = document.getElementById("year");
  const chart = new FusionCharts({ type: "doughnut2d", renderAt: "chart", width: "100%", height: 340, dataFormat: "json", dataSource: sharesIn(slider.value) });
  chart.render();

  slider.addEventListener("input", () => {
    document.getElementById("shown").textContent = slider.value;
    chart.setJSONData(sharesIn(slider.value));
  });
});
