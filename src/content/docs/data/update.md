---
title: Update the data
line: New numbers without a new chart
search: Update chart data without a new chart
description: Give a chart new numbers while it is on the page, without drawing it from scratch. Change one value, or hand over a whole new set.
---

This page shows how to give new numbers to a chart that is on the page, for example when a reader picks another year. You don't need a new chart for that. In plain JavaScript, you pass a whole new `dataSource` to the method `setChartData`, and the chart redraws in place. In a framework, you change your state, and the component updates the chart.

For values that arrive every second, use a [real-time chart](/docs/interactivity/live-data) instead.

Press "Add the next survey" a few times. Each press gives the chart one more column.

```js example title="Nepal's wild tigers, survey by survey" height=400 try="Movement = updateAnimDuration: 1|0"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nepal's wild tigers, survey by survey",
      yAxisMaxValue: 500,
      showValues: 1,
      updateAnimDuration: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "2009", value: 121 },
      { label: "2013", value: 198 },
    ],
  },
  actions: {
    "Add the next survey"(chart) {
      const later = [
        { label: "2018", value: 235 },
        { label: "2022", value: 355 },
        { label: "2026", value: 429 },
      ];
      const source = chart.getJSONData();
      const next = later[source.data.length - 2];
      if (next) chart.setChartData({ ...source, data: [...source.data, next] }, "json");
    },
    "Hide the values": (chart) => chart.setChartAttribute("showValues", 0),
    "Show as a line": (chart) => chart.chartType("line"),
  },
}
```

The first button reads the current `dataSource` with `getJSONData` and adds an entry to its `data`. Then it passes the result back. The other two buttons change a setting and the type, and leave the data alone.

## Pick the right method

| To change | Call | Read more |
| --- | --- | --- |
| The numbers, or everything at once | `chart.setChartData(dataSource, "json")` | This page |
| One or more settings | `chart.setChartAttribute({ caption: "Tigers", showValues: 1 })` | [Change a chart in code](/docs/interactivity/change-a-chart) |
| The chart type | `chart.chartType("line")` | [Change a chart in code](/docs/interactivity/change-a-chart#change-the-type) |
| The size | `chart.resizeTo(600, 400)` | [Change a chart in code](/docs/interactivity/change-a-chart#change-the-size) |
| One point on a gauge or a real-time chart | `chart.feedData("value=12")` | [Live data](/docs/interactivity/live-data) |

All of these are methods of the chart object, which `new FusionCharts()` returns. [Methods](/docs/interactivity/methods#get-the-chart) shows how to get the chart object in each framework.

## Update a chart

1. **Build the data source in one function.** It takes your rows and returns the whole object, with the settings in it. Use the same function for the first drawing and for every update.
2. **Draw the chart** with the rows you have, and keep the chart object.
3. **Get the new rows**, from a form or from your server.
4. **Pass the new rows through the same function**, and give the result to the chart.

::: javascript
```js title="tigers.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

const source = (rows) => ({
  chart: { theme: "nova-light", caption: "Wild tigers in Nepal" },
  data: rows.map(({ year, count }) => ({ label: year, value: count })),
});

const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: source([{ year: "2009", count: 121 }, { year: "2013", count: 198 }]),
});
chart.render();

export function update(rows) {
  chart.setChartData(source(rows), "json");
}
```
:::

::: react
Build the `dataSource` from state. When its content changes, the component updates the chart that is already there.

```jsx
const [rows, setRows] = useState(firstRows);
const dataSource = {
  chart: { theme: "nova-light", caption: "Wild tigers in Nepal" },
  data: rows.map(({ year, count }) => ({ label: year, value: count })),
};

return <ReactFC type="column2d" width="100%" height="400" dataFormat="json" dataSource={dataSource} />;
```
:::

::: angular
Build the `dataSource` with `computed`. When the signal changes, the component updates the chart that is already there.

```ts
rows = signal(firstRows);
dataSource = computed(() => ({
  chart: { theme: "nova-light", caption: "Wild tigers in Nepal" },
  data: this.rows().map(({ year, count }) => ({ label: year, value: count })),
}));
```

```html
<fusioncharts type="column2d" width="100%" height="400" dataFormat="json" [dataSource]="dataSource()"></fusioncharts>
```
:::

::: vue
Build the `dataSource` with `computed`. When `rows` changes, the component updates the chart that is already there.

```js
const rows = ref(firstRows);
const dataSource = computed(() => ({
  chart: { theme: "nova-light", caption: "Wild tigers in Nepal" },
  data: rows.value.map(({ year, count }) => ({ label: year, value: count })),
}));
```

```html
<fusioncharts type="column2d" width="100%" height="400" data-format="json" :data-source="dataSource" />
```
:::

::: svelte
Build the `dataSource` with `$derived`. When `rows` changes, the component updates the chart that is already there.

```svelte
<script>
  let rows = $state(firstRows);
  let dataSource = $derived({
    chart: { theme: "nova-light", caption: "Wild tigers in Nepal" },
    data: rows.map(({ year, count }) => ({ label: year, value: count })),
  });
</script>

<SvelteFC type="column2d" width="100%" height="400" {dataSource} />
```
:::

The chart should redraw with the new numbers and keep its size and its events. If it doesn't, see [common problems](#common-problems).

> [!WARNING]
> `setChartData` replaces the whole `dataSource`. If you pass only `{ data: rows }`, the title and the theme are gone. Pass the settings in `chart` every time.

## Change one value

Read the current data and change the value. Then pass the whole object back.

```js
const source = chart.getJSONData();
source.data[0].value = 130;
chart.setChartData(source, "json");
```

`getJSONData` has two effects you need to know:

- **The names come back in lowercase.** You wrote `numberSuffix`, and you read `source.chart.numbersuffix`. The chart accepts both when you pass them in.
- **The result isn't a copy.** You get the object the chart keeps, so a change to it stays there, even before you call `setChartData`. To go back to the old data later, make a copy with `structuredClone()`:

```js
const before = structuredClone(chart.getJSONData());
// ... updates ...
chart.setChartData(before, "json");
```

## Add or remove a series

With [several series](/docs/data/format#several-series), the values are in `dataset`. Add an entry for a new series, or filter one out. `getJSONData` returns the names [in lowercase](#change-one-value), so write `seriesname` that way in a new series too. Then one filter finds every series:

```js
const source = chart.getJSONData();

// Add one
source.dataset.push({ seriesname: "South", data: southRows.map(({ total }) => ({ value: total })) });
chart.setChartData(source, "json");

// Take one away
source.dataset = source.dataset.filter(({ seriesname }) => seriesname !== "South");
chart.setChartData(source, "json");
```

- **New names on the axis.** Add the name to `categories`, and give every series a value for it. Otherwise the chart leaves the last value out. [Turn rows into series](/docs/data/from-rows) builds both lists from your rows.
- **Colors.** A color belongs to the position in the list. If you take out the second series, the third one moves up and takes its color. Set `color` on each series to keep it.

## Show the change as movement

New values appear at once unless you ask for movement. Set `updateAnimDuration` in `chart`, in seconds, and each column moves from its old value to the new one. Readers then see what went up and what went down. The chart with the tigers uses `1`.

Use a second or less. For updates that come every few seconds, leave the setting out, or the chart never stands still. [Animation](/docs/customization/animation#move-to-new-data) has more on this.

## Update on a timer

A page that stays open, such as a screen on a wall, can ask for new numbers every minute. Wait for each answer before you plan the next request, and stop when the chart goes away:

```js
let timer;
let closed = false;

async function refresh() {
  try {
    const response = await fetch("/api/tigers");
    const rows = response.ok ? await response.json() : null;
    if (rows && !closed) update(rows);
  } finally {
    if (!closed) timer = setTimeout(refresh, 60_000);
  }
}

refresh();

function close() {
  closed = true;
  clearTimeout(timer);
  chart.dispose();
}
```

The `closed` flag covers a request that is still on its way when the page calls `close`. Its answer is dropped, and no new request is planned.

If a request fails, the chart keeps the last good numbers, and the next try comes a minute later.

If you call `setChartData` several times in a row, FusionCharts draws once, with the last data you gave it.

## Keep what the reader changed

In a chart with a legend, readers can click a name to hide its series. An update shows every series again. To keep them hidden, remember the clicks, and write them into the data with `visible`:

```js
const shown = {};

chart.addEventListener("legendItemClicked", (event, args) => {
  shown[args.datasetName] = args.visible;
});

const source = (series) => ({
  chart: { theme: "nova-light" },
  categories,
  dataset: series.map(({ name, values }) => ({
    seriesName: name,
    visible: shown[name] === false ? 0 : 1,
    data: values.map((value) => ({ value })),
  })),
});
```

## Know when the new drawing is there

`setChartData` returns before anything has changed on the screen. The `renderComplete` event fires when the new drawing is ready, on the first drawing and after every update. Wait for it before you export the chart or read its size.

```js
chart.addEventListener("renderComplete", () => console.log("Drawn with", chart.getJSONData().data.length, "columns"));
```

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing changes | The chart keeps data of its own. A change to your original object has no effect until you call `setChartData` |
| The title or the theme is gone | Pass `chart` along with `data`. `setChartData` replaces the whole `dataSource` |
| A setting jumps back | Settings from `setChartAttribute` last until the next `setChartData`. Put lasting ones in the `dataSource` |
| "No data to display" after an update | The new data has another shape than the type needs, or the list is empty |
| "Cannot read properties of undefined" | The chart was removed with `dispose()` before the update arrived. Stop your timers and requests when you remove a chart |
| The page gets slower over time | You make a new chart for every update. Keep one chart, and pass it new data |

## Related

```tiles
- [Live data](/docs/interactivity/live-data) Charts that take new values every second.
- [Change a chart](/docs/interactivity/change-a-chart) Switch types and settings with your own buttons.
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [Methods](/docs/api/methods) Everything a chart object can do.
```
