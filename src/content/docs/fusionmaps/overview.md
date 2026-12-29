---
title: Your first map
line: From an empty page to a map of the world
search: Draw your first interactive JavaScript map
description: Draw a map of the world with a color for each continent, then change it to show another map with your own numbers.
---

FusionMaps draws maps whose regions are colored by your data. You give it the id of each region and its value, and the map does the coloring. It has over 2,000 maps, from the whole world down to the counties of a single state.

A map is a FusionCharts chart, so settings such as `caption` and `theme` work as they do in every other chart.

This page takes you from an empty page to the map below. You need a page with FusionCharts on it. If you don't have one yet, start with [Installation](/docs/getting-started/quick-start).

Point at a continent to read its name and value. Click a name in the legend to clear that color.

```js example title="People per square kilometer" height=440
{
  type: "maps/world",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How close together people live",
      subcaption: "People per square kilometer, 2025",
      legendPosition: "bottom",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 20, code: "#C99A1E", displayValue: "Under 20" },
        { minValue: 20, maxValue: 60, code: "#12C0DE", displayValue: "20 to 60" },
        { minValue: 60, maxValue: 120, code: "#8A6EFF", displayValue: "Over 60" },
      ],
    },
    data: [
      { id: "AF", value: 51 },
      { id: "AS", value: 112 },
      { id: "EU", value: 73 },
      { id: "NA", value: 25 },
      { id: "SA", value: 25 },
      { id: "AU", value: 5, toolText: "Oceania, 5" },
    ],
  },
}
```

`colorRange` says which values get which color, and `data` holds one entry for each continent. The map of the world calls all of Oceania Australia, so that entry has a tooltip of its own.

## When a map is the right choice

| Your question | Use |
| --- | --- |
| Where is it high, and where is it low? | A map |
| Do neighbors look alike? | A map |
| Where are our shops, and how large is each one? | A map with [markers](/docs/fusionmaps/markers) |
| Which region is the largest, and by how much? | A [bar chart](/docs/charts/column-and-bar), which is easier to compare |
| How did it change? | A [line chart](/docs/charts/line-and-area) |

Readers notice large regions first, even when their value is low. So color a map by rates, such as people per square kilometer, and not by totals.

## The parts of a map

```js parts title="The parts of a map" height=440
{
  type: "maps/world",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How close together people live",
      subcaption: "People per square kilometer, 2025",
      legendPosition: "bottom",
      legendCaption: "People per square kilometer",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 20, code: "#C99A1E", displayValue: "Under 20" },
        { minValue: 20, maxValue: 60, code: "#12C0DE", displayValue: "20 to 60" },
        { minValue: 60, maxValue: 120, code: "#8A6EFF", displayValue: "Over 60" },
      ],
    },
    data: [
      { id: "AF", value: 51 },
      { id: "AS", value: 112 },
      { id: "EU", value: 73 },
      { id: "NA", value: 25 },
      { id: "SA", value: 25 },
    ],
  },
}
---
- 535,35 [Caption and subcaption](/docs/customization/titles) What the map shows, and the unit.
- 262,180 [Region](/docs/fusionmaps/data) One shape with an id. Its color comes from its value.
- 520,160 [Label](/docs/fusionmaps/data#labels) The short name of the region.
- 590,275 [Region without a value](/docs/fusionmaps/data#regions-without-a-value) It stays gray, as nobody gave it a number.
- 447,186 [Border](/docs/fusionmaps/colors#gray-regions-borders-and-hover) The line between two regions.
- 540,387 [Legend](/docs/fusionmaps/colors#the-legend) The color of each step. A click switches it off.
- 488,366 **Legend caption** The title of the legend.
```

A map can also have [markers](/docs/fusionmaps/markers) for single places, with lines between them.

## 1. Load three things

The outlines of each map are in a file of their own, so your page loads only the maps it shows.

| What | Where it is |
| --- | --- |
| The core and the maps module | `fusioncharts` |
| A map, which is one file with its outlines | `fusioncharts` for the world and the USA, `fusionmaps` for all others |
| A theme | `fusioncharts` |

```js tab="npm"
import FusionCharts from "fusioncharts/core";
import Maps from "fusioncharts/maps";
import World from "fusioncharts/maps/es/fusioncharts.world";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Maps);
FusionCharts.addDep(World);
FusionCharts.addDep(NovaLightTheme);
```

```html tab="Script tags"
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.maps.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/maps/fusioncharts.world.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
```

Keep this order, as each file needs the ones above it.

## 2. Pick a map

The type of a map is `maps/` and its name. The [Map explorer](/demos/maps/browse) shows every map with its name. These six are a good start.

| Map | Type | Package |
| --- | --- | --- |
| The world, by continent | `maps/world` | `fusioncharts` |
| The USA, by state | `maps/usa` | `fusioncharts` |
| The world, by country | `maps/worldwithcountries` | `fusionmaps` |
| Europe, by country | `maps/europe` | `fusionmaps` |
| Japan, by prefecture | `maps/japan` | `fusionmaps` |
| California, by county | `maps/california` | `fusionmaps` |

For a map from `fusionmaps`, install the package and import that one map.

```bash
npm install fusionmaps
```

```js
import Japan from "fusionmaps/maps/es/fusioncharts.japan";

FusionCharts.addDep(Japan);
```

With script tags, add `fusioncharts.japan.js` from the same folder as the file of the world. The name of the file and the end of the type are always the same.

The package holds every map, so it is large on your disk. Your page gets only the maps you import.

## 3. Give the regions their values

Each entry in `data` has the `id` of a region and its `value`. A region you leave out turns gray.

```js
data: [
  { id: "AF", value: 51 },
  { id: "AS", value: 112 },
],
```

Every map has its own ids. On the world map they are letters. On many others they are numbers such as `"014"`. [Regions and IDs](/docs/fusionmaps/regions) shows how to find them.

## 4. Choose the colors

`colorRange` says which values get which color. Each step has a color and the values it covers, and `displayValue` is its name in the legend. Without a `colorRange`, the map makes a gradient in the color of the theme. [Color by value](/docs/fusionmaps/colors) explains both, and the legend.

## 5. Put it together

This is the whole program. Choose the tab of your framework, and copy it.

```js program title="A map of the world"
{
  type: "maps/world",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How close together people live",
      subcaption: "People per square kilometer, 2025",
      legendPosition: "bottom",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 20, code: "#C99A1E", displayValue: "Under 20" },
        { minValue: 20, maxValue: 60, code: "#12C0DE", displayValue: "20 to 60" },
        { minValue: 60, maxValue: 120, code: "#8A6EFF", displayValue: "Over 60" },
      ],
    },
    data: [
      { id: "AF", value: 51 },
      { id: "AS", value: 112 },
      { id: "EU", value: 73 },
      { id: "NA", value: 25 },
      { id: "SA", value: 25 },
      { id: "AU", value: 5 },
    ],
  },
}
```

Open the page in a browser. You see six continents in three colors, with a legend below. If the page shows a message or a gray map instead, look at [Common problems](#common-problems).

To show another map, change three things:

1. The name of the map, in `type` and in the import.
2. The ids in `data`, which have to be the ones of that map.
3. The steps in `colorRange`, so that they fit your numbers.

## The size of a map

A map keeps its proportions, so a box of another shape leaves empty space beside the map. Choose a height that suits the map: a low one for the world, and a tall one for Chile.

With `width: "100%"` the map follows the width of the page. On a phone, a legend at the bottom leaves more room than one at the side. [Size](/docs/customization/size) has the details for every chart.

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported." | Load the file of this map, and check its name for a typo |
| A map with no colors | The ids in `data` are not the ones of this map. [Look them up](/docs/fusionmaps/regions) |
| One gray region | It has no entry in `data`, or its id has a typo |
| A color that isn't in the legend | The value lies outside all steps. Raise the last `maxValue` |
| The page is large | Import single maps, not the whole `fusionmaps` package |

## Related

```tiles
- [Map data](/docs/fusionmaps/data) Values, labels and tooltips.
- [Markers and connectors](/docs/fusionmaps/markers) Points on the map, and lines between them.
- [Drill-down](/docs/fusionmaps/drill-down) From a region to its details.
- [Map examples](/demos/maps) Live maps to click through.
```
