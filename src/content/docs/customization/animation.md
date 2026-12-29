---
title: Animation
line: Set how a chart moves, or keep it still
search: Chart animation: set it or turn it off
description: Set how long a chart takes to draw, move columns to new data, and turn motion off for readers who don't want it.
---

Set how long a chart takes to appear, let its shapes move to new data, or turn motion off. All times are in seconds.

Use motion when it shows what changed, for example when columns move from old values to new ones. Turn it off on pages that people open often, because they have to wait for it. Some people also get dizzy from movement, so [respect readers who want less motion](#respect-readers-who-want-less-motion).

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`.

## Set how long the first drawing takes

A chart grows to its full size when it first appears, in one second. `animationDuration` changes that time. `animation: 0` draws the chart at once.

```js example title="The largest telescope mirrors" height=400 try="Seconds = animationDuration: 1|2|4" try="Animation = animation: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest telescope mirrors",
      numberSuffix: " m",
      yAxisMaxValue: 14,
      showValues: 1,
      animation: 1,
      animationDuration: 2,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Hobby-Eberly", value: 11 },
      { label: "Gran Telescopio", value: 10.4 },
      { label: "Keck", value: 10 },
      { label: "Large Binocular", value: 8.4 },
      { label: "Subaru", value: 8.2 },
    ],
  },
  actions: { "Play again": (chart) => chart.render() },
}
```

If nothing moves in this example, your device asks websites for less motion, and this site follows that. Press "4" to see how long four seconds are. Half a second to one second is enough for most pages.

### When to use it

| Your page | Good choice |
| --- | --- |
| An article | One second |
| A dashboard that people open every day | `animation: 0`, or half a second |
| Many charts on one page | `animation: 0` |
| Live data | A short `realTimeUpdateAnimDuration` for each new value |
| A picture or an automated test | `animation: 0` |

> [!WARNING]
> `animationDuration: 0` doesn't turn the animation off. Use `animation: 0`.

## Move to new data

When you [update a chart](/docs/data/update), the new values appear at once. Set `updateAnimDuration`, and the columns move from the old values to the new ones. Readers then see what changed.

```js example title="Ten years of solar electricity" height=400 try="Seconds = updateAnimDuration: 0|1|2"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Ten years of solar electricity",
      yAxisName: "Terawatt-hours a year",
      yAxisMaxValue: 120,
      showValues: 1,
      updateAnimDuration: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Japan", value: 23.5 },
      { label: "Germany", value: 35.5 },
      { label: "Spain", value: 13.7 },
      { label: "France", value: 6.4 },
    ],
  },
  actions: {
    "2014": (chart) => {
      const data = [23.5, 35.5, 13.7, 6.4].map((value, i) => ({ ...chart.getJSONData().data[i], value }));
      chart.setChartData({ ...chart.getJSONData(), data }, "json");
    },
    "2024": (chart) => {
      const data = [96.8, 74.1, 58.3, 25.1].map((value, i) => ({ ...chart.getJSONData().data[i], value }));
      chart.setChartData({ ...chart.getJSONData(), data }, "json");
    },
  },
}
```

Press "2024". Japan's column grows the most, and you can follow each column to its new height. With `0`, the new chart replaces the old one at once, so the difference is harder to see.

`updateAnimDuration` works on these charts:

- column, bar, line and area charts
- pie charts and funnels
- treemaps
- gauges

Give the axis a fixed `yAxisMaxValue`. Without it, the scale can change while the columns move.

A change of one setting with `setChartAttribute`, or of the chart type, still happens at once.

## Set each kind of motion

Each kind of motion has its own time:

| Setting | What it times |
| --- | --- |
| `animationDuration` | The first drawing |
| `updateAnimDuration` | A move to new data |
| `legendInteractionAnimDuration` | Hiding a series from the legend |
| `slicingAnimDuration` | A pie slice moving out |
| `realTimeUpdateAnimDuration` | A gauge or live chart getting a new value |

By default, only the first drawing and the pie slices move. The other motions happen at once until you set a time. `animation: 0` turns all of them off.

`crossLineAnimation: 1` lets the [crosshair](/docs/customization/crosshair) move smoothly from point to point. It is off by default.

## Animate a pie chart

A pie chart opens counterclockwise. `animateClockwise: 1` turns the direction around. `alphaAnimation: 1` fades the pie in instead:

```js example title="Salt in seawater, by ion" height=400 try="Clockwise = animateClockwise: 0|1" try="Fade in = alphaAnimation: 0|1"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Salt in seawater, by ion",
      numberSuffix: "%",
      showPercentValues: 0,
      showLegend: 0,
      animateClockwise: 1,
      alphaAnimation: 0,
      animationDuration: 1.5,
    },
    data: [
      { label: "Chloride", value: 55 },
      { label: "Sodium", value: 30.6 },
      { label: "Sulfate", value: 7.7 },
      { label: "Magnesium", value: 3.7 },
      { label: "All others", value: 3 },
    ],
  },
  actions: { "Play again": (chart) => chart.render() },
}
```

## Respect readers who want less motion

People can ask their device for less motion, often because movement makes them dizzy. FusionCharts doesn't read that setting of the device. Read it with `matchMedia`, and pass it to the chart:

```js
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const dataSource = {
  chart: { theme: "nova-light", animation: calm ? 0 : 1 },
  data,
};
```

To test this, turn on "Reduce motion" in the settings of your device and load the page again. The chart now appears at once.

To set it for every chart, put it in [a theme of your own](/docs/themes/create-your-own), and name both themes on your charts:

```js
FusionCharts.register("theme", {
  name: "calm",
  theme: { base: { chart: { animation: calm ? 0 : 1, updateAnimDuration: 1 } } },
});

// chart: { theme: "nova-light,calm" }
```

[Motion and zoom](/docs/accessibility/motion-and-zoom) covers the accessibility rules for movement.

## Wait for the animation to end

The `renderComplete` event fires when the chart is drawn and no longer moves. Wait for it before you print the chart or take its picture:

```js
chart.addEventListener("renderComplete", () => {
  chart.exportChart({ exportFormat: "png" });
});
```

With `animation: 0`, the event fires almost at once, so automated tests run faster. `renderComplete` fires again after new data. To run your code only the first time, remove the listener inside it with `chart.removeEventListener`.

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing moves, although `animation` is `1` | Your device may ask for less motion, and your page or theme may pass that on |
| The chart still grows with `animationDuration: 0` | Use `animation: 0` |
| New data appears with a jump | Set `updateAnimDuration` to `0.5` or more |
| The columns move, but the scale jumps | Set `yAxisMaxValue`, so both sets of data share one scale |
| An exported picture shows half a chart | Wait for `renderComplete`, or turn the animation off |

## All animation settings

```settings msline
animation
animationDuration
updateAnimDuration
legendInteractionAnimDuration
crossLineAnimation
crossLineAnimationDuration
```

Pie and doughnut charts also have these settings:

```settings doughnut2d
animateClockwise
alphaAnimation
slicingAnimDuration
```

## Related

```tiles
- [Update a chart](/docs/data/update) New data without a new chart.
- [Live data](/docs/interactivity/live-data) Charts that move as values arrive.
- [Accessibility](/docs/accessibility/overview) Charts everyone can use.
- [Testing](/docs/advanced/testing) Steady pictures for your tests.
```
