---
title: Events
line: Run your code when a reader uses a map
search: Map events: react to a click on a region
description: Run your code when a reader clicks or points at a region or a marker of a map, and change the map in response.
---

A map fires an event when a reader does something with it, such as clicking a region. Your code can listen to these events and answer them. Use events to filter a table by region, for example, or to change the map itself.

You don't need an event to open a chart or a page. A `link` on the region does that, as [Drill-down](/docs/fusionmaps/drill-down) shows.

This map listens to `entityClick`. Regions are called entities in the names of settings and events. Click the states you have been to, and click a state again to take it off.

```js example title="The states you have been to" height=480
{
  type: "maps/usa",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where have you been?",
      subcaption: "Click a state",
      showLabels: 0,
    },
    data: [
      { id: "NY", color: "#8A6EFF" },
      { id: "CA", color: "#1FBD87" },
      { id: "TX", color: "#F0722A" },
    ],
  },
  events: {
    entityClick(event, state) {
      const chart = event.sender;
      const dataSource = chart.getJSONData();
      const been = dataSource.data.filter((entry) => entry.id !== state.originalId);

      if (been.length === dataSource.data.length) {
        const colors = ["#8A6EFF", "#1FBD87", "#F0722A", "#3E92F0", "#F0507A"];
        been.push({ id: state.originalId, color: colors[been.length % colors.length] });
      }

      chart.setJSONData({ ...dataSource, data: been });
      console.log(`${state.label}. ${been.length} on your map`);
    },
  },
}
```

The function reads the data from the map and adds or removes one state. Then it draws the map with the new data through `setJSONData`. A state that isn't in `data` turns gray.

## Listen to an event

1. Choose the event from [the list](#the-events-of-a-map).
2. Write a function with two arguments. The first describes the event, and the second describes the region.
3. Put the function in `events`, next to `type` and `dataSource`, under the name of the event.

```js
const chart = new FusionCharts({
  type: "maps/usa",
  renderAt: "chart",
  dataFormat: "json",
  dataSource,
  events: {
    entityClick(event, region) {
      console.log(region.label, region.value);
    },
  },
});
```

A click on California now writes "California" and its value to the console of the browser. In a framework such as React, events are props of the component. [Events of a chart](/docs/interactivity/events#react-to-a-click) has the code for each.

## The events of a map

| Event | When it fires |
| --- | --- |
| `entityClick` | A reader clicks a region |
| `entityRollOver`, `entityRollOut` | The pointer enters or leaves a region |
| `markerClick` | A reader clicks a marker |
| `markerRollOver`, `markerRollOut` | The pointer enters or leaves a marker |
| `connectorClick` | A reader clicks a connector |
| `connectorRollOver`, `connectorRollOut` | The pointer enters or leaves a connector |
| `legendItemClicked` | A reader clicks a name in the legend |

Every chart also has events for drawing and new data. The [events reference](/docs/api/events) lists them all.

## What your function gets

The first argument is the event, and `event.sender` is the map. The second argument describes what the reader clicked or pointed at.

| | Fields |
| --- | --- |
| Region | `id`, `originalId`, `label`, `shortLabel`, `value` |
| Marker | `id`, `label`, `x`, `y` |
| Connector | `fromMarkerId`, `toMarkerId`, `label` |

`value` is `null` for a region without a value.

> [!WARNING]
> `id` comes in lowercase: the region `CA` gives `ca`. Compare your data with `originalId`, which keeps the spelling of the map. The ids of markers come in lowercase as well.

## Listen to a marker

Markers and connectors have events of their own. This map logs a museum when you click its marker.

```js example title="Click a museum" height=460
{
  type: "maps/europe",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Click a museum",
      subcaption: "Millions of visitors in 2025",
      showLabels: 0,
      showMarkerLabels: 1,
      numberSuffix: "M",
      labelSepChar: ": ",
    },
    markers: {
      markerMinRadius: 9,
      markerMaxRadius: 20,
      items: [
        { id: "louvre", label: "Louvre", value: 9, x: 140, y: 281, shapeId: "circle", fillColor: "#8A6EFF", labelPos: "right" },
        { id: "vatican", label: "Vatican", value: 6.9, x: 226, y: 353, shapeId: "circle", fillColor: "#1FBD87", labelPos: "right" },
        { id: "prado", label: "Prado", value: 3.5, x: 91, y: 377, shapeId: "circle", fillColor: "#F0722A", labelPos: "bottom" },
      ],
    },
  },
  events: {
    markerClick(event, marker) {
      const cities = { louvre: "Paris", vatican: "Vatican City", prado: "Madrid" };
      console.log(`${marker.label} is in ${cities[marker.id]}`);
    },
  },
}
```

The function uses `marker.id` to find the city in a list. The regions stay gray, as this map has no `data`.

## Listen from outside

To add a listener to a map that is already on the page, call `addEventListener` on it. `removeEventListener` with the same function takes the listener off again.

```js
const show = (event, region) => {
  document.querySelector("#details").textContent = region.label;
};
const clear = () => {
  document.querySelector("#details").textContent = "Point at a region";
};

chart.addEventListener("entityRollOver", show);
chart.addEventListener("entityRollOut", clear);
```

The element `#details` now shows the name of the region under the pointer, and goes back to its first text when the pointer leaves. Set the text with `textContent` and not with `innerHTML`, so that a name in your data can't add code to the page.

## Change the map

These methods belong to the map, which is `chart` in your code and `event.sender` inside a listener.

| Method | What it does |
| --- | --- |
| `getJSONData()` | Returns the whole data source, so you can change a part |
| `setJSONData(dataSource)` | Draws the map with new data |
| `setChartAttribute(name, value)` | Changes one setting of the `chart` object |
| `getEntityList()` | Returns every region with its id and name |
| `getDataAsCSV()` | Returns the values as text for a spreadsheet |
| `chartType(type)` | Changes to another map |

## Common problems

| What you see | What to do |
| --- | --- |
| The function never runs | Check the name of the event. It is `entityClick`, with a capital C |
| The id isn't found in your data | Compare with `originalId`, as `id` is in lowercase |
| The value is `null` | The region has no value in `data` |

## Related

```tiles
- [Drill-down](/docs/fusionmaps/drill-down) Open the detail behind a region.
- [Regions and IDs](/docs/fusionmaps/regions) What the ids in the events mean.
- [Methods](/docs/api/methods) Everything a drawn chart can do.
```
