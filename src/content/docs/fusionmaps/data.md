---
title: Map data
line: Give each region its value
search: Map data: give every region its value
description: Give each region of a FusionMaps map its value by ID, then decide what readers see in the labels and the tooltips.
---

The values of a map go in `data`, a list with one entry for each region. The `id` says which region the entry is for, and `value` is its number. The names and the outlines come with the map.

This page is for a map that already draws, as in [Your first map](/docs/fusionmaps/overview). It shows how to turn your own rows into `data`, and how to change the labels and tooltips.

The map below counts the World Heritage sites of each country in South America. The buttons change the labels, and the data stays the same.

```js example title="World Heritage sites in South America" height=520 try="Labels = showLabels: 0|1" try="Short names = useSNameInLabels: 0|1" try="Values in the labels = includeValueInLabels: 0|1"
{
  type: "maps/southamerica",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites",
      subcaption: "UNESCO's list, July 2026",
      showLabels: 1,
      useSNameInLabels: 1,
      includeValueInLabels: 0,
    },
    colorRange: {
      gradient: 1,
      minValue: 1,
      code: "#3E92F0",
      color: [{ maxValue: 26, code: "#F0507A" }],
    },
    data: [
      { id: "001", value: 12 }, // Argentina
      { id: "002", value: 7 }, // Bolivia
      { id: "003", value: 26 }, // Brazil
      { id: "004", value: 7 }, // Chile
      { id: "005", value: 9 }, // Colombia
      { id: "006", value: 5 }, // Ecuador
      { id: "010", value: 1 }, // Paraguay
      { id: "011", value: 13 }, // Peru
      { id: "012", value: 3 }, // Suriname
      { id: "013", value: 3 }, // Uruguay
      { id: "014", value: 3 }, // Venezuela
    ],
  },
}
```

The comments after the entries name the country of each id. The gray regions, such as Guyana, have no entry. The labels are the short names of the map, until you set `useSNameInLabels` to `0`.

## What goes in an entry

An entry needs an `id`. The other settings are optional.

| In an entry | What it does |
| --- | --- |
| `id` | Says which region the entry is for. Required |
| `value` | The number. It decides the color |
| `displayValue` | Your own text for the label |
| `toolText` | Your own text for the tooltip |
| `color` | Your own color, which wins over [`colorRange`](/docs/fusionmaps/colors) |
| `link` | What a click opens. See [Drill-down](/docs/fusionmaps/drill-down) |

An id is text, so keep the zeros and the quotes: `"001"`, not `1`. A number there stops the whole map from drawing. [Regions and IDs](/docs/fusionmaps/regions) shows how to find the ids of a map.

Use each id once. If an id appears twice, the map takes the first entry and ignores the second. When your rows have several numbers for one country, add them up first.

Move a slider, and that region of the map takes the new value:

```source map-data
```

## From your rows to the map

Your own rows have names or codes, and the map needs its ids. Keep a list that turns one into the other.

```js
const ids = { Argentina: "001", Bolivia: "002", Brazil: "003" };

const data = rows.map((row) => ({ id: ids[row.country], value: row.sites }));
```

A country that isn't on your list gets no id. The map ignores such an entry and shows no error, so check for missing ids yourself.

```js
const missing = rows.filter((row) => !ids[row.country]);
if (missing.length) console.warn("No id for", missing);
```

A different spelling is a common reason. Your rows may say Ivory Coast, while the map of Africa says Cote d'Ivoire. A code, such as the two letters of a country, is safer than a name.

### Rows from your server

A map can fetch its own data. Let your server answer with the whole `dataSource`, and give the map the address in place of the object.

```js
{
  type: "maps/southamerica",
  dataFormat: "jsonurl",
  dataSource: "/api/world-heritage.json",
}
```

[Data from a URL](/docs/data/from-a-url) explains this for every chart.

### Color a map from a GeoJSON file

GeoJSON is an open standard for places and facts about them. If you have such a file, you don't need to draw its shapes, because the map has them already. Read the facts from the `properties` of each feature, and match the features to the regions by id.

Pick a property, and the map takes its colors from it:

```source geojson
```

### Read a TopoJSON file

TopoJSON is a smaller form of GeoJSON that stores each shared border once. The package `topojson-client` turns it back into GeoJSON, and the rest of your code stays the same. This chart compares the districts in such a file:

```source topojson
```

## Regions without a value

A region without an entry is gray. Set `nullEntityColor` to pick another color. Its tooltip shows the name only.

Zero is a value like any other, and it gets a color. Leave the entry out when you have no number, so the map doesn't show it as a real zero.

You can also say why the number is missing. Give the region an entry with a `toolText` and no `value`. It stays gray, and the tooltip explains it.

```js
{ id: "009", toolText: "<b>Guyana</b><br>No sites on the list" }
```

## Labels

A map shows the short name of every region. On a map with many small regions the names overlap, so hide them there with `showLabels: 0`. The tooltip still shows each name.

These settings go in the `chart` object and count for all regions.

| Setting | What it does |
| --- | --- |
| `showLabels` | `0` hides all labels |
| `useSNameInLabels` | `0` writes full names instead of short ones |
| `includeValueInLabels` | `1` adds the value |
| `labelSepChar` | The text between the name and the value |
| `numberSuffix`, `decimals` | The same number settings as in [other charts](/docs/customization/numbers) |

To change the label of one region, use these in its entry in `data`.

| In an entry | What it does |
| --- | --- |
| `displayValue` | Writes your text in place of the name |
| `showLabel` | `0` hides this label |
| `fontColor`, `fontSize`, `fontBold` | The look of this label |

The labels of small regions stand beside them, with a thin line to the region. These positions are part of the map.

Long numbers are shortened, so 2,600 shows as 2.6K. Set `formatNumberScale: 0` when readers need the whole number.

## Tooltips

Without any setting, the tooltip writes the full name and the value, such as "Brazil, 26". `entityToolText` sets another text for the whole map, and `toolText` in an entry sets it for one region.

On this map, every tooltip shows the name in bold and the number below. Point at Australia, which has a text of its own.

```js example title="World Heritage sites in Oceania" height=460
{
  type: "maps/oceania",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites in Oceania",
      entityToolText: "<b>$lName</b><br>Sites: $dataValue",
      legendPosition: "bottom",
    },
    colorRange: {
      color: [
        { minValue: 1, maxValue: 2, code: "#12C0DE", displayValue: "One site" },
        { minValue: 2, maxValue: 30, code: "#F0722A", displayValue: "More" },
      ],
    },
    data: [
      { id: "001", value: 21, toolText: "<b>Australia</b><br>21 sites, among them the Great Barrier Reef" },
      { id: "002", value: 1 }, // Fiji
      { id: "003", value: 1 }, // Kiribati
      { id: "004", value: 1 }, // Marshall Islands
      { id: "005", value: 1 }, // Micronesia
      { id: "007", value: 3 }, // New Zealand
      { id: "008", value: 1 }, // Palau
      { id: "009", value: 1 }, // Papua New Guinea
      { id: "011", value: 1 }, // Solomon Islands
      { id: "014", value: 1 }, // Vanuatu
    ],
  },
}
```

The words that start with `$` are placeholders. The map puts the name and the number of the region in their place.

| Placeholder | What it writes |
| --- | --- |
| `$lName` | The full name |
| `$sName` | The short name |
| `$dataValue` | The value with its prefix and suffix |
| `$value` | The bare number from your data |

These settings change the standard tooltip. They go in the `chart` object.

| Setting | What it does |
| --- | --- |
| `useSNameInToolTip` | `1` writes the short name |
| `toolTipSepChar` | The text between the name and the value |
| `showToolTip` | `0` turns all tooltips off. In an entry of `data`, it turns off the tooltip of that region |

[Tooltips](/docs/customization/tooltips) covers their colors and borders.

## New values

To update a map that is already on the page, read its data, change an entry, and pass the data back with `setJSONData()`.

```js
const dataSource = chart.getJSONData();
dataSource.data.find((region) => region.id === "003").value = 27;
chart.setJSONData(dataSource);
```

The map draws again with the new color and tooltip. [Events](/docs/fusionmaps/events) does this after a click on a region.

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing is drawn, and the console says `toLowerCase is not a function` | An id is a number. Put it in quotes |
| One region stays gray | Its id has a typo or lost its zeros. `"3"` isn't `"003"` |
| The value is an old one | The same id is twice in `data`, and the first entry counts |
| A gray region has a value in your rows | The value is text such as "n/a". Only numbers count |
| Labels lie on top of each other | Set `showLabels: 0`, or make the map larger |
| 2,600 shows as 2.6K | Set `formatNumberScale: 0` |

## Related

```tiles
- [Color by value](/docs/fusionmaps/colors) Steps, gradients and the legend.
- [Regions and IDs](/docs/fusionmaps/regions) Find the id of any region.
- [Map settings](/docs/api/map-settings) Every setting in one list.
```
