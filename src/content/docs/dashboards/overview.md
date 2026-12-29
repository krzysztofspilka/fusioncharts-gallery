---
title: Build a dashboard
line: Your first dashboard, step by step
search: Build your first dashboard, step by step
description: Build your first dashboard step by step. A click on a year in one chart changes the key numbers and the second chart.
---

In this tutorial you build a dashboard: a web page with several charts that answer one question together. The example answers "Where does the electricity of the United Kingdom come from?" At the end you have a program in three files, ready for your own data.

The page has these parts:

- Three key numbers at the top
- A main chart with all years
- A detail chart with one year
- A list to choose the year

FusionCharts has no dashboard component. Each chart is a normal chart, CSS places the charts on the page, and a JavaScript function updates them together. If you need only one chart, start with the [quick start](/docs/getting-started/quick-start).

## See the result

These are the two charts of the dashboard. Click a year in the first chart, and the second chart shows that year.

```js example title="Electricity in the UK, by source" height=380
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "Electricity by source", subCaption: "Click a year", numberSuffix: " TWh" },
    categories: [
      { category: [{ label: "2010" }, { label: "2013" }, { label: "2016" }, { label: "2019" }, { label: "2022" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Wind and solar", color: "#1FBD87", data: [{ value: 10.3 }, { value: 30.4 }, { value: 47.6 }, { value: 76.3 }, { value: 94.2 }, { value: 106.6 }] },
      { seriesName: "Bioenergy and hydro", color: "#12C0DE", data: [{ value: 15.9 }, { value: 22.8 }, { value: 35.4 }, { value: 43.5 }, { value: 41 }, { value: 46.4 }] },
      { seriesName: "Nuclear", color: "#8A6EFF", data: [{ value: 62.1 }, { value: 70.6 }, { value: 71.7 }, { value: 56.2 }, { value: 47.4 }, { value: 35.9 }] },
      { seriesName: "Gas", color: "#F0722A", data: [{ value: 175.7 }, { value: 95.8 }, { value: 143.4 }, { value: 133.1 }, { value: 125.8 }, { value: 93.2 }] },
      { seriesName: "Coal", color: "#7C8896", data: [{ value: 107.6 }, { value: 130.3 }, { value: 30.7 }, { value: 6.9 }, { value: 5.9 }, { value: 0 }] },
      { seriesName: "Oil and other", color: "#C99A1E", data: [{ value: 10.5 }, { value: 8.4 }, { value: 10.4 }, { value: 11.3 }, { value: 10.4 }, { value: 11.5 }] },
    ],
  },
  events: {
    dataPlotClick: (event, args) => {
      const detail = FusionCharts.items["one-year"];
      const { chart } = detail.getJSONData();
      const { dataset } = event.sender.getJSONData();
      detail.setJSONData({
        chart: { ...chart, caption: `Electricity in ${args.categoryLabel}` },
        data: dataset.map((source) => ({ label: source.seriesname, color: source.color, value: source.data[args.dataIndex].value })),
      });
    },
  },
}
```

```js example title="One year of it" height=340
{
  type: "bar2d",
  id: "one-year",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electricity in 2025",
      numberSuffix: " TWh",
      showValues: 1,
      yAxisMaxValue: 200,
    },
    data: [
      { label: "Wind and solar", value: 106.6, color: "#1FBD87" },
      { label: "Bioenergy and hydro", value: 46.4, color: "#12C0DE" },
      { label: "Nuclear", value: 35.9, color: "#8A6EFF" },
      { label: "Gas", value: 93.2, color: "#F0722A" },
      { label: "Coal", value: 0, color: "#7C8896" },
      { label: "Oil and other", value: 11.5, color: "#C99A1E" },
    ],
  },
}
```

The first chart shows how the sources changed over time. The second chart shows how large each source was in one year. Each source has the same color in both charts, so readers can match them without a second legend.

The click handler reads `source.seriesname`, all in lowercase. [`getJSONData`](/docs/data/update#change-one-value) returns the names of settings that way.

## What you need

- A text editor and a browser.
- An internet connection. The page loads FusionCharts from its CDN, so there is nothing to install.
- Basic knowledge of JavaScript and of how a web page is built.

## Decide what the dashboard shows

Answer three questions before you write code. Every chart on the page depends on the answers.

| Decide | In this example |
| --- | --- |
| Which question does the page answer? | Where does the electricity come from? |
| Which numbers answer it at once? | The total, and the shares of renewables and coal |
| What can the reader choose? | A year |

Start with two charts and up to five key numbers. Add a chart only when it helps to answer the question.

## Build the dashboard

1. Make a folder on your computer.
2. Save the code from the three tabs below in this folder. The name on each tab is the name of the file.
3. Open `index.html` in a browser. You see the main chart and, for the year 2025, the key numbers and the detail chart.
4. Click the column for 2010, or choose 2010 from the list. The key numbers and the detail chart change to 2010.

If nothing appears or nothing changes, see [Common problems](#common-problems).

```html tab="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>UK electricity</title>
    <link rel="stylesheet" href="dashboard.css" />
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
    <script src="dashboard.js" defer></script>
  </head>
  <body>
    <header>
      <h1>UK electricity</h1>
      <label>Year <select id="year"></select></label>
    </header>
    <main>
      <section class="numbers" aria-live="polite">
        <div class="card"><h2>Made in the year</h2><p id="total"></p></div>
        <div class="card"><h2>From renewables</h2><p id="renewable"></p></div>
        <div class="card"><h2>From coal</h2><p id="coal"></p></div>
      </section>
      <section class="card wide"><div id="all-years"></div></section>
      <section class="card"><div id="one-year"></div></section>
    </main>
  </body>
</html>
```

```css tab="dashboard.css"
body { margin: 0; padding: 24px; background: #f4f4f8; color: #1f2333; font-family: system-ui, sans-serif; }
header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
h1 { margin: 0; font-size: 24px; }
h2 { margin: 0; font-size: 14px; font-weight: 500; }

main { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.card { min-width: 0; padding: 16px; border-radius: 12px; background: #fff; }
.wide { grid-column: span 2; }

.numbers { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; }
.numbers p { margin: 8px 0 0; font-size: 28px; font-weight: 700; }

@media screen and (max-width: 900px) {
  main { grid-template-columns: minmax(0, 1fr); }
  .wide { grid-column: auto; }
  .numbers p { font-size: 22px; }
}
```

```js tab="dashboard.js"
// 1. The data, with one color for each source.
const years = ["2010", "2013", "2016", "2019", "2022", "2025"];
const sources = [
  { name: "Wind and solar", color: "#1FBD87", renewable: true, twh: [10.3, 30.4, 47.6, 76.3, 94.2, 106.6] },
  { name: "Bioenergy and hydro", color: "#12C0DE", renewable: true, twh: [15.9, 22.8, 35.4, 43.5, 41, 46.4] },
  { name: "Nuclear", color: "#8A6EFF", twh: [62.1, 70.6, 71.7, 56.2, 47.4, 35.9] },
  { name: "Gas", color: "#F0722A", twh: [175.7, 95.8, 143.4, 133.1, 125.8, 93.2] },
  { name: "Coal", color: "#7C8896", twh: [107.6, 130.3, 30.7, 6.9, 5.9, 0] },
  { name: "Oil and other", color: "#C99A1E", twh: [10.5, 8.4, 10.4, 11.3, 10.4, 11.5] },
];

// 2. The settings that both charts share.
const shared = { theme: "nova-light", showBorder: 0, numberSuffix: " TWh" };
const size = { width: "100%", height: 380, dataFormat: "json" };

// 3. The main chart. A click on a column chooses its year.
new FusionCharts({
  ...size,
  type: "stackedcolumn2d",
  renderAt: "all-years",
  dataSource: {
    chart: { ...shared, caption: "Electricity by source", subCaption: "Click a year" },
    categories: [{ category: years.map((label) => ({ label })) }],
    dataset: sources.map(({ name, color, twh }) => ({ seriesName: name, color, data: twh.map((value) => ({ value })) })),
  },
  events: { dataPlotClick: (event, args) => show(args.dataIndex) },
}).render();

// 4. The detail chart. It gets its data from show().
const oneYear = new FusionCharts({ ...size, type: "bar2d", renderAt: "one-year", dataSource: { chart: shared, data: [] } });
oneYear.render();

// 5. The list of years.
const list = document.getElementById("year");
list.append(...years.map((year, index) => new Option(year, index)));
list.addEventListener("change", () => show(Number(list.value)));

// 6. The one function that chooses a year. Everything on the page follows it.
function show(index) {
  const sum = (some) => some.reduce((total, { twh }) => total + twh[index], 0);
  const total = sum(sources);
  const renewable = sum(sources.filter((source) => source.renewable));
  const coal = sum(sources.filter(({ name }) => name === "Coal"));

  list.value = index;
  document.getElementById("total").textContent = `${total.toFixed(1)} TWh`;
  document.getElementById("renewable").textContent = `${((100 * renewable) / total).toFixed(1)}%`;
  document.getElementById("coal").textContent = `${coal.toFixed(1)} TWh`;

  oneYear.setJSONData({
    chart: { ...shared, caption: years[index], showValues: 1, showYAxisValues: 0, yAxisMaxValue: 200 },
    data: sources.map(({ name, color, twh }) => ({ label: name, color, value: twh[index] })),
  });
}

show(years.length - 1);
```

## How the dashboard program works

The numbers in this list match the comments in `dashboard.js`.

1. **The data** is in one place, with a color for each source. Both charts and all key numbers read from it, so they always agree.
2. **The shared settings** hold the theme and the unit. Every chart uses them.
3. **The main chart** calls `show` when the reader clicks a column. `args.dataIndex` is the position of the year.
4. **The detail chart** starts without data. `show` fills it.
5. **The list of years** also calls `show`. It serves people who use a keyboard, and people who don't know that they can click a column.
6. **The function `show`** is the only place that changes the year. It calculates the key numbers and gives the detail chart its new data.

Two more lines matter:

- `yAxisMaxValue: 200` keeps the scale of the detail chart the same for every year. Without it, the chart chooses a new scale each time, and years can't be compared.
- `aria-live="polite"` in `index.html` makes a screen reader read out the new key numbers.

## Build the dashboard in a framework

In a framework, keep the chosen year in the state of the component. A click sets the state, and the charts get their data from it. You don't need the function `show`.

::: react
This component shows the same two charts. `power.js` holds the lists `years` and `sources` from `dashboard.js`, with `export` in front of each. `FusionChart.js` is the [file that connects the library](/docs/frameworks/react).

```jsx title="Dashboard.jsx"
import { useState } from "react";
import ReactFC from "./FusionChart";
import { sources, years } from "./power";

const shared = { theme: "nova-light", showBorder: 0, numberSuffix: " TWh" };

const allYears = {
  chart: { ...shared, caption: "Electricity by source", subCaption: "Click a year" },
  categories: [{ category: years.map((label) => ({ label })) }],
  dataset: sources.map(({ name, color, twh }) => ({ seriesName: name, color, data: twh.map((value) => ({ value })) })),
};

export default function Dashboard() {
  const [year, setYear] = useState(years.length - 1);

  const events = { dataPlotClick: (event, args) => setYear(args.dataIndex) };
  const oneYear = {
    chart: { ...shared, caption: years[year], showValues: 1, showYAxisValues: 0, yAxisMaxValue: 200 },
    data: sources.map(({ name, color, twh }) => ({ label: name, color, value: twh[year] })),
  };
  const total = sources.reduce((sum, { twh }) => sum + twh[year], 0);

  return (
    <main>
      <label>
        Year{" "}
        <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
          {years.map((name, index) => <option key={name} value={index}>{name}</option>)}
        </select>
      </label>
      <p aria-live="polite">{total.toFixed(1)} TWh made in {years[year]}</p>
      <ReactFC type="stackedcolumn2d" width="100%" height="380" dataFormat="json" dataSource={allYears} events={events} />
      <ReactFC type="bar2d" width="100%" height="380" dataFormat="json" dataSource={oneYear} />
    </main>
  );
}
```

The component compares the content of the old and the new `dataSource`. So the main chart stays as it is after a click, and only the detail chart draws again.
:::

::: angular vue svelte
Keep the year in the component that holds both charts, and calculate the data of the detail chart from it. The guide for your framework shows how to listen to a click and how to pass new data. Open it from the [quick start](/docs/getting-started/quick-start).
:::

## Use your own data

Replace the lists `years` and `sources` in `dashboard.js`. If the data comes from a server, load both lists in one request, so that all charts show data from the same moment:

```js
const { years, sources } = await fetch("/api/electricity").then((response) => response.json());
```

For this line, make two changes to the program:

1. In `index.html`, write `type="module"` instead of `defer` in the tag that loads `dashboard.js`. Without it, `await` causes an error.
2. Open the page through a web server. A browser doesn't load modules or data from a file on your disk.

- To show a message while the data loads, see [Say that you're loading](/docs/interactivity/change-a-chart#say-that-you-re-loading).
- To update the charts while people watch, see [Live data](/docs/interactivity/live-data).

## Keep the charts consistent

Readers compare the charts on a dashboard with each other. Three things must be the same in all of them:

- **Style.** Set one theme for the whole page before you create the first chart:

  ```js
  FusionCharts.options.defaultTheme = "nova-light";
  ```

- **Colors.** Give each thing the same color in every chart. Set `color` on its series or on its data entry.
- **Words.** Use the same name and the same unit for the same number.

To use your company's colors and fonts in all charts, [create a theme](/docs/themes/create-your-own).

## Next steps

| Task | Page |
| --- | --- |
| Arrange more charts for every screen and for paper | [Layout and size](/docs/dashboards/layout) |
| Filter with a click, or show the same moment in all charts | [Connect the charts](/docs/dashboards/connect-charts) |
| Add targets and small trends | [Key numbers and gauges](/docs/dashboards/key-numbers) |
| Save the page as one file | [Export several charts](/docs/export/many-charts) |
| Create a PDF of the page on a server | [Dashboards with FusionExport](/docs/fusionexport/dashboards) |
| Make a page with many charts load faster | [Many charts on a page](/docs/advanced/many-charts) |

## Dashboards to learn from

The [dashboard gallery](/demos/dashboards) has finished pages with their code. Each of these shows one technique:

| Dashboard | What it shows |
| --- | --- |
| [Revenue Drill-down](/demos/dashboards/revenue-drilldown) | Every filter and click changes the whole page |
| [Reactor Control Room](/demos/dashboards/nuclear-plant) | The page stays gray until something needs attention |
| [Hedge Fund Monitor](/demos/dashboards/hedge-fund) | Performance and risk are on one screen |
| [Match Day](/demos/dashboards/match-day) | One moment in time controls every chart |

## Common problems

| Problem | Cause and solution |
| --- | --- |
| The page is empty | The CDN files didn't load. Check the internet connection and the addresses in `index.html` |
| A click on a column does nothing | The event is in the wrong place. Put `dataPlotClick` inside `events`, next to `type` |
| "Cannot read properties of undefined" after a click | The detail chart doesn't exist yet, or its `id` is misspelled |
| The detail chart changes its scale each time | Set `yAxisMaxValue` |
| The charts are wider than their cards | Use `minmax(0, 1fr)` for the grid columns. See [Layout and size](/docs/dashboards/layout) |
| Two charts show different numbers | They read from two places. Keep the data in one place, and change it in one function |

## Related

```tiles
- [Connect the charts](/docs/dashboards/connect-charts) Let one click change the whole page.
- [Layout and size](/docs/dashboards/layout) A grid for every screen, and for paper.
- [Key numbers and gauges](/docs/dashboards/key-numbers) Values with a trend or a target.
- [Dashboard gallery](/demos/dashboards) Finished pages with their code.
```
