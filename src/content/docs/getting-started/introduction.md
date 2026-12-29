---
title: Introduction
line: Welcome to FusionCharts, the complete charting toolkit for developers
search: What the chart library is and what it does
description: What FusionCharts is and how a chart works, and which page to open first for the thing you want to build.
---

FusionCharts is a JavaScript library that draws interactive charts in web pages and apps. You describe a chart with one object, which holds your numbers and a few settings. FusionCharts draws it in the reader's browser.

This page is for developers who are new to FusionCharts. It explains how a chart works and which products belong to the family. To put a chart on a page of your own first, go to the [quick start](/docs/getting-started/quick-start).

## When to use FusionCharts

Use FusionCharts when people have to read numbers in a web page or an app. Each of these has a page to start from:

| You are building | Start with |
| --- | --- |
| A dashboard where one chart filters the others | [Dashboards](/docs/dashboards/overview) |
| A screen with live values | [Real-time charts](/docs/charts/real-time) and [gauges](/docs/gauges) |
| A page with prices or readings over years | [FusionStock](/docs/fusionstock/overview) |
| Results by country or region | [FusionMaps](/docs/fusionmaps/overview) |
| A project plan | [Gantt charts](/docs/charts/gantt) |
| A planning tool where people drag the numbers | [Draggable charts](/docs/charts/draggable) |

A chart needs a browser to draw in. For these two tasks, start with another product of the family:

- **Images or PDF files made on a server**, such as a weekly report by email: [FusionExport](/docs/fusionexport/overview).
- **A table that people sort and filter**: [FusionGrid](/docs/fusiongrid/overview).

## See a chart and the object behind it

This chart shows how the crews of six Moon landings spent their hours on the surface. Point at a column to read its numbers, and click a name in the legend to hide that part. The buttons draw the same data as another chart.

```js example title="How long Apollo crews stayed on the Moon" height=420 try="Chart = type: stackedcolumn2d|mscolumn2d|stackedbar2d|stackedcolumn3d"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How long Apollo crews stayed on the Moon",
      numberSuffix: " h",
      drawCrossLine: 1,
    },
    categories: [
      { category: [{ label: "Apollo 11" }, { label: "Apollo 12" }, { label: "Apollo 14" }, { label: "Apollo 15" }, { label: "Apollo 16" }, { label: "Apollo 17" }] },
    ],
    dataset: [
      { seriesName: "Moonwalks", data: [{ value: 2.5 }, { value: 7.8 }, { value: 9.4 }, { value: 18.6 }, { value: 20.2 }, { value: 22.1 }] },
      { seriesName: "Inside the lander", data: [{ value: 19.1 }, { value: 23.7 }, { value: 24.1 }, { value: 48.3 }, { value: 50.8 }, { value: 52.9 }] },
    ],
  },
}
```

The object has three parts:

- `type` names the chart.
- `chart` holds the settings.
- `categories` and `dataset` hold the data.

The object doesn't describe the axis or the tooltips. FusionCharts works those out from the numbers.

You can edit the object on this page, and the chart changes as you type. The tabs above the code hold the same chart as a whole program for each framework.

## What a chart does by default

Every chart has these features without any code. You can change each one or turn it off.

| Feature | What it does |
| --- | --- |
| [Tooltip](/docs/customization/tooltips) | Shows the name and the value under the mouse |
| [Legend](/docs/customization/legend) | Hides a series when a reader clicks its name, and shows it again on the next click |
| [Axis](/docs/customization/axes) | Picks a range that fits your data, with round numbers beside the grid lines |
| [Short numbers](/docs/customization/numbers) | Writes 1,250,000 as 1.25M |
| [Size](/docs/customization/size) | Follows its container, if the width is a share such as `100%` |

These features need a setting or some code:

| You want readers to | Read |
| --- | --- |
| See all your charts in one look | [Themes](/docs/themes/overview) |
| Save a chart as a file | [Export](/docs/export/in-the-browser) |
| Click a column to see the details behind it | [Drill-down](/docs/interactivity/drill-down) |
| Watch new values arrive | [Live data](/docs/interactivity/live-data) |
| Zoom into years of history | [FusionStock](/docs/fusionstock/overview) |
| Use a chart with a keyboard or a screen reader | [Accessibility](/docs/accessibility/overview) |

## How FusionCharts works

- **One object describes a chart.** The object is the same in every framework. It can be plain JSON, so a server written in any language can produce it.
- **The browser draws the chart.** Nearly all charts are SVG, which stays sharp at any size. Your server sends numbers, not pictures.
- **Your data stays on the page.** Drawing a chart sends nothing to us or to anyone else. [Security](/docs/security/overview) lists the few features that do contact a server.
- **Your code can change a chart after it is drawn.** You can give a chart new data, or listen to a click. [Key concepts](/docs/getting-started/key-concepts) shows how.

## Every chart type uses the same object

A gauge looks different from a column chart, and its object has the same three parts. This gauge shows the speed of the Parker Solar Probe against the record it broke. The buttons change one setting, `gaugeInnerRadius`.

```js example title="The fastest object ever built" height=360 try="Hole in the middle = gaugeInnerRadius: 30%|62%|85%"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The fastest object ever built",
      subCaption: "Kilometers a second. Blue ends at the record of 1976",
      lowerLimit: 0,
      upperLimit: 200,
      showValue: 1,
      valueBelowPivot: 1,
      gaugeInnerRadius: "62%",
      majorTMNumber: 5,
      minorTMNumber: 0,
      pivotRadius: 8,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 68.6, code: "#3E92F0" },
        { minValue: 68.6, maxValue: 192.2, code: "#F0722A" },
        { minValue: 192.2, maxValue: 200, code: "#B9B4CC" },
      ],
    },
    dials: { dial: [{ value: 192.2 }] },
  },
}
```

The settings `caption` and `theme` work as they do in the first chart. Only the data has other names. `colorRange` holds the colored ranges of the gauge, and `dials` holds its needle.

## The products in the family

These docs cover every product. Each one has its own place in the docs menu.

| Product | What it is for | How you get it |
| --- | --- | --- |
| [FusionCharts](/docs/charts) | Over 100 chart types, and [gauges](/docs/gauges) | The npm package `fusioncharts` |
| [FusionStock](/docs/fusionstock) | Data over time, with zooming from years to seconds | Inside `fusioncharts` |
| [FusionMaps](/docs/fusionmaps) | Over 2,000 maps, from the world down to a county | The world and the USA are inside `fusioncharts`. The others are in `fusionmaps` |
| [FusionGrid](/docs/fusiongrid) | Tables that people sort and filter | A separate install |
| [FusionExport](/docs/fusionexport) | Images and PDF files of dashboards, made on your server | A separate install |
| [FusionCharts.NET](/docs/dotnet) | Charts written in C#, for ASP.NET | A separate install |

## Frameworks and servers

Each guide goes from an empty project to a working chart.

| Where | Guides |
| --- | --- |
| In the browser | [JavaScript](/docs/frameworks/javascript), [React](/docs/frameworks/react), [Angular](/docs/frameworks/angular), [Vue](/docs/frameworks/vue), [Svelte](/docs/frameworks/svelte), [jQuery](/docs/frameworks/jquery), [Ember](/docs/frameworks/ember) |
| With server rendering | [Next.js](/docs/frameworks/nextjs), [Nuxt](/docs/frameworks/nuxt) |
| In phone apps | [React Native](/docs/frameworks/react-native), [Flutter](/docs/frameworks/flutter), [Ionic](/docs/frameworks/ionic) |
| On a server | [PHP](/docs/frameworks/php), [Java](/docs/frameworks/java), [ASP.NET](/docs/frameworks/aspnet), [Blazor](/docs/frameworks/blazor), [Django](/docs/frameworks/django), [Ruby on Rails](/docs/frameworks/ruby-on-rails) |

If your stack isn't in the table, use the [JavaScript guide](/docs/frameworks/javascript). Any page that runs JavaScript can show a chart, and any language that writes JSON can send the data.

## The free trial

You don't need a license key to start. Without a key every chart and every feature works, and each chart carries a small trial mark. The trial lasts 14 days.

Before you use FusionCharts in your product, you need a license. [Pricing](/pricing) compares the plans. With a plan, [one call with your key](/docs/getting-started/license) removes the mark. The rest of your code stays the same.

## How to use these docs

- **Docs menu.** It has a part for each product, with the guides first.
- **Framework tabs.** They stand over code that differs from one framework to another. The site remembers your choice.
- **Live examples.** Open **Code** to edit the options or copy the whole program. **StackBlitz** opens the example as a project that runs.
- **Copy for LLM.** It gives you a page as plain text for an [AI assistant](/docs/ai/overview).
- **Glossary.** It [explains the words](/docs/help/glossary) that settings are made of.

## Where to go next

| You want to | Go to |
| --- | --- |
| See a chart in your project | [Quick start](/docs/getting-started/quick-start) |
| Use script tags in place of npm | [From the CDN](/docs/getting-started/quick-start#from-the-cdn) |
| Understand the parts of a chart | [Key concepts](/docs/getting-started/key-concepts) |
| Pick the right chart for your data | [Choose a chart](/docs/getting-started/choose-a-chart) |
| Let an AI assistant write the code | [Build with AI](/docs/ai/overview) |
| Copy a finished chart | [Chart demos](/demos/charts) |
| Look up a setting | [Every chart setting](/docs/api/settings) |
| Move an old project to the latest version | [Upgrade](/docs/changelog/upgrade) |
