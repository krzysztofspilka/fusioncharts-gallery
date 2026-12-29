---
title: Text and tables
line: A sentence and a table for every chart
search: Text and data tables next to your charts
description: Give every chart a sentence that says what it shows and a table with its numbers, both built from the same data.
---

A sentence and a table give readers the facts of a chart without the chart. The sentence says what the chart shows, and the table has the numbers. They work for every chart type and with every screen reader. They also help readers who can see the chart and want one exact value.

Add both to every chart on a public page. W3C asks for the same two parts in its guide to [complex images](https://www.w3.org/WAI/tutorials/images/complex/): a short text that identifies the picture, and a long one with what it shows.

This page builds the sentence and the table from the data of the chart, so that they stay true when the data changes. Press "Say it in words" to get a sentence for each series:

```js example title="Electricity from wind and sun" height=400
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electricity from wind and sun in the UK",
      subcaption: "Terawatt-hours a year",
      showValues: 1,
    },
    categories: [
      { category: [{ label: "2016" }, { label: "2019" }, { label: "2022" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Wind", data: [{ value: 37.2 }, { value: 63.8 }, { value: 80.2 }, { value: 86.5 }] },
      { seriesName: "Solar", data: [{ value: 10.4 }, { value: 12.4 }, { value: 14 }, { value: 20.1 }] },
    ],
  },
  actions: {
    "Say it in words": (chart) => {
      const { categories, dataset } = chart.getJSONData();
      const years = categories[0].category.map(({ label }) => label);
      for (const { seriesname, data } of dataset) {
        const first = data[0].value;
        const last = data.at(-1).value;
        console.log(`${seriesname} went from ${first} to ${last} TWh between ${years[0]} and ${years.at(-1)}, ${(last / first).toFixed(1)} times as much.`);
      }
    },
  },
}
```

The code reads the first and the last value of each series. `getJSONData` writes the names of settings in small letters, so `seriesName` comes back as `seriesname`.

## Build the text and the table

You need the data of your chart as a list of rows, and a page that loads FusionCharts.

1. **Keep the data in one place,** as a list of rows.
2. **Make a sentence** from the largest and the smallest value, or from the first and the last.
3. **Fill a table** from the same rows, with a header for each column and each row.
4. **Put all three in a `figure`,** with the sentence as its `figcaption`.
5. **Put the table in `details`** if the page is short of room.

This is the whole page:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <title>The highest mountain of each continent</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.accessibility.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <main>
      <h1>The highest mountain of each continent</h1>
      <figure>
        <figcaption id="summary"></figcaption>
        <div id="chart" style="height: 420px"></div>
        <details>
          <summary>Show the numbers as a table</summary>
          <table id="numbers"></table>
        </details>
      </figure>
    </main>

    <script>
      const mountains = [
        { label: "Asia", value: 8849 },
        { label: "South America", value: 6961 },
        { label: "North America", value: 6190 },
        { label: "Africa", value: 5895 },
        { label: "Europe", value: 5642 },
        { label: "Antarctica", value: 4892 },
        { label: "Oceania", value: 4884 },
      ];
      const meters = (value) => `${value.toLocaleString("en-US")} m`;

      // The sentence
      const [first, second] = [...mountains].sort((a, b) => b.value - a.value);
      document.getElementById("summary").textContent =
        `${first.label} has the highest mountain, with ${meters(first.value)}. ` +
        `That is ${meters(first.value - second.value)} more than the next one, in ${second.label}.`;

      // The table
      const table = document.getElementById("numbers");
      const heading = (text, scope) => Object.assign(document.createElement("th"), { textContent: text, scope });

      table.createCaption().textContent = "The highest mountain of each continent";
      table.createTHead().insertRow().append(heading("Continent", "col"), heading("Height", "col"));
      const body = table.createTBody();
      for (const { label, value } of mountains) {
        const row = body.insertRow();
        row.append(heading(label, "row"));
        row.insertCell().textContent = meters(value);
      }

      // The chart
      new FusionCharts({
        type: "bar2d",
        renderAt: "chart",
        width: "100%",
        height: "100%",
        dataFormat: "json",
        dataSource: {
          chart: {
            theme: "nova-light",
            caption: "The highest mountain of each continent",
            xAxisName: "Continent",
            yAxisName: "Height in meters",
            formatNumberScale: 0,
            accessibility: 1,
          },
          data: mountains,
        },
      }).render();
    </script>
  </body>
</html>
```

Open the page. The sentence above the chart says that Asia has the highest mountain, with 8,849 m. "Show the numbers as a table" opens a table with seven rows.

| Part of the page | What it does |
| --- | --- |
| `scope` on a header | Says whether the header belongs to a column or to a row. A screen reader can then read the headers along with a cell |
| `caption` in the table | Names the table when a screen reader lists all tables |
| `details` | Hides the table until a reader opens it, and tells screen readers that there is something to open |

Don't hide the table with CSS for screen readers only. Many readers who want the numbers can see.

### With several series

Give each series a column of its own. This function takes the `dataSource` you wrote, for any chart with `categories` and `dataset`:

```js title="table-of-series.js"
const heading = (text, scope) => Object.assign(document.createElement("th"), { textContent: text, scope });

export function fillTable(table, { chart, categories, dataset }) {
  table.replaceChildren();
  table.createCaption().textContent = chart.caption;
  table.createTHead().insertRow().append(heading(chart.xAxisName ?? "", "col"), ...dataset.map(({ seriesName }) => heading(seriesName, "col")));

  const body = table.createTBody();
  categories[0].category.forEach(({ label }, i) => {
    const row = body.insertRow();
    row.append(heading(label, "row"));
    for (const { data } of dataset) row.insertCell().textContent = data[i]?.value ?? "No data";
  });
}
```

Call the function again whenever you give the chart new data. It writes "No data" into a cell without a value, because an empty cell can look like a mistake.

Other ways to get a table:

- **In a framework,** write the table in your template and loop over the same rows.
- **If the numbers are in a table already,** [draw the chart from that table](/docs/data/html-tables).
- **For hundreds of rows,** use a [FusionGrid](/docs/fusiongrid/overview), which readers can sort and filter.

## Write a good sentence

Write the main fact of the chart. The title already names the subject.

| Instead of | Write |
| --- | --- |
| "Bar chart of mountain heights" | "Asia has the highest mountain. It stands almost 1,900 meters above the next one" |
| "The chart shows wind and solar power" | "Wind gives the UK four times as much electricity as the sun" |
| "See the chart for details" | The one detail that matters |
| "The green line is higher" | The name of the line, because not everyone sees green |

- Put the sentence above the chart as normal text, where all readers and search engines find it.
- Repeat it in the caption or the subcaption if people export the chart. It then stays with the picture.
- Use one or two sentences. If a chart needs five, split it into two charts.

## Keep facts out of tooltips

A tooltip opens for a mouse and closes again. These readers may never see it:

- people who use a keyboard, unless you [open the tooltip for them](/docs/accessibility/keyboard#open-the-tooltip-with-the-keyboard)
- people who enlarge the page, because the tooltip can cover the point it explains
- people who print the page or get it as a PDF

Use a tooltip to repeat a fact, and put each fact in one of these places as well:

| The fact | A better place |
| --- | --- |
| The exact value | [On the chart](/docs/customization/values), or in the table |
| Why a value stands out | An [annotation](/docs/customization/annotations), or the sentence |
| The unit | The name of the axis, or a `numberSuffix` |
| The source | The `subcaption`, or a line below the chart |

The same applies to an "i" icon that hides an explanation. Write the explanation on the page.

## Charts that change

When new data arrives, update the sentence and the table with the chart. To tell people who use a screen reader, give the sentence `role="status"`:

```html
<p id="summary" role="status"></p>
```

A screen reader then speaks the new text at the next pause. Use `role="status"` for changes that readers asked for, such as a filter. Leave it out for a [live chart](/docs/accessibility/motion-and-zoom#give-live-charts-a-pause-button) that gets a point every second, because the screen reader would speak without a break.

## Common problems

| What you see | What to do |
| --- | --- |
| The table and the chart disagree | They come from two sources. Build both from the same rows |
| The numbers have too many decimals | Format them for the table. `chart.formatNumber(value)` writes them like the chart |
| The table is far too long | Show the totals, and link to the whole list or a [CSV file](/docs/export/chart-data) |
| A wide table breaks the page on phones | Put it in an element with `overflow-x: auto` and `tabindex="0"`, so that keys can scroll it |

## Related

```tiles
- [Screen readers](/docs/accessibility/screen-readers) The sentences inside the chart.
- [Export the data](/docs/export/chart-data) Offer the numbers as a file.
- [HTML tables](/docs/data/html-tables) Start from the table instead.
- [Values](/docs/customization/values) Write the numbers on the chart.
```
