---
title: PHP
line: FusionCharts on a PHP page
search: PHP charts from an array or a database
description: Add FusionCharts to a PHP page. Write your rows into the page as JSON, from an array or a database, and draw them in the browser.
---

In a PHP app, PHP gets the numbers on the server, and FusionCharts draws them in the browser. PHP writes the rows into the page as JSON with `json_encode`, and a short script reads them. You install nothing on the server.

The script works in any PHP framework, such as Laravel, because it sees only the finished page. If your pages already use the PHP class from the FusionCharts download, go to [Use the PHP class](#use-the-php-class).

The example shows the chart you will draw. The buttons change its type, and the rows stay the same:

```js example title="Iberian lynx in the wild" height=380 try="Chart = type: column2d|area2d|line"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Iberian lynx in the wild",
      formatNumberScale: 0,
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
    },
    data: [
      { label: "2020", value: 1111 },
      { label: "2021", value: 1365 },
      { label: "2022", value: 1668 },
      { label: "2023", value: 2021 },
      { label: "2024", value: 2401 },
      { label: "2025", value: 2663 },
    ],
  },
}
```

## Before you start

- You need PHP on your computer. Its built-in server is enough.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Write the page

Make a folder with this file in it:

```php title="index.php"
<?php
$rows = [
    ['label' => '2020', 'value' => 1111],
    ['label' => '2021', 'value' => 1365],
    ['label' => '2022', 'value' => 1668],
    ['label' => '2023', 'value' => 2021],
    ['label' => '2024', 'value' => 2401],
    ['label' => '2025', 'value' => 2663],
];
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Iberian lynx</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js" defer></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js" defer></script>
    <script src="/chart.js" defer></script>
  </head>
  <body>
    <div id="chart"></div>
    <script type="application/json" id="rows"><?= json_encode($rows, JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?></script>
  </body>
</html>
```

- `$rows` holds one entry for each column. The chart reads these names, `label` and `value`.
- `defer` makes the browser wait with the scripts until the page is read.
- The rows are in a script tag of the type `application/json`. The browser doesn't run such a tag, and only keeps its text.
- `JSON_THROW_ON_ERROR` gives you an error message with a reason when PHP can't turn your rows into JSON. Without it, you get an empty chart.

> [!WARNING]
> Keep `JSON_HEX_TAG`. Without it, a name in your data that holds `</script>` ends the script early, and the rest of it runs as part of your page.

### 2. Draw the chart

Put this script next to the page:

```js title="chart.js"
const rows = JSON.parse(document.querySelector("#rows").textContent);

new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Iberian lynx in the wild" },
    data: rows,
  },
}).render();
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has the rows from PHP.

### 3. Open the page

Start PHP's server in that folder, and open `http://localhost:8000`:

```bash
php -S localhost:8000
```

You should see six columns under the title "Iberian lynx in the wild". If you don't, look at the [common problems](#common-problems).

## Keep the settings in JavaScript or in PHP

| Keep the settings in | When | PHP sends |
| --- | --- | --- |
| `chart.js`, as in the first chart | Usually. You can change the look without touching PHP | Only the rows |
| PHP | A setting depends on something the server knows, such as the chosen year | The whole data source |

This is a whole data source in PHP:

```php
<?php
$source = [
    'chart' => ['theme' => 'nova-light', 'caption' => "Iberian lynx in the wild since $since"],
    'data' => $rows,
];
```

Write `$source` into the page in place of `$rows`. In `chart.js`, pass the result of `JSON.parse` as `dataSource`.

## Load rows from a database

Name the columns `label` and `value` in the query, and the rows have the shape that the chart reads:

```php
<?php
$database = new PDO('mysql:host=localhost;dbname=nature', getenv('DB_USER'), getenv('DB_PASSWORD'));

$query = $database->prepare(
    'SELECT CAST(year AS CHAR) AS label, animals AS value FROM lynx WHERE year >= ? ORDER BY year'
);
$query->execute([2020]);
$rows = $query->fetchAll(PDO::FETCH_ASSOC);
```

- `?` keeps the value apart from the query, so nobody can add SQL of their own.
- `CAST` turns the year into text, because a chart reads labels only as text.
- `FETCH_ASSOC` returns each column once. Without it, PHP returns every column twice, by name and by number.
- The user name and the password come from environment variables, so they never end up in your repository. Give that user the right to read, and nothing more.

Add up the numbers in SQL, with `SUM` and `GROUP BY`. A million orders become twelve rows, and the page stays small. [Load data from a database](/docs/data/from-a-database) has such queries.

## Draw several series

A chart with several series reads two lists. `categories` holds the names along the axis, and `dataset` holds one entry for each series. Database rows usually hold one line for each name, so turn them around with `array_map`:

```php
<?php
$rows = [
    ['race' => 'Sprint', 'swim' => 0.75, 'bike' => 20, 'run' => 5],
    ['race' => 'Olympic', 'swim' => 1.5, 'bike' => 40, 'run' => 10],
    ['race' => 'Middle', 'swim' => 1.9, 'bike' => 90, 'run' => 20],
    ['race' => 'Long', 'swim' => 4, 'bike' => 120, 'run' => 30],
];

$dataset = [];
foreach (['swim' => 'Swim', 'bike' => 'Bike', 'run' => 'Run'] as $column => $name) {
    $dataset[] = [
        'seriesName' => $name,
        'data' => array_map(fn ($row) => ['value' => $row[$column]], $rows),
    ];
}

$source = [
    'chart' => ['theme' => 'nova-light', 'caption' => 'How far each triathlon goes', 'numberSuffix' => ' km'],
    'categories' => [['category' => array_map(fn ($row) => ['label' => $row['race']], $rows)]],
    'dataset' => $dataset,
];
```

Draw it with `type: "stackedbar2d"`. Keep both lists in the same order, because the first value of each series belongs to the first name. They match here, since both come from `$rows`. [Data format](/docs/data/format) has the shape for every other kind of chart.

## Load new rows without a new page

To change a filter without loading the page again, put the query in a file of its own that answers with JSON. This one uses the [sample database of rocket launches](/docs/data/from-a-database#make-a-database-to-try):

```php title="launches.php"
<?php
$database = new PDO('sqlite:launches.db');

$query = $database->prepare(
    'SELECT CAST(year AS TEXT) AS label, COUNT(*) AS value
     FROM launches WHERE year >= ? GROUP BY year ORDER BY year'
);
$query->execute([(int) ($_GET['since'] ?? 2019)]);

header('Content-Type: application/json');
echo json_encode($query->fetchAll(PDO::FETCH_ASSOC), JSON_THROW_ON_ERROR);
```

PHP needs its SQLite extension for this sample. For MySQL or PostgreSQL, change the text in `new PDO()` and the `CAST`.

The page has a list of years:

```html
<label>From <select id="since"><option>2019</option><option>2021</option><option>2023</option></select></label>
<div id="chart"></div>
```

The script asks for the rows each time the choice changes:

```js title="launches.js"
const since = document.querySelector("#since");
const chart = new FusionCharts({ type: "column2d", renderAt: "chart", width: "100%", height: 380, dataFormat: "json" });

async function load() {
  const response = await fetch(`/launches.php?since=${since.value}`);
  if (!response.ok) throw new Error(`The server answered ${response.status}`);

  chart.setJSONData({
    chart: { theme: "nova-light", caption: `Rocket launches to orbit since ${since.value}` },
    data: await response.json(),
  });
}

since.addEventListener("change", load);
chart.render();
load();
```

The script makes the chart once and then gives it new data, so the columns move to their new height. For a screen on a wall, call `load` every minute with `setInterval`. [Load data from a URL](/docs/data/from-a-url) adds a text for loading and one for errors.

## Handle events

A click happens in the browser, so handle it in `chart.js`. Keep the chart in a variable, and call `chart.addEventListener("dataPlotClick", (event, args) => { ... })`. For a column, `args.categoryLabel` is its name and `args.dataValue` its number. [Events](/docs/interactivity/events) lists every name.

## Open the details behind a column

Give each row a `link`, and a click opens a second chart in place of the first. The chart fetches the details from your server only then:

```php
<?php
$data = array_map(fn ($row) => $row + [
    'link' => 'newchart-jsonurl-/detail.php?year=' . urlencode($row['label']),
], $rows);
```

`detail.php` reads `$_GET['year']`, runs its own query, and answers with a whole data source. The chart adds a **Back** button by itself. [Drill-down](/docs/interactivity/drill-down) explains the other ways.

## Change the chart in the browser

Once the chart is on the page, these changes need no PHP:

| To | Call |
| --- | --- |
| Change the type | `chart.chartType("bar2d")` |
| Change one setting | `chart.setChartAttribute("caption", "A new title")` |
| Change the theme | `chart.setChartAttribute("theme", "nova-dark")`, with that theme's file on the page |
| Save a picture | `chart.exportChart()`, with `exportEnabled: 1` in the settings. See [export](/docs/export/in-the-browser) |
| Move a slice out of a pie | `chart.slicePlotItem(0)`. See [methods](/docs/interactivity/methods) |

[JavaScript](/docs/frameworks/javascript) has a running example for most of these.

## Draw a time series

A [FusionStock chart](/docs/fusionstock/overview) reads its rows from a data table, which you make in the browser. PHP sends each row as a plain list, which is what `FETCH_NUM` returns:

```php title="daylight.php"
<?php
$query = $database->query('SELECT day, hours FROM daylight ORDER BY day');

header('Content-Type: application/json');
echo json_encode($query->fetchAll(PDO::FETCH_NUM), JSON_THROW_ON_ERROR);
```

The answer looks like `[["2026-03-20", 12.2], ...]`. Sort the rows from the oldest day to the newest, or the line is missing. [Your first time series](/docs/fusionstock/first-chart#load-the-rows-from-your-server) has the lines that turn such an answer into a table.

## Use the PHP class

The FusionCharts download has a PHP class that writes the script tag for you, in `integrations/php/fusioncharts-wrapper`. Use it to keep older pages running. For a new page, write the rows as JSON, as in the first chart. You get the same chart, and your JavaScript stays in JavaScript files.

```php
<?php
require 'fusioncharts.php';

$source = json_encode([
    'chart' => ['theme' => 'nova-light', 'caption' => 'Iberian lynx in the wild'],
    'data' => $rows,
], JSON_HEX_TAG);

$chart = new FusionCharts('column2d', 'lynx', '100%', '380', 'chart', 'json', $source);
$chart->addEvent('dataPlotClick', 'onLynxClick');
$chart->render();
```

`render()` prints a script tag at the place where you call it, and that script runs at once. So load FusionCharts in the head without `defer`, and call `render()` below the element for the chart.

The class takes these values, in this order:

| Value | What it is |
| --- | --- |
| Type | The kind of chart, such as `column2d` |
| Id | The chart's own name. `FusionCharts('lynx')` finds the chart in JavaScript. Always give one, and use it once on a page |
| Width and height | Pixels as `'380'`, or a share as `'100%'` |
| Element | The `id` of the element the chart goes into |
| Format | `json` for data in the page, or `jsonurl` for an address |
| Data | The JSON text, or that address |

Call these two methods before `render()`:

- `addEvent` names a JavaScript function on your page, in its second argument.
- `addMessage` changes a text that the chart shows while it has no data. [Messages](/docs/customization/messages) lists all of them.

```php
$chart->addMessage('dataEmptyMessage', 'No lynx were counted in this period');
```

Watch out for a dollar sign with a number after it, such as `$5` in a title. The class removes it. Use `numberPrefix` for prices, or write the data as JSON, as in the first chart.

### A time series with the class

`FusionTable` takes the columns and the rows, both as JSON text. `TimeSeries` takes the table, and `AddAttribute` adds a part of the chart:

```php
<?php
$schema = json_encode([
    ['name' => 'Date', 'type' => 'date', 'format' => '%Y-%m-%d'],
    ['name' => 'Daylight', 'type' => 'number'],
]);

$series = new TimeSeries(new FusionTable($schema, json_encode($rows, JSON_HEX_TAG)));
$series->AddAttribute('caption', json_encode(['text' => 'Daylight in Tromsø']));
$series->AddAttribute('yAxis', json_encode([['plot' => 'Daylight', 'format' => ['suffix' => ' h']]]));

$chart = new FusionCharts('timeseries', 'daylight', '100%', '440', 'chart', 'json', $series);
$chart->render();
```

FusionCharts loads the part for time series by itself. Filter and sort in your query, and not with the methods of `FusionTable`. Those run in the browser, after all the rows have arrived.

## A finished app to start from

This page ranks eight countries year by year, and PHP works out every rank before the page is sent. Its pages were saved from the project's own server. Take every file from the Code tab.

```integration php
```

## Common problems

| What you see | What to do |
| --- | --- |
| The page shows PHP code, or nothing | Open it through a server, such as `php -S localhost:8000`, and not as a file |
| `json_encode` stops with an error | Your text isn't UTF-8. Add `charset=utf8mb4` to the MySQL connection |
| The labels are empty | They arrived as numbers. Cast them in the query, or write `(string) $year`. Don't use `JSON_NUMERIC_CHECK` |
| "Unexpected token '<'" in the console | PHP printed a warning in front of the JSON. Open the address of the endpoint in the browser to read it |
| "Unable to find the container DOM element" in the console | The script ran too early. Keep `defer` on the script tags |
| "FusionCharts is not defined" | The library didn't load, or your script is above it |
| "Chart type not supported." | Check the spelling of the type. If you host the files yourself, [keep them next to each other](/docs/getting-started/quick-start#from-your-own-server), as the core loads its other parts from there. A map needs [files of its own](/docs/fusionmaps/overview) |
| "No data to display" | The list is empty. Look at the JSON in the source of the page |

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The query, the endpoint and the usual mistakes.
- [Load data from a URL](/docs/data/from-a-url) Loading and error messages in the browser.
- [JavaScript](/docs/frameworks/javascript) Update the chart, and react to clicks.
```
