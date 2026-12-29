---
title: Sunburst and multi-level pie
line: Show a hierarchy as rings
search: Sunburst and multi-level pie charts
description: Show a hierarchy as rings around a center, with every ring one level deeper. Two chart types draw it, each from its own data.
---

A sunburst shows a hierarchy as rings. The whole is in the center, and each ring outward goes one level deeper. Every slice lines up with the slice it belongs to, so readers can follow it back to the center.

Use a sunburst when readers should see how groups and their members belong together. Use it for two or three rings with short names. For dozens of members or long names, use a [treemap](/docs/charts/treemap), which has more room for text.

A second type, `multilevelpie`, draws the same rings from nested data. See [sunburst chart types](#sunburst-chart-types).

The chart below shows where the bones of the human body are. Click a slice to zoom into it, and click the center to go back.

```js example title="The bones of the body" height=480 try="Zoom on click = allowDrillToNode: 0|1" try="Hole = innerRadius: 0%|30%"
{
  type: "sunburst",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where most of our bones are",
      allowDrillToNode: 1,
      innerRadius: "0%",
      valueFontColor: "#1F1B3A",
      plotToolText: "<b>$label</b><br>$value bones",
    },
    data: [
      { id: "all", parent: "", label: "Body", color: "#8A6EFF" },
      { id: "trunk", parent: "all", label: "Trunk", color: "#3E92F0" },
      { id: "limbs", parent: "all", label: "Limbs", color: "#F0722A" },
      { id: "skull", parent: "trunk", label: "Skull", value: 22, color: "#74B2F7" },
      { id: "ears", parent: "trunk", label: "Ears", value: 6, color: "#A3CDFA" },
      { id: "spine", parent: "trunk", label: "Spine", value: 26, color: "#74B2F7" },
      { id: "ribs", parent: "trunk", label: "Ribs", value: 25, color: "#A3CDFA" },
      { id: "arms", parent: "limbs", label: "Arms", value: 60, color: "#F89A66" },
      { id: "legs", parent: "limbs", label: "Legs", value: 60, color: "#FBB994" },
    ],
  },
}
```

Each row of `data` names its `parent`, and that builds the rings. The inner ring shows that most of these bones are in the arms and legs. `allowDrillToNode` turns the zoom on and off, and `innerRadius` opens a hole in the center.

## When to use a sunburst

| Your data | Use |
| --- | --- |
| A whole, its groups and their members | A sunburst |
| One level of parts | A [doughnut](/docs/charts/pie-and-doughnut) |
| Dozens of members, or long names | A [treemap](/docs/charts/treemap) |
| Members that readers compare exactly | A [bar chart](/docs/charts/column-and-bar) with one color per group |
| Steps that follow each other | A [Sankey diagram](/docs/charts/sankey) |

## Build a sunburst

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Both types are in the `fusioncharts/powercharts` file, which you load beside the main library.

1. Set `type` to `sunburst`.
2. Add a row for the center to `data`. Give it an `id` and a `label`, and leave its `parent` empty.
3. Add a row for each group, with the `id` of the center as its `parent`.
4. Add a row for each member, with the `id` of its group as its `parent`. Give it a `value`.
5. Set a `color` on each group, and a paler version of it on the members.
6. In `dataSource.chart`, set a `caption`, and set `theme` to `nova-light`.

This program follows the six steps:

```js program title="A first sunburst"
{
  type: "sunburst",
  dataSource: {
    chart: {
      caption: "The bones of the limbs",
      theme: "nova-light",
    },
    data: [
      { id: "all", parent: "", label: "Limbs", color: "#A794FF" },
      { id: "arms", parent: "all", label: "Arms", color: "#F89A66" },
      { id: "legs", parent: "all", label: "Legs", color: "#74B2F7" },
      { id: "shoulders", parent: "arms", label: "Shoulders", value: 4, color: "#FFD0B5" },
      { id: "free-arms", parent: "arms", label: "Arms and hands", value: 60, color: "#FBB994" },
      { id: "hips", parent: "legs", label: "Hips", value: 2, color: "#BFDDFB" },
      { id: "free-legs", parent: "legs", label: "Legs and feet", value: 60, color: "#8CC2F7" },
    ],
  },
}
```

You should see a center that says "Limbs", with a ring of two groups and a ring of four members around it. If you see a message in place of the rings, look it up under [common problems](#common-problems).

## The parts of a sunburst

A sunburst has no axes and no legend. The names stand on the slices.

```js parts title="The parts of a sunburst"
{
  type: "sunburst",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where most of our bones are",
      valueFontColor: "#1F1B3A",
    },
    data: [
      { id: "all", parent: "", label: "Body", color: "#A794FF" },
      { id: "trunk", parent: "all", label: "Trunk", color: "#74B2F7" },
      { id: "limbs", parent: "all", label: "Limbs", color: "#F89A66" },
      { id: "skull", parent: "trunk", label: "Skull", value: 22, color: "#8CC2F7" },
      { id: "ears", parent: "trunk", label: "Ears", value: 6, color: "#BFDDFB" },
      { id: "spine", parent: "trunk", label: "Spine", value: 26, color: "#8CC2F7" },
      { id: "ribs", parent: "trunk", label: "Ribs", value: 25, color: "#BFDDFB" },
      { id: "arms", parent: "limbs", label: "Arms", value: 60, color: "#FBB994" },
      { id: "legs", parent: "limbs", label: "Legs", value: 60, color: "#FFD0B5" },
    ],
  },
}
---
- 521,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 380,207 [Center](#data-for-a-sunburst) The whole. After a zoom, a click here leads back.
- 432,290 **Inner slice** A group. Its angle is the sum of its members.
- 520,300 **Outer slice** A member. It is lined up with its group.
- 238,222 [Label](#make-the-labels-fit) The name of a slice, turned to fit. Long ones are cut short.
- 380,176 [Border](#color-the-rings-by-group) The line between two slices or rings.
```

## Sunburst chart types

| Type | Draws | Its data |
| --- | --- | --- |
| `sunburst` | Rings that zoom on a click | One flat list, where every row names its parent |
| `multilevelpie` | The same rings, without the zoom | Slices nested inside each other |

Use `sunburst`, unless your data is already nested or a click has to do something else.

## Data for a sunburst

Each row in the `data` of a sunburst has an `id` and names its `parent`. Many databases store a tree this way, so the result of a query often fits as it is.

```js
data: [
  { id: "all", parent: "", label: "Body" },
  { id: "limbs", parent: "all", label: "Limbs" },
  { id: "arms", parent: "limbs", label: "Arms", value: 60 },
]
```

> [!WARNING]
> Every outer slice needs a `value`. If one of them has none, the whole chart says "No data to display".

- A parent without a `value` gets the sum of its children.
- A parent with a `value` larger than that sum leaves a gap in the ring outside it. Use the gap for an amount that you don't want to name.
- Several rows with an empty `parent` form the first ring around a hole, without a center.

```settings sunburst data
id
parent
label
value
```

## Data for a multi-level pie

A multi-level pie has no `data` list. Each slice holds its children in a list called `category`. The chart below shows the moons of the four giant planets.

```js example title="Moons of the giant planets" height=480 try="Highlight = highlightParentPieSlices: 0|1" try="Hole = innerRadius: 0%|30%"
{
  type: "multilevelpie",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Known moons of the giant planets",
      innerRadius: "0%",
      highlightParentPieSlices: 1,
      valueFontColor: "#1F1B3A",
      plotToolText: "<b>$label</b><br>$value moons",
    },
    category: [
      {
        label: "All",
        value: 453,
        color: "#8A6EFF",
        category: [
          {
            label: "Gas",
            value: 408,
            color: "#F0722A",
            category: [
              { label: "Saturn", value: 293, color: "#F89A66" },
              { label: "Jupiter", value: 115, color: "#FBB994" },
            ],
          },
          {
            label: "Ice",
            value: 45,
            color: "#12C0DE",
            category: [
              { label: "Uranus", value: 29, color: "#6FD9EC" },
              { label: "Neptune", value: 16, color: "#A5E8F3" },
            ],
          },
        ],
      },
    ],
  },
}
```

Give every slice a `value`, and the parents too, because a multi-level pie doesn't add up the children. Slices without a `value` share the ring equally. That suits data without amounts, such as an organization chart.

```settings multilevelpie category
label
value
color
link
toolText
showLabel
```

If a slice is too narrow for its name, set `showLabel` to `0` on that slice. The tooltip still shows the name.

## Color the rings by group

Give each group one strong color, and give everything inside the group paler versions of it. Readers then see which slices belong together. A slice without a `color` takes the next color of the theme, which doesn't show the groups.

`plotBorderColor` and `plotBorderThickness` style the lines between the slices.

## Change the size and shape of the rings

Four settings shape the rings of a `sunburst` and a `multilevelpie`:

| Setting | What it does |
| --- | --- |
| `innerRadius` | Opens a hole in the center |
| `pieRadius` | Sets the size of the whole chart |
| `totalAngle` | Sets how much of a circle is drawn. `180` draws a half circle |
| `centerAngle` | Turns the chart. With `90`, a half circle stands on its flat side |

```settings multilevelpie
innerRadius
pieRadius
totalAngle
centerAngle
```

> [!WARNING]
> Write `innerRadius` as text, such as `"60"` or `"20%"`. A plain number stops both chart types from drawing. The `width` of a multi-level pie has the same limit, so write `"600"` or `"100%"`.

## Make the labels fit

The two types place their labels differently:

- A `sunburst` turns each label along its slice, and shortens a label that doesn't fit.
- A `multilevelpie` writes all labels level, and lets them run over the edge of a slice. Set `autoRotateLabels` to `1` to turn and shorten them.

`showValues: 1` adds the number to each name. With `showPercentValues: 1` as well, the labels show the share of the parent. If the letters are hard to read on strong colors, set `textOutline` to `1` to draw a light edge around them.

```settings multilevelpie
autoRotateLabels
showValues
showPercentValues
valueFontColor
textOutline
```

## Highlight the path to the center

When a reader points at a slice, `highlightParentPieSlices` highlights the slices between it and the center. The setting is on by default in a sunburst, where the other slices fade. `unfocussedAlpha` sets how far they fade, from `0` for invisible to `100` for no change.

In a multi-level pie, `highlightChildPieSlices` highlights everything outside the slice instead.

```settings sunburst
highlightParentPieSlices
unfocussedAlpha
hoverFillColor
hoverFillAlpha
```

## Run your own code on a click

A click on a sunburst zooms in. To open a link or run your own code instead, set `allowDrillToNode` to `0`. The `dataPlotClick` event tells you which slice was clicked:

```js
events: {
  dataPlotClick: (event, args) => console.log(args.label, args.nodeId, args.nodeParentId),
}
```

`args.nodeId` and `args.nodeParentId` are the `id` and the `parent` from your data.

## Tooltip placeholders in a sunburst

Use these in `plotToolText`, together with the [common placeholders](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$label` | The name of the slice |
| `$value` | The number of the slice. For a group in a sunburst, that is the sum |
| `$percentValue` | The share of the slice in its parent, not in the whole |

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" in a sunburst | Give every outer slice a `value` |
| "Chart type not supported" | Load `fusioncharts/powercharts` as well |
| No chart, and an error in the console | Write `innerRadius` and `width` as text, not as plain numbers |
| Slices of one ring that are all equally wide | Give every slice of the multi-level pie a `value` |
| A gap in the outer ring | A parent has a `value` larger than its children together. Remove it, or correct the numbers |
| Labels on top of each other | Set `autoRotateLabels` to `1`, or hide some with `showLabel: 0` |
| Very thin slices in the outer ring | Keep two or three rings, or use a [treemap](/docs/charts/treemap) |

## Related

```tiles
- [Sunburst demo](/demos/charts/sunburst) The chart with its code in every framework.
- [Multi-level pie demo](/demos/charts/multi-level-pie) Rings from nested data, on a full page.
- [Sunburst settings](/docs/api/settings/sunburst) Every setting, by the part of the chart it changes.
- [Multi-level pie settings](/docs/api/settings/multilevelpie) The same list for the nested type.
```
