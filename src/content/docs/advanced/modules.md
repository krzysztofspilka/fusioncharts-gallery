---
title: Packages and modules
line: Find the module that draws your chart
search: Packages and modules for each chart type
description: Find the package and the module that draws each chart type, for bundlers and for script tags, and the modules that add more.
---

This page lists every FusionCharts package and module, and the chart types each one draws. Use it to look up what to import for a chart. You need it only in a project with a bundler. With script tags, `fusioncharts.js` finds the right file by itself.

Three words are used throughout this page:

| Word | What it means |
| --- | --- |
| Package | What you install from npm, such as `fusioncharts` |
| Module | A file you import from a package. The core, `fusioncharts/core`, draws titles and axes. Other modules add the chart types |
| Pack | A module that holds many chart types, such as `fusioncharts/charts` |

The chart below needs a different pack for each of its three types. Pick a type, then open **Code** and the JavaScript tab to see the import lines change.

```js example title="Three types from three packs" height=400 try="Chart = type: column2d|waterfall2d|pyramid"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Four elements make up 96% of the human body",
      numberSuffix: "%",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
      showPercentValues: 0,
    },
    data: [
      { label: "Oxygen", value: 65 },
      { label: "Carbon", value: 18.5 },
      { label: "Hydrogen", value: 9.5 },
      { label: "Nitrogen", value: 3.2 },
    ],
  },
}
```

The columns come from `fusioncharts/charts`, the waterfall from `fusioncharts/powercharts` and the pyramid from `fusioncharts/widgets`. Without its module, a type isn't drawn. `showPercentValues: 0` is for the pyramid, which would otherwise print each layer's share of these four elements.

## The packages

Most projects install two packages: `fusioncharts` and the one for their framework. All of these are on npm:

| Package | What it is |
| --- | --- |
| `fusioncharts` | All charts and gauges, FusionStock, the themes, and the maps of the world and the USA |
| `fusionmaps` | The shapes of all other [maps](/docs/fusionmaps/overview) |
| `fusiongrid` | [FusionGrid](/docs/fusiongrid/overview), a data grid |
| `react-fusioncharts` | A component for [React](/docs/frameworks/react) and [Next.js](/docs/frameworks/nextjs) |
| `angular-fusioncharts` | A component for [Angular](/docs/frameworks/angular) |
| `vue-fusioncharts` | A component for [Vue](/docs/frameworks/vue) and [Nuxt](/docs/frameworks/nuxt) |
| `svelte-fusioncharts` | A component for [Svelte](/docs/frameworks/svelte) |
| `react-native-fusioncharts` | A component for [React Native](/docs/frameworks/react-native) |
| `jquery-fusioncharts` | A plugin for [jQuery](/docs/frameworks/jquery) |
| `angularjs-fusioncharts` | A directive for [AngularJS](/docs/frameworks/angularjs), the first Angular |
| `react-fusiongrid`, `angular-fusiongrid`, `vue-fusiongrid` | FusionGrid as a [component](/docs/fusiongrid/frameworks) |
| `fusionexport-node-client` | Sends charts to [FusionExport](/docs/fusionexport/overview) from Node.js |

The packages for frameworks hold no charts, so install `fusioncharts` too. Only `react-native-fusioncharts` brings the library along.

For Flutter and C#, install FusionCharts from the package site of the language:

| Language | Package | Guide |
| --- | --- | --- |
| Flutter | `flutter_fusioncharts` on pub.dev | [Flutter](/docs/frameworks/flutter) |
| C# | `FusionCharts.Visualization` on NuGet | [FusionCharts.NET](/docs/dotnet/overview) |
| C# | `FusionCharts.AspNetWrapper` on NuGet | [ASP.NET](/docs/frameworks/aspnet) |

FusionExport has packages for more languages than Node.js. [Languages](/docs/fusionexport/languages) lists them.

## Modules for bundlers and for script tags

Nearly every module exists twice: once for projects with a bundler, and once for script tags and `require()`.

| | With a bundler | Script tags or `require()` |
| --- | --- | --- |
| The core | `fusioncharts/core` | `fusioncharts` |
| A pack | `fusioncharts/widgets` | `fusioncharts/fusioncharts.widgets` |
| One chart type | `fusioncharts/viz/funnel` | Only in its pack |
| A theme | `fusioncharts/themes/es/…` | `fusioncharts/themes/…` |
| How to add it | `FusionCharts.addDep(Widgets)` | `Widgets(FusionCharts)`, or nothing with script tags |

Use the modules of one column only, because the two kinds don't work together. [Installation](/docs/getting-started/quick-start) shows a whole project for each.

## Find the module for a chart

The tables give the types of each chart and the pack to import. The name in the column "Types" is what you write as `type`.

Every type also has a module of its own in `fusioncharts/viz`, named after the type in lowercase. A page with one or two types is [smaller](/docs/advanced/bundle-size) with those:

```js
import FusionCharts from "fusioncharts/core";
import Heatmap from "fusioncharts/viz/heatmap";

FusionCharts.addDep(Heatmap);
```

### Charts

| Chart | Types | Import |
| --- | --- | --- |
| [Column and bar](/docs/charts/column-and-bar) | `column2d`, `column3d`, `bar2d`, `bar3d` | `fusioncharts/charts` |
| [Line and area](/docs/charts/line-and-area) | `line`, `area2d` | `fusioncharts/charts` |
| [Spline and step](/docs/charts/spline-and-step) | `spline`, `splinearea`, `msspline`, `mssplinearea`, `mssplinedy` | `fusioncharts/charts` |
| [Step line](/docs/charts/spline-and-step) | `msstepline` | `fusioncharts/powercharts` |
| [Multi-series](/docs/charts/multi-series) | `mscolumn2d`, `mscolumn3d`, `msbar2d`, `msbar3d`, `msline`, `msarea` | `fusioncharts/charts` |
| [Stacked](/docs/charts/stacked) | `stackedcolumn2d`, `stackedcolumn3d`, `stackedbar2d`, `stackedbar3d`, `stackedarea2d`, `msstackedcolumn2d`, `msstackedbar2d` | `fusioncharts/charts` |
| [Pie and doughnut](/docs/charts/pie-and-doughnut) | `pie2d`, `pie3d`, `doughnut2d`, `doughnut3d` | `fusioncharts/charts` |
| [Combination](/docs/charts/combination) | `mscombi2d`, `mscombi3d`, `mscombidy2d`, `mscombidy3d`, `mscolumnline3d`, `mscolumn3dlinedy` | `fusioncharts/charts` |
| [Stacked columns with a line](/docs/charts/combination) | `stackedcolumn2dline`, `stackedcolumn3dline`, `stackedcolumn2dlinedy`, `stackedcolumn3dlinedy`, `stackedarea2dlinedy`, `msstackedcolumn2dlinedy` | `fusioncharts/charts` |
| [Stacked columns with a curved line](/docs/charts/combination) | `msstackedcolumn2dsplinedy` | `fusioncharts/msstackedcolumn2dsplinedy` |
| [Overlapped columns](/docs/charts/overlapped) | `overlappedcolumn2d` | `fusioncharts/overlappedcolumn2d` |
| [Overlapped bars](/docs/charts/overlapped) | `overlappedbar2d` | `fusioncharts/overlappedbar2d` |
| [Scroll](/docs/charts/scroll) | `scrollcolumn2d`, `scrollbar2d`, `scrollline2d`, `scrollarea2d`, `scrollcombi2d`, `scrollcombidy2d` | `fusioncharts/charts` |
| [Scroll, stacked](/docs/charts/scroll) | `scrollstackedcolumn2d`, `scrollstackedbar2d`, `scrollmsstackedcolumn2d`, `scrollmsstackedcolumn2dlinedy` | `fusioncharts/charts` |
| [Scatter and bubble](/docs/charts/scatter-and-bubble) | `scatter`, `bubble` | `fusioncharts/charts` |
| [Select scatter](/docs/charts/select-scatter) | `selectscatter` | `fusioncharts/powercharts` |
| [Zoom line](/docs/charts/zoom-line) | `zoomline`, `zoomlinedy` | `fusioncharts/zoomline` |
| [Zoom scatter](/docs/charts/zoom-scatter) | `zoomscatter` | `fusioncharts/zoomscatter` |
| [Pareto](/docs/charts/pareto) | `pareto2d`, `pareto3d` | `fusioncharts/charts` |
| [Marimekko](/docs/charts/marimekko) | `marimekko` | `fusioncharts/charts` |
| [Waterfall](/docs/charts/waterfall) | `waterfall2d` | `fusioncharts/powercharts` |
| [Funnel and pyramid](/docs/charts/funnel-and-pyramid) | `funnel`, `pyramid` | `fusioncharts/widgets` |
| [Radar](/docs/charts/radar) | `radar` | `fusioncharts/powercharts` |
| [Heat map](/docs/charts/heat-map) | `heatmap` | `fusioncharts/powercharts` |
| [Treemap](/docs/charts/treemap) | `treemap` | `fusioncharts/treemap` |
| [Sunburst](/docs/charts/sunburst) | `sunburst`, `multilevelpie` | `fusioncharts/powercharts` |
| [Sankey](/docs/charts/sankey) | `sankey` | `fusioncharts/powercharts` |
| [Chord](/docs/charts/chord) | `chord` | `fusioncharts/powercharts` |
| [Box and whisker](/docs/charts/box-and-whisker) | `boxandwhisker2d` | `fusioncharts/powercharts` |
| [Error bars](/docs/charts/error-bars) | `errorbar2d`, `errorline`, `errorscatter` | `fusioncharts/powercharts` |
| [Candlestick](/docs/charts/candlestick) | `candlestick` | `fusioncharts/powercharts` |
| [Kagi](/docs/charts/kagi) | `kagi` | `fusioncharts/powercharts` |
| [Logarithmic](/docs/charts/logarithmic) | `logmscolumn2d`, `logmsline`, `logstackedcolumn2d` | `fusioncharts/powercharts` |
| [Inverse axis](/docs/charts/inverse-axis) | `inversemscolumn2d`, `inversemsline`, `inversemsarea` | `fusioncharts/powercharts` |
| [Multi-axis](/docs/charts/multi-axis) | `multiaxisline` | `fusioncharts/powercharts` |
| [Draggable](/docs/charts/draggable) | `dragcolumn2d`, `dragline`, `dragarea`, `dragnode` | `fusioncharts/powercharts` |
| [Gantt](/docs/charts/gantt) | `gantt` | `fusioncharts/gantt` |
| [Sparklines](/docs/charts/sparklines) | `sparkline`, `sparkcolumn`, `sparkwinloss` | `fusioncharts/widgets` |
| [Real-time](/docs/charts/real-time) | `realtimeline`, `realtimelinedy`, `realtimearea`, `realtimecolumn`, `realtimestackedarea`, `realtimestackedcolumn` | `fusioncharts/widgets` |

`fusioncharts/powercharts` holds the spline types as well, so a page that imports it doesn't need `fusioncharts/charts` for them.

### Gauges

All gauges come from `fusioncharts/widgets`.

| Gauge | Types |
| --- | --- |
| [Angular](/docs/gauges/angular) | `angulargauge` |
| [Linear](/docs/gauges/linear) | `hlineargauge` |
| [Bullet](/docs/gauges/bullet) | `hbullet`, `vbullet` |
| [LED](/docs/gauges/led) | `hled`, `vled` |
| [Bulb](/docs/gauges/bulb) | `bulb` |
| [Cylinder](/docs/gauges/cylinder) | `cylinder` |
| [Thermometer](/docs/gauges/thermometer) | `thermometer` |
| [Radial bar](/docs/gauges/radial-bar) | `radialbar` |

### Time series and maps

| Chart | Types | Import |
| --- | --- | --- |
| [FusionStock](/docs/fusionstock/overview) | `timeseries` | `fusioncharts/timeseries` |
| The world and the USA | `maps/world`, `maps/usa` | `fusioncharts/maps`, and `fusioncharts/maps/es/fusioncharts.world` or `fusioncharts.usa` |
| All other [maps](/docs/fusionmaps/overview) | `maps/japan` and so on | `fusioncharts/maps`, and `fusionmaps/maps/es/fusioncharts.japan` |

A map always takes two modules: one that draws maps, and one with the shapes of the place.

For FusionStock, import the pack rather than `fusioncharts/viz/timeseries`. The pack adds `FusionCharts.DataStore`, the [data engine](/docs/fusionstock/data-engine) that takes your rows. The module in `viz` leaves it out.

## Modules that aren't charts

| Module | What it adds |
| --- | --- |
| `fusioncharts/themes/es/fusioncharts.theme.nova-light` | One of the [themes](/docs/themes/overview), a file for each |
| `fusioncharts/features/excelexport` | Saves the numbers of a chart as an [Excel file](/docs/export/in-the-browser) |
| `fusioncharts/datastore` | The data engine of FusionStock without the charts |
| `fusioncharts/utils` | Helpers for dates, such as `parseDate` and `formatDate` |

Add the themes and the Excel export to the core with `addDep`, like a chart. Import `datastore` and `utils` into your own code, without `addDep`.

The accessibility extension isn't in this table, because it needs the full `fusioncharts` package and not `fusioncharts/core`. [In a project with a bundler](/docs/accessibility/overview#in-a-project-with-a-bundler) shows the imports.

This file adds the common charts, the Excel export and a theme to the core:

```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import ExcelExport from "fusioncharts/features/excelexport";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(ExcelExport);
FusionCharts.addDep(NovaLightTheme);

export default FusionCharts;
```

The core already holds what every chart uses:

- Tooltips
- [Annotations](/docs/customization/annotations)
- [Links to other charts](/docs/interactivity/drill-down)
- [Export to pictures and PDF](/docs/export/in-the-browser)

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported.", or a "Loading chart" text that never ends | The module for this type is missing. [Find it](#find-the-module-for-a-chart) and add it |
| It works with script tags and not in your project | Only `fusioncharts.js` fetches packs by itself. In a project you import them |
| "FusionCharts.DataStore is not a constructor" | You import `fusioncharts/viz/timeseries`. Use `fusioncharts/timeseries` |
| "Module not found" for a type such as `fusioncharts/viz/Pie2D` | Write the name in lowercase: `fusioncharts/viz/pie2d` |
| A map stays empty | Only one of its two modules is there. Add the one with the shapes |
| TypeScript doesn't know the module | Declare it once, as [TypeScript](/docs/advanced/typescript) shows |

## Related

```tiles
- [Installation](/docs/getting-started/quick-start) Set up a project or a page.
- [Bundle size](/docs/advanced/bundle-size) What each module weighs.
- [Choose a chart](/docs/getting-started/choose-a-chart) Find the type that fits your data.
- [Chart settings](/docs/api/settings) Every setting of every type.
```
