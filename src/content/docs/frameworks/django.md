---
title: Django
line: FusionCharts in a Django template
search: Django charts from your models, with code
description: Add FusionCharts to a Django template. Pass rows from your models to the page with json_script, and draw them in the browser.
---

In a Django app, a view gets the rows from your models, and FusionCharts draws them in the browser. The template tag `json_script` writes the rows into the page as JSON, and a short script reads them. You install no extra Python package.

If your project already uses the Python class from the FusionCharts download, go to [Use the Python class](#use-the-python-class).

The example shows the chart you will draw. The buttons change its type, and the rows stay the same:

```js example title="The great aurora of May 2024" height=380 try="Chart = type: column2d|area2d|line"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The great aurora of May 2024",
      yAxisName: "Magnetic activity (Ap)",
      showValues: 1,
      paletteColors: "#12C0DE,#3E92F0,#1FBD87,#C99A1E,#F0722A,#F0507A",
    },
    data: [
      { label: "6 May", value: 16 },
      { label: "7 May", value: 6 },
      { label: "8 May", value: 5 },
      { label: "9 May", value: 5 },
      { label: "10 May", value: 105 },
      { label: "11 May", value: 271 },
    ],
  },
}
```

Each column is one day. On 11 May, the magnetic activity reached 271.

## Before you start

- You need a Django project with an app in it. The app here is called `aurora`, and it has to be in `INSTALLED_APPS`.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make the model

```python title="aurora/models.py"
from django.db import models


class Activity(models.Model):
    day = models.DateField(unique=True)
    ap = models.PositiveSmallIntegerField()
```

Run `python manage.py makemigrations aurora` and `python manage.py migrate`. Then open `python manage.py shell`, and add the week of the storm:

```python
from datetime import date

from aurora.models import Activity

week = {6: 16, 7: 6, 8: 5, 9: 5, 10: 105, 11: 271}
Activity.objects.bulk_create([Activity(day=date(2024, 5, day), ap=ap) for day, ap in week.items()])
```

### 2. Write the view

Turn the rows into a list in which each entry has a `label` and a `value`:

```python title="aurora/views.py"
from django.shortcuts import render

from aurora.models import Activity


def points(month):
    days = Activity.objects.filter(day__year=2024, day__month=month).order_by("day").values("day", "ap")
    return [{"label": f"{row['day'].day} {row['day']:%b}", "value": row["ap"]} for row in days]


def storm(request):
    return render(request, "aurora/storm.html", {"rows": points(5)})
```

- The date becomes a short text here, such as "6 May", because the chart shows labels as they come.
- Keep `order_by`, because the columns stand in the order of the rows.

### 3. Write the template

```html title="aurora/templates/aurora/storm.html"
{% load static %}
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>The great aurora</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js" defer></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js" defer></script>
    <script src="{% static 'aurora/chart.js' %}" defer></script>
  </head>
  <body>
    <div id="chart"></div>
    {{ rows|json_script:"rows" }}
  </body>
</html>
```

`json_script` writes a script tag with the id `rows`, and the browser doesn't run it. All other scripts have `defer`, so they run in their order, once the page is there.

> [!WARNING]
> Use `json_script`, and not `{{ rows|safe }}`. It makes any text in your data safe inside a page, even one that holds `</script>`.

### 4. Draw the chart

```js title="aurora/static/aurora/chart.js"
const rows = JSON.parse(document.querySelector("#rows").textContent);

new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "The great aurora of May 2024" },
    data: rows,
  },
}).render();
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has the rows from the view.

### 5. Give the view an address

```python title="config/urls.py"
from django.urls import path

from aurora import views

urlpatterns = [
    path("storm/", views.storm),
]
```

### 6. Open the page

Start the server with `python manage.py runserver`, and open `http://localhost:8000/storm/`. You should see six columns under the title "The great aurora of May 2024". If you don't, look at the [common problems](#common-problems).

## Load totals from a database

Group in the query, and the database does the counting. This makes one row for each month:

```python
from django.db.models import Count
from django.db.models.functions import TruncMonth

months = (
    Order.objects.annotate(month=TruncMonth("created"))
    .values("month")
    .annotate(total=Count("id"))
    .order_by("month")
)
rows = [{"label": f"{row['month']:%b %Y}", "value": row["total"]} for row in months]
```

| Part of the query | What it does |
| --- | --- |
| `TruncMonth` | Cuts each date down to its month |
| `values` | Groups by that month |
| `annotate` | Counts |

Django sends all of that as one query. Your view gets twelve rows, even from a million orders.

A month without orders isn't in the result. [Load data from a database](/docs/data/from-a-database#fill-the-months-without-rows) says how to fill the gap.

## Draw several series

A chart with several series reads two lists. `categories` holds the names along the axis, and `dataset` holds one entry for each series. Group by two fields, and sort the pairs into the two lists:

```python
totals = (
    Order.objects.annotate(month=TruncMonth("created"))
    .values("month", "country")
    .annotate(total=Count("id"))
)
months = sorted({row["month"] for row in totals})
countries = sorted({row["country"] for row in totals})
found = {(row["month"], row["country"]): row["total"] for row in totals}

source = {
    "categories": [{"category": [{"label": f"{month:%b}"} for month in months]}],
    "dataset": [
        {"seriesName": country, "data": [{"value": found.get((month, country), 0)} for month in months]}
        for country in countries
    ],
}
```

`found.get(…, 0)` puts a zero where a country had no orders in a month. Without it, the later values slip one place to the left.

Send `source` to the page with `json_script`, and add your settings there: `dataSource: { chart, ...source }`. Draw it with a type for several series, such as `mscolumn2d`. [Data format](/docs/data/format) has the shape for every other kind of chart.

## Load new rows without a new page

Answer with JSON from a second view:

```python title="aurora/views.py"
from django.http import JsonResponse


def month_data(request, month):
    return JsonResponse({"rows": points(month)})
```

Give that view an address with `path("storm/<int:month>/", views.month_data)`. In the script, keep the chart in a variable and pass it the new rows:

```js title="aurora/static/aurora/chart.js"
async function show(month) {
  const response = await fetch(`/storm/${month}/`);
  if (!response.ok) throw new Error(`The server answered ${response.status}`);

  const { rows } = await response.json();
  chart.setJSONData({ chart: { theme: "nova-light", caption: "Magnetic activity" }, data: rows });
}

document.querySelector("#month").addEventListener("change", (event) => show(event.target.value));
```

The chart stays on the page and moves to its new values. [Load data from a URL](/docs/data/from-a-url) adds a text for loading and one for errors.

- If the same query runs for every visitor, put `@cache_page(60 * 15)` above the view. Django then answers from its cache for a quarter of an hour.
- With Django REST framework, return `Response(rows)` from your view. The page gets the same answer.

## Handle events

A click happens in the browser, so handle it in `chart.js`. Keep the chart in a variable, and call `chart.addEventListener("dataPlotClick", (event, args) => { ... })`. For a column, `args.categoryLabel` is its name and `args.dataValue` its number. [Events](/docs/interactivity/events) lists every name.

## Open the details behind a column

Give each row a `link`, and a click opens a second chart in place of the first. The chart asks your server for it only then:

```python
from django.urls import reverse

rows = [
    {"label": str(day), "value": ap, "link": f"newchart-jsonurl-{reverse('day', args=[day.isoformat()])}"}
    for day, ap in Activity.objects.values_list("day", "ap")
]
```

The view named `day` returns a whole data source, with its own `chart` settings. The chart adds a **Back** button by itself. See [drill-down](/docs/interactivity/drill-down).

## Change the chart in the browser

A new type and a new theme need no Python. Change them in `chart.js`, as [Change a chart](/docs/interactivity/change-a-chart) shows.

## Draw a time series

A [FusionStock chart](/docs/fusionstock/overview) reads its rows from a data table, which you make in the browser. Send each row as a plain list, from the oldest day to the newest:

```python
def daylight(request):
    rows = Daylight.objects.order_by("day").values_list("day", "hours")
    return JsonResponse(list(rows), safe=False)
```

`JsonResponse` writes a date as `2026-03-20`. Keep `safe=False`, because without it `JsonResponse` takes only a dictionary. [Your first time series](/docs/fusionstock/first-chart#load-the-rows-from-your-server) has the lines that turn such an answer into a table.

## Use the Python class

The FusionCharts download has a class that writes the script tag for you, in `integrations/django/fusioncharts-wrapper`. Use it to keep older pages running. For a new page, pass the rows with `json_script`, as in the first chart.

Copy `fusioncharts.py` into your app:

```python
import json

from .fusioncharts import FusionCharts

source = {"chart": {"theme": "nova-light", "caption": "The great aurora"}, "data": rows}
chart = FusionCharts("column2d", "aurora", "100%", "380", "chart", "json", json.dumps(source, ensure_ascii=False))
chart.addEvent("dataPlotClick", "onDayClick")
return render(request, "aurora/storm.html", {"chart": chart.render()})
```

Write `{{ chart|safe }}` in the template, after an element with the id `chart`. The script runs at that place, so load FusionCharts in the head without `defer`.

The class takes these values, in this order:

| Value | What it is |
| --- | --- |
| Type | The kind of chart, such as `column2d` |
| Id | The chart's own name. `FusionCharts("aurora")` finds the chart in JavaScript |
| Width and height | Pixels as `"380"`, or a share as `"100%"` |
| Element | The `id` of the element the chart goes into |
| Format | `json` for data in the page, or `jsonurl` for an address |
| Data | The JSON text, or that address |

- The second argument of `addEvent` names a JavaScript function on your page.
- `addMessage("dataEmptyMessage", "Nothing measured yet")` changes a text that the chart shows while it has no data.

`ensure_ascii=False` keeps letters such as ø as they are. The class takes out every backslash, so without that setting, "Tromsø" reads "Tromsu00f8" on the chart. A quote inside a name breaks the chart for the same reason. For names that may have one, use `json_script`, as in the first chart.

### A time series with the class

`FusionTable` takes the columns and the rows as JSON text. `TimeSeries` takes that table, and `AddAttribute` adds a part of the chart:

```python
from .fusioncharts import FusionCharts, FusionTable, TimeSeries

series = TimeSeries(FusionTable(json.dumps(schema), json.dumps(rows)))
series.AddAttribute("caption", '{ text: "Daylight in Tromsø" }')
series.AddAttribute("yAxis", '[{ plot: "Daylight", format: { suffix: " h" } }]')

chart = FusionCharts("timeseries", "daylight", "100%", "440", "chart", "json", series)
```

FusionCharts loads the part for time series by itself. Filter and sort in your query, and not with the methods of `FusionTable`.

## A finished app to start from

A Django view finds the rows in this app, and the page draws them as a treemap. Its pages were saved from the project's own server. Take every file from the Code tab.

```integration django
```

## Common problems

| What you see | What to do |
| --- | --- |
| "Object of type Decimal is not JSON serializable" | `json.dumps` doesn't know decimals or dates. Use `json_script` or `JsonResponse`, which do |
| The labels are empty | They arrived as numbers. Wrap them in `str()` |
| The chart script gives a 404 | The file has to be in `static/` inside an app that is in `INSTALLED_APPS` |
| A change in `chart.js` does nothing | The browser kept the old file. Reload without the cache |
| "In order to allow non-dict objects to be serialized" | You sent a list. Add `safe=False`, or put the list into a dictionary |
| Your content security policy blocks the chart | Allow `cdn.fusioncharts.com`, or serve the files yourself. See [content security policy](/docs/security/content-security-policy) |
| "Unable to find the container DOM element" | The script ran too early. Keep `defer` on the script tags |
| "Chart type not supported." | Check the spelling of the type. If you host the files yourself, [keep them next to each other](/docs/getting-started/quick-start#from-your-own-server), as the core loads its other parts from there. A map needs [files of its own](/docs/fusionmaps/overview) |

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The query, the endpoint and the usual mistakes.
- [Load data from a URL](/docs/data/from-a-url) Loading and error messages in the browser.
- [JavaScript](/docs/frameworks/javascript) Update the chart, and react to clicks.
```
