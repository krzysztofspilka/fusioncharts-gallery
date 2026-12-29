---
title: Upgrade
line: Move from version 3 to version 4
search: Upgrade from version 3 to version 4
description: Upgrade FusionCharts from version 3 to version 4, check that your charts still look right, and go back if you need to.
---

Upgrade FusionCharts from version 3 to version 4. You replace the files of the library, and your chart code stays as it is. Your settings and themes still work, and so do the methods and events, apart from [a few old calls](#replace-old-calls).

Use this page also for an update from an earlier version 4. If your charts come from before version 3.4, they need Flash and are blank today. Start with [those charts](#upgrade-from-before-version-3-4).

## What you need to do

The steps depend on the version you have. To see it, run `npm ls fusioncharts`, or look at the address in your script tag.

| Your version | Steps |
| --- | --- |
| An earlier version 4 | [Install](#install-the-new-version), then [check the changed settings](#check-the-settings-that-changed) |
| Version 3.15.3 or later | The same, and [update your framework's package](#update-the-package-for-your-framework) |
| Version 3.4 to 3.15.2 | The same, and [set your license key](#set-your-license-key) |
| Before version 3.4 | [Change how the page loads its charts](#upgrade-from-before-version-3-4), then all the steps |

In a comparison of 16 chart types, the last version 3 and version 4 drew the same charts. The one difference was in very thin bars, which now show their values.

## Before you start

1. **Write down your version number.** You need it if you want to go back.
2. **Save a screenshot of every page with charts.** You compare them with the new charts at the end.
3. **Use a branch for the upgrade alone.** If a chart then looks different, you know that the upgrade is the reason.

## Install the new version

```bash tab="npm"
npm install fusioncharts@latest
```

```bash tab="pnpm"
pnpm add fusioncharts@latest
```

```bash tab="yarn"
yarn add fusioncharts@latest
```

If you draw maps from npm, update `fusionmaps` in the same way.

With script tags, replace every FusionCharts file at once, and don't mix files from two versions. Look for these files:

- The library, `fusioncharts.js`
- The parts with your chart types, such as `fusioncharts.charts.js`
- The maps
- The themes

From the CDN, change the version in each address. On your own server, copy the new files over the old ones. Then clear the browser cache, because the file names stay the same.

To check the version, open a page with a chart and run this in the browser's console:

```js
FusionCharts.getVersion("fcs");
```

The number starts with 4. If it starts with 3, the page still loads an old file. FusionStock has version numbers of its own, so `getVersion("all")` shows a different number after `ft`.

## Set your license key

You need this step if your version is older than 3.15.3. Without a key, each chart shows a trial mark. Everything else works, so you can add the key at the end.

```js
FusionCharts.options.license({ key: "YOUR_LICENSE_KEY", creditLabel: false });
```

Run this line before the first chart. The trial mark then disappears. The older `FusionCharts.options.creditLabel = false` has no effect any more. See [License key](/docs/getting-started/license).

## Replace old calls

Search your code for these names. Replace the ones that still work as well, because they are out of date.

| Old name | In version 4 | Use instead |
| --- | --- | --- |
| `setDataXML()` | Removed | `setXMLData()` |
| `setDataURL()` | Still there | `setXMLUrl()` |
| `FusionCharts.version` | Still works | `FusionCharts.getVersion("fcs")` |
| The `dataXMLInvalid` event | Still fires | `dataInvalid` |
| `asyncRender` | No effect | Nothing. Remove it |
| `placeXAxisLabelsOnTop` | Works only on heat maps | `xAxisPosition: "top"` on other charts |

## Check the settings that changed

These settings do something different in version 4. Search your code for them.

| If you use | What changed | To keep the old look |
| --- | --- | --- |
| `borderRadius` with a thick border | The radius is measured at the outer edge, so the curve is tighter | Raise the radius by half the border |
| `valuePadding` on a Marimekko chart | It also lifts the percentages on the x-axis | Set it to `0` |
| `dataEmptyMessageColor` and its font settings | They were ignored, and now they work | Remove them |
| Bars that are very thin | Values that were hidden now show | Set `showValues` to `0` |
| Gantt charts with `allowDrag` | People can also drag the ends of a task, and its connectors follow | |

FusionStock also applies styles that it ignored before:

| If you use | What changed |
| --- | --- |
| `tooltip.style.header`, or a theme that sets it, such as `fusion` | The title of the tooltip is bolder |
| `xAxis.style.line` | The line of the x-axis shows |
| A border in `chart.style.background` | The whole border shows. Before, half of it was cut off |

### If you wrote your own theme

Look at the charts that use your own theme. Two parts of a theme work differently:

- A value that ends in `!important` now reaches the chart's styles.
- With several themes on one chart, functions now follow the order of the themes, as all other values do.

## Update the package for your framework

You can do this step later. FusionCharts doesn't depend on these packages, so first check your charts with the new library.

| Package | What to know |
| --- | --- |
| `react-fusioncharts` | Version 4.2 is the first that accepts React 19. It accepts older versions of React too |
| `angular-fusioncharts` 5 | Needs Angular 20 or newer. On an older Angular, stay on 4.2.0. Remove `@types/fusioncharts`, because the types now come with the package |
| `svelte-fusioncharts` 2 | One package for Svelte 4 and 5. Import it by its name, because `require` and paths into the package no longer work. In SvelteKit, set `export const ssr = false` on pages with charts |
| `react-native-fusioncharts` 7 | Needs React Native 0.75 or newer. You install its native modules yourself |
| `flutter_fusioncharts` 2 | `setWebViewController` is gone. Use `source` |

The [guide for your framework](/docs/frameworks) shows the package in use.

## Check that the upgrade worked

1. Take the screenshots again, and compare them with the first ones. [Testing](/docs/advanced/testing#take-screenshots) shows how to do this in a script.
2. Move the mouse over a chart, and read the tooltip.
3. Click what opens something, such as a drill-down.
4. Export one chart, if your readers can.
5. Look for errors in the browser's console.

The upgrade worked if each chart looks as before, apart from [the settings that changed](#check-the-settings-that-changed). If you see another difference, tell [our support team](/docs/help/support).

## Go back to the old version

Install the version that you wrote down. Your code needs no change, unless it already uses something new, such as a Nova theme.

```bash
npm install fusioncharts@3.23.0
```

## Try the Nova theme

The upgrade doesn't change your theme. To give your charts a new look, load a Nova theme and change its name in `chart`:

```js
chart: { theme: "nova-light" }
```

Colors that you set on a chart win over the theme. If the old and the new look are mixed, remove your `paletteColors` and font settings one by one. [Use a theme](/docs/themes/overview) shows how to load the file.

## Upgrade from before version 3.4

Versions before 3.4 drew charts with Flash, which browsers no longer play. Your data still works, also as XML. You change how the page loads the library and how it names each chart.

### Replace the Flash files

The new file names are in lowercase:

| Old file | New file |
| --- | --- |
| `FusionCharts.js` | `fusioncharts.js` |
| `FusionCharts.HC.js`, `jquery.min.js` | Not needed |
| `FusionCharts.HC.Charts.js` | `fusioncharts.charts.js` |
| `FusionCharts.HC.PowerCharts.js` | `fusioncharts.powercharts.js` |
| `FusionCharts.HC.Widgets.js` | `fusioncharts.widgets.js` |
| `FusionCharts.HC.gantt.js` | `fusioncharts.gantt.js` |
| `FusionCharts.HC.Maps.js` | `fusioncharts.maps.js` |
| `FusionChartsExportComponent.js` | Not needed. [Export](/docs/export/in-the-browser) is built in |
| Every `.swf` file | Not needed |

Don't rename the new files, because the library looks for its other files by name.

### Name each chart by its type

Where the old code names a file, write the chart type in lowercase and without `.swf`:

```js
// Before
new FusionCharts("Column2D.swf", "sales", "600", "400", "0", "1");

// After
new FusionCharts({
  type: "column2d",
  id: "sales",
  renderAt: "chart",
  width: 600,
  height: 400,
  dataFormat: "xmlurl",
  dataSource: "sales.xml",
}).render();
```

The chart now draws without Flash. If it says "Chart type not supported.", the type still ends in `.swf`, or [the part with that chart](/docs/getting-started/quick-start#which-part-has-my-chart) isn't loaded.

### Set the format of your data

`dataFormat` is `json` by default. For old XML data, set one of these:

| Your data | `dataFormat` |
| --- | --- |
| XML text in your code | `xml` |
| The address of an XML file | `xmlurl` |

### Turn Flash styles into settings

The chart ignores the `<styles>` element of old XML. Set the same look in `chart`:

| A style for | Use |
| --- | --- |
| Fonts | `captionFontSize`, `baseFontColor` and the other [font settings](/docs/customization/fonts) |
| Shadows | `showShadow` |
| Motion | The [animation settings](/docs/customization/animation) |

Remove settings that ask for the Flash or JavaScript renderer, because they have no effect. Then go on with [the steps for everyone](#before-you-start).

## Common problems

| What you see | What to do |
| --- | --- |
| A trial mark on every chart | [Set your license key](#set-your-license-key) before the first chart |
| The charts didn't change at all | The browser shows the old files. Clear its cache, and check the version |
| "Chart type not supported." | The part with that chart is missing, or the type still ends in `.swf` |
| TypeScript reports errors in Angular | Remove `@types/fusioncharts`, which hides the newer types |
| "document is not defined" in SvelteKit | Set `export const ssr = false` on that page |

## Related

```tiles
- [Version 4](/docs/changelog/version-4) Everything new, release by release.
- [Installation](/docs/getting-started/quick-start) Smaller imports than version 3 projects often use.
- [Themes](/docs/themes/overview) See Nova before you switch.
- [Troubleshooting](/docs/help/troubleshooting) When a chart is missing after the upgrade.
```
