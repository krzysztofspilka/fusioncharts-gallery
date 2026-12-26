---
title: Write a prompt
description: Write prompts that give you the chart you need. Copy a prompt for five common tasks, and learn how to correct a wrong answer.
---

This page shows how to ask an AI assistant for a FusionCharts chart. It has prompts to copy for five common tasks. Use it with any assistant, in a chat or in your code editor.

A short prompt such as "make me a sales chart" makes the assistant guess your column names and your framework. A good prompt contains four things that only you know. The assistant can look up everything else in these docs.

Prompts can contain your data. Send only data that may leave your company. If your rows are private, change the values and keep the column names.

## What a prompt must contain

| Part of the prompt | What happens without it |
| --- | --- |
| **The question** that the chart answers | The chart shows all the data and no clear answer |
| **Two or three real rows** | The code uses column names that your data doesn't have |
| **Where the code goes**, such as a React component | You get a whole HTML page, or code for another framework |
| **The docs pages to read** | The code contains outdated or invented settings |

Two rules help with the first two parts:

- **Write a question, not a chart type.** "Which country has the most sites, and of what kind?" also tells the assistant how to sort the bars. "A stacked chart of sites" doesn't.
- **Copy the rows exactly as your code gets them.** Use the same names and the same types of values. Add one line about special cases in the other rows, such as empty months.

## Example of a complete prompt

This prompt contains all four parts. The data is the number of World Heritage sites, by kind. Replace `<this site>` with the address of this site.

```text title="Prompt"
Read these two pages first:
<this site>/docs/charts/stacked.md
<this site>/docs/data/from-rows.md

Then draw a FusionCharts chart that answers this question:
which country has the most World Heritage sites, and of what kind?

The rows come from our server and look like this:
[
  { "country": "Germany", "cultural": 52, "natural": 3, "mixed": 0 },
  { "country": "Italy", "cultural": 56, "natural": 6, "mixed": 0 }
]

Use one bar for each country, with the kinds stacked in it.
Put the country with the most sites at the top.
Write it as a React component, HeritageSites, that takes "rows" as a prop.
Use react-fusioncharts and the nova-light theme.
```

This is the chart that the prompt describes:

```js example title="World Heritage sites, by kind" height=380 try="Values = showValues: 0|1" try="Shares of 100% = stack100Percent: 0|1"
{
  type: "stackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites, by kind",
      showValues: 0,
      showSum: 1,
      stack100Percent: 0,
    },
    categories: [
      { category: [{ label: "Italy" }, { label: "China" }, { label: "France" }, { label: "Germany" }] },
    ],
    dataset: [
      { seriesName: "Cultural", data: [{ value: 56 }, { value: 42 }, { value: 47 }, { value: 52 }] },
      { seriesName: "Natural", data: [{ value: 6 }, { value: 15 }, { value: 7 }, { value: 3 }] },
      { seriesName: "Mixed", data: [{ value: 0 }, { value: 4 }, { value: 2 }, { value: 0 }] },
    ],
  },
}
```

"Put the country with the most sites at the top" decided the order of the bars. Without this line, the bars keep the order of the rows.

## Choose the docs pages for the prompt

Add `.md` to the address of a page. The assistant then gets plain text without menus. Give it two or three pages.

| Task | Pages to give |
| --- | --- |
| Any chart | [Data format](/docs/data/format), and the page of the chart from [choose a chart](/docs/getting-started/choose-a-chart) |
| Rows from a database or an API | [Turn rows into series](/docs/data/from-rows) |
| A framework | The guide for your framework, such as [React](/docs/frameworks/react). |
| The name of a setting | The settings of that chart type, from [all settings](/docs/api/settings) |
| Clicks and other events | [Events](/docs/interactivity/events) |
| Several charts on a page | [Build a dashboard](/docs/dashboards/overview) and [Connect the charts](/docs/dashboards/connect-charts) |

## Prompts to copy

Copy a prompt, and replace the words in `<angle brackets>`.

### Prompt for a new chart

```text title="Prompt"
Read <this site>/docs/charts/<chart>.md and <this site>/docs/data/format.md.

Draw a FusionCharts chart that answers this question: <question>

My data looks like this. The names are exact:
<two or three rows>

Write it for <framework>, with the latest FusionCharts and the nova-light theme.
Format the values as <unit, such as dollars without cents>.
Use only settings that are listed on
<this site>/docs/api/settings/<type>.md
List the settings you used, so I can check them.
```

Keep the last line. It gives you a list to compare with the [settings of the chart type](/docs/api/settings).

### Prompt for a chart from a spreadsheet

Use this prompt when your data is in a spreadsheet. Copy the cells with their headings, and paste them below the text.

```text title="Prompt"
Turn the table below into one FusionCharts chart in one HTML file that I can
open in a browser. Load the scripts from the FusionCharts CDN, at
https://cdn.fusioncharts.com/fusioncharts/latest/

Before you write code, tell me in one line each:
- what one row of the table stands for
- which chart you chose, and why
- which rows you will leave out, such as totals

Keep every number as it is in the table. Don't round and don't fill gaps.

<your table>
```

The assistant answers with its plan first. Check there that it leaves out the row of totals. A total drawn as a column makes all other columns very small.

You can also paste the table into the [AI Builder](/ai/builder), which draws the chart without a prompt.

### Prompt to change an existing chart

```text title="Prompt"
Here is a FusionCharts chart that works:

<your code>

Change one thing: <what should be different>
Leave everything else as it is, and show me only the lines that change.
Look the setting up on <this site>/docs/api/settings/<type>.md first.
If no setting does this, say so.
```

Keep the last line. It lets the assistant say that no such setting exists. Otherwise it may invent one.

### Prompt for a dashboard

Say who uses the page, and what a click changes.

```text title="Prompt"
Read <this site>/docs/dashboards/overview.md
and <this site>/docs/dashboards/connect-charts.md

Build a dashboard for <who>, who opens it to find out <question>.

From top to bottom:
1. Key numbers: <two or three numbers>
2. The main chart: <what it shows>
3. A detail chart: <what it shows>

A click on <part of the main chart> changes the detail chart and the numbers.
Show what is chosen in the title of the detail chart.
Give each <product, country or team> the same color in every chart.
On a phone, put everything in one column.

The data comes from <address or variable>, and looks like this:
<two or three rows>

Start with the main chart alone. Add the rest when I say it works.
```

The last line splits the work into steps. You can check the main chart before the assistant builds the rest on it.

### Prompt for a theme

```text title="Prompt"
Read <this site>/docs/themes/create-your-own.md

Write a FusionCharts theme named "<name>" that goes on top of nova-light,
so that a chart sets theme: "nova-light,<name>"

Colors for the series, in this order: <your colors>
Font: <your font>
Titles: <left or center>

Put it in one file that registers the theme once.
Then show me one column chart and one line chart that use it.
```

Write your colors as hex codes, such as `#0E9594`. To create a theme without a prompt, use the [Theme Editor](/tools/theme-editor).

## Correct a wrong answer

Describe what you see on the screen. Don't guess the cause, because the assistant then looks in the wrong place.

| What you see | What to write |
| --- | --- |
| An error in the browser's console | The whole message, and when it appears |
| "No data to display." | "The chart says No data to display. Compare my data with the page about the data format" |
| "Chart type not supported." | "The chart says Chart type not supported. Here is how I load FusionCharts:" and your imports |
| A setting has no effect | "This setting changes nothing. Find it on the settings page of this chart type, or tell me it doesn't exist" |
| Wrong numbers | "Italy shows 6 and should show 62. Here is its row:" and the row |
| The wrong type of chart | The question again, and what you can't read from this chart |

If the answer is still wrong:

1. Ask for one change at a time, and draw the chart after each change.
2. After three failed attempts, start a new chat. Paste the last code that worked, and ask again.
3. If you correct the same mistake often, add a rule to your [project instructions](/docs/ai/overview#add-the-docs-to-your-project-instructions).

A chart can draw without an error and still be wrong. Before you use the code, follow [Check the code an assistant wrote](/docs/ai/check-the-code).

## Related

```tiles
- [Check the code](/docs/ai/check-the-code) Typical mistakes, and how to find them.
- [MCP server](/docs/ai/mcp-server) Let your assistant search the docs by itself.
- [Choose a chart](/docs/getting-started/choose-a-chart) Start from the question of your readers.
- [Data format](/docs/data/format) The page assistants need most.
```
