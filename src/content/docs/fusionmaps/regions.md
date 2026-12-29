---
title: Regions and IDs
line: Find the id of any region
search: Find the ID of any country or state on a map
description: Look up the ID of any country, state or county on any FusionMaps map, and give regions IDs and names of your own.
---

Every region on a map has an id and a name. Your data uses the id to say which region a value belongs to. Each map has its own set, so the ids of one map don't fit another.

This page shows how to find the ids of a map, and how to replace them with codes of your own.

Click a state on this map to see its id.

```js example title="The ids of the German states" height=520
{
  type: "maps/germany",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "German states by area",
      subcaption: "Square kilometers",
      formatNumberScale: 0,
      showLabels: 0,
    },
    colorRange: {
      gradient: 1,
      minValue: 0,
      code: "#12C0DE",
      color: [{ maxValue: 35000, code: "#8A6EFF" }, { maxValue: 72000, code: "#F0507A" }],
    },
    data: [
      { id: "001", value: 35752 }, { id: "002", value: 70551 }, { id: "003", value: 892 }, { id: "004", value: 29479 },
      { id: "005", value: 419 }, { id: "006", value: 755 }, { id: "007", value: 21100 }, { id: "008", value: 23174 },
      { id: "009", value: 47614 }, { id: "010", value: 34113 }, { id: "011", value: 19853 }, { id: "012", value: 2570 },
      { id: "013", value: 18416 }, { id: "014", value: 20454 }, { id: "015", value: 15804 }, { id: "016", value: 16171 },
    ],
  },
  events: {
    entityClick(event, region) {
      console.log(`${region.label} is "${region.originalId}"`);
    },
  },
}
```

The map of Germany numbers its states from `"001"` to `"016"`. The box under the map shows `originalId`, which is the id to use in your data.

## Find the ids of a map

| When | Do this |
| --- | --- |
| Before you write code | Open the map in the [Map explorer](/demos/maps/browse). Its Code view has an entry for every region, with the id |
| The map is on your page | Call `chart.getEntityList()` |
| You need one region | Log `originalId` in an `entityClick` listener, as the map above does |

`getEntityList()` returns all regions of a drawn map. Call it in the `rendered` event or later.

```js
for (const region of chart.getEntityList()) {
  console.log(region.originalId, region.label);
}
```

For `maps/world`, this code writes six lines, such as `AF Africa`. Each region has these fields.

| Field | What it holds |
| --- | --- |
| `originalId` | The id as the map writes it, such as `AF` |
| `id` | The same id in lowercase, or your own one |
| `label` | The full name |
| `shortlabel` | The short name |
| `formattedValue` | The value as text, if the region has one |

The number itself stays in your data. Read it from `data` with `getJSONData()`, as in [New values](/docs/fusionmaps/data#new-values).

## What ids look like

| Map | Ids | Example |
| --- | --- | --- |
| `maps/world` | Two letters | `AF` for Africa |
| `maps/usa` | The two letters of the state | `CA` for California |
| A continent or a country | Mostly numbers with zeros in front | `"002"` for Bavaria |

Write an id as text, with its zeros. `"002"` works, and `"2"` doesn't.

Don't guess an id from another map. `"003"` is Brazil on the map of South America, and Berlin on the map of Germany.

## Use your own ids

Your data may already have codes for its regions, such as `DE-BY` for Bavaria. An entry in `entityDef` gives a region a new id, and `data` can use the new id from then on.

1. Find the id the map uses, here `"002"`.
2. Add an entry to `entityDef` with the old id as `internalId` and your code as `newId`.
3. Use your code in `data`.

```js
const dataSource = {
  chart: { theme: "nova-light", showLabels: 0 },
  entityDef: [
    { internalId: "002", newId: "DE-BY" },
    { internalId: "009", newId: "DE-NI" },
  ],
  data: [
    { id: "DE-BY", value: 70551 },
    { id: "DE-NI", value: 47614 },
  ],
};
```

Bavaria and Lower Saxony get their colors from your codes. Regions without an entry in `entityDef` keep the id of the map. Give every region a different `newId`.

A region with a new id gets its label twice, so hide the labels with `showLabels: 0`. The names stay in the tooltips.

If your codes are only a step on the way to the map, [turn them into ids in your code](/docs/fusionmaps/data#from-your-rows-to-the-map) instead. That way the labels can stay.

## Rename a region

`entityDef` changes names too. `sName` is the short name on the map, and `lName` is the full name in the tooltip. The map of the world calls all of Oceania Australia, and this entry gives it the wider name.

```js
entityDef: [
  { internalId: "AU", sName: "OC", lName: "Oceania" },
]
```

To translate a map, rename every region this way.

## Common problems

| What you see | What to do |
| --- | --- |
| A region stays gray | Compare its id with the list from `getEntityList()` |
| The map doesn't draw, and the console says `toLowerCase is not a function` | An id is a number. Write it as text |
| `getEntityList` is not a function | The chart isn't a map, or it isn't drawn yet. Call it in the `rendered` event |
| Labels appear twice | `newId` causes this. Set `showLabels: 0` |

## Related

```tiles
- [Map explorer](/demos/maps/browse) Every map with its regions.
- [Map data](/docs/fusionmaps/data) Give the regions their values.
- [Drill-down](/docs/fusionmaps/drill-down) Open the detail behind a region.
```
