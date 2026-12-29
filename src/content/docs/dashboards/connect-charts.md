---
title: Connect the charts
line: One click that filters every chart
search: Filter every dashboard chart with a click
description: Filter several charts with one click, show the same moment in all of them, and drill down across a whole dashboard.
---

This guide shows how to make charts on one page react to each other. Use it when a click or a mouse movement in one chart must change another chart.

The pattern is the same in every case:

1. A chart fires an event, such as `dataPlotClick`.
2. Your code reads what the reader chose.
3. Your code gives new data to the other charts with a method, such as `setJSONData`.

You need two or more charts on a page. To build such a page first, see [Build a dashboard](/docs/dashboards/overview). If a click must open details in the same chart, you don't need this guide. Use a [drill-down](/docs/interactivity/drill-down) instead.

## Filter one chart with a click in another

Click a country in the first chart. The second chart shows the kinds of World Heritage sites in this country. Click the same country again to see all four countries.

```js example title="World Heritage sites by country" height=300
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites",
      subCaption: "Click a country",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Italy", value: 62 },
      { label: "China", value: 61 },
      { label: "France", value: 56 },
      { label: "Germany", value: 55 },
    ],
  },
  events: {
    dataPlotClick: (event, args) => {
      const sites = { Italy: [56, 6, 0], China: [42, 15, 4], France: [47, 7, 2], Germany: [52, 3, 0] };
      const kinds = FusionCharts.items["sites-by-kind"];
      const { chart } = kinds.getJSONData();
      const again = chart.caption === args.categoryLabel;
      const chosen = again ? Object.keys(sites) : [args.categoryLabel];

      const list = event.sender.getJSONData();
      const bars = list.data.map((bar) => ({ ...bar, alpha: chosen.includes(bar.label) ? "100" : "30" }));
      event.sender.setJSONData({ ...list, data: bars });

      kinds.setJSONData({
        chart: { ...chart, caption: again ? "All four countries" : args.categoryLabel },
        data: ["Cultural", "Natural", "Mixed"].map((label, kind) => ({
          label,
          value: chosen.reduce((sum, country) => sum + sites[country][kind], 0),
        })),
      });
    },
  },
}
```

```js example title="The kinds of site" height=280
{
  type: "bar2d",
  id: "sites-by-kind",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "All four countries",
      showValues: 1,
      paletteColors: "#F0507A,#1FBD87,#C99A1E",
    },
    data: [
      { label: "Cultural", value: 197 },
      { label: "Natural", value: 31 },
      { label: "Mixed", value: 6 },
    ],
  },
}
```

How the two charts work together:

- The second chart has an `id`. The code finds it with `FusionCharts.items["sites-by-kind"]`.
- `args.categoryLabel` in `dataPlotClick` is the name of the clicked country.
- `getJSONData` returns the current data of a chart, and `setJSONData` replaces it.

Show the reader what is chosen. The example does this in three ways:

- **Paler bars.** `alpha` on a data entry sets how solid a bar is, from `"0"` to `"100"`. Write the value as text in quotes. A number causes the error "S.split is not a function".
- **A new title.** The second chart shows the name of the country.
- **A way back.** A second click on the same bar removes the filter.

## Update many charts with one function

When a page has several charts and controls, keep the current choice in one object, and change it in one function. All charts then show the same choice.

```js
const chosen = { country: null, year: "2025" };

/** Every click, list and button calls this, and nothing else changes a chart. */
function choose(change) {
  Object.assign(chosen, change);
  const rows = allRows.filter(({ country, year }) =>
    (!chosen.country || country === chosen.country) && year === chosen.year);

  kinds.setJSONData(kindsOf(rows));
  sizes.setJSONData(sizesOf(rows));
  document.getElementById("total").textContent = rows.length;
}
```

Each chart and each control calls this function:

```js
list.addEventListener("dataPlotClick", (event, args) => choose({ country: args.categoryLabel }));
document.getElementById("year").addEventListener("change", (event) => choose({ year: event.target.value }));
document.getElementById("everything").addEventListener("click", () => choose({ country: null }));
```

In this code, `list`, `kinds` and `sizes` are charts. `kindsOf` and `sizesOf` are your functions that turn rows into a data source.

Add a list or buttons for each filter. Many readers don't know that they can click a column.

In a framework, keep `chosen` in the state of the component that holds the charts, and leave out the function `choose`. Set the state in the event, and calculate the data of each chart from it. For an example, see [Build the dashboard in a framework](/docs/dashboards/overview#build-the-dashboard-in-a-framework).

## Events that can connect charts

| The reader | Event | Fields to read |
| --- | --- | --- |
| Clicks a column, slice or point | `dataPlotClick` | `categoryLabel` `datasetName` `dataIndex` |
| Points at a column, slice or point | `dataPlotRollOver` | The same fields |
| Moves the crosshair | `onChangeCrossLine` | `currentIndex` `source` |
| Clicks a name in the legend | `legendItemClicked` | `datasetName` `visible` |
| Clicks a region on a map | [`entityClick`](/docs/fusionmaps/events) | `id` `label` `value` |
| Zooms a time series | [`selectionChange`](/docs/fusionstock/events-and-methods#follow-the-zoom) | `start` `end` |
| Selects points with a box | [`selectionEnd`](/docs/charts/select-scatter) | Call `getData()` on the chart |
| Clicks a row in a grid | [`rowClicked`](/docs/fusiongrid/events-and-methods) | `rowData` |

Use clicks for filters. Don't filter when the reader only points at a column, because the page then changes with every movement of the mouse.

## Show the same moment in all charts

When charts share a time axis, connect their crosshairs. Move the mouse over one of these charts. The crosshair of the other chart moves to the same year and shows its values.

```js example title="Coal and gas" height=320
{
  type: "msline",
  id: "coal-and-gas",
  dataSource: {
    chart: { theme: "nova-light", caption: "UK electricity from coal and gas", numberSuffix: " TWh", drawCrossLine: 1, paletteColors: "#7C8896,#F0722A" },
    categories: [
      { category: [{ label: "2014" }, { label: "2015" }, { label: "2016" }, { label: "2017" }, { label: "2018" }, { label: "2019" }, { label: "2020" }, { label: "2021" }, { label: "2022" }, { label: "2023" }, { label: "2024" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Coal", data: [{ value: 100.2 }, { value: 75.9 }, { value: 30.7 }, { value: 22.5 }, { value: 16.8 }, { value: 6.9 }, { value: 5.7 }, { value: 6.8 }, { value: 5.9 }, { value: 3.7 }, { value: 2 }, { value: 0 }] },
      { seriesName: "Gas", data: [{ value: 100.9 }, { value: 99.9 }, { value: 143.4 }, { value: 136.7 }, { value: 131.5 }, { value: 133.1 }, { value: 111.9 }, { value: 122.8 }, { value: 125.8 }, { value: 101.7 }, { value: 87.4 }, { value: 93.2 }] },
    ],
  },
  events: {
    onChangeCrossLine: (event, { currentIndex, source }) => {
      if (source === "mouse interaction") FusionCharts.items["wind-and-solar"].drawCrossline(currentIndex);
    },
  },
}
```

```js example title="Wind and solar" height=320
{
  type: "mscolumn2d",
  id: "wind-and-solar",
  dataSource: {
    chart: { theme: "nova-light", caption: "UK electricity from wind and solar", numberSuffix: " TWh", drawCrossLine: 1, paletteColors: "#1FBD87" },
    categories: [
      { category: [{ label: "2014" }, { label: "2015" }, { label: "2016" }, { label: "2017" }, { label: "2018" }, { label: "2019" }, { label: "2020" }, { label: "2021" }, { label: "2022" }, { label: "2023" }, { label: "2024" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Wind and solar", data: [{ value: 36 }, { value: 47.8 }, { value: 47.6 }, { value: 61.1 }, { value: 69.6 }, { value: 76.3 }, { value: 88.2 }, { value: 77.1 }, { value: 94.2 }, { value: 97.7 }, { value: 98.6 }, { value: 106.6 }] },
    ],
  },
  events: {
    onChangeCrossLine: (event, { currentIndex, source }) => {
      if (source === "mouse interaction") FusionCharts.items["coal-and-gas"].drawCrossline(currentIndex);
    },
  },
}
```

- `onChangeCrossLine` fires when the crosshair moves. `currentIndex` is the position of the new point.
- `drawCrossline(currentIndex)` moves the crosshair of another chart to this position.
- When the mouse leaves the chart, `currentIndex` is `undefined`. `drawCrossline` then hides the other crosshair.

Always check `source`. `drawCrossline` also fires `onChangeCrossLine`, with the source `public API`. The check stops the charts from calling each other without end.

To connect more than two charts, use a loop:

```js
const linked = [first, second, third];

for (const chart of linked) {
  chart.addEventListener("onChangeCrossLine", (event, { currentIndex, source }) => {
    if (source !== "mouse interaction") return;
    for (const other of linked) if (other !== chart) other.drawCrossline(currentIndex);
  });
}
```

Requirements for connected crosshairs:

- Every chart has a [crosshair](/docs/customization/crosshair). Pie and scatter charts have none.
- All charts have the same labels in the same order, because they share only the position.

### Connect time series charts

One FusionStock chart can show several numbers with a [panel for each number](/docs/fusionstock/several-series#one-panel-for-each-number). The panels share one crosshair and one zoom without extra code. If you need two separate FusionStock charts, [connect their zoom](/docs/fusionstock/events-and-methods#zoom-two-charts-together).

## Drill down across charts

A drill-down opens a larger thing into its parts, such as a continent into its countries.

If only one chart shows the details, use a link in the data. It needs no code of your own. See [Show both charts at once](/docs/interactivity/drill-down#show-both-charts-at-once).

If all charts must go down one level together, keep the path in a list. This code adds a step with each click, and it shows a row of buttons that lead back:

```js
let path = []; // for example ["Europe", "Italy"]

function open(next) {
  path = next;
  parts.setJSONData(partsOf(path));
  trend.setJSONData(trendOf(path));

  const steps = ["World", ...path].map((name, level) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.disabled = level === path.length;
    button.addEventListener("click", () => open(path.slice(0, level)));
    return button;
  });
  document.getElementById("trail").replaceChildren(...steps);
}

parts.addEventListener("dataPlotClick", (event, args) => {
  if (path.length < 2) open([...path, args.categoryLabel]);
});

open([]);
```

- `parts` is the chart that the reader clicks. It shows the parts of the current place.
- `trend` is a second chart. It shows the current place over time.
- `partsOf` and `trendOf` are your functions. They get the path and return a data source.
- `2` is the number of levels below the first one. A click on the last level does nothing.

After a click on Europe and then on Italy, the element `trail` holds the buttons "World", "Europe" and "Italy". A click on "World" returns to the start.

## Load the details from a server

If the details are too large to load with the page, request them after the click. Cancel the previous request first. Otherwise a slow answer for the first click can arrive after the answer for the second click, and the page shows the wrong details.

```js
let request = new AbortController();

async function show(country) {
  request.abort();
  request = new AbortController();
  detail.showChartMessage("Loading", true);

  try {
    const response = await fetch(`/api/sites?country=${encodeURIComponent(country)}`, { signal: request.signal });
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    detail.setJSONData(await response.json());
  } catch (error) {
    if (error.name !== "AbortError") detail.showChartMessage("The numbers didn't arrive. Try again.", true);
  }
}
```

- While the request runs, the chart shows "Loading". New data removes this message.
- After an error, the chart shows a message that the reader can act on.
- A cancelled request causes an `AbortError`. The code ignores it.

## Keep the choice in the address

If the address of the page contains the choice, readers can send a link that opens the page in the same state:

```js
function remember(country) {
  const address = new URL(location.href);
  if (country) address.searchParams.set("country", country);
  else address.searchParams.delete("country");
  history.replaceState(null, "", address);
}

const wanted = new URL(location.href).searchParams.get("country");
if (countries.includes(wanted)) choose({ country: wanted });
```

Call `remember` at the end of `choose`. Two rules for the address:

- Compare the value from the address with your own list, as this code does with `countries`. Anyone can change an address.
- Never put private data into an address, such as the name of a customer.

## Make connected charts accessible

- **Keyboard.** Load the [accessibility extension](/docs/accessibility/overview#set-it-up), and set `accessibility: 1` in `chart` for each chart. Then Tab and the arrow keys move to a column, and Enter fires `dataPlotClick`. A chart that your code draws again loses the focus, and Tab brings the reader back to it. See [Keyboard](/docs/accessibility/keyboard).
- **Screen readers.** They don't announce that another chart has changed. After each choice, write a short text such as "Showing Italy" into an element with `aria-live="polite"`.
- **Phones.** The second chart can be below the visible part of the page. Show the current choice next to the first chart too.

## Common problems

| Problem | Cause and solution |
| --- | --- |
| "Cannot read properties of undefined (reading 'setJSONData')" | No chart has this `id`, or the chart doesn't exist yet. Create all charts before the first click |
| "S.split is not a function" | An `alpha` is a number. Write it as text, such as `"30"` |
| "Maximum call stack size exceeded" | Two charts call each other. Check `source`, or compare the new choice with the old one |
| The crosshair doesn't move in the other chart | The other chart has no crosshair, or its `drawCrossLine` is `0` |
| The wrong details appear after quick clicks | An older answer arrived last. [Cancel the previous request](#load-the-details-from-a-server) |
| A click on an empty part of the chart does nothing | `dataPlotClick` fires only on a column, slice or point. Use `chartClick` for the whole chart |

## Related

```tiles
- [Events](/docs/interactivity/events) Everything a chart tells your code.
- [Drill-down](/docs/interactivity/drill-down) Open details in the same chart.
- [Crosshair](/docs/customization/crosshair) Its look, and the charts that have it.
- [Revenue Drill-down](/demos/dashboards/revenue-drilldown) A page where every click counts.
```
