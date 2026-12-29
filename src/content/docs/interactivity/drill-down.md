---
title: Drill-down
line: From a total to its details with one click
search: Drill-down charts: click for the details
description: Let people click a column or a slice to open a page or a more detailed chart, and give them a button to come back.
---

With drill-down, a click on a column or a slice opens the details behind it. You give an entry in your data a `link`. The link opens a second chart in place of the first one, or a web page. FusionCharts draws the second chart for you and adds a button to go back.

Use drill-down for data with an order from large to small, such as countries and their cities. For other needs, use something else:

| What you want | Use |
| --- | --- |
| Totals first, details on demand | A drill-down, as on this page |
| All levels in one picture | A [sunburst](/docs/charts/sunburst) or a [treemap](/docs/charts/treemap) |
| A click that changes several charts | A [dashboard](/docs/dashboards/connect-charts) |
| One or two more facts for each column | A [tooltip](/docs/customization/tooltips) |
| From a world map to a country | [Drill-down on a map](/docs/fusionmaps/drill-down) |

Click the column for China, then the slice for Tokyo. **Back** in the corner takes you up one level.

```js example title="Medals by country, games and color" height=420
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Paralympic medals, Tokyo 2020 and Paris 2024 together",
      subcaption: "Click a column, then a slice",
      paletteColors: "#8A6EFF,#1FBD87",
    },
    data: [
      { label: "China", value: 428, link: "newchart-json-china" },
      { label: "Great Britain", value: 248, link: "newchart-json-britain" },
    ],
    linkedData: [
      {
        id: "china",
        linkedChart: {
          chart: { theme: "nova-light", caption: "China, by games", paletteColors: "#3E92F0,#F0507A" },
          data: [
            { label: "Tokyo 2020", value: 207, link: "newchart-json-tokyo" },
            { label: "Paris 2024", value: 221 },
          ],
          linkedData: [
            {
              id: "tokyo",
              linkedChart: {
                chart: { theme: "nova-light", caption: "China in Tokyo", paletteColors: "#E3B341,#A7B0BE,#C77B43" },
                data: [{ label: "Gold", value: 96 }, { label: "Silver", value: 60 }, { label: "Bronze", value: 51 }],
              },
            },
          ],
        },
      },
      {
        id: "britain",
        linkedChart: {
          chart: { theme: "nova-light", caption: "Great Britain, by games", paletteColors: "#3E92F0,#F0507A" },
          data: [{ label: "Tokyo 2020", value: 124 }, { label: "Paris 2024", value: 124 }],
        },
      },
    ],
  },
  link: { type: "doughnut2d" },
}
```

This chart has three levels, and all of them are in one `dataSource`. Each column links to the chart for its country, and China's Tokyo slice links to one more. The option `link` makes every detail chart a doughnut.

## Add a detail chart

You need a chart that works, and the details for at least one of its columns. The link and the detail chart find each other by a name you choose.

1. **Add a `link` to an entry** of `data`. Write `newchart-json-` and then the name, such as `china`.
2. **Add a list called `linkedData`** next to `data`.
3. **Put the detail in the list.** Each entry has an `id`, the same name as in the link, and a `linkedChart`. The `linkedChart` is a full `dataSource`, with its own title and data.
4. **Tell readers that they can click**, for example in the subcaption.

```js program title="Medals, with a detail chart for China"
{
  type: "column2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "Paralympic medals", subCaption: "Click China" },
    data: [
      { label: "China", value: 428, link: "newchart-json-china" },
      { label: "Great Britain", value: 248 },
    ],
    linkedData: [
      {
        id: "china",
        linkedChart: {
          chart: { theme: "nova-light", caption: "China, by games" },
          data: [
            { label: "Tokyo 2020", value: 207 },
            { label: "Paris 2024", value: 221 },
          ],
        },
      },
    ],
  },
}
```

Click the column for China. The two games should open in its place, with a **Back** button in the corner.

- **Settings** don't pass from the first chart to the second, so name the theme in both.
- **The size and the type** do pass, unless you [choose others](#style-the-detail-chart).

## Build the links from your rows

If your rows hold the details, make the totals and the links from the same list. Then the totals always match their details. This code groups the rows by country, and uses the position of each group as its name:

```js
// rows: [{ country: "China", games: "Tokyo 2020", medals: 207 }, ...]
const groups = [...Map.groupBy(rows, (row) => row.country)];

const dataSource = {
  chart: { theme: "nova-light", caption: "Paralympic medals" },
  data: groups.map(([country, list], index) => ({
    label: country,
    value: list.reduce((sum, row) => sum + row.medals, 0),
    link: `newchart-json-${index}`,
  })),
  linkedData: groups.map(([country, list], index) => ({
    id: String(index),
    linkedChart: {
      chart: { theme: "nova-light", caption: `${country}, by games` },
      data: list.map(({ games, medals }) => ({ label: games, value: medals })),
    },
  })),
};
```

## Load the detail on the click

When the details are too big to send at once, let the chart fetch them. Point the link at an address that returns a whole `dataSource` as JSON:

```js
{ label: "China", value: 428, link: "newchart-jsonurl-/api/medals/china" }
```

Your server gets the request only when someone clicks. It reads the country from the address and answers with the chart for it. [Load from a database](/docs/data/from-a-database) shows how to build such an endpoint. For XML, write `newchart-xmlurl-` in the same way.

If the detail doesn't load, readers see one of these messages:

| What happened | The chart says | Back button |
| --- | --- | --- |
| The server answered with an error, such as 404 or 500 | "Error in loading data." | No |
| There is no connection to the server | "No data to display." | Yes |

> [!WARNING]
> After an error from the server, readers have no way back to the first chart. If a detail doesn't exist, answer with a chart whose `data` list is empty, and **Back** stays. You can also add [a back button of your own](#change-the-back-button).

## Go down several levels

A detail chart can have links of its own. Put another `linkedData` inside `linkedChart`, as the Tokyo slice does in the first chart on this page. The back button goes up one level at a time.

Two or three levels are enough for most readers. Name the path in each title, such as "China in Tokyo", so that readers know where they are.

## Style the detail chart

The detail opens as the same type as the first chart unless you say otherwise.

- **To change one link**, name the type in it: `newchart:bar2d-json-china`.
- **To change all links**, give `chart.configureLink` the options for the detail chart. They are the options of any chart, such as `type` and `height`.

::: javascript
```js
chart.configureLink({ type: "doughnut2d" });
```
:::

::: react angular vue svelte
The component takes the same object in its `link` prop.

```js
const link = { type: "doughnut2d" };
```
:::

Pass a list to give each level its own options. The first entry is for the first detail chart.

```js
chart.configureLink([{ type: "doughnut2d" }, { type: "bar2d" }]);
```

## Show both charts at once

Name another element in `renderAt`, and the detail opens there while the first chart stays. Readers can then compare columns without going back each time.

```js
chart.configureLink({ type: "bar2d", renderAt: "detail", width: "100%", height: 300 });
```

## Change the back button

`overlayButton` holds the text and the colors of the back button. In this chart, the button names the place it leads to. Click "Renewables" to see it.

```js example title="A back button in your own words" height=360
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What made Britain's electricity in 2025",
      subcaption: "Click Renewables",
      numberSuffix: " TWh",
      paletteColors: "#1FBD87,#F0722A,#8A6EFF,#C99A1E",
    },
    data: [
      { label: "Renewables", value: 153, link: "newchart-json-renewables", isSliced: 1 },
      { label: "Gas", value: 93.2 },
      { label: "Nuclear", value: 35.9 },
      { label: "Oil and other", value: 11.5 },
    ],
    linkedData: [
      {
        id: "renewables",
        linkedChart: {
          chart: { theme: "nova-light", caption: "Renewables in 2025", numberSuffix: " TWh", paletteColors: "#3E92F0,#1FBD87,#F0507A" },
          data: [{ label: "Wind", value: 86.5 }, { label: "Bioenergy and hydro", value: 46.4 }, { label: "Solar", value: 20.1 }],
        },
      },
    ],
  },
  link: {
    type: "column2d",
    overlayButton: { message: "All sources", bgColor: "#6B4EFF", borderColor: "#6B4EFF", fontColor: "#FFFFFF", fontSize: 13, padding: 6 },
  },
}
```

- `message` is the text. "All sources" says more than "Back".
- The other settings in `overlayButton` style the button.
- `show: false` removes the button.

To go back from a button of your own, close the detail and draw the first chart again. `detail` is the chart you get from the [`linkedItemOpened` event](#know-which-level-is-open), and `chart` is the first one:

```js
detail.dispose();
chart.render();
```

The back button works only with the mouse. With the [accessibility extension](/docs/accessibility/overview) it works from the keyboard too.

## Know which level is open

`linkedItemOpened` and `linkedItemClosed` tell your code when a detail opens or closes. They fire on the first chart, whatever the level, and `args.level` starts at 0.

```js
chart.addEventListener("linkedItemOpened", (event, args) => {
  detail = args.item;
  console.log("level", args.level);
});
```

`args.item` is the detail chart itself, with all its [methods](/docs/interactivity/methods). To keep a detail from opening, call `event.preventDefault()` in `beforeLinkedItemOpen`.

## Open a page

A link can also open a web page, such as a report. Put the address in `link`. The start of the text decides where the page opens.

| What a click does | Link |
| --- | --- |
| Opens the page in the same tab | `/reports/china` |
| Opens the page in a new tab | `n-/reports/china` |
| Opens the page in the frame named `details` | `F-details-/reports/china` |
| Opens the page in a small window | `P-report,width=600,height=400-/reports/china` |
| Calls your function `showDetails("china")` | `j-showDetails-china` |

- **For a `j-` link**, the function has to be global, as in `window.showDetails`. It gets the rest of the link as one text. If your code can listen to [`dataPlotClick`](/docs/interactivity/events) instead, use that event. It gives you the label and the value as well.
- **To make the whole chart one link**, set `clickURL` on the chart. A column with its own link still opens its own.

> [!WARNING]
> A link can run code. Never put text from your users in a `link` without a check. [Text from your users](/docs/security/text-from-users#check-every-link) shows how to check it.

### Links with special characters

FusionCharts decodes an address before it opens it. An address with an encoded `&` or a letter with an accent can then arrive changed. To send the address as you wrote it, set `unescapeLinks` to `0` in `chart`:

```js
const dataSource = {
  chart: { theme: "nova-light", unescapeLinks: 0 },
  data: rows.map(({ team, points }) => ({
    label: team,
    value: points,
    link: `n-/teams?name=${encodeURIComponent(team)}`,
  })),
};
```

## Write your own drill-down

If you want buttons of your own, or an address that people can share, use one chart and one event instead of links. The chart listens to clicks, and you give it new data:

```js
const source = (caption, data) => ({ chart: { theme: "nova-light", caption }, data });
const back = document.getElementById("back");
let country = null;

const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  dataFormat: "json",
  dataSource: source("Paralympic medals", countries),
  events: {
    dataPlotClick(event, args) {
      if (!country) show(args.categoryLabel);
    },
  },
});
chart.render();

function show(name) {
  country = name;
  back.hidden = !name;
  chart.setChartData(name ? source(`${name}, by games`, details[name]) : source("Paralympic medals", countries), "json");
}

back.addEventListener("click", () => show(null));
```

- `countries` is the list for the first level.
- `details` holds one list for each country.
- `country` remembers where the reader is. In a framework, make it part of your state, and build the `dataSource` from it.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" in the detail | The name in the link and the `id` in `linkedData` differ. For a `newchart-jsonurl-` link, there is no connection to the server |
| "Chart type not supported" | The type in `configureLink` isn't loaded |
| The detail has other colors | It needs its own `theme` and `paletteColors` |
| "Error in loading data." and no back button | The server answered with an error. Open the address of the link in the browser to see it |
| A page opens with a broken address | It has encoded characters. Set `unescapeLinks` to `0` |
| Nothing happens on a click | The link needs a full start, such as `newchart-json-`. For a `j-` link, the function has to be global |

## Related

```tiles
- [Drill-down on a map](/docs/fusionmaps/drill-down) From the world to a country to a region.
- [Events](/docs/interactivity/events) Do something else with a click.
- [Connect the charts](/docs/dashboards/connect-charts) One click that changes several charts.
- [Sunburst](/docs/charts/sunburst) Several levels in a single chart.
```
