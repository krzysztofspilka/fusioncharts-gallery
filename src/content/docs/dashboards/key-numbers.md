---
title: Key numbers and gauges
line: The few numbers people open a dashboard for
search: KPI numbers and gauges for a dashboard
description: Show the few numbers people open a dashboard for, each with a trend or a target that says what it means.
---

A key number is a single value that readers check first, such as the sales of yesterday or the number of open orders. This page shows how to put key numbers on a dashboard, so that readers see the value and also whether it is good.

"106.6 TWh" alone doesn't tell a reader whether that is a lot. Give each key number one thing to compare with, such as last year's value or a target.

Use key numbers for two to five values. For more values, use a [grid](/docs/fusiongrid/overview) or a [chart](/docs/getting-started/choose-a-chart), because a long row of large numbers is hard to compare.

Except for columns, all chart types on this page are in the part `fusioncharts/widgets`. In a project with npm, [load this part](/docs/getting-started/quick-start#set-up-fusioncharts-once) first. From the CDN, FusionCharts loads it by itself.

## Choose the form for each number

| The question behind the number | Form | Chart type |
| --- | --- | --- |
| Is it going up or down? | [A number with a sparkline](#show-a-number-with-its-trend) | `sparkline` |
| How far is it from the goal? | [A bullet graph](#compare-a-number-with-a-target) | `hbullet` |
| When did it reach the goal? | [Columns with a target line](#show-when-a-target-was-reached) | `column2d` |
| Is it in a safe range now? | [A gauge](#show-a-live-value-on-a-gauge) | `angulargauge` |
| Only how much it is | Text in your page | None |

A bullet graph shows the same facts as a gauge in about half the height. Use a gauge for one value that changes while people watch, and bullet graphs for several values with goals.

## Show a number with its trend

Write the number as text in your page, and draw only the trend with FusionCharts. Text can be large, a reader can select it, and a screen reader reads it aloud.

This program makes three cards. Each one shows the latest value of a series and its change since the year before. A sparkline under these numbers shows all years.

1. Save the code below as `index.html`.
2. Open the file in a browser. You see three cards next to each other. On a phone they stand below each other.
3. Replace `years` and `cards` with your own data. The last value in `values` becomes the large number.

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>UK electricity in three numbers</title>
    <style>
      body { margin: 0; padding: 24px; background: #f4f4f8; color: #1f2333; font-family: system-ui, sans-serif; }
      main { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; }
      .card { min-width: 0; padding: 16px; border-radius: 12px; background: #fff; }
      h2 { margin: 0; font-size: 14px; font-weight: 500; }
      .now { margin: 4px 0 0; font-size: 32px; font-weight: 700; font-variant-numeric: tabular-nums; }
      .change { margin: 0 0 8px; font-size: 14px; }
    </style>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <main id="cards"></main>
    <script>
      const years = ["2019", "2020", "2021", "2022", "2023", "2024", "2025"];

      const cards = [
        { name: "Wind and solar", color: "#1FBD87", values: [76.3, 88.2, 77.1, 94.2, 97.7, 98.6, 106.6] },
        { name: "Gas", color: "#F0722A", values: [133.1, 111.9, 122.8, 125.8, 101.7, 87.4, 93.2] },
        { name: "Nuclear", color: "#8A6EFF", values: [56.2, 50.2, 46.1, 47.4, 40.6, 40.6, 35.9] },
      ];

      for (const { name, color, values } of cards) {
        const [before, now] = values.slice(-2);
        const change = now - before;

        const card = document.createElement("section");
        card.className = "card";
        card.innerHTML = `
          <h2>${name}</h2>
          <p class="now">${now.toFixed(1)} TWh</p>
          <p class="change">${change < 0 ? "▼ down" : "▲ up"} ${Math.abs(change).toFixed(1)} from ${years.at(-2)}</p>
          <div class="trend"></div>`;
        document.getElementById("cards").append(card);

        new FusionCharts({
          type: "sparkline",
          renderAt: card.querySelector(".trend"),
          width: "100%",
          height: 90,
          dataFormat: "json",
          dataSource: {
            chart: { theme: "nova-light", showBorder: 0, lineColor: color, lineThickness: 3, setAdaptiveYMin: 1, numberSuffix: " TWh" },
            dataset: [{ data: values.map((value, i) => ({ label: years[i], value })) }],
          },
        }).render();
      }
    </script>
  </body>
</html>
```

Three settings shape the sparkline:

| Setting | What it does here |
| --- | --- |
| `setAdaptiveYMin: 1` | Starts the scale near the smallest value, so that small changes show |
| `lineThickness: 3` | Keeps the line visible at this size |
| `numberSuffix: " TWh"` | Puts the unit into the tooltip |

Because of `setAdaptiveYMin`, the height of one sparkline can't be compared with the height of another. The large number carries the comparison.

Each card says "up" or "down" in words and with an arrow. Don't show a change by color alone, because some readers can't tell red from green. Color also needs a meaning: "down" is good for costs and bad for sales.

> [!NOTE]
> Without a license key, FusionCharts prints a trial notice in each chart. In a sparkline less than 50 pixels tall, the notice covers the line. Use 80 pixels or more until you have [set your key](/docs/getting-started/license).

To place sparklines in the rows of a table, see [Fit one in a table cell](/docs/charts/sparklines#fit-one-in-a-table-cell).

## Compare a number with a target

A bullet graph draws the value as a bar and the target as a line across it. These two show how much of the land and of the ocean is protected. The target for both is 30% by 2030, set by the [Kunming-Montreal Global Biodiversity Framework](https://www.cbd.int/gbf/targets/3).

```js example title="Protected land and its target" height=170 try="Numbers on the scale = showTickValues: 1|0"
{
  type: "hbullet",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Protected land",
      lowerLimit: 0,
      upperLimit: 40,
      numberSuffix: "%",
      showValue: 1,
      plotFillColor: "#8A6EFF",
      targetColor: "#C99A1E",
      targetThickness: 5,
      majorTMNumber: 5,
      minorTMNumber: 0,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 30, code: "#12C0DE", alpha: 35 },
        { minValue: 30, maxValue: 40, code: "#1FBD87", alpha: 35 },
      ],
    },
    value: 18.7,
    target: 30,
  },
}
```

```js example title="Protected ocean and its target" height=170
{
  type: "hbullet",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Protected ocean",
      lowerLimit: 0,
      upperLimit: 40,
      numberSuffix: "%",
      showValue: 1,
      plotFillColor: "#8A6EFF",
      targetColor: "#C99A1E",
      targetThickness: 5,
      majorTMNumber: 5,
      minorTMNumber: 0,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 30, code: "#12C0DE", alpha: 35 },
        { minValue: 30, maxValue: 40, code: "#1FBD87", alpha: 35 },
      ],
    },
    value: 10,
    target: 30,
  },
}
```

Put `value` and `target` next to `chart`, not inside it. Inside `chart` they have no effect.

Give all bullet graphs with the same unit the same `lowerLimit` and `upperLimit`. Readers compare the lengths of the bars, and two scales make that comparison wrong. The `caption` stands to the left of the bar and takes width from it. For a list of bullet graphs, leave `caption` out and write the names in your page, so that all bars start at the same place. The [Bullet graph](/docs/gauges/bullet) page explains all the settings.

## Show when a target was reached

Use columns with a trend line to show how a value came closer to its target over the years. In this chart the line marks half of all electricity.

```js example title="Renewables and the halfway line" height=360 try="Values on the columns = showValues: 1|0"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Share of UK electricity from renewables",
      numberSuffix: "%",
      yAxisMaxValue: 60,
      showValues: 1,
      paletteColors: "#8A6EFF,#12C0DE,#F0722A,#C99A1E,#3E92F0,#1FBD87",
    },
    data: [
      { label: "2010", value: 6.9 },
      { label: "2013", value: 14.9 },
      { label: "2016", value: 24.5 },
      { label: "2019", value: 36.6 },
      { label: "2022", value: 41.6 },
      { label: "2025", value: 52.1 },
    ],
    trendlines: [
      { line: [{ startValue: 50, displayValue: "Half", color: "#F0507A", thickness: 2, valueOnRight: 1 }] },
    ],
  },
}
```

`startValue` is the height of the line, and `displayValue` is its text. When the target is higher than all values, the axis grows until the line fits. See [Trend lines and zones](/docs/customization/trend-lines) for more lines and for shaded zones.

## Show a live value on a gauge

A gauge shows one value and the range it is in. Click the buttons to see the needle move.

```js example title="A gauge with three moments" height=320
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity from renewables",
      lowerLimit: 0,
      upperLimit: 100,
      numberSuffix: "%",
      showValue: 1,
      valueBelowPivot: 1,
      gaugeInnerRadius: "70%",
      majorTMNumber: 5,
      minorTMNumber: 0,
      refreshInterval: 1,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 50, code: "#F0722A" },
        { minValue: 50, maxValue: 100, code: "#1FBD87" },
      ],
    },
    dials: { dial: [{ value: 52.1 }] },
  },
  actions: {
    "2010": (chart) => chart.feedData("value=6.9"),
    "2019": (chart) => chart.feedData("value=36.6"),
    "2025": (chart) => chart.feedData("value=52.1"),
  },
}
```

On a dashboard, choose the limits and the ranges once and keep them. When the ranges change with the data, the same position of the needle means something else each day.

A gauge without a caption needs about 200 pixels in height. In smaller tiles, use a bullet graph.

## Update a key number

Change the text and the chart in one function, so that they never show different values:

```js
function showOcean(percent) {
  document.getElementById("ocean").textContent = `${percent}%`;
  oceanChart.feedData(`value=${percent}&target=30`);
}
```

`feedData` works on gauges and bullet graphs. It takes the new values as text, and it doesn't draw the chart again. A chart looks for new values every two seconds, or every second with `refreshInterval: 1`. For a sparkline, call `setJSONData` with the whole new data source.

[Live data](/docs/interactivity/live-data) shows how to get new values from a server.

## Common problems

| Problem | What to do |
| --- | --- |
| The bullet graph shows no value | Move `value` and `target` out of `chart` |
| A sparkline looks flat | Set `setAdaptiveYMin` to `1` |
| The trial notice covers the sparkline | Make the chart 80 pixels tall, or [set your license key](/docs/getting-started/license) |
| `feedData` seems to do nothing | Wait two seconds, or set `refreshInterval` to `1` |
| "Chart type not supported" in a project with npm | Load `fusioncharts/widgets` as well. See [Packages and modules](/docs/advanced/modules) |

## Related

```tiles
- [Bullet graph](/docs/gauges/bullet) Value, target and ranges in one bar.
- [Angular gauge](/docs/gauges/angular) Needles, ranges and limits.
- [Sparklines](/docs/charts/sparklines) Trends the size of a word.
- [Reactor Control Room](/demos/dashboards/nuclear-plant) A control room that stays quiet until something is wrong.
```
