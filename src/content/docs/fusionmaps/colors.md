---
title: Color by value
line: Color regions by their values
search: Choropleth maps: color regions by value
description: Color the regions of a map by their values to make a choropleth, in steps or along a gradient, and set up the legend.
---

`colorRange` sets which values get which color on a map. It goes in `dataSource`, next to `data`, and works in one of two ways:

- **Steps** sort the regions into a few groups, each with one color.
- **A gradient** gives every value its own shade between two or more colors.

Without a `colorRange`, the map draws a gradient in the color of the theme, from your lowest value to your highest. Set your own when the limits or the colors matter to your readers.

You need a map with values, as in [Map data](/docs/fusionmaps/data).

## Steps or a gradient

| Your data | Use | Because |
| --- | --- | --- |
| Falls into groups that have names | Steps | Readers can match a color to a name in the legend |
| Has limits that matter, such as a target | Steps | The color changes exactly at the limit |
| Changes smoothly, such as temperature | A gradient | Small differences stay visible |
| Has a few values far above the rest | A gradient with a color in the middle | The small regions don't all look the same |
| Will be printed or read on a phone | Steps | Four colors are easier to tell apart than forty shades |

If you aren't sure, use three to five steps.

## Steps

Each entry in `color` is one step, with the values it covers. `displayValue` is its name in the legend. This map sorts the countries of the European Union by the year they joined. Click a year in the legend to clear the color of that group.

```js example title="When each country joined the EU" height=520
{
  type: "maps/europe",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Joining the European Union",
      subcaption: "The 27 members of today",
      formatNumber: 0,
      showLabels: 0,
      legendPosition: "bottom",
    },
    colorRange: {
      color: [
        { minValue: 1958, maxValue: 1959, code: "#8A6EFF", displayValue: "1958" },
        { minValue: 1973, maxValue: 1987, code: "#F0722A", displayValue: "1973-86" },
        { minValue: 1995, maxValue: 1996, code: "#12C0DE", displayValue: "1995" },
        { minValue: 2004, maxValue: 2014, code: "#1FBD87", displayValue: "2004-13" },
      ],
    },
    data: [
      { id: "005", value: 1958 }, { id: "013", value: 1958 }, { id: "014", value: 1958 },
      { id: "019", value: 1958 }, { id: "023", value: 1958 }, { id: "029", value: 1958 },
      { id: "010", value: 1973 }, { id: "018", value: 1973 }, { id: "015", value: 1981 },
      { id: "032", value: 1986 }, { id: "038", value: 1986 },
      { id: "003", value: 1995 }, { id: "012", value: 1995 }, { id: "039", value: 1995 },
      { id: "044", value: 2004 }, { id: "009", value: 2004 }, { id: "011", value: 2004 },
      { id: "016", value: 2004 }, { id: "020", value: 2004 }, { id: "022", value: 2004 },
      { id: "025", value: 2004 }, { id: "031", value: 2004 }, { id: "036", value: 2004 },
      { id: "037", value: 2004 }, { id: "007", value: 2007 }, { id: "033", value: 2007 },
      { id: "008", value: 2013 },
    ],
  },
}
```

A second click brings the color back. The value here is a year, so `formatNumber: 0` keeps the map from shortening 1958 to 1.96K. Countries outside the Union have no entry in `data`, so they are gray.

Each step can have these settings.

| Setting | What it does |
| --- | --- |
| `minValue`, `maxValue` | The values the step covers |
| `code` | Its color, as a hex code with six digits |
| `displayValue` | Its name in the legend. Without it, the legend shows the numbers, such as "20-60" |

### Where one step ends

A value on the border of two steps goes to the higher one. With steps from 0 to 20 and from 20 to 60, a value of 20 gets the second color. So start each step with the number where the one before ends.

Leave out `minValue` in the first step and `maxValue` in the last one, and they have no limit on that side. New data then always has a step.

```js
colorRange: {
  color: [
    { maxValue: 20, code: "#C99A1E", displayValue: "Under 20" },
    { minValue: 20, maxValue: 60, code: "#12C0DE", displayValue: "20 to 60" },
    { minValue: 60, code: "#8A6EFF", displayValue: "60 and more" },
  ],
},
```

> [!WARNING]
> Let the steps cover every value, with no gaps. A value above the last step or in a gap still gets a color, but not one from your legend.

## A gradient

Set `gradient: 1`, give the first color and its value, then a color for each value further up. The map mixes all the shades in between.

This one shows how many people live in each state. The bar under the map has a handle at each end. Drag the left one to the right, and only the states with the most people keep their color.

```js example title="People in each state" height=480
{
  type: "maps/usa",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where Americans live",
      subcaption: "Millions of people, census of 2020",
      numberSuffix: "M",
      showLabels: 0,
    },
    colorRange: {
      gradient: 1,
      minValue: 0,
      code: "#12C0DE",
      color: [
        { maxValue: 10, code: "#8A6EFF" },
        { maxValue: 40, code: "#F0507A" },
      ],
    },
    data: [
      { id: "CA", value: 39.5 }, { id: "TX", value: 29.1 }, { id: "FL", value: 21.5 }, { id: "NY", value: 20.2 },
      { id: "PA", value: 13 }, { id: "IL", value: 12.8 }, { id: "OH", value: 11.8 }, { id: "GA", value: 10.7 },
      { id: "NC", value: 10.4 }, { id: "MI", value: 10.1 }, { id: "NJ", value: 9.3 }, { id: "VA", value: 8.6 },
      { id: "WA", value: 7.7 }, { id: "AZ", value: 7.2 }, { id: "MA", value: 7 }, { id: "TN", value: 6.9 },
      { id: "IN", value: 6.8 }, { id: "MD", value: 6.2 }, { id: "MO", value: 6.2 }, { id: "WI", value: 5.9 },
      { id: "CO", value: 5.8 }, { id: "MN", value: 5.7 }, { id: "SC", value: 5.1 }, { id: "AL", value: 5 },
      { id: "LA", value: 4.7 }, { id: "KY", value: 4.5 }, { id: "OR", value: 4.2 }, { id: "OK", value: 4 },
      { id: "CT", value: 3.6 }, { id: "UT", value: 3.3 }, { id: "IA", value: 3.2 }, { id: "NV", value: 3.1 },
      { id: "AR", value: 3 }, { id: "MS", value: 3 }, { id: "KS", value: 2.9 }, { id: "NM", value: 2.1 },
      { id: "NE", value: 2 }, { id: "ID", value: 1.8 }, { id: "WV", value: 1.8 }, { id: "HI", value: 1.5 },
      { id: "NH", value: 1.4 }, { id: "ME", value: 1.4 }, { id: "RI", value: 1.1 }, { id: "MT", value: 1.1 },
      { id: "DE", value: 1 }, { id: "SD", value: 0.9 }, { id: "ND", value: 0.8 }, { id: "AK", value: 0.7 },
      { id: "DC", value: 0.7 }, { id: "VT", value: 0.6 }, { id: "WY", value: 0.6 },
    ],
  },
}
```

`minValue: 0` and `code` set the left end of the bar, and the two entries in `color` set the points at 10 and 40 million. The color in the middle matters here. California has 39.5 million people and most states have fewer than 10, so with only two colors, most states would look the same.

| Setting | What it does |
| --- | --- |
| `minValue`, `code` | The first value and its color |
| `color` | The next values and their colors, from low to high |
| `startLabel`, `endLabel` | Words over the two ends of the bar, such as "Few" and "Many" |
| `displayValue` in a color | A word over that point of the bar |

The last `maxValue` should be a little above your highest value. A region with a value outside the bar gets a color that isn't on the bar.

### A gradient of one color

With only `gradient` and `code`, the map takes the lowest and the highest value from your data, and runs from black to your color.

```js
colorRange: { gradient: 1, code: "#8A6EFF" },
```

The labels are hard to read on the black regions. For a gradient that starts pale, set both ends.

```js
colorRange: {
  gradient: 1,
  minValue: 0,
  code: "#E7E1FF",
  color: [{ maxValue: 120, code: "#6A48F0" }],
},
```

## Choose good colors

- For groups, take colors that differ clearly, such as purple next to orange.
- For low and high values of one thing, go from a pale color to a strong one.
- For values around a middle, such as growth and decline, take two different colors for the ends and a pale one for zero.
- Don't rely on red against green. [Some readers can't tell them apart](/docs/customization/colors#make-it-work-for-color-blind-readers).
- Write each color with six digits, such as `#FF8800`. Short codes such as `#F80` come out as another color on a map.

## The legend

The map makes its legend from `colorRange`. Steps give a list of names, and a gradient gives a bar with two handles. These settings go in the `chart` object.

| Setting | What it does |
| --- | --- |
| `showLegend` | `0` hides it |
| `legendPosition` | The side it stands on, such as `bottom` or `right` |
| `legendCaption` | A title for it |
| `reverseLegend` | `1` turns the order of the steps around |
| `interactiveLegend` | `0` turns off the clicks and the handles |

On a phone, `bottom` leaves more room for the map. A map of a tall country, such as Chile, does better with the legend at the `right`. To style the legend, use the settings of [every other legend](/docs/customization/legend#style-the-legend).

## Color a region yourself

To highlight one region, give its entry in `data` a `color`. It wins over `colorRange`. The legend doesn't show this color, so explain it in the caption or the text.

```js
data: [
  { id: "014", value: 83.5, color: "#F0507A" },
  { id: "013", value: 69 },
]
```

## Gray regions, borders and hover

A region without a value is gray, so that readers don't take it for a low number. These settings go in the `chart` object.

| Setting | What it does |
| --- | --- |
| `nullEntityColor` | Color of regions without a value |
| `entityBorderColor` | Color of the lines between regions |
| `entityBorderThickness` | Width of those lines |
| `entityFillHoverColor` | Color of the region under the pointer |
| `showHoverEffect` | `0` keeps the color as it is under the pointer |

Use thin borders on a map with many small regions, as thick ones cover the color.

## Common problems

| What you see | What to do |
| --- | --- |
| A region has a color that isn't in the legend | Its value is outside all steps, or in a gap. Leave out the last `maxValue` |
| Nearly all regions look the same | One region is far above the rest. Add a color in the middle, or use steps |
| All regions are black at the low end | The gradient has only one color. Give both ends |
| A color looks wrong | Write it with six digits |
| The legend writes years as 1.96K | Set `formatNumber: 0`, or give each step a `displayValue` |
| All regions are gray | The ids don't match this map. [Look them up](/docs/fusionmaps/regions) |

## Related

```tiles
- [Map data](/docs/fusionmaps/data) Values, labels and tooltips.
- [Markers and connectors](/docs/fusionmaps/markers) Points on the map, and lines between them.
- [Legend](/docs/customization/legend) How a legend looks and works in every chart.
```
