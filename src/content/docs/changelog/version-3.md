---
title: Version 3
line: Every release of FusionCharts 3
search: Version 3 release notes, from 3.0 to 3.23
description: The releases of FusionCharts 3, from 3.23 back to 3.0, with their dates and the features that each one brought.
---

Find out what each release of version 3 added, so you know what an older copy can do. Version 3 ran from November 2006 to March 2024. The current releases are on the [version 4 page](/docs/changelog/version-4).

To see which one you have, run this in the browser's console:

```js
FusionCharts.version;
```

## 3.23, March 2024

- Tasks in a Gantt chart can be dragged, with `allowDrag`.
- `markerLabelOffset` moves the labels of an angular gauge's markers.
- Gantt charts follow the size of their container.
- `scrollTo` and `setJSONData` keep the scroll position.
- Costa Rica and Japan got corrected maps.

## 3.22, November 2023

- FusionCharts works with Blazor.

## 3.21, September 2023

- A function against cross-site scripting was added. It doesn't replace [cleaning texts from users](/docs/security/text-from-users) in your own code.
- `showLabelValue` hides labels level by level in a sunburst chart.
- Pie and doughnut legends can show percentages.
- New maps cover the provinces of Argentina, Peru and Costa Rica.

## 3.20, March 2023

- `orientedTextAlign` lines up the text of an axis.
- `disableLegendScroll` gives the legend all the room it needs.
- Radial bar charts send events for clicks and the mouse.

## 3.19, August 2022

- New chart: grouped stacked bar, `msstackedbar2d`.
- Pie and doughnut legends can show each slice's share.
- The legend's width can be set.

## 3.18, September 2021

- A theme for accessibility.
- Export writes both `.xls` and `.xlsx`.
- Bar charts accept HTML in their labels.

## 3.17, April 2021

- New chart: radial bar.
- An accessibility extension, with keyboard control and texts for screen readers.
- Labels in a multi-level pie fit themselves into the slices.
- The position of the tooltip can be set.

## 3.16, December 2020

- HTML tags work in every text of a chart.
- Font sizes can be relative, such as `rem` or `%`.
- Columns can be filled with patterns.

## 3.15, December 2019 to September 2020

- New charts: sankey, sunburst and chord.
- Box and whisker charts scroll, and accept values that you calculated yourself.
- The legend can go anywhere, also at exact coordinates.
- Since 3.15.3, a license key removes the trial mark.

## 3.14, July to September 2019

- New charts: scrolling bars, scrolling stacked groups and more mixes of columns, areas and lines.
- Chart data can be saved as CSV from the menu.
- Both axes can move to the other side.
- Labels and values can sit inside pie slices.
- `textOutline` keeps values readable on any color.

## 3.13, August 2018 to May 2019

- New charts: overlapped columns and overlapped bars.
- The first charts of FusionStock.
- One theme for all charts on a page, and the theme Umber.
- `FusionCharts.getVersion()` replaced `FusionCharts.version`.
- Excel export changed from `.xls` to `.xlsx`.

## 3.12, March to October 2017

- The crosshair, `drawCrossLine`, came to column, bar, area and line charts.
- Charts are prepared in the background, so the page stays responsive.
- Scroll charts draw only the part you see.
- Links stopped using `eval`. A `javascript:` link calls a function on your page, so [check every link](/docs/security/text-from-users#check-every-link) from a user.
- The npm package has its own TypeScript types.

## 3.11, July to November 2016

- The toolbar holds all the buttons of a chart in one place.
- Export to Excel, and `batchExport` for several charts in one file.
- Bullet graphs take live data.
- Treemaps have a navigation bar that leads back to a higher level.

## 3.10, January 2016

- New charts: treemap, zoom scatter and zoom line with two axes.
- Pointing at a legend entry highlights its series.

## 3.9, September 2015

- `forceNumberScale` shortens numbers that are smaller than the first unit.

## 3.8, July 2015

- Charts are exported in the browser, first in Chrome and Firefox.
- The icons in the legend can have a shape of their own.

## 3.7, March 2015

- Messages can be pictures, such as a loading animation.
- `clickURL` can win over the links on single columns.

## 3.6, January 2015

- Your own export server can run on Java.
- Wrappers for PHP, ASP.NET and Ruby on Rails.

## 3.5, November 2014

- Your own export server can run on PHP or ASP.NET.
- Labels on the x-axis can have links and styles.

## 3.4, June 2014

- Charts are drawn with JavaScript only, without Flash. [Upgrade](/docs/changelog/upgrade#upgrade-from-before-version-3-4) shows what that changes in your code.
- jQuery is no longer needed.
- Themes, annotations and hover effects.
- Placeholders in tooltips, and data markers on maps.

## 3.3, January to November 2013

- 430 new maps.
- Exported files can be saved on a server.
- A jQuery plugin turns an HTML table into a chart.

## 3.2, October 2010 to November 2012

- New charts: Pareto, Marimekko and zoom line.
- Charts can be drawn with JavaScript, so they work on phones and tablets.
- Data can be JSON.
- Drill-down from one source of data, known as LinkedCharts.
- The legend shows and hides series.
- Sizes can be in percent.

## 3.1, February to April 2009

- Export to PNG, JPG and PDF.
- Your own logo on the chart, and your own list of colors.
- Text in place of a number, with `displayValue`.

## 3.0, November 2006 to September 2008

- New charts: spline, logarithmic, draggable, drag node, Kagi and combinations with two axes.
- The first maps.
- Palettes, gradients and dashed lines.
- Short numbers such as 1.2K.
- Labels that wrap, rotate or stagger.

## Related

```tiles
- [Upgrade](/docs/changelog/upgrade) Move to the current version.
- [Version 4](/docs/changelog/version-4) Everything since June 2024.
- [Maps](/docs/changelog/fusionmaps) New and changed maps in detail.
```
