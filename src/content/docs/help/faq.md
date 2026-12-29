---
title: Questions and answers
line: Short answers to common questions
search: Common questions about the chart library
description: Short answers to common questions about FusionCharts, from the free trial to going live, each with a link to the details.
---

This page answers the questions developers ask most about FusionCharts. Each answer is short and links to the page with the details. If a chart doesn't work, start with [troubleshooting](/docs/help/troubleshooting) instead, which goes by what you see on the screen.

| You are | Read |
| --- | --- |
| Deciding if FusionCharts is right for you | [Trial and license](#trial-and-license) |
| Adding FusionCharts to your project | [Setup](#setup) |
| Building a chart | [Charts](#charts) and [data](#data) |
| Getting ready to go live | [Export and print](#export-and-print) and [going live](#going-live) |
| Working with an AI assistant | [AI assistants](#ai-assistants) |

## Trial and license

### Why is there a trial mark on my charts?

No license key is set. Every chart and feature works without a key, and the mark goes away when you [add your key](/docs/getting-started/license).

### I set the license key, and the trial mark is still there. Why?

The usual cause is a key that is set after the first chart is drawn, or a key with a typing error. The [license page](/docs/getting-started/license#when-the-mark-is-still-there) lists the other causes.

### How long is the free trial, and what is in it?

The trial lasts 14 days and covers one application. It has every chart and every map. Each chart carries a small trial mark, and our team helps you set up.

Use the trial to build and test. Before you use FusionCharts in your product, you need a license. [Start your trial](/free-trial) or [compare the plans](/pricing).

### Do I have to change my code when I buy a plan?

No. You add one call with your license key and keep everything else, the packages too. See [license key](/docs/getting-started/license).

### How much does FusionCharts cost?

The price depends on how many developers use FusionCharts and on the kind of app. You can pay each year or once. [Pricing](/pricing) compares the plans.

### Do I pay for each person who sees a chart?

No. Any number of people can look at your charts.

### Which plan covers a product I sell?

Enterprise and Enterprise+ cover SaaS apps and apps you resell (OEM). Pro covers neither. It is for internal apps and on-premises apps. See [pricing](/pricing).

If your customers install your product on their own servers, [ask our sales team](/contact) which plan you need.

### Can I stay on one version of FusionCharts?

Yes, while your license lasts. How long that is depends on how you pay:

- **Perpetual license:** you can use your version for good. Updates are included for 12 months.
- **Annual plan:** you can use FusionCharts while you subscribe, and the latest version is included. When the subscription ends, you can't use any version in your product.

[Licensing](/enterprise/licensing) explains both in plain words.

### Does the license include FusionGrid?

No. Every plan has all the charts and maps, and FusionExport too. FusionGrid has a license of its own, for each developer. See [the FusionGrid license page](/docs/fusiongrid/license).

## Setup

### Can I use FusionCharts without a framework?

Yes. FusionCharts is a JavaScript library, and two script tags are enough. See [quick start](/docs/getting-started/quick-start#from-the-cdn).

### Which frameworks have a FusionCharts component?

There is a component for each common framework, such as [React](/docs/frameworks/react) and [Angular](/docs/frameworks/angular). [Browser support](/docs/getting-started/browser-support#frameworks) lists them all with their versions. In any other framework you call the JavaScript library directly.

### Which FusionCharts files do I need?

You need three:

- The core, which every chart uses
- The part with your chart. The common charts, such as columns and lines, are all in one part
- A theme

[Which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) lists the others.

### How much does FusionCharts add to my page?

That depends on what you import. You can load only the chart types you draw, and only when someone opens the page with charts. [Bundle size](/docs/advanced/bundle-size) has the numbers.

### Does FusionCharts work offline?

Yes. Put the files on [your own server](/docs/getting-started/quick-start#from-your-own-server), or install FusionCharts from npm. A chart needs no internet connection to draw, and the license key is checked without one.

### Does my data leave the browser?

Not when a chart draws. To keep every export in the browser too:

- Set `exportMode: "client"`. By default, a chart with a picture that the browser can't read goes to FusionCharts' export server.
- Leave `exportAction` out. With `exportAction: "save"`, each export goes to a server in every mode.

See [every request a chart can make](/docs/security/requests-and-data).

### Which languages can my server use?

Any language that can write JSON. There are guides for the common ones, such as [PHP](/docs/frameworks/php) and [Java](/docs/frameworks/java).

### Does FusionCharts work with TypeScript?

Yes. The package has types for the chart and its options, and a short file adds the rest. See [TypeScript](/docs/advanced/typescript).

### Which browsers does FusionCharts support?

The current version of every common browser, on computers and phones. Internet Explorer isn't supported. See [browser support](/docs/getting-started/browser-support).

### Why do I get "window is not defined" or "document is not defined"?

Your framework runs the code on a server first, and a server has no page to draw on. Load the chart only in the browser. See [server rendering](/docs/advanced/server-rendering), or the guides for [Next.js](/docs/frameworks/nextjs) and [Nuxt](/docs/frameworks/nuxt).

## Charts

### Which chart should I use?

Start from the question your readers have. "Which one is bigger?" calls for columns, and "how did it change?" for a line. [Choose a chart](/docs/getting-started/choose-a-chart) goes through nine such questions.

### How do I switch a chart to dark mode?

Give the chart a dark theme, such as `nova-dark`, when your page turns dark. [Themes](/docs/themes/overview#switch-between-light-and-dark) shows how to follow the reader's choice.

### Can charts match my brand?

Yes. Set the colors and fonts once, in [a theme of your own](/docs/themes/create-your-own). The [Theme Editor](/tools/theme-editor) lets you try them out first.

### How do I make a chart fit a phone?

Set `width: "100%"`, and the chart follows its container. Give the height in pixels. See [size and responsive charts](/docs/customization/size).

### Can I mix columns and lines in one chart?

Yes, with a second y-axis if the units differ. See [combination charts](/docs/charts/combination).

### How much data can a chart take?

Up to about 5,000 points, any chart type works well. For more, use [FusionStock](/docs/fusionstock/overview) or a [zoom line](/docs/charts/zoom-line). [Performance](/docs/advanced/performance) has the measurements.

### Why does my chart say 1.2K and not 1,200?

Charts shorten large numbers. Set `formatNumberScale: 0` to see them in full. See [number formats](/docs/customization/numbers).

### Why does my setting do nothing?

The name may be misspelled, or this chart type doesn't have the setting. FusionCharts ignores such a setting without a message. Look it up in [the settings of your chart](/docs/api/settings).

### Can charts change while people watch?

Yes. Real-time charts and gauges take new values as they arrive. See [live data](/docs/interactivity/live-data).

### Can people who use a screen reader read a chart?

Yes, with the accessibility extension. It also lets people move through a chart with the keyboard. See [accessibility](/docs/accessibility/overview).

### Can charts use other languages?

Yes, including Arabic and Hebrew. See [charts in other languages](/docs/customization/localization).

## Data

### Can FusionCharts read from my database?

Not directly. Your server reads the database and sends JSON, and the page gives the JSON to the chart. See [load from a database](/docs/data/from-a-database).

### My data is a list of rows. Can I use it as it is?

A chart reads `label` and `value`, so give your columns those names first. [From rows](/docs/data/from-rows) has the few lines that do it.

### Can I use a CSV file?

Yes. Turn the file into rows first, and draw those. See [CSV files](/docs/data/csv).

### What happens when a value is missing?

The chart leaves a gap, and you can choose to join the line across it. See [missing values](/docs/data/missing-values).

### Do my old XML files still work?

Yes. Set `dataFormat: "xml"`. Use JSON for anything new, as the examples in these docs do. See [data format](/docs/data/format#json-xml-or-an-address).

## Export and print

### How do people save a chart?

Set `exportEnabled: 1`, and the chart gets a menu with the file formats. See [export in the browser](/docs/export/in-the-browser).

### How do I print a chart?

The browser prints the chart with the rest of the page. To print one chart alone, add a Print entry to [its toolbar](/docs/customization/toolbar#add-print-to-the-menu).

### Can I make chart images on a server?

Yes, with [FusionExport](/docs/fusionexport/overview). It turns charts and whole dashboards into images and PDF files, for example for emails and reports.

## Going live

### What should I check before I ship?

1. Your [license key](/docs/getting-started/license) is set in the live build, and no chart has the trial mark.
2. The charts draw under your site's [content security policy](/docs/security/content-security-policy), if it has one.
3. The page works with a keyboard and on a phone.
4. Text that your users wrote is [safe to show](/docs/security/text-from-users).

### How do I move to a newer version?

1. Install the latest version.
2. Look through the [changelog](/docs/changelog/version-4).
3. Compare your pages before and after.

If you come from version 3, [Upgrade](/docs/changelog/upgrade) lists what looks different.

## AI assistants

### Does my AI assistant know FusionCharts?

It may know an older version, so give it a page from these docs first. Add `.md` to the page's address, or press **Copy for LLM** above the title. [Build with AI](/docs/ai/overview) has a prompt to start from.

### Can AI make the whole chart for me?

Yes. Open a [demo](/demos/charts) that looks like your chart and click **Build with AI**. Your assistant gets a prompt with the complete code and data of the demo. Then ask it to use your data.

## Related

```tiles
- [Get help](/docs/help/support) Who to ask, and what to send.
- [Troubleshooting](/docs/help/troubleshooting) Look up what you see on the page.
- [Glossary](/docs/help/glossary) The words the settings use.
```
