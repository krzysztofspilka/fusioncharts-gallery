---
title: Layout and size
line: Arrange charts on every screen
search: A responsive dashboard layout in CSS grid
description: Place several charts in a CSS grid that fits every screen, give each chart the right size, and print the page.
---

This guide shows how to arrange several FusionCharts charts on one page. Use it when the page already draws its charts, and they must fit every screen and also paper.

CSS does most of the work. A CSS grid places the charts, and a chart with `width: "100%"` fills the place it gets. When the window changes, the chart draws itself again in the new size. Two cases need extra code: charts in small cards, and charts on paper.

You need a page with at least two charts. The examples continue the program from [Build a dashboard](/docs/dashboards/overview).

## Decide what goes where

Readers start at the top left. Put the most important part there:

| Place | Content | Width |
| --- | --- | --- |
| First row | Two to five key numbers | The whole row, shared |
| Second row, left | The chart that answers the main question | Two thirds |
| Second row, right | The detail of the chosen value | One third |
| Rows below | Charts that explain the main chart | Halves or thirds |

- Put charts that readers compare next to each other, with the same height and the same scale.
- Put a control, such as a list of years, above everything it changes.
- If the page is longer than two screens, split it into two pages by question, and link them.

## Build the grid

Put each chart into a card, and put the cards into a grid with three columns.

```html
<main>
  <section class="card wide"><div id="all-years"></div></section>
  <section class="card"><div id="one-year"></div></section>
</main>
```

```css
main {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.card { min-width: 0; padding: 16px; }
.wide { grid-column: span 2; }

@media screen and (max-width: 900px) {
  main { grid-template-columns: minmax(0, 1fr); }
  .wide { grid-column: auto; }
}
```

These lines are important for charts:

| CSS | What happens without it |
| --- | --- |
| `minmax(0, 1fr)` | The columns grow with the window, but they don't become narrower again |
| `min-width: 0` on the card | The card stays as wide as its chart |
| `grid-column: auto` on small screens | The wide card still spans two columns, and the page scrolls sideways |

Then set the size in each chart:

- `width: "100%"` and a height in pixels, such as `height: 380`.
- `showBorder: 0`, because the card already has a frame.

To check the grid, make the browser window narrow and then wide again. The charts change their width both times. Below 900 pixels all cards stand in one column.

### Let the browser choose the number of columns

If all cards have the same width, the browser can calculate the number of columns. You don't need a media query then:

```css
main {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 16px;
}
```

## Make a chart fit a small card

A chart in a third of the page is about 300 pixels wide. That isn't enough for a legend with six names and an axis with units. Hide the parts that the reader finds elsewhere on the page.

Click "Small card" and then "Show less in it" to see the difference.

```js example title="One chart in a small card" height=380
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "Electricity by source", subCaption: "United Kingdom", numberSuffix: " TWh" },
    categories: [
      { category: [{ label: "2010" }, { label: "2013" }, { label: "2016" }, { label: "2019" }, { label: "2022" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Wind and solar", data: [{ value: 10.3 }, { value: 30.4 }, { value: 47.6 }, { value: 76.3 }, { value: 94.2 }, { value: 106.6 }] },
      { seriesName: "Bioenergy and hydro", data: [{ value: 15.9 }, { value: 22.8 }, { value: 35.4 }, { value: 43.5 }, { value: 41 }, { value: 46.4 }] },
      { seriesName: "Nuclear", data: [{ value: 62.1 }, { value: 70.6 }, { value: 71.7 }, { value: 56.2 }, { value: 47.4 }, { value: 35.9 }] },
      { seriesName: "Gas", data: [{ value: 175.7 }, { value: 95.8 }, { value: 143.4 }, { value: 133.1 }, { value: 125.8 }, { value: 93.2 }] },
      { seriesName: "Coal", data: [{ value: 107.6 }, { value: 130.3 }, { value: 30.7 }, { value: 6.9 }, { value: 5.9 }, { value: 0 }] },
      { seriesName: "Oil and other", data: [{ value: 10.5 }, { value: 8.4 }, { value: 10.4 }, { value: 11.3 }, { value: 10.4 }, { value: 11.5 }] },
    ],
  },
  actions: {
    "Small card": (chart) => chart.resizeTo(260, 300),
    "Show less in it": (chart) => {
      chart.setChartAttribute({ showLegend: 0, showYAxisValues: 0 });
      chart.resizeTo(260, 300);
    },
    "Full width": (chart) => {
      chart.setChartAttribute({ showLegend: 1, showYAxisValues: 1 });
      chart.resizeTo("100%", 380);
    },
  },
}
```

In the small card, the legend gets a scroll bar and takes about half of the height from the columns. Without the legend and the axis values, the columns are readable again. The exact values are still in the tooltips.

Hide the legend only if another chart on the page explains the same colors. In the example dashboard, the large chart next to the small one has the legend.

Try these settings in this order:

| Setting | What it hides |
| --- | --- |
| `showLegend: 0` | The legend |
| `showYAxisValues: 0` | The numbers on the axis. Add `showValues: 1` if the exact values matter |
| `subCaption: ""` | The second line of the title |
| `showLabels: 0` | The names around a pie or doughnut. Keep the legend in this case |

In a card of 300 pixels, a doughnut chart cuts off the names around the ring. Use `showLabels: 0` with a legend, or use a bar chart.

## Set the height

- Give all charts in one row the same height.
- Start with 300 to 400 pixels for most charts.
- For a bar chart, calculate about 40 pixels for each bar.

To set the height with CSS, use `height: "100%"` in the chart and give the element around the chart a height. See [Set the height with CSS](/docs/customization/size#set-the-height-with-css).

## Adapt the page to phones

On a phone, the grid has one column and shows the cards in the order of the HTML. Write the most important card first.

Check these points on a phone in upright position:

- **Key numbers.** They are on the same screen as the control that changes them.
- **Long names.** A narrow bar chart cuts them off. Use shorter names.
- **Many columns.** They become very thin. Show fewer periods, or [change to a bar chart](/docs/interactivity/change-a-chart#change-the-type).
- **Tooltips.** A phone has no mouse. A tap on a column shows the tooltip and also counts as a click.

Related tasks:

- To change settings below a certain width, see [Show less on small screens](/docs/customization/size#show-less-on-small-screens).
- To load a long page faster, [draw each chart as it comes into view](/docs/advanced/many-charts#draw-charts-as-they-come-into-view).

## Fill a large screen without scrolling

A dashboard on a wall must fit the screen, because nobody scrolls it. Give the page the height of the screen, and let the charts take the space below the key numbers:

```css
main {
  display: grid;
  grid-template: auto minmax(0, 1fr) / minmax(0, 2fr) minmax(0, 1fr);
  gap: 16px;
  box-sizing: border-box;
  height: 100dvh;
  padding: 16px;
}

.numbers { grid-column: 1 / -1; }
.card { min-height: 0; }
.chart { height: 100%; }
```

`.chart` is the element that a chart is drawn in. Set `width: "100%"` and `height: "100%"` in every chart. The line `min-height: 0` lets the charts shrink on a lower screen.

People read this screen from a distance and can't open tooltips. Make three changes:

- Show fewer charts than on a computer.
- Set `baseFontSize` to 18 or more.
- Set `showValues: 1`, so that the values are in the chart.

## Print the dashboard

A chart doesn't draw itself again for paper. It keeps its size from the screen, and the paper cuts off its right side. To prevent this, scale the drawings with this JavaScript and CSS:

```js
const drawings = () => document.querySelectorAll("main svg");

addEventListener("beforeprint", () => {
  for (const svg of drawings()) {
    svg.setAttribute("viewBox", `0 0 ${svg.width.baseVal.value} ${svg.height.baseVal.value}`);
  }
});

addEventListener("afterprint", () => {
  for (const svg of drawings()) svg.removeAttribute("viewBox");
});
```

```css
@media print {
  @page { size: A4 landscape; margin: 12mm; }
  body { padding: 0; background: none; }
  .card { break-inside: avoid; border: 1px solid #ddd; }
  main svg { max-width: 100%; height: auto; }
}
```

Each chart is an SVG drawing. The script writes the size of each drawing into its `viewBox` before the print, and the CSS then scales it to the width of the paper. After the print, the script removes the `viewBox` again.

- `break-inside: avoid` keeps each card on one page.
- `size: A4 landscape` leaves room for three columns.
- The word `screen` in the media query of the [grid](#build-the-grid) stops the browser from using the phone layout on paper.

To check the result, open the print preview of your browser. All charts are complete, and they stand in the same columns as on the screen.

For reports that are made automatically, use [FusionExport](/docs/fusionexport/dashboards). It creates a PDF of the page on your server. To let readers save all charts with a button, see [Export several charts](/docs/export/many-charts).

## Common problems

| Problem | Cause and solution |
| --- | --- |
| Charts become wider with the window and never narrower | Use `minmax(0, 1fr)` for the columns and `min-width: 0` for the card |
| The page scrolls sideways on a phone | A card still spans two columns. Set `grid-column: auto` in the media query |
| A chart is only a thin strip | The chart has `height: "100%"`, but the element around it has no height |
| The legend has a scroll bar | The chart is too small. Give it more room, or set `showLegend: 0` |
| Names around a doughnut are cut off | Set `showLabels: 0` and keep the legend |
| On paper, the right side of a chart is missing | Add the code from [Print the dashboard](#print-the-dashboard) |

## Related

```tiles
- [Size and responsive charts](/docs/customization/size) Every setting for the size of one chart.
- [Connect the charts](/docs/dashboards/connect-charts) Let one click change the whole page.
- [Many charts on a page](/docs/advanced/many-charts) Load a page with many charts faster.
- [Export several charts](/docs/export/many-charts) Save the page as one file.
```
