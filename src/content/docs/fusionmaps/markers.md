---
title: Markers and connectors
line: Put cities on a map, and connect them
search: Map markers and lines between cities
description: Put points for places such as cities or shops on a map, size them by a value, and connect them with lines.
---

A marker is a point on a map, such as a city or a shop. A connector is a line between two markers, such as a flight or a pipeline.

Use markers when a number belongs to a single place. When it belongs to a whole region, [color the region](/docs/fusionmaps/colors) instead. One map can show both.

You need two things before you start: a map that draws, as in [Your first map](/docs/fusionmaps/overview), and the position of each place in the units of that map. [Find the position of a marker](#where-a-marker-goes) shows how to get it.

This map shows six museums. The size of each circle follows the number of visitors. Click "Largest" to change the size of the largest circle.

```js example title="Six museums and their visitors" height=520 try="Labels = showMarkerLabels: 0|1" try="Largest = dataSource.markers.markerMaxRadius: 12|22|36"
{
  type: "maps/europe",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Art museums people visit most",
      subcaption: "Millions of visitors in 2025",
      showLabels: 0,
      showMarkerLabels: 1,
      labelSepChar: ": ",
      numberSuffix: "M",
    },
    markers: {
      markerMinRadius: 7,
      markerMaxRadius: 22,
      items: [
        { id: "louvre", label: "Louvre", value: 9, x: 140, y: 281, shapeId: "circle", fillColor: "#8A6EFF", labelPos: "right" },
        { id: "vatican", label: "Vatican", value: 6.9, x: 226, y: 353, shapeId: "circle", fillColor: "#1FBD87", labelPos: "right" },
        { id: "british", label: "British Museum", value: 6.4, x: 121, y: 251, shapeId: "circle", fillColor: "#F0722A", labelPos: "top" },
        { id: "prado", label: "Prado", value: 3.5, x: 91, y: 377, shapeId: "circle", fillColor: "#F0507A", labelPos: "bottom" },
        { id: "scotland", label: "Scotland", value: 2.3, x: 101, y: 200, shapeId: "circle", fillColor: "#3E92F0", labelPos: "top" },
        { id: "rijks", label: "Rijksmuseum", value: 2.3, x: 156, y: 240, shapeId: "circle", fillColor: "#12C0DE", labelPos: "right" },
      ],
    },
  },
}
```

## Add a marker

1. Add an entry to `dataSource.markers.items` and give it an `id` of its own.
2. Set `x` and `y` to its position on the map.
3. Set `shapeId` to a shape, such as `circle`. A marker without a `shapeId` isn't drawn.
4. Set `label` to its name.
5. Set `showMarkerLabels: 1` in the `chart` object if you have hidden the names of the regions with `showLabels: 0`.

```js
const dataSource = {
  chart: { theme: "nova-light", showLabels: 0, showMarkerLabels: 1 },
  markers: {
    items: [{ id: "paris", label: "Paris", x: 140, y: 281, shapeId: "circle" }],
  },
};
```

On `maps/europe`, this code draws a dot on Paris with its name above it. If you see no dot, look at [Common problems](#common-problems).

These settings go in an entry of `items`.

| Setting | What it does |
| --- | --- |
| `id` | Names the marker for connectors and events. Required |
| `x`, `y` | The position, in the units of the map. Required |
| `shapeId` | The shape. Required |
| `label` | The name next to the marker |
| `labelPos` | The side of the name: `top`, `bottom`, `left`, `right` or `center`. The default is `top` |
| `value` | A number that sets the size |
| `radius` | A fixed size in pixels, for a marker without a value |
| `fillColor` | The color |
| `tooltext` | Your own tooltip. It can hold HTML, such as `<br>` |
| `link` | What a click opens. It takes the same [kinds of links](/docs/interactivity/drill-down#open-a-page) as a region |

## Size markers by a value

Give each marker a `value`, and the map sets its size. `markerMinRadius` is the radius of the marker with the lowest value, and `markerMaxRadius` is the radius of the one with the highest. Both go in the `markers` object.

Markers with a value write it after the name, as in "Prado: 3.5M". `labelSepChar` sets the text between the two, and `numberSuffix` adds the unit.

The radius grows evenly from the lowest value to the highest. A marker of twice the value doesn't have twice the size, so keep the number in the label or the tooltip.

## Choose a shape

| `shapeId` | What it draws |
| --- | --- |
| `circle` | A dot |
| `triangle` | A triangle |
| `diamond` | A diamond |
| `arc` | A ring |
| The `id` of an entry in `shapes` | A shape or picture of your own |

An entry in `markers.shapes` describes a shape once, and any number of markers can use it. A polygon takes its number of `sides`, from 3 to 20.

```js
markers: {
  shapes: [{ id: "hexagon", type: "polygon", sides: 6, fillColor: "#8A6EFF" }],
  items: [{ id: "paris", label: "Paris", x: 140, y: 281, shapeId: "hexagon", radius: "10" }],
},
```

Set the size with `radius` on the marker. The map ignores a `radius` on the shape.

## Your own pictures

A shape of the type `image` draws a picture, such as the logo of a shop.

```js
markers: {
  shapes: [
    { id: "shop", type: "image", url: "/icons/shop.svg", xScale: 50, yScale: 50, labelPadding: "20" },
  ],
  items: [
    { id: "paris", label: "Paris", x: 140, y: 281, shapeId: "shop" },
  ],
},
```

| Setting | What it does |
| --- | --- |
| `url` | The address of the picture |
| `xScale`, `yScale` | The width and height, in percent of the picture's own size |
| `labelPadding` | The space in pixels between the picture and the name |

The [icon map](/demos/maps/examples/icon-map) is a live map with pictures as markers.

## Where a marker goes

`x` and `y` count from the top left corner of the map, in the map's own units. They stay the same when the map gets larger or smaller on the page. Each map has its own units, so a position from one map doesn't fit another.

FusionMaps doesn't take latitude and longitude. There are two ways to get `x` and `y`.

### Turn latitude and longitude into a position

For the world by country, `maps/worldwithcountries`, this function does it:

```js
function place(lat, lon) {
  const angle = Math.PI / 4 + (0.4 * lat * Math.PI) / 180;
  return { x: 1003.6 + 5.904 * lon, y: 725.8 - 422.85 * Math.log(Math.tan(angle)) };
}

const items = [
  { id: "tokyo", label: "Tokyo", shapeId: "circle", ...place(35.68, 139.69) },
];
```

The world by country is large, and its outlines can land beside the markers when it is the first chart on a page. Draw the map a second time in the `rendered` event to line them up, as the [map of the flight](#connectors) does.

### Read a position off the map

On any other map, lay a grid of small markers over it. Point at a marker near your place, and its tooltip shows the `x` and `y`.

```js
const items = [];

for (let x = 0; x <= 1000; x += 50) {
  for (let y = 0; y <= 1000; y += 50) {
    items.push({ id: `${x}-${y}`, label: `${x}, ${y}`, x, y, shapeId: "circle" });
  }
}

const dataSource = {
  chart: {
    theme: "nova-light",
    showLabels: 0,
    markerRadius: "3",
    adjustViewportForMarkers: 0,
  },
  markers: { items },
};
```

`adjustViewportForMarkers: 0` keeps the map at its full size. Without this setting, the map shrinks until every marker fits on the chart.

Remove the grid when you have your positions.

## Connectors

A connector goes from the `id` of one marker to the `id` of another. Both markers have to be in `items`. If one is missing, the map leaves the connector out and shows no error.

This map follows Solar Impulse 2, a plane that flew on sunlight alone, on the second half of its way around the world. Point at a line to read its length.

```js example title="Across the world on solar power" height=460
{
  type: "maps/worldwithcountries",
  // A second draw lines this large map up with its markers.
  events: { rendered: (event) => event.sender.render() },
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hawaii to Abu Dhabi by sunlight",
      subcaption: "Solar Impulse 2, April to July 2016",
      showLabels: 0,
      showMarkerLabels: 1,
      markerRadius: "5",
      connectorThickness: 3,
    },
    markers: {
      shapes: [{ id: "stop", type: "circle", fillColor: "#F0507A" }],
      items: [
        { id: "hawaii", label: "Hawaii", x: 70, y: 598, shapeId: "stop", labelPos: "bottom" },
        { id: "california", tooltext: "Mountain View", x: 283, y: 494, shapeId: "stop" },
        { id: "arizona", tooltext: "Phoenix", x: 340, y: 521, shapeId: "stop" },
        { id: "oklahoma", tooltext: "Tulsa", x: 437, y: 502, shapeId: "stop" },
        { id: "ohio", tooltext: "Dayton", x: 506, y: 477, shapeId: "stop" },
        { id: "newyork", label: "New York", x: 568, y: 472, shapeId: "stop", labelPos: "bottom" },
        { id: "seville", tooltext: "Seville", x: 969, y: 494, shapeId: "stop" },
        { id: "cairo", tooltext: "Cairo", x: 1189, y: 543, shapeId: "stop" },
        { id: "abudhabi", label: "Abu Dhabi", x: 1325, y: 579, shapeId: "stop", labelPos: "bottom" },
      ],
      connectors: [
        { from: "hawaii", to: "california", color: "#8A6EFF", tooltext: "4,523 km in 62 hours" },
        { from: "california", to: "arizona", color: "#1FBD87", tooltext: "1,199 km in 16 hours" },
        { from: "arizona", to: "oklahoma", color: "#F0722A", tooltext: "1,570 km in 18 hours" },
        { from: "oklahoma", to: "ohio", color: "#3E92F0", tooltext: "1,113 km in 17 hours" },
        { from: "ohio", to: "newyork", color: "#C99A1E", tooltext: "1,309 km with a stop on the way" },
        { from: "newyork", to: "seville", color: "#12C0DE", tooltext: "6,765 km in 71 hours" },
        { from: "seville", to: "cairo", color: "#8A6EFF", tooltext: "3,745 km in 49 hours" },
        { from: "cairo", to: "abudhabi", color: "#1FBD87", tooltext: "2,694 km in 49 hours" },
      ],
    },
  },
}
```

The markers here share one shape, `stop`, so the color is set once. Three of them have a `label`. The others have only a `tooltext`, which keeps the map free for the lines.

These settings go in an entry of `connectors`.

| Setting | What it does |
| --- | --- |
| `from`, `to` | The ids of the two markers. Required |
| `label` | A text in a box on the middle of the line |
| `tooltext` | The tooltip. Without it, the line has none |
| `color` | The color of this line |
| `thickness` | Its width in pixels |
| `dashed` | `1` draws a dashed line |
| `alpha` | The opacity, from 0 to 100 |
| `link` | What a click opens |

To style all connectors at once, set these in the `chart` object: `connectorColor` and `connectorThickness`. `connectorHoverColor` is the color of a line under the pointer.

## Labels and looks

These settings go in the `chart` object and count for all markers.

| Setting | What it does |
| --- | --- |
| `showMarkerLabels` | `1` shows the names of markers when `showLabels: 0` hides those of the regions |
| `markerRadius` | The size of markers without a value, written as text: `"5"` |
| `markerBgColor` | The color |
| `markerFillHoverColor` | The color of the marker under the pointer |
| `markerFontColor`, `markerFontSize` | The look of the names |
| `markerToolText` | The tooltip, with `$label` and `$dataValue` as placeholders |
| `showMarkerToolTip` | `0` turns the tooltips of markers off |

A setting on a single marker wins over the setting for all of them.

## New markers on a drawn map

Read the data from the map, add the marker, and pass the data back with `setJSONData()`.

```js
const dataSource = chart.getJSONData();
dataSource.markers.items.push({ id: "rome", label: "Rome", x: 226, y: 353, shapeId: "circle" });
chart.setJSONData(dataSource);
```

The map draws again with Rome on it.

## Common problems

| What you see | What to do |
| --- | --- |
| A marker is missing | Give it a `shapeId`. If you use your own shape, check that its `id` matches |
| Markers have no names | Set `showMarkerLabels: 1` |
| The map doesn't draw, and the console says `e.replace is not a function` | Write `markerRadius` as text: `"5"` |
| The markers stand beside their places | Check that `x` and `y` come from this map. On `maps/worldwithcountries`, draw the map again in the `rendered` event |
| The map became smaller | A marker lies outside of it. Correct its position, or set `adjustViewportForMarkers: 0` |
| A connector is missing | Compare `from` and `to` with the ids of the markers |

## Related

```tiles
- [Map events](/docs/fusionmaps/events) Run your code when a reader clicks a marker.
- [Color by value](/docs/fusionmaps/colors) Color the regions under your markers.
- [Icon map](/demos/maps/examples/icon-map) A live map with pictures for markers.
```
