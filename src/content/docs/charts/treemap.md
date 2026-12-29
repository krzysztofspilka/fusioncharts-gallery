---
title: Treemap
line: Show parts of a whole as rectangles
search: Treemap charts with groups you can open
description: Show parts of a whole as nested rectangles, sized by one number and colored by another. Readers can click into a group.
---

A treemap fills a rectangle with smaller ones, each as large as its value. The boxes can be nested: every group is a box, and its members are boxes inside it. The color of a box can show a second number.

Use a treemap for parts of a whole when there are too many parts for a pie, and when the parts belong to groups. Don't use it when readers need exact numbers. A treemap has no axis, and people compare areas less well than lengths. Use a [bar chart](/docs/charts/column-and-bar) for that.

The chart below splits a coffee harvest by continent and then by country. Click a group to fill the chart with it, and click the bar at the top to go back.

```js example title="Where the world's coffee grows" height=460 try="Layout = algorithm: squarified|sliceanddice" try="Names of the groups = showParent: 0|1"
{
  type: "treemap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Coffee harvest of 2024/25",
      subCaption: "Countries with more than 6 million bags",
      algorithm: "squarified",
      showParent: 1,
      showChildLabels: 1,
      labelFontColor: "#1F1B3A",
      labelFontSize: 10,
      plotToolText: "<b>$label</b><br>$value million bags",
    },
    data: [
      {
        label: "The world",
        fillColor: "#C9C3E6",
        data: [
          {
            label: "South America",
            fillColor: "#FFC2A1",
            data: [
              { label: "Brazil", value: 65.5, fillColor: "#FF9E6B" },
              { label: "Colombia", value: 14.8, fillColor: "#FFAF85" },
            ],
          },
          {
            label: "Asia",
            fillColor: "#B8EFD8",
            data: [
              { label: "Vietnam", value: 29, fillColor: "#6FD9AE" },
              { label: "Indonesia", value: 10.7, fillColor: "#8FE3C0" },
              { label: "India", value: 6.1, fillColor: "#B8EFD8" },
            ],
          },
          {
            label: "Africa",
            fillColor: "#D9CEFF",
            data: [
              { label: "Ethiopia", value: 11.5, fillColor: "#B7A3FF" },
              { label: "Uganda", value: 6.7, fillColor: "#C7B8FF" },
            ],
          },
        ],
      },
    ],
  },
}
```

Each box is as large as its `value`, and each group is as large as its members together. `fillColor` gives the countries of one continent shades of one color. `algorithm` changes how the boxes are laid out.

## When to use a treemap

| Your data | Use |
| --- | --- |
| A whole with groups and many members | A treemap |
| A few parts without groups | A [pie](/docs/charts/pie-and-doughnut) or a [bar chart](/docs/charts/column-and-bar) |
| Values that are close to each other | A [bar chart](/docs/charts/column-and-bar) |
| Levels whose order matters more than their size | A [sunburst](/docs/charts/sunburst) |
| Two groupings that cross, such as region and product | A [marimekko](/docs/charts/marimekko) or a [heat map](/docs/charts/heat-map) |
| Rises and falls | [Columns](/docs/charts/column-and-bar), or a treemap with the change as its color |

## Build a treemap

Before you start, [install FusionCharts](/docs/getting-started/quick-start). The treemap is in the `fusioncharts/treemap` file, which you load beside the main library.

1. Set `type` to `treemap`.
2. Add one box for the whole, as the only entry in `data`. Give it a `label`.
3. Put the groups inside that box, in a `data` list of its own. A group is a box with another `data` list.
4. Give each innermost box a `label` and a `value`. The chart adds up the values for the groups.
5. In `dataSource.chart`, set `showChildLabels` to `1` to print the names of the innermost boxes.
6. Give each box a `fillColor`, or [color the boxes by a second number](#color-the-boxes-of-a-treemap).

This program draws one group of four boxes, and loads the file of the treemap:

```js program title="A first treemap"
{
  type: "treemap",
  dataSource: {
    chart: {
      caption: "Coffee harvest of 2024/25",
      theme: "nova-light",
      showChildLabels: 1,
    },
    data: [
      {
        label: "Coffee",
        fillColor: "#C9C3E6",
        data: [
          { label: "Brazil", value: 65.5, fillColor: "#FF9E6B" },
          { label: "Vietnam", value: 29, fillColor: "#6FD9AE" },
          { label: "Colombia", value: 14.8, fillColor: "#FFC2A1" },
          { label: "Ethiopia", value: 11.5, fillColor: "#B7A3FF" },
        ],
      },
    ],
  },
}
```

You should see four named boxes under a bar that says "Coffee", with Brazil as the largest. If you see something else, look it up under [common problems](#common-problems).

## The parts of a treemap

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a treemap"
{
  type: "treemap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The Great Lakes",
      subCaption: "Size shows the surface, color shows the depth",
      showChildLabels: 1,
      labelFontColor: "#1F1B3A",
      legendCaption: "Deepest point in m",
    },
    colorRange: {
      gradient: 1,
      minValue: 0,
      code: "#FFD479",
      color: [
        { code: "#FFD479", maxValue: 100 },
        { code: "#8FE3C0", maxValue: 250 },
        { code: "#A794FF", maxValue: 410 },
      ],
    },
    data: [
      {
        label: "Great Lakes",
        fillColor: "#C9C3E6",
        data: [
          { label: "Superior", value: 82100, sValue: 406 },
          { label: "Huron", value: 59600, sValue: 229 },
          { label: "Michigan", value: 57800, sValue: 282 },
          { label: "Erie", value: 25700, sValue: 64 },
          { label: "Ontario", value: 18960, sValue: 244 },
        ],
      },
    ],
  },
}
---
- 466,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 540,57 [Subcaption](/docs/customization/titles) The best place to explain the size and the color.
- 434,99 [Header](#let-readers-open-a-group) The name of the group. In an open group, a click leads back.
- 148,165 [Box](#data-for-a-treemap) One value of your data. Its size shows how large it is.
- 706,267 [Box label](#make-the-names-readable) The name of the box. It is cut short when it doesn't fit.
- 454,341 [Scale title](/docs/customization/legend) What the colors mean, and in which unit.
- 300,363 [Color scale](#color-the-boxes-of-a-treemap) It turns the second number into a color.
- 694,363 [Handle](#color-the-boxes-of-a-treemap) Drag it to gray out the boxes outside a range.
- 474,388 **Stops** The values where one color turns into the next.
```

## Data for a treemap

The data of a treemap is a tree with one box at the top. Each box holds its children in a `data` list of its own, as many levels deep as you need.

```js
data: [
  {
    label: "The world",
    data: [
      { label: "Asia", data: [{ label: "Vietnam", value: 29 }, { label: "India", value: 6.1 }] },
      { label: "Africa", data: [{ label: "Ethiopia", value: 11.5 }] },
    ],
  },
]
```

Only the innermost boxes need a `value`. A parent without a `value` is as large as its children together. If you give a parent a `value`, that number sets its size, so make sure that it agrees with the children.

```settings treemap data
label
value
sValue
fillColor
fontColor
```

## Color the boxes of a treemap

There are two ways to color the boxes, and one chart can use both. A `fillColor` on a box wins over the color scale.

### Set the colors yourself

Set `fillColor` on each box. Use one color for each group, with lighter and darker shades for its members. A box without a `fillColor` takes the next color of the theme, which has no meaning.

### Color by a second number

`value` sets the size of a box. To let the color show another number, add an `sValue` to each box and a `colorRange` to `dataSource`. The chart below shows the surface of five lakes as the size, and their depth as the color.

```js example title="Large lakes and deep lakes" height=420 try="Names = showChildLabels: 0|1" try="Layout = algorithm: squarified|sliceanddice"
{
  type: "treemap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Size shows the surface, color shows the depth",
      algorithm: "squarified",
      showChildLabels: 1,
      labelFontColor: "#1F1B3A",
      plotToolText: "<b>$label</b><br>Surface: $value km²<br>Deepest point: $sValue m",
    },
    colorRange: {
      gradient: 1,
      minValue: 0,
      code: "#FFD479",
      color: [
        { code: "#FFD479", minValue: 0, maxValue: 100 },
        { code: "#8FE3C0", minValue: 100, maxValue: 250 },
        { code: "#A794FF", minValue: 250, maxValue: 410 },
      ],
    },
    data: [
      {
        label: "Great Lakes",
        fillColor: "#C9C3E6",
        data: [
          { label: "Superior", value: 82100, sValue: 406 },
          { label: "Huron", value: 59600, sValue: 229 },
          { label: "Michigan", value: 57800, sValue: 282 },
          { label: "Erie", value: 25700, sValue: 64 },
          { label: "Ontario", value: 18960, sValue: 244 },
        ],
      },
    ],
  },
}
```

Erie covers more ground than Ontario, but its color shows that it is far shallower. Drag a handle on the color scale to narrow the range. Boxes outside the range turn gray.

A `colorRange` has a starting color in `code`, and then one stop for each entry in `color`. The stops are in the units of `sValue`. A box above the last stop is gray, so set the last `maxValue` to at least your largest `sValue`. The gradient of a [heat map](/docs/charts/heat-map) works the same way.

To keep the colors but remove the scale from the chart, set `gradient` to `0`.

```settings treemap colorRange
gradient
minValue
startLabel
endLabel
```

## Choose how the space is divided

`algorithm` decides how a treemap divides its space:

| `algorithm` | Good for | Drawback |
| --- | --- | --- |
| `squarified`, the default | Boxes close to squares, which are the easiest to compare | Doesn't keep the order of your data |
| `sliceanddice` | Keeping the order, with boxes that stay in place when the values change | Small values become thin strips |

With `sliceanddice`, `slicingMode` sets the direction:

| `slicingMode` | What it does |
| --- | --- |
| `vertical` | Cuts the first level into columns and the next into rows |
| `horizontal` | Cuts the first level into rows and the next into columns |
| `alternate` | Changes the direction within a level |

Draw a treemap in a frame that is close to a square, or wider than it is tall. A long, narrow frame makes thin boxes with either layout.

## Make the names readable

A treemap hides the names of its innermost boxes until you set `showChildLabels` to `1`. A name that doesn't fit is cut short, or broken into lines in a narrow box. The tooltip holds the full name.

- To give the boxes more room, set `showParent` to `0`, which removes the header of each group.
- To add space between a group and its members, set `horizontalPadding` and `verticalPadding`.
- To make names readable on strong colors, set `labelFontColor` for all boxes, or `fontColor` for one box.
- To draw a soft outline around the letters, set `labelGlow` to `1` and pick a `labelGlowColor`.

```settings treemap
showChildLabels
showParent
labelFontSize
labelFontColor
horizontalPadding
verticalPadding
plotBorderColor
plotBorderThickness
```

## Let readers open a group

A click on a box opens its group, and the group fills the chart. You don't need a setting for this. Two controls lead back:

- A click on the header of the open group goes up one level.
- A click on the path above that header goes straight to the level you pick.

The chart below sorts the 206 bones of an adult by where they are. The boxes for the hips and the shoulders are too small for a name. Click "Limbs" to give them room.

```js example title="The 206 bones of the body" height=440 try="Path at the top = showNavigationBar: 0|1" try="Levels at once = maxDepth: 1|2"
{
  type: "treemap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where our 206 bones are",
      showChildLabels: 1,
      showNavigationBar: 1,
      maxDepth: 2,
      labelFontColor: "#1F1B3A",
      plotToolText: "<b>$label</b><br>Bones: $value",
    },
    data: [
      {
        label: "Body",
        fillColor: "#C9C3E6",
        data: [
          {
            label: "Head and trunk",
            fillColor: "#BFDDFB",
            data: [
              { label: "Spine", value: 26, fillColor: "#8CC2F7" },
              { label: "Rib cage", value: 25, fillColor: "#A6D0F9" },
              { label: "Skull", value: 22, fillColor: "#8CC2F7" },
              { label: "Ears", value: 6, fillColor: "#A6D0F9" },
              { label: "Throat", value: 1, fillColor: "#74B2F7" },
            ],
          },
          {
            label: "Limbs",
            fillColor: "#FFC2A1",
            data: [
              { label: "Arms and hands", value: 60, fillColor: "#FF9E6B" },
              { label: "Legs and feet", value: 60, fillColor: "#FFAF85" },
              { label: "Shoulders", value: 4, fillColor: "#FF9E6B" },
              { label: "Hips", value: 2, fillColor: "#FFD9C6" },
            ],
          },
        ],
      },
    ],
  },
  events: {
    drillDown(event, args) {
      console.log("Opened", args.node.label);
    },
  },
}
```

Two settings change how readers move through the levels:

- `showNavigationBar: 0` replaces the path with two buttons in the top right corner. The arrow goes up one level, and the house goes back to the start.
- `maxDepth` limits how many levels show at once. With `1`, readers see the groups and nothing inside them.

### React when a reader opens a group

A treemap runs these events. `args.node` is the box that the reader opened.

| Event | Runs |
| --- | --- |
| `beforeDrillDown` | Before a group opens. Call `event.preventDefault()` to keep it closed |
| `drillDown` | After a group opened |
| `drillDownCancelled` | After `beforeDrillDown` kept a group closed |
| `beforeDrillUp` | Before the chart goes back up |
| `drillUp` | After the chart went back up |

```js
events: {
  drillDown: (event, args) => console.log(args.node.label),
}
```

A click on the path runs none of these events. If your page has to follow along, set `showNavigationBar` to `0`, because the two buttons and the header do run them.

## Tooltip placeholders in a treemap

Use these in `plotToolText`, together with the [common placeholders](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$label` | The name of the box |
| `$value` | The number behind the size of the box |
| `$sValue` | The second number, behind the color |

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported" | Load `fusioncharts/treemap` as well |
| Only the first group | `data` has several boxes at the top. Wrap them in a single parent |
| One name in an empty chart | `data` is a plain list. Put the list inside a single parent |
| Missing boxes, or boxes that stick out of the frame | One of the values is negative. Show a fall with color instead, through `sValue` |
| Boxes without names | Set `showChildLabels` to `1` |
| Gray boxes | Their `sValue` is outside the `colorRange`. Raise the last `maxValue` |
| A group that looks too large | The group has its own `value`. Remove it, and the chart adds up the children |

## Related

```tiles
- [Treemap demo](/demos/charts/tree-map) The chart with its code in every framework.
- [Treemap settings](/docs/api/settings/treemap) Every setting, by the part of the chart it changes.
- [Sunburst](/docs/charts/sunburst) The same data as rings around a center.
- [Drill-down](/docs/interactivity/drill-down) Open another chart when a reader clicks.
```
