---
title: Performance
line: Find out why a chart is slow, and fix it
search: Chart performance: make a slow chart fast
description: Find out why a chart is slow, pick a chart type that takes your number of points, and update a chart without replacing it.
---

This page helps you make a slow chart faster. Use it when a chart holds thousands of points, when its data changes all the time, or when your readers have slow phones.

You don't need it for a chart with a few hundred points, which is on the screen in less than a tenth of a second. For a page with dozens of charts, read [Many charts on a page](/docs/advanced/many-charts).

Most slow charts have one of two causes. The chart type isn't made for that much data, or the page waits for something else, such as the code or the data. Work through these steps in order, and stop when the chart is fast enough:

1. **[Measure](#measure-the-time) the chart and the page.** The numbers tell you which of the two causes you have.
2. **[Choose a type](#choose-a-type-for-the-number-of-points) that takes your number of points.** This helps most.
3. **[Turn off](#turn-off-what-you-don-t-need) markers, values and the opening animation.**
4. **Send fewer points.** Averages or sums for each week load faster and are easier to read. [Turn rows into series](/docs/data/from-rows) shows how to group them.

The chart below holds one value for every day since 2017, more than 3,600 in all. Drag the handles under the chart to zoom in. The line then shows more detail.

```js example title="3,600 days in one chart" height=460
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Extra", type: "number" },
  ],
  data: "day-length.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "Every day since 2017, and how much it ran over 24 hours" },
    yAxis: [{ plot: { value: "Extra", type: "line" }, title: "Extra time", format: { suffix: " ms" } }],
  },
}
```

`type: "timeseries"` draws the chart with FusionStock. When the screen has no room for each day, FusionStock joins days into weeks or months. The drawing stays small however many days the data holds.

## Measure the time

This code logs the time from the call to `render()` to the finished chart, in milliseconds:

```js
performance.mark("start");
chart.addEventListener("renderComplete", () => {
  console.log(performance.measure("chart", "start").duration);
});
chart.render();
```

Set `animation: 0` while you measure, because `renderComplete` waits for the opening animation to end. Then compare the result with the time the whole page takes:

| What you find | What to do |
| --- | --- |
| The chart takes most of the time | Change the type, or send fewer points |
| The chart takes a tenth of a second and the page three seconds | Open the Network tab of the browser's developer tools, and look for the largest files |
| The chart is fast for you and slow for others | Open the Performance tab, slow the processor down four times, and measure again |

A chart passes through several steps before a reader sees it:

| Step | How long it takes | What to do |
| --- | --- | --- |
| Loading the library | Depends on the connection | Load [only the parts you use](/docs/advanced/bundle-size) |
| Loading the data | Depends on your server | Send fewer rows, or averages |
| Building the table, FusionStock only | 0.2 seconds for 100,000 rows | Build it once and keep it |
| Drawing | See the table of chart types | Pick a type made for the number of points |
| The opening animation | 1 second | Set `animation: 0` |

## Choose a type for the number of points

| You have | Use |
| --- | --- |
| Up to about 5,000 points | Any chart type |
| More, along a time axis | [FusionStock](/docs/fusionstock/overview) |
| More, along any other axis | [Zoom line](/docs/charts/zoom-line) |
| Up to about 20,000 dots | [Zoom scatter](/docs/charts/zoom-scatter) |
| More dots than that | A [heat map](/docs/charts/heat-map) of how many fall in each cell |

These recommendations come from our own measurements. We drew each chart with random numbers, 900 pixels wide and 500 high, with the animation off. The time runs from the call to `render()` until the browser has painted the result. It is the middle one of three runs. The laptop has an Apple M1 processor. In the last column the browser runs four times slower, like a cheap phone.

| Chart | Points | Laptop | Four times slower |
| --- | --- | --- | --- |
| Column | 1,000 | 0.06 s | 0.11 s |
| Column | 10,000 | 0.14 s | 0.5 s |
| Line | 1,000 | 0.06 s | 0.12 s |
| Line | 5,000 | 0.17 s | 0.7 s |
| Line without markers | 5,000 | 0.13 s | 0.5 s |
| Scatter | 5,000 | 0.17 s | 0.7 s |
| Heat map | 4,900 cells | 0.12 s | 0.4 s |
| Zoom line, data as text | 50,000 | 0.3 s | 1 s |
| Zoom scatter | 20,000 | 0.4 s | 1.4 s |
| FusionStock | 50,000 | 0.2 s | 0.6 s |
| FusionStock | 500,000 | 1.4 s | 5.2 s |

Your own times will differ. Use the table to compare the types with each other.

A 3D chart is heavier than a flat one, because each column has several sides. With 1,000 columns it puts more than 5,000 shapes on the page, where the flat chart needs 1,200.

## Turn off what you don't need

Three settings make the most difference to a large chart.

| Setting | What it saves |
| --- | --- |
| `drawAnchors: 0` | The marker on every point of a line or an area. With 5,000 points, markers are nearly all the shapes in the chart |
| `animation: 0` | One second at the start |
| `showValues: 0` | The text on each point or column |

Compare them in this example. The button puts 3,600 days into an ordinary line chart. The box under the chart tells how long your browser took and how many elements it drew. Then turn the markers off and press the button again.

```js example title="Time it in your browser" height=440 try="Markers = drawAnchors: 0|1"
{
  type: "line",
  dataSource: {
    chart: { theme: "nova-light", caption: "How much the last days ran over 24 hours", numberSuffix: " ms", drawAnchors: 1, animation: 0 },
    data: [
      { label: "2026-11-19", value: 1.696 },
      { label: "2026-11-20", value: 1.818 },
      { label: "2026-11-21", value: 1.785 },
      { label: "2026-11-22", value: 1.639 },
    ],
  },
  actions: {
    "Draw 3,600 days": async (chart) => {
      const rows = await (await fetch("/docs/data/day-length.json")).json();
      const start = performance.now();
      chart.addEventListener("renderComplete", function done() {
        chart.removeEventListener("renderComplete", done);
        const time = Math.round(performance.now() - start);
        const elements = chart.getSVGString().match(/<\w/g).length;
        console.log(`${rows.length} days: ${time} ms, ${elements} elements`);
      });
      chart.setJSONData({
        chart: { ...chart.getJSONData().chart, caption: "Every day since 2017", showValues: 0 },
        data: rows.map(([label, value]) => ({ label, value })),
      });
    },
  },
}
```

The browser lays out and paints every element. That is why the number of elements tells you more about the speed of a chart than the number of points.

## Know which points a chart leaves out

A chart 900 pixels wide can't show 5,000 columns side by side. When a chart gets more than about 1.5 points for each pixel, it groups neighboring points and draws only some of them:

| Chart | What it keeps of each group | What can go missing |
| --- | --- | --- |
| Line and area | The lowest and the highest point | Nothing you would see |
| Column and bar | The highest value | A deep negative value between positive ones |

The setting `plotBinSize` is the width of a group in pixels. A larger number draws fewer points, and `0` draws them all. Set it to `0` for a column chart that has negative values and more columns than pixels:

```js
chart: { theme: "nova-light", plotBinSize: 0 }
```

Give the values as numbers, not as text. In a chart with grouped points, the text `"90"` counts as more than `"100"`, and the highest value goes missing.

## Send long lines as text

A zoom line can read its data as one long text with a separator between the numbers. The library then doesn't have to read an object for each point.

```js
{
  chart: { theme: "nova-light", compactDataMode: 1, dataSeparator: "|" },
  categories: [{ category: "Mon|Tue|Wed" }],
  dataset: [{ seriesName: "Visits", data: "120|98|143" }],
}
```

In our test, 50,000 points took 0.3 seconds as text and 4 seconds as objects. With a few thousand points there is no real difference, so use objects there. [Zoom line](/docs/charts/zoom-line#the-data) explains the format.

## Build a FusionStock table once

FusionStock first builds a table from your rows, and then draws it. Of the 1.4 seconds that half a million rows took, the table needed 0.9. Two habits save that time:

- **Reuse the table.** Give the same table to the new chart when readers change the look or the type.
- **Add rows to the table you have** when new data arrives. In a table of 10,000 rows, one more row took 4 milliseconds and a new table took 30.

[Data engine](/docs/fusionstock/data-engine) shows both.

## Update a chart instead of replacing it

A chart that stays keeps its listeners, and its columns move to their new heights instead of growing from zero again.

| What changes | Use | What it costs |
| --- | --- | --- |
| New points on the right, all the time | [`feedData`](/docs/interactivity/live-data) on a real-time chart | About 0.1 milliseconds a call |
| The values | [`setJSONData`](/docs/data/update) | One drawing |
| One setting | [`setChartAttribute`](/docs/interactivity/change-a-chart) | One drawing |

When changes come many times a second:

- **Collect them.** Change your data first, and call `setJSONData` once. After 20 calls in a row, the chart draws only the last data, but your code has prepared 20 objects.
- **Draw less often.** On a real-time chart, `refreshInterval: 1` draws once a second, however many points come in.
- **Limit the points.** The setting `numDisplaySets` says how many points a real-time chart holds. 100 are enough for most charts.

## Load the library later

The library is often the largest file on the page. Load it with `import()` when the first chart is needed, and the text of the page appears sooner.

```js
button.addEventListener("click", async () => {
  const { drawReport } = await import("./report.js");
  drawReport();
});
```

`report.js` is a file of yours that imports FusionCharts. The browser fetches both after the click. [Bundle size](/docs/advanced/bundle-size) has the size of each part.

## Give memory back

Call `dispose()` on a chart before you take it off the page. Without it, the chart stays in memory with its data and its listeners, and an app that stays open for hours gets slower.

```js
chart.dispose();
```

The components for Angular, Vue, Svelte and React do this for you, with a few exceptions in React. [Many charts on a page](/docs/advanced/many-charts#give-memory-back) lists them, and shows how to find a chart that was left behind.

## Common problems

| What you see | What to do |
| --- | --- |
| The page freezes while the chart draws | The type isn't made for that many points. [Choose another one](#choose-a-type-for-the-number-of-points), or group the rows |
| The chart reacts late to the pointer | Set `drawAnchors: 0`, or use a type that draws fewer shapes |
| A low column is missing among thousands | Columns keep the highest value of each group. Set `plotBinSize: 0` |
| The highest value is missing | The values are text. Turn them into numbers |
| The chart is ready one second late | That is the opening animation. Set `animation: 0` |
| The page gets slower the longer it is open | Call `dispose()` on charts you remove |

## Related

```tiles
- [Many charts on a page](/docs/advanced/many-charts) Draw each chart when readers scroll to it.
- [Bundle size](/docs/advanced/bundle-size) Load only the chart types you use.
- [FusionStock](/docs/fusionstock/overview) Charts for long histories.
- [Live data](/docs/interactivity/live-data) How often new points are drawn.
```
