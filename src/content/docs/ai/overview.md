---
title: Ways to work with an assistant
description: Create FusionCharts charts with an AI assistant. Give it the right docs page and your data, and choose a setup for your project.
---

This page shows how to create FusionCharts charts with an AI assistant, such as Claude or ChatGPT. The assistant writes the code for the framework you use. You need an assistant and a few rows of your data.

An assistant that writes from memory often uses outdated or invented settings. It writes better code when it reads two things first: the docs page of the chart, and a few rows of your real data.

Start with a single chart in the next section. If you create charts often, [choose a setup](#choose-a-setup) that gives your assistant the docs every time.

## Create your first chart with an assistant

1. Open the docs page of the chart you want, such as [column and bar](/docs/charts/column-and-bar). If you don't know which chart to use, start with [choose a chart](/docs/getting-started/choose-a-chart).
2. Under **On this page**, click the name of your assistant. The assistant opens with a message that tells it to read the page.
3. Paste two or three rows of your data. Say what the chart must show, and where the code goes.
4. Run the code. If something is wrong, tell the assistant what you see.

This request follows these steps. The rows are the number of wild Iberian lynx in Spain and Portugal.

```text
Draw these rows as columns, one for each year:

[{ "year": 2020, "lynx": 1111 }, { "year": 2021, "lynx": 1365 }, …]

The reader should see that the number grows every year.
Write the whole number above each column. Give me one HTML file,
with the scripts from the FusionCharts CDN and the nova-light theme.
```

This is the chart that the request describes:

```js example title="The return of the Iberian lynx" height=380 try="Chart = type: column2d|line|area2d" try="Values = showValues: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Iberian lynx living in the wild",
      subCaption: "Spain and Portugal",
      showValues: 1,
      formatNumberScale: 0,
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

The request names no settings, because the assistant finds them on the docs page. It says what the reader must see. Only you know that. For more requests to copy, see [Write a prompt](/docs/ai/prompts).

## Choose a setup

| Goal | Use |
| --- | --- |
| Create one chart from a docs page | [The list under "On this page"](#give-a-docs-page-to-your-assistant) |
| Create a chart that looks like a demo | [Build with AI](#start-from-a-chart-demo) |
| See the chart before you see code | The [AI Builder](#use-the-ai-builder) |
| Give the docs to your assistant in every task of a project | [Project instructions](#add-the-docs-to-your-project-instructions) |
| Let the assistant search the docs and check its charts | The [MCP server](/docs/ai/mcp-server) |
| Teach the assistant a whole task, such as a dashboard | The [agent skills](/docs/ai/agent-skills) |
| Show charts in the answers of your own AI product | [Charts in your AI product](/docs/ai/in-your-product) |

You can combine these options. For example, the MCP server and the agent skills work well together.

## Give a docs page to your assistant

Every docs page has a **Copy page** button above its title. The arrow beside it opens a menu with the other ways.

| Choice | What it does |
| --- | --- |
| **Copy page** | Copies the page as plain text. Paste it into any assistant |
| **Open as Markdown** | Opens the same text in a new tab, at an address you can share |
| **Ask Claude**, and the other assistants | Opens the assistant with a message that tells it to read the page |

If your assistant can't open web pages, use **Copy page**.

## Start from a chart demo

1. Open a [chart demo](/demos/charts) that looks like the chart you want.
2. Click **Build with AI**. You see a prompt with the scripts to load and the complete data of the demo.
3. Choose your assistant. It opens with the prompt filled in. If the prompt is too long for this, the page copies it, and you paste it into the assistant.
4. Let the assistant build the demo with its original data first.
5. When the demo draws, ask the assistant to use your data.

If the chart breaks in step 5, check your data first, because the code worked with the data of the demo.

## Use the AI Builder

In the [AI Builder](/ai/builder) you describe a chart or paste your rows, and the page draws the chart. Then you copy the code for your framework.

The AI Builder runs in your browser. What you type and paste stays there.

## Add the docs to your project instructions

Coding assistants read a file with instructions before they start a task, such as `AGENTS.md` or `CLAUDE.md` in the top folder of your project. Add the addresses of the FusionCharts docs to this file, so that you don't have to paste them each time.

The docs have two formats for assistants:

- **Every page as Markdown.** Add `.md` to its address, for example `/docs/charts/sankey.md`.
- **A list of all pages.** The file `/llms.txt` has each page with a one-line description.

Copy these lines into your file, and replace `<this site>` with the address of this site:

```md title="AGENTS.md"
## Charts

We draw charts with FusionCharts, the latest version.
Before you write or change a chart, read the docs:

- The list of all pages: <this site>/llms.txt
- The settings of one chart type: <this site>/docs/api/settings/<type>.md
- The shape of the data: <this site>/docs/data/format.md

Use the theme "nova-light". Don't guess the name of a setting. Look it up.
```

The last line is important. FusionCharts ignores a setting it doesn't know and shows no error, so you don't notice a wrong name.

To test the file, ask your assistant which pages it reads before it writes a chart. It names the pages from the list.

## Check the result

Draw every chart before you use its code, and compare two or three values with your data. [Check the code an assistant wrote](/docs/ai/check-the-code) lists the typical mistakes and how each one looks on the screen.

## Related

```tiles
- [Write a prompt](/docs/ai/prompts) Prompts to copy for common tasks.
- [Check the code](/docs/ai/check-the-code) Typical mistakes, and how to find them.
- [AI Builder](/ai/builder) Describe a chart and copy its code.
- [Data format](/docs/data/format) The page assistants need most.
```
