// Solar's share of the electricity each country made in 2024, in percent. Source: Ember.
const countries = [
  { id: "038", name: "Spain", value: 20.8 },
  { id: "014", name: "Germany", value: 15.1 },
  { id: "015", name: "Greece", value: 19.7 },
  { id: "019", name: "Italy", value: 13.5 },
  { id: "005", name: "Belgium", value: 11.3 },
  { id: "009", name: "Czechia", value: 4.93 },
  { id: "036", name: "Slovakia", value: 2.34 },
  { id: "037", name: "Slovenia", value: 7.6 },
  { id: "032", name: "Portugal", value: 15 },
  { id: "003", name: "Austria", value: 10.4 },
  { id: "040", name: "Switzerland", value: 7.23 },
  { id: "033", name: "Romania", value: 6.49 },
  { id: "042", name: "United Kingdom", value: 5.2 },
  { id: "013", name: "France", value: 4.44 },
  { id: "029", name: "Netherlands", value: 17.8 },
  { id: "016", name: "Hungary", value: 24.2 },
  { id: "031", name: "Poland", value: 10.3 },
  { id: "039", name: "Sweden", value: 2.42 },
  { id: "030", name: "Norway", value: 0.378 },
];

// The more sun in the mix, the warmer the color.
const steps = [
  { minvalue: 0, maxvalue: 5, displayvalue: "Up to 5%", code: "#5b8ff9" },
  { minvalue: 5, maxvalue: 10, displayvalue: "5 to 10%", code: "#5ad8a6" },
  { minvalue: 10, maxvalue: 15, displayvalue: "10 to 15%", code: "#f6bd16" },
  { minvalue: 15, maxvalue: 30, displayvalue: "15% or more", code: "#e8684a" },
];

FusionCharts.ready(() => {
  new FusionCharts({
    type: "maps/europe",
    renderAt: "map",
    width: "100%",
    height: 520,
    dataFormat: "json",
    dataSource: {
      chart: {
        theme: "candy",
        caption: "Solar's share of electricity in Europe, 2024",
        subCaption: "Source: Ember",
        numberSuffix: "%",
        showLabels: 0,
        nullEntityColor: "#3d4352",
        entityToolText: "$lName: $dataValue",
      },
      colorrange: { gradient: 0, color: steps },
      data: countries.map(({ id, value }) => ({ id, value })),
    },
  }).render();
});
