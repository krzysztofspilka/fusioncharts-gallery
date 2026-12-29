---
title: Size and responsive charts
line: Charts that fit every screen
search: Responsive charts that fit every screen
description: Make a chart follow the width of your page, set its height with CSS, resize it from code, and rotate or scale it.
---

Set the size of a chart, or make it follow the width of your page. You need a page with an element for the chart. The [quick start](/docs/getting-started/quick-start) shows both.

Use `width: "100%"` on every page that people open on phones. Use a fixed width when the space never changes, such as in a printed report.

When the size changes, the chart draws itself again. It chooses new steps for the axis and new places for the labels. The text keeps its size and stays sharp.

## Let the chart follow the page

Set `width: "100%"` and a height in pixels. The chart fills the element it is drawn in, and follows that element when the window or the layout changes.

```js example title="The highest mountains" height=420
{
  type: "msbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Height and prominence of five mountains",
      subCaption: "Prominence is how far a mountain rises above its surroundings",
      numberSuffix: " m",
      formatNumberScale: 0,
    },
    categories: [
      { category: [{ label: "Everest" }, { label: "K2" }, { label: "Aconcagua" }, { label: "Denali" }, { label: "Kilimanjaro" }] },
    ],
    dataset: [
      { seriesName: "Height", data: [{ value: 8849 }, { value: 8611 }, { value: 6961 }, { value: 6190 }, { value: 5895 }] },
      { seriesName: "Prominence", data: [{ value: 8849 }, { value: 4020 }, { value: 6961 }, { value: 6140 }, { value: 5885 }] },
    ],
  },
  actions: {
    "Phone": (chart) => chart.resizeTo(320, 420),
    "Tablet": (chart) => chart.resizeTo(560, 420),
    "Full width": (chart) => chart.resizeTo("100%", 420),
  },
}
```

Press "Phone". The labels move closer together, and the axis shows fewer numbers. The bars keep their names. The chart does this without any rule from you.

You need one element and these settings:

```html
<div id="chart"></div>
```

```js
new FusionCharts({
  type: "msbar2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource,
}).render();
```

`width` and `height` go next to `type`, not inside `chart`. To test the result, make the window narrower. The chart follows. Without the two settings, a chart is 400 pixels wide and 300 high.

`width` takes these values:

| You write | You get |
| --- | --- |
| `width: 500` | 500 pixels, on every screen |
| `width: "100%"` | The full width of the element, also after it changes |
| `width: "50%"` | Half of that width |

> [!WARNING]
> Never add `px`. A chart with `width: "500px"` gets the wrong size. Write the number without a unit.

## Set the height with CSS

`height: "100%"` takes the height of the element, so the element needs a height. Without one, the chart is a thin strip.

```css
#chart {
  aspect-ratio: 16 / 9;
}

@media (max-width: 600px) {
  #chart {
    aspect-ratio: 3 / 4;
  }
}
```

With `aspect-ratio`, the chart keeps its shape at any width. The taller shape on phones leaves room for the legend and for titles on two lines.

The best height depends on the chart:

| Chart | A good height |
| --- | --- |
| Bars | About 40 pixels for each bar |
| Columns and lines | 300 to 450 pixels |

## When a chart grows but never shrinks

A chart inside `display: flex` or `display: grid` can get wider but not narrower. The item around it refuses to become narrower than its content, and the content is the chart. `min-width: 0` lets the item shrink:

```css
.card {
  min-width: 0; /* the flex or grid item around the chart */
}
```

In a grid, `grid-template-columns: repeat(2, minmax(0, 1fr))` does the same for all columns.

A chart in a hidden tab needs no extra code. It takes the right size when the tab is shown.

## Change the size from code

Use `chart.resizeTo` when a button on your page changes the size, such as "Full screen". For a window that changes its size, use `width: "100%"` instead.

| Call | What happens |
| --- | --- |
| `chart.resizeTo(420, 260)` | Sets both, in pixels |
| `chart.resizeTo(300)` | Sets the width and keeps the height |
| `chart.resizeTo("100%", 260)` | Fills the width, and follows it from now on |

The `resized` event fires after each change of the size, also when the page caused it:

```js
chart.addEventListener("resized", (event, args) => {
  console.log(`Now ${args.pixelWidth} by ${args.pixelHeight} pixels`);
});
```

## Show less on small screens

A chart fits its labels by itself when it gets narrow. To change more, such as the place of the legend, set other settings below a width that you choose:

```js
const small = window.matchMedia("(max-width: 600px)");

const fit = () => chart.setChartAttribute({
  showValues: small.matches ? 0 : 1,
  legendPosition: small.matches ? "bottom" : "right",
});

small.addEventListener("change", fit);
fit();
```

`fit` runs once at the start, and again each time the window crosses 600 pixels. To test it, make the window narrower than that. The values disappear, and the legend moves under the chart.

Bars often work better than columns on a phone, because long names keep their place at the side. `chart.chartType("bar2d")` changes the type. The new type must take the same kind of data. [Change a chart](/docs/interactivity/change-a-chart) explains which types fit together.

## Make a thumbnail

A thumbnail is a small picture of a chart that opens the full chart on a click. Text is too small to read at that size, so remove everything except the shapes:

```js example title="From chart to thumbnail" height=400
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest moons",
      subCaption: "Diameter in kilometers",
      formatNumberScale: 0,
      paletteColors: "#8A6EFF,#F0722A,#1FBD87,#3E92F0,#F0507A",
    },
    data: [
      { label: "Ganymede", value: 5262 },
      { label: "Titan", value: 5150 },
      { label: "Callisto", value: 4821 },
      { label: "Io", value: 3643 },
      { label: "Europa", value: 3122 },
    ],
  },
  actions: {
    "Thumbnail": (chart) => {
      chart.setChartAttribute({ caption: "", subCaption: "", showLabels: 0, showYAxisValues: 0, numDivLines: 0, showToolTip: 0 });
      chart.resizeTo(200, 120);
    },
    "Full chart": (chart) => {
      chart.setChartAttribute({ caption: "The largest moons", subCaption: "Diameter in kilometers", showLabels: 1, showYAxisValues: 1, numDivLines: 4, showToolTip: 1 });
      chart.resizeTo("100%", 400);
    },
  },
}
```

| To remove | Set |
| --- | --- |
| The title and the subtitle | Leave `caption` and `subCaption` out |
| The names and the numbers | `showLabels: 0` and `showYAxisValues: 0` |
| The grid lines | `numDivLines: 0` |
| The legend | `showLegend: 0` |
| The tooltip and the hover effect | `showToolTip: 0` and `plotHoverEffect: 0` |
| The first animation | `animation: 0` |

To open the full chart, put the thumbnail inside a button or a link of your own. It then works with a keyboard too. For a small chart beside a number, use a [sparkline](/docs/charts/sparklines).

## Rotate, scale or skew a chart

Set `applyCssTransform: 1` when the element around a chart has a CSS `transform`. An example is a slide that is scaled to fit the screen. Without the setting, the chart looks correct but doesn't know where the mouse is. The mouse over one column then opens the tooltip of another.

The transform can be on any element around the chart:

```html
<div style="transform: scale(0.7) rotate(-6deg)">
  <div id="chart"></div>
</div>
```

```js example title="A tilted chart" height=400 try="Follow the transform = applyCssTransform: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of sleep a day",
      applyCssTransform: 1,
      paletteColors: "#8A6EFF,#F0722A,#1FBD87,#3E92F0,#F0507A",
    },
    data: [
      { label: "Bat", value: 19.9 },
      { label: "Armadillo", value: 18.1 },
      { label: "Owl monkey", value: 17 },
      { label: "Human", value: 8 },
      { label: "Horse", value: 2.9 },
    ],
  },
  actions: {
    "Tilt": (chart) => { chart.options.containerElement.style.transform = "scale(0.7) rotate(-6deg)"; },
    "Straight": (chart) => { chart.options.containerElement.style.transform = ""; },
  },
}
```

Press "Tilt" and point at the columns. Each one opens its own tooltip. Then press "Off" and point again. The tooltips now belong to other columns.

`applyCssTransform` works for these transforms, alone or together, and also when they change later:

| Transform | With the setting on |
| --- | --- |
| `scale`, `scaleX`, `scaleY` | Works, also for a mirrored chart |
| `rotate` | Works |
| `skew`, `skewX`, `skewY` | Works |
| `translate` | Works, and needs no setting |
| `rotateX`, `rotateY` and other 3D turns | Not covered, so the tooltips can be off |

Write them in the `transform` property. CSS also has separate properties with the names `scale` and `rotate`. The chart doesn't read those.

Don't use a transform to fit a chart into less space, because the text gets smaller too. Change its width and height instead.

## Common problems

| What you see | What to do |
| --- | --- |
| The chart is a thin strip | The height is `100%`, and the element has none. Give it one with CSS |
| The size is wrong and the console says `NaN` | Remove `px` from the width and the height |
| It grows with the window but never shrinks | Add `min-width: 0` to the flex or grid item around it |
| It is 400 by 300, whatever you set | `width` and `height` belong next to `type`, not in `chart` |
| Tooltips open for the wrong column | An element around the chart has a `transform`. Set `applyCssTransform` to `1` |
| The text is tiny | The chart is scaled with CSS. Change its width and height instead |

## Related

```tiles
- [Spacing](/docs/customization/spacing) Smaller margins for a chart in a small card.
- [Labels](/docs/customization/labels) What happens to long labels when space runs out.
- [Dashboards](/docs/dashboards/overview) Several charts that share one page.
```
