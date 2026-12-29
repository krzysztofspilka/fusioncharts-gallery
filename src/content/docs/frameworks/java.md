---
title: Java
line: FusionCharts in a Java web app
search: Java charts from a Spring Boot endpoint
description: Add FusionCharts to a Java web app. Return records from a Spring Boot endpoint as JSON, and draw them in the browser.
---

In a Java web app, an endpoint gets the numbers on the server, and FusionCharts draws them in the browser. The endpoint returns records, which Spring Boot turns into JSON. A short script on the page asks for that JSON.

This guide builds a small Spring Boot app. Another section fits better in these cases:

- Your app has servlets and no Spring: [Use a servlet without Spring](#use-a-servlet-without-spring).
- Your app builds its pages with JSP: [Use the Java class on a JSP page](#use-the-java-class-on-a-jsp-page).

The example shows the chart you will draw, with one record more. The buttons change its type, and the records stay the same:

```js example title="Mass of the planets" height=380 try="Chart = type: doughnut2d|pie2d|bar2d"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Mass of the planets",
      subCaption: "Jupiter outweighs all the rest together",
      showLegend: 0,
      startingAngle: 120,
      paletteColors: "#F0722A,#C99A1E,#3E92F0,#12C0DE,#8A6EFF",
    },
    data: [
      { label: "Jupiter", value: 1898.1 },
      { label: "Saturn", value: 568.3 },
      { label: "Neptune", value: 102.4 },
      { label: "Uranus", value: 86.8 },
      { label: "Others", value: 11.8 },
    ],
  },
}
```

## Before you start

- You need a Java JDK. The project that you make in step 1 brings its own Maven.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make a project

Create a project at [start.spring.io](https://start.spring.io), and add the dependency Spring Web.

### 2. Write the endpoint

A chart reads `label` and `value`. Give the fields of your record the same names:

```java title="PlanetController.java"
package com.example.planets;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PlanetController {
    public record Slice(String label, double value) {}

    @GetMapping("/api/planets")
    List<Slice> planets() {
        return List.of(
                new Slice("Jupiter", 1898.1),
                new Slice("Saturn", 568.3),
                new Slice("Neptune", 102.4),
                new Slice("Uranus", 86.8));
    }
}
```

### 3. Check the endpoint

Start the app with `./mvnw spring-boot:run`, and open `http://localhost:8080/api/planets`. You should see `[{"label":"Jupiter","value":1898.1}, ...]`. If you see an error, look at the [common problems](#common-problems) before you go on to the page.

### 4. Write the page

Put the page into `src/main/resources/static`. Spring Boot serves every file in that folder:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Mass of the planets</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js" defer></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js" defer></script>
    <script src="chart.js" type="module"></script>
  </head>
  <body>
    <div id="chart"></div>
  </body>
</html>
```

### 5. Draw the chart

Put this script next to the page:

```js title="chart.js"
const response = await fetch("/api/planets");
if (!response.ok) throw new Error(`The server answered ${response.status}`);

new FusionCharts({
  type: "doughnut2d",
  renderAt: "chart",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Mass of the planets" },
    data: await response.json(),
  },
}).render();
```

- `dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has the records from Java. A new title or color needs no new build of your app.
- The script has the type `module`, so it can wait for the answer with `await`. It runs after the element for the chart is there.
- The address `/api/planets` has no host in it, so the page asks the server it came from.

### 6. Open the page

Start the app again, and open `http://localhost:8080`. You should see a ring with four slices under the title "Mass of the planets". If you don't, look at the [common problems](#common-problems).

## Load rows from a database

Add the dependency JDBC API and the driver of your database to the project. Tell Spring where the database is, and keep the password in an environment variable:

```text title="application.properties"
spring.datasource.url=jdbc:postgresql://localhost:5432/space
spring.datasource.username=${DB_USER}
spring.datasource.password=${DB_PASSWORD}
```

Spring's `JdbcClient` runs the query and makes a record from each row. Put this into the controller in place of the fixed list:

```java
private final JdbcClient database;

PlanetController(JdbcClient database) {
    this.database = database;
}

@GetMapping("/api/planets")
List<Slice> planets(@RequestParam(defaultValue = "0") double atLeast) {
    return database.sql("SELECT name, mass FROM planets WHERE mass >= :atLeast ORDER BY mass DESC")
            .param("atLeast", atLeast)
            .query((row, number) -> new Slice(row.getString("name"), row.getDouble("mass")))
            .list();
}
```

`:atLeast` keeps the value apart from the query, so nobody can add SQL of their own. The page still asks for `/api/planets` and gets every planet. An address such as `/api/planets?atLeast=50` gets only the heavy ones.

- Add up the numbers in SQL, with `SUM` and `GROUP BY`. A million orders become twelve rows, and the page stays fast. [Load data from a database](/docs/data/from-a-database) has such queries.
- With Spring Data JPA, return a record from your query method, and not the entity itself. An entity often has fields that the page shouldn't see.

## Draw several series

A chart with several series reads two lists. `categories` holds the names along the axis, and `dataset` holds one entry for each series. Describe that shape with records, one inside the other:

```java
record Label(String label) {}
record Point(double value) {}
record Category(List<Label> category) {}
record Series(String seriesName, List<Point> data) {}
record Source(List<Category> categories, List<Series> dataset) {}
```

Your own data usually has one object for each name on the axis. A small method makes a series from one number of each object:

```java
record Race(String name, double swim, double bike, double run) {}

private static Series series(String name, List<Race> races, ToDoubleFunction<Race> number) {
    return new Series(name, races.stream().map((race) -> new Point(number.applyAsDouble(race))).toList());
}

@GetMapping("/api/triathlons")
Source triathlons() {
    var races = List.of(
            new Race("Sprint", 0.75, 20, 5),
            new Race("Olympic", 1.5, 40, 10),
            new Race("Middle", 1.9, 90, 20),
            new Race("Long", 4, 120, 30));

    return new Source(
            List.of(new Category(races.stream().map((race) -> new Label(race.name())).toList())),
            List.of(
                    series("Swim", races, Race::swim),
                    series("Bike", races, Race::bike),
                    series("Run", races, Race::run)));
}
```

In the page, add your settings to the answer, and draw it with a type for several series:

```js
new FusionCharts({
  type: "stackedbar2d",
  renderAt: "chart",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "How far each triathlon goes", numberSuffix: " km" },
    ...(await response.json()),
  },
}).render();
```

- Keep all lists in the same order, because the first value of each series belongs to the first name.
- If a number can be missing, make the field a `Double` with a capital D. It arrives as `null`, and the chart leaves a gap. A `double` sends a zero, which readers take for a measurement.

[Data format](/docs/data/format) has the shape for every other kind of chart.

## Load new rows without a new page

Keep the chart in a variable, and pass it new data after each request. The slices then move to their new size:

```js
const chart = new FusionCharts({ type: "doughnut2d", renderAt: "chart", width: "100%", height: 380, dataFormat: "json" });
chart.render();

async function load(atLeast) {
  const response = await fetch(`/api/planets?atLeast=${atLeast}`);
  if (!response.ok) throw new Error(`The server answered ${response.status}`);

  chart.setJSONData({
    chart: { theme: "nova-light", caption: `Planets heavier than ${atLeast}` },
    data: await response.json(),
  });
}
```

Call `load` from a filter. For a screen on a wall, call it every minute with `setInterval`. Spring can also send rows by itself, with server-sent events or a web socket. [Live data](/docs/interactivity/live-data) shows the browser side of both.

## Handle events

A click happens in the browser, so handle it in `chart.js`. Keep the chart in a variable, and call `chart.addEventListener("dataPlotClick", (event, args) => { ... })`. For a slice, `args.categoryLabel` is its name and `args.dataValue` its number. [Events](/docs/interactivity/events) lists every name.

## Open the details behind a slice

Give the record a third field named `link`, and a click opens a second chart in place of the first. The page asks for the details only then:

```java
public record Slice(String label, double value, String link) {
    Slice(String label, double value) {
        this(label, value, "newchart-jsonurl-/api/planets/" + UriUtils.encodePathSegment(label, StandardCharsets.UTF_8));
    }
}
```

The second endpoint returns a whole data source, with its own `chart` settings. The chart adds a **Back** button by itself. [Drill-down](/docs/interactivity/drill-down) shows the other places where the second chart can open.

## Change the chart in the browser

A new type and a new theme need no Java. Change them in `chart.js`, as [Change a chart](/docs/interactivity/change-a-chart) shows. To save a picture, see [export in the browser](/docs/export/in-the-browser).

## Draw a time series

A [FusionStock chart](/docs/fusionstock/overview) reads its rows from a data table, which you make in the browser. Send each row as a plain list, from the oldest day to the newest:

```java
@GetMapping("/api/daylight")
List<List<Object>> daylight() {
    return database.sql("SELECT day, hours FROM daylight ORDER BY day")
            .query((row, number) -> List.<Object>of(row.getDate("day").toString(), row.getDouble("hours")))
            .list();
}
```

`toString()` writes a SQL date as `2026-03-20`. Keep `ORDER BY`, because the line is missing when the rows aren't in order. [Your first time series](/docs/fusionstock/first-chart#load-the-rows-from-your-server) has the lines that turn such an answer into a table.

## Use a servlet without Spring

Any servlet can answer the page. Set the content type, and let Jackson write your records:

```java title="PlanetServlet.java"
@WebServlet("/api/planets")
public class PlanetServlet extends HttpServlet {
    private final ObjectMapper json = new ObjectMapper();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        json.writeValue(response.getWriter(), planets());
    }
}
```

`planets()` stands for your own method. The page and its script stay the same as with Spring Boot.

## Use the Java class on a JSP page

The FusionCharts download has a Java class that writes the script tag for you, in `integrations/java/fusioncharts-wrapper`. It suits older apps that build their pages with JSP. Copy its `fusioncharts` package into your sources:

```html title="planets.jsp"
<%@page import="fusioncharts.FusionCharts" %>
<div id="chart"></div>
<%
  FusionCharts chart = new FusionCharts("doughnut2d", "planets", "100%", "380", "chart", "json", (String) request.getAttribute("source"));
  chart.addEvent("dataPlotClick", "onPlanetClick");
%>
<%= chart.render() %>
```

`render()` returns the script tag as text, and `<%= %>` puts it into the page. The script runs at that place, so load FusionCharts in the head without `defer`, and keep the element above the script.

The class takes these values, all of them as text, in this order:

| Value | What it is |
| --- | --- |
| Type | The kind of chart, such as `doughnut2d` |
| Id | The chart's own name. `FusionCharts("planets")` finds the chart in JavaScript |
| Width and height | Pixels as `"380"`, or a share as `"100%"` |
| Element | The `id` of the element the chart goes into |
| Format | `json` |
| Data | The data source as JSON text. Make it in your servlet with Jackson or Gson |

- The second argument of `addEvent` names a JavaScript function on your page.
- `chart.addMessage("dataEmptyMessage", "No planets here")` changes a text that the chart shows while it has no data. [Messages](/docs/customization/messages) lists all of them.

> [!WARNING]
> The class takes out every backslash, so a quote inside a name breaks the chart. For names that may have one, use an endpoint and a script of your own.

### A time series with the class

`FusionTable` takes the columns and the rows as JSON text. `TimeSeries` takes that table, and `AddAttribute` adds a part of the chart:

```java
var table = new FusionCharts.FusionTable(schema, rows);
var series = new FusionCharts.TimeSeries(table);
series.AddAttribute("caption", "{ text: 'Daylight in Tromsø' }");
series.AddAttribute("yAxis", "[{ plot: 'Daylight', format: { suffix: ' h' } }]");

var chart = new FusionCharts("timeseries", "daylight", "100%", "440", "chart", "json", series);
```

- FusionCharts loads the part for time series by itself.
- The class doesn't add events from `addEvent` to a time series. Call `FusionCharts("daylight").addEventListener()` in a script after the chart.
- Filter and sort in your query, and not with the methods of `FusionTable`.

## A finished app to start from

This Spring Boot app returns nested records, which become the rings of a multi-level pie. Its answers were saved from the project's own server. Take every file from the Code tab.

```integration java
```

## Common problems

| What you see | What to do |
| --- | --- |
| The answer is `{}`, or an error about serializing | The class has no public getters. Use a record |
| The labels are empty | They arrived as numbers. Make the field a `String` |
| A slice is missing | Its value was `null`. Decide on the server whether that means zero or no data |
| The console says that CORS blocked the request | The page runs on another port. Serve both from one address, or allow the page's address with `@CrossOrigin` |
| The answer is a sign-in page | Spring Security sent the request away. Allow the address, or sign in first |
| `MissingFormatArgumentException` on a JSP page | The class got the format `jsonurl`. Pass the JSON text with the format `json` |
| "Unable to find the container DOM element" | The script is above the element. Move `render()` below it |
| "Chart type not supported." | Check the spelling of the type. If you host the files yourself, [keep them next to each other](/docs/getting-started/quick-start#from-your-own-server), as the core loads its other parts from there. A map needs [files of its own](/docs/fusionmaps/overview) |

## Related

```tiles
- [Load data from a URL](/docs/data/from-a-url) Loading and error messages in the browser.
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [JavaScript](/docs/frameworks/javascript) Update the chart, and react to clicks.
```
