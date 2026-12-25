Build a one-page dashboard about solar electricity with React, Vite and the fusioncharts package from npm.

Data, in terawatt-hours a year, from Ember:

- Years: 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024
- Japan: 23.5, 34.5, 43.3, 53.5, 61.2, 67.4, 75.7, 84.2, 91.1, 96.4, 96.8
- Germany: 35.5, 38.1, 37.6, 38.8, 44.3, 45.2, 49.5, 49.3, 60.3, 63.9, 74.1
- Brazil: 0, 0.1, 0.1, 0.8, 3.5, 6.7, 10.7, 16.8, 30.1, 50.6, 70.7
- Spain: 13.7, 13.9, 13.6, 14.4, 12.7, 15.1, 20.7, 27.1, 35.7, 48.6, 58.3

Charts:

1. A `msspline` chart with a line for each country.
2. A `column2d` chart that compares the countries in one year, in a different color for each.
3. An `angulargauge` with the total of the four countries in that year, from 0 to 350.

Add a slider for the year. The columns and the gauge follow it.

How to draw with FusionCharts:

- Import `fusioncharts`, then `fusioncharts/fusioncharts.charts`, `fusioncharts/fusioncharts.widgets` and `fusioncharts/themes/fusioncharts.theme.candy`. Call each of the last three with the first one.
- Create a chart with `new FusionCharts({ type, renderAt, width: "100%", height, dataFormat: "json", dataSource })`, then call `render()`.
- When the data changes, call `setJSONData(dataSource)` on the same chart.
- Set `theme: "candy"` in the `chart` object of each data source. Use a dark page to match.

Name Ember as the source under the charts. Docs: https://www.fusioncharts.com/dev/
