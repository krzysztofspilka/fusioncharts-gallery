---
title: Color and contrast
line: Pick colors that everyone can tell apart
search: Chart colors for color-blind readers
description: Pick colors people can tell apart, check the contrast of text and shapes, and add patterns or names as a second sign.
---

Some readers see red and green as nearly the same color. A gray printout takes the color away from everyone. A chart works for all of them when it follows two rules:

1. [Color is never the only sign](#never-rely-on-color-alone) that tells two things apart.
2. Text and shapes have [enough contrast](#the-numbers-to-reach) to what is behind them.

This page has the settings for the first rule, and the limits and a function to measure them for the second. If you use the Nova themes with their own colors, the second rule is met already. [Colors](/docs/customization/colors) explains how to set a palette.

## Never rely on color alone

Give each series a second sign, such as a name or a dash. In this chart the names are on the lines, one line is dashed, and the markers have two shapes. Press "In gray" and check that you can still tell the lines apart:

```js example title="Nights in Finland, without a legend" height=420
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nights spent in Finland, 2025",
      subcaption: "Hotels and other places to stay, in thousands",
      formatNumberScale: 0,
      showLegend: 0,
      lineThickness: 3,
      anchorAlpha: 100,
      anchorRadius: 6,
      paletteColors: "#8A6EFF,#E95F10",
    },
    categories: [
      { category: [{ label: "Feb" }, { label: "Apr" }, { label: "Jun" }, { label: "Aug" }, { label: "Oct" }, { label: "Dec" }] },
    ],
    dataset: [
      {
        seriesName: "Finnish residents",
        data: [{ value: 1124 }, { value: 1152 }, { value: 1743, displayValue: "Finnish residents", showValue: 1 }, { value: 1593 }, { value: 1312 }, { value: 951 }],
      },
      {
        seriesName: "Visitors from abroad",
        dashed: 1,
        anchorSides: 3,
        data: [{ value: 710 }, { value: 317 }, { value: 590 }, { value: 763, displayValue: "Visitors from abroad", showValue: 1 }, { value: 396 }, { value: 989 }],
      },
    ],
  },
  actions: {
    "In gray": (chart) => chart.setChartAttribute("paletteColors", "#7C8494,#7C8494"),
    "In color": (chart) => chart.setChartAttribute("paletteColors", "#8A6EFF,#E95F10"),
  },
}
```

Three settings add the second signs:

- `dashed: 1` draws the second line as dashes.
- `anchorSides: 3` gives its markers the shape of a triangle.
- `displayValue` with `showValue: 1`, on a single point, writes the name on the line. A screen reader still speaks the number of that point.

WCAG, the standard many laws point to, asks for this in [1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html). Pick the second sign that fits your chart:

| Chart | Second sign | How |
| --- | --- | --- |
| Lines | Dashes, and other marker shapes | `dashed: 1` and `anchorSides` on a series. See [Lines](/docs/customization/columns-lines-and-markers#lines) |
| Lines | The name on the line | `displayValue` and `showValue: 1` on one point |
| Columns and bars, also stacked | Patterns | `usePattern: 1`, and a `patternType` for each series |
| Pie and doughnut | Name and share beside each slice | On by default. Leave it on, and turn the legend off |
| Columns with a meaning, such as "too high" | A word or a sign | A [`displayValue`](/docs/customization/values#write-your-own-text) such as "▲ 12%" |
| Heat maps | The number in the cell | `showValues: 1` |
| Maps | The number in the region | `showLabels: 1` and `includeValueInLabels: 1` |

- **Don't count on the legend for lines.** It shows a square of color and not the dash. Write the names on the lines instead. In a chart with patterns, the legend shows the patterns.
- **Use two or three patterns at most.** With more series, split the chart into several small ones.

## The numbers to reach

Contrast is a ratio between two colors. It goes from 1 to 1 for two equal colors, up to 21 to 1 for black on white. WCAG sets these limits at level AA:

| What | At least | Rule |
| --- | --- | --- |
| Text | 4.5 to 1 | [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| Large text, from 24 pixels (18 points), or from 18.7 pixels (14 points) in bold | 3 to 1 | [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| Shapes such as lines and slices, against what is around them | 3 to 1 | [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| The focus ring | 3 to 1 | [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |

A shape is free of the rule when a label beside it says the same thing.

The Nova themes reach these limits:

| Theme | Lowest contrast of text | Lowest contrast of a series color |
| --- | --- | --- |
| Nova Light, on its white background | 5.2 to 1 | 3.4 to 1 |
| Nova Dark, on its dark background | 6.1 to 1 | 4.8 to 1 |

### Measure your colors

Measure every color that you set yourself. This function returns the ratio of two colors:

```js title="contrast.js"
const light = (color) => {
  const parts = color.startsWith("#") ? color.slice(1).match(/../g).map((part) => parseInt(part, 16)) : color.match(/\d+/g).map(Number);
  const [r, g, b] = parts.map((part) => part / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(one, other) {
  const [dark, bright] = [light(one), light(other)].sort((a, b) => a - b);
  return (bright + 0.05) / (dark + 0.05);
}

contrast("#8A6EFF", "#FFFFFF"); // 3.65, fine for a line, not for small text
contrast("#29C3BE", "#FFFFFF"); // 2.18, too faint for either
```

If a color is too faint:

- **For a shape,** use a darker shade, or draw a dark border with `showPlotBorder: 1` and `plotBorderColor`. Yellow and turquoise often miss 3 to 1 on white.
- **For text on a column,** measure against the column. With `placeValuesInside: 1`, set `valueFontColor` to a color that stands out there.

## Pick a palette

People with the common kinds of color blindness can tell the first three Nova colors apart. For more than three series, use a palette made for color blindness. This one has six colors, and each has 3 to 1 or more on white:

```js example title="Earth's crust in safe colors" height=400 try="Gaps = plotBorderThickness: 0|3"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What Earth's crust is made of",
      subcaption: "By weight",
      numberSuffix: "%",
      paletteColors: "#3B85CE,#DB6E00,#007A5A,#B0407F,#8A6100,#6A7EAF",
      showPlotBorder: 1,
      plotBorderColor: "#FFFFFF",
      plotBorderThickness: 3,
      showLegend: 0,
    },
    data: [
      { label: "Oxygen", value: 46.6 },
      { label: "Silicon", value: 27.7 },
      { label: "Aluminum", value: 8.1 },
      { label: "Iron", value: 5 },
      { label: "All others", value: 12.6 },
    ],
  },
}
```

The white border belongs to the palette. Two slices that touch need contrast to each other, which is hard to reach with six colors. With a gap between them, each slice only has to stand out from white. On a dark chart, give the border the color of that background.

The [Theme Editor](/tools/theme-editor) has more of these palettes. Set its styles to "Accessible", and choose a preset for:

- each kind of color blindness, up to seeing no color at all
- low vision, with larger text and thicker lines
- calm focus, without animation

Start with "Universal", which works for all common kinds of color blindness. Copy the theme, and [use it for every chart](/docs/themes/overview#set-one-theme-for-every-chart).

No palette works on a gray printer, because two different colors can have the same lightness. Keep a second sign on the chart.

## Values shown as color

Heat maps and colored maps turn numbers into shades. Readers have to compare a shade with a scale, so make the shades differ clearly:

- **Go from light to dark in one color.** The order is then clear without color vision.
- **Avoid red to green.** If you need two directions, go from blue to orange, with a light color in the middle.
- **Write the numbers in,** and check their color against the cell behind them.
- **Use five steps or fewer.** More shades are hard to tell apart.

[Heat map](/docs/charts/heat-map) and [Color by value](/docs/fusionmaps/colors) show the settings.

## High contrast mode

Windows has contrast themes that replace the colors of every page. Browsers report them to your page as `forced-colors`.

A chart keeps its own colors in this mode, including its background. All parts stay visible, but a white chart is bright on a black page. Follow the reader's choice of light or dark:

```js
const dark = matchMedia("(forced-colors: active) and (prefers-color-scheme: dark)");

const chart = {
  theme: "nova",
  colorScheme: dark.matches ? "dark" : "light",
  usePattern: 1,
};
```

This needs both Nova themes on the page, as in [Switch between light and dark](/docs/themes/overview#switch-between-light-and-dark). A site that follows the system's light or dark mode has this already.

## Common problems

| What you see | What to do |
| --- | --- |
| Two lines look the same in print | Add `dashed: 1` or another `anchorSides`, and write the names on the lines |
| Patterns don't show | Set `usePattern: 1` on the chart. `patternType` alone does nothing |
| Values on dark columns can't be read | Set `valueFontColor`, or move them out with `placeValuesInside: 0` |
| A checking tool says nothing about the chart | Such tools [can't judge text in a drawing](/docs/accessibility/test-your-charts#know-what-a-tool-misses). Measure the text with [the function above](#measure-your-colors) |
| The company colors are too faint | Use them for one series and large shapes, and add borders and labels |

## Related

```tiles
- [Colors](/docs/customization/colors) Palettes, single columns and colors by value.
- [Columns, lines and markers](/docs/customization/columns-lines-and-markers) Patterns, dashes and marker shapes.
- [Values](/docs/customization/values) Numbers on the chart, inside or outside.
- [Create your own theme](/docs/themes/create-your-own) Keep safe colors in one place.
```
