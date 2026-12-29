---
title: Drill-down
line: Open more detail when a reader clicks a region
search: Drill-down maps: click a region for more
description: Open a chart or another map when a reader clicks a region of a FusionMaps map, and give them a way back.
---

Drill-down lets a reader go from a region to the detail behind it. A map of the world stays readable, because it shows the numbers of each country only after a click.

Use it when each region has more to show than one number. If all you have is a sentence about each region, a [tooltip](/docs/fusionmaps/data#tooltips) is enough, and it needs no click.

You need a map that draws, as in [Your first map](/docs/fusionmaps/overview), and the [ids of its regions](/docs/fusionmaps/regions).

| What a click should open | Use |
| --- | --- |
| [A chart](#open-a-chart) in place of the map, with a Back button | `link` and `linkedData` |
| [Another map](#open-another-map), with a Back button | `link` and `linkedData` |
| [One of many maps](#load-a-map-on-the-click), loaded when it is needed | The `entityClick` event |
| [Text beside the map](#show-text-beside-the-map) | The `entityClick` event |
| [A web page](#open-a-page) | `link` with an address |

## Open a chart

A region with a `link` opens a chart, and `linkedData` holds the data of that chart. The chart takes the place of the map and gets a Back button at the top right.

1. Give the region a `link` in `data`, such as `newchart:bar2d-json-africa`.
2. Add an entry to `linkedData` with the same `id`, here `africa`.
3. Put the whole data source of the new chart in its `linkedChart`.
4. Load the module of that chart next to the maps. A bar chart needs `fusioncharts/charts`.

Click Africa in this map to see its largest countries. Then click "Back".

```js example title="From a continent to its countries" height=440
{
  type: "maps/world",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Click Africa, Asia or Europe",
      subcaption: "People in 2025, in millions",
      showLegend: 0,
    },
    data: [
      { id: "AF", value: 1550, color: "#F0722A", link: "newchart:bar2d-json-africa" },
      { id: "AS", value: 4978, color: "#8A6EFF", link: "newchart:bar2d-json-asia" },
      { id: "EU", value: 744, color: "#1FBD87", link: "newchart:bar2d-json-europe" },
    ],
    linkedData: [
      {
        id: "africa",
        linkedChart: {
          chart: { theme: "nova-light", caption: "Africa, millions of people", paletteColors: "#8A6EFF,#1FBD87,#F0722A" },
          data: [{ label: "Nigeria", value: 238 }, { label: "Ethiopia", value: 135 }, { label: "Egypt", value: 118 }],
        },
      },
      {
        id: "asia",
        linkedChart: {
          chart: { theme: "nova-light", caption: "Asia, millions of people", paletteColors: "#8A6EFF,#1FBD87,#F0722A" },
          data: [{ label: "India", value: 1464 }, { label: "China", value: 1407 }, { label: "Indonesia", value: 286 }],
        },
      },
      {
        id: "europe",
        linkedChart: {
          chart: { theme: "nova-light", caption: "Europe, millions of people", paletteColors: "#8A6EFF,#1FBD87,#F0722A" },
          data: [{ label: "Russia", value: 144 }, { label: "Germany", value: 84 }, { label: "United Kingdom", value: 70 }],
        },
      },
    ],
  },
}
```

The map needs no code for this click. Each continent has its own entry in `linkedData`, and the last part of its `link` names that entry.

| Part of the link | What it says |
| --- | --- |
| `newchart:bar2d` | Which type of chart opens |
| `json` | The data is in this data source |
| `africa` | The `id` of the entry in `linkedData` |

Here the detail charts are part of the first data source, so they open at once. When there are many, let the map [load each one on the click](/docs/interactivity/drill-down#load-the-detail-on-the-click). You can also [change the Back button](/docs/interactivity/drill-down#change-the-back-button), as in every chart.

## Open another map

To open a map instead of a chart, write its type after `newchart:`. The `linkedChart` is the data source of that map, with ids that belong to it.

```js
data: [
  { id: "AF", value: 1550, link: "newchart:maps/africa-json-africa" },
],
linkedData: [
  {
    id: "africa",
    linkedChart: {
      chart: { theme: "nova-light", caption: "Africa, millions of people" },
      data: [
        { id: "036", value: 238 }, // Nigeria
        { id: "018", value: 135 }, // Ethiopia
        { id: "015", value: 118 }, // Egypt
      ],
    },
  },
],
```

A click on Africa now opens the map of Africa with three countries in color. The file of each map has to be on the page before the click. [Load three things](/docs/fusionmaps/overview#1-load-three-things) shows how. A map in `linkedData` can have links of its own, so readers can go down several levels.

## Load a map on the click

Every map adds a file to your page. When readers can open many maps, load each one after the click. In that case, leave out `link`, and load and show the map in a function for `entityClick`.

```js
const maps = {
  af: { type: "maps/africa", load: () => import("fusionmaps/maps/es/fusioncharts.africa") },
  eu: { type: "maps/europe", load: () => import("fusionmaps/maps/es/fusioncharts.europe") },
};

chart.addEventListener("entityClick", async (event, region) => {
  const next = maps[region.id];
  if (!next) return;

  const outlines = await next.load();
  FusionCharts.addDep(outlines.default);
  chart.chartType(next.type, { dataFormat: "json", dataSource: await dataFor(next.type) });
});
```

Replace `dataFor` with your own function that returns the data source of a map. The event gives ids in lowercase, so the keys of `maps` are `af` and `eu`.

This way has no Back button. Add a button to your page that sets the first map again with `chart.chartType("maps/world", …)`. The live [drill-down map](/demos/maps/examples/drill-down-map) goes from the world to its countries.

## Show text beside the map

To keep the map in view, write the detail into your page. In this example, a click on a continent writes its three largest countries under the map.

```js example title="The largest countries of a continent" height=440
{
  type: "maps/world",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Click a continent",
      subcaption: "People in 2025",
      numberSuffix: "M",
      formatNumberScale: 0,
      legendPosition: "bottom",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 100, code: "#C99A1E", displayValue: "Under 100M" },
        { minValue: 100, maxValue: 1000, code: "#12C0DE", displayValue: "To 1,000M" },
        { minValue: 1000, maxValue: 5000, code: "#8A6EFF", displayValue: "More" },
      ],
    },
    entityDef: [{ internalId: "AU", sName: "OC", lName: "Oceania" }],
    data: [
      { id: "AF", value: 1550 },
      { id: "AS", value: 4978 },
      { id: "EU", value: 744 },
      { id: "NA", value: 617 },
      { id: "SA", value: 438 },
      { id: "AU", value: 47 },
    ],
  },
  events: {
    entityClick(event, region) {
      const largest = {
        af: "Nigeria 238M, Ethiopia 135M, Egypt 118M",
        as: "India 1,464M, China 1,407M, Indonesia 286M",
        eu: "Russia 144M, Germany 84M, United Kingdom 70M",
        na: "United States 342M, Mexico 132M, Canada 42M",
        sa: "Brazil 213M, Colombia 53M, Argentina 46M",
        au: "Australia 28M, Papua New Guinea 11M, New Zealand 5M",
      };
      console.log(`${region.label}: ${largest[region.id]}`);
    },
  },
}
```

The `entityClick` function gets the region as its second argument. The example looks up `region.id` in a list and logs the text. On your page, write it into an element instead, as in [Listen from outside](/docs/fusionmaps/events#listen-from-outside).

## Open a page

A web address in `link` opens that page in the same tab. Start it with `n-` for a new tab.

```js
{ id: "AF", value: 1550, link: "n-/reports/africa" }
```

A link can also open a frame or a small window, or call a function. [Open a page](/docs/interactivity/drill-down#open-a-page) lists all the kinds, and they work the same on a map.

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported." after the click | Load the module of the chart, or the file of the map, that the link opens |
| "No data to display." after the click | Compare the last part of the `link` with the `id` in `linkedData` |
| Nothing happens on a click | The `id` of the region doesn't match the map. [Look it up](/docs/fusionmaps/regions) |
| The second map is all gray | Its data has the ids of the first map |
| `maps[region.id]` finds nothing | `region.id` is in lowercase. Use lowercase keys, or `region.originalId` |

## Related

```tiles
- [Map events](/docs/fusionmaps/events) What the map tells you when a reader clicks it.
- [Regions and IDs](/docs/fusionmaps/regions) Find the ids for your links.
- [Drill-down for every chart](/docs/interactivity/drill-down) More levels, other links and the Back button.
- [Drill-down map](/demos/maps/examples/drill-down-map) A live map from the world to its countries.
```
