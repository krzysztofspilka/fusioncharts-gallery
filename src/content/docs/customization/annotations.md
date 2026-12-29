---
title: Annotations
line: Draw your own text and shapes on a chart
search: Draw your own text and shapes on a chart
description: Draw your own text, shapes and pictures on a chart, attach them to a column, and change them from code.
---

Draw your own text or shape on a chart, for example a note beside a peak. FusionCharts calls these annotations.

Use an annotation to say what the data can't, such as why a value is so high. Use only a few, and keep each one short. For a line or a zone at a value on the axis, use [Trend lines](/docs/customization/trend-lines) instead, because they follow the scale of the axis.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. Annotations go into `dataSource`, next to `chart`.

## Add a note to a column

The note in this chart is attached to the last column. It has a line and a text:

```js example title="The great aurora" height=420
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The great aurora of May 2024",
      yAxisName: "Strength of the magnetic storm",
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "6 May", value: 16 },
      { label: "7 May", value: 6 },
      { label: "8 May", value: 5 },
      { label: "9 May", value: 5 },
      { label: "10 May", value: 105 },
      { label: "11 May", value: 271, color: "#F0722A" },
    ],
    annotations: {
      groups: [{
        id: "note",
        showBelow: 0,
        items: [
          { id: "line", type: "line", x: "$dataset.0.set.5.startX - 40", y: "$dataset.0.set.5.startY + 14",
            toX: "$dataset.0.set.5.startX - 4", toY: "$dataset.0.set.5.startY + 14", color: "#F0722A", thickness: 2 },
          { id: "text", type: "text", text: "Northern lights{br}over Florida", align: "right", fontSize: 14, bold: 1, color: "#F0722A",
            x: "$dataset.0.set.5.startX - 48", y: "$dataset.0.set.5.startY + 14" },
        ],
      }],
    },
  },
  actions: {
    "Hide the note": (chart) => chart.annotations.hide("note"),
    "Show the note": (chart) => chart.annotations.show("note"),
    "Change the text": (chart) => chart.annotations.update("text", { text: "The strongest storm{br}in 20 years" }),
  },
}
```

### Add your own annotation

1. Add `annotations` to `dataSource`, next to `chart` and `data`.
2. Give it a list called `groups`. A group holds the items that belong together, such as a line and its text.
3. In a group, add a list called `items`. Each item has a `type` and a place.
4. Give the group and its items an `id`, so your code can find them later.

This is the smallest annotation, one text:

```js
annotations: {
  groups: [{
    id: "note",
    items: [{ id: "text", type: "text", text: "Hello", x: "$canvasCenterX", y: "$canvasCenterY", color: "#F0722A" }],
  }],
}
```

"Hello" now appears in the middle of the chart. If you see nothing, check that `annotations` isn't inside `chart`.

Three rules apply to groups:

- Settings on a group, such as `fontSize`, apply to all its items.
- A group can have its own `x` and `y`. Its items then count their places from that point.
- Later items are drawn over earlier ones. Put a box first and the text on it second.

## Choose a place

The place of an item is `x` and `y`, in pixels from the top left corner of the chart. Fixed numbers are wrong as soon as the data or the size changes. Use a placeholder to attach an item to a part of the chart:

| Placeholder | What it stands for |
| --- | --- |
| `$canvasStartX`, `$canvasEndX`, `$canvasCenterX` | The area between the axes. All of these exist with `Y` too |
| `$chartStartX`, `$chartEndX`, `$chartCenterX` | The whole chart |
| `$dataset.0.set.5.startX` | The sixth column of the first series. Both count from 0 |
| `$dataset.0.set.5.centerX`, `$dataset.0.set.5.endX` | The middle and the right side of that column |
| `$xaxis.label.1.startX` | The second label on the x-axis |
| `$gaugeCenterX`, `$gaugeCenterY` | The middle of a gauge |

The title and the legend have placeholders too, such as `$captionStartX` and `$legendEndY`.

You can add and subtract pixels, as in `"$canvasEndX - 100"`. Other math doesn't work. A misspelled placeholder counts as 0, so the item appears at the edge of the chart.

### What happens when the chart changes its size

When the size of the chart changes, annotations follow these rules:

- **Placeholders** are calculated again, so a note stays with its column.
- **Pixel numbers and the size of shapes** scale with the chart. A circle with a radius of 20 gets a radius of 10 when the chart is half as large.
- **Texts and pictures** keep their size.

To keep the size of shapes as well, set `autoScale: 0` in `annotations`, next to `groups`.

## Mark a group of columns

To mark several columns, draw a rectangle behind them. It goes from `x`, `y` to `toX`, `toY`:

```js example title="Bones of the human body" height=420
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Most of our 206 bones are in the limbs",
      subCaption: "Arms with hands, legs with feet",
      showValues: 1,
      yAxisMaxValue: 80,
      paletteColors: "#8A6EFF,#3E92F0,#F0722A,#F0507A",
    },
    data: [
      { label: "Skull", value: 22 },
      { label: "Spine", value: 26 },
      { label: "Arms", value: 60 },
      { label: "Legs", value: 60 },
    ],
    annotations: {
      groups: [{
        id: "bands",
        items: [
          { type: "rectangle", x: "$canvasStartX", y: "$canvasStartY", toX: "$canvasCenterX - 4", toY: "$canvasEndY", color: "#8A6EFF", fillAlpha: 14, radius: 8 },
          { type: "rectangle", x: "$canvasCenterX + 4", y: "$canvasStartY", toX: "$canvasEndX", toY: "$canvasEndY", color: "#F0722A", fillAlpha: 14, radius: 8 },
          { type: "text", text: "Head and trunk", x: "$canvasStartX + 16", y: "$canvasStartY + 20", align: "left", fontSize: 14, bold: 1, color: "#8A6EFF" },
          { type: "text", text: "Limbs", x: "$canvasCenterX + 20", y: "$canvasStartY + 20", align: "left", fontSize: 14, bold: 1, color: "#F0722A" },
        ],
      }],
    },
  },
}
```

The two bands divide the chart into halves, and each has the color of its text. The rectangles use placeholders and no fixed numbers, so they fit the chart at every width.

Annotations are behind the columns. To bring a group to the front, set `showBelow: 0` on it. Put notes in front and bands behind.

## Choose a shape

The `type` of an item decides what it draws:

| `type` | What it needs besides `x` and `y` |
| --- | --- |
| `text` | `text`, and `wrapWidth` to break long lines. `{br}` starts a new line |
| `rectangle` | `toX`, `toY`, and `radius` for round corners |
| `line` | `toX`, `toY`, `thickness`, and `dashed: 1` for dashes |
| `circle` | `radius`, and `yRadius` for an oval |
| `polygon` | `radius` and `sides` |
| `arc` | `radius`, `innerRadius`, `startAngle`, `endAngle` |
| `path` | `path`, written as in SVG |

`color` fills a shape, and `fillAlpha` makes it see-through. `showBorder: 1` adds an edge, with `borderColor` and `borderThickness`.

### Style a text

A text is centered on its `x` and `y`. These settings change that:

- `align: "left"` starts the text at `x`, and `align: "right"` ends it there.
- `vAlign` does the same for `y`.
- `rotateText: "left"` turns the text upright. Write the value in quotes.

A long text stays on one line until you set `wrapWidth`, in pixels. With `wrapHeight` as well, a text that is too long ends in three dots. `bgColor` draws a box behind the text, and the box fits the text:

```js
{
  type: "text",
  text: "A longer note that explains this column in two or three lines",
  x: "$canvasCenterX",
  y: "$canvasStartY + 40",
  wrapWidth: 160,
  color: "#1E1B3A",
  bgColor: "#FFE9A8",
}
```

## Add a picture

An item with the type `image` shows a picture from a `url`, such as an icon beside a column:

```js
{ id: "flag", type: "image", url: "/icons/flag.svg", x: "$dataset.0.set.2.startX", y: "$dataset.0.set.2.startY - 30" }
```

For a picture, `x` and `y` are its top left corner. `xScale` and `yScale` change its size in percent, so `50` makes it half as large.

The chart doesn't wait for the picture, which appears when it has loaded. If people export your charts, check that the picture is in the exported file.

## Add a tooltip or a click

`toolText` gives an item a tooltip. For a click, listen for `annotationClick`:

```js
chart.addEventListener("annotationClick", (event, args) => {
  console.log("You clicked", args.annotationId);
});
```

Tooltips and clicks need the item in front, so set `showBelow: 0` on its group. Two more events, `annotationRollOver` and `annotationRollOut`, fire when the mouse arrives and leaves. A `link` on an item opens a web page, with the same rules as the [links on columns](/docs/interactivity/drill-down#open-a-page).

Don't put important facts in the tooltip of an annotation, because it needs a mouse. Write the main message in the title or beside the chart as well, for readers who use a [screen reader](/docs/accessibility/screen-readers).

## Change annotations from code

Use `chart.annotations` to change items after the chart is drawn. The chart itself isn't drawn again. The buttons under the first example use these calls:

| Call | What it does |
| --- | --- |
| `chart.annotations.update("text", { text: "New" })` | Changes the settings of one item |
| `chart.annotations.hide("note")` and `show("note")` | Hides or shows an item or a group |
| `chart.annotations.addItem("note", { … }, true)` | Adds an item to a group and draws it |
| `chart.annotations.addGroup({ … })` | Adds a group |
| `chart.annotations.destroy("text")` | Removes an item or a group for good |
| `chart.annotations.clear()` | Removes everything |

Call `addItem` before `update`. `addItem` draws all annotations again from the start, so earlier changes with `update` are lost.

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing is drawn | `annotations` belongs next to `chart`, not inside it |
| The shape is at the edge of the chart | A placeholder has a typing error, or its column doesn't exist |
| It is hidden behind the columns | Set `showBelow` to `0` on the group |
| The note is on the wrong column | Columns and series count from 0, so the sixth one is `5` |
| The tooltip or the click doesn't work | The item is behind the columns. Set `showBelow` to `0` |
| No chart after you set `rotateText` | Write the value in quotes, such as `"left"` |
| Shapes shrink on a phone | Set `autoScale` to `0` in `annotations` |

## Related

```tiles
- [Trend lines and zones](/docs/customization/trend-lines) Mark a target or a range on the axis.
- [Logo](/docs/customization/logo) A picture in the corner, without a shape of your own.
- [Titles](/docs/customization/titles) A subtitle is often enough to explain one number.
```
