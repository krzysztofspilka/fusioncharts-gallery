---
title: Release notes
line: What changed, by version
search: FusionCharts.NET release notes, by version
description: What changed in each version of FusionCharts.NET, from time series and palettes to the version for .NET Core.
---

The newest changes come first. The latest version is on [NuGet](https://www.nuget.org/packages/FusionCharts.Visualization).

## 1.0.9, February 10, 2020

This is the latest version. It has no release notes.

## 1.0.8, December 26, 2019

This version has no release notes.

## 1.0.7, September 20, 2019

### New

- Time series have a [crosshair with its own style](/docs/dotnet/classes#styles).
- Time series show a [forecast](/docs/dotnet/time-series#show-a-forecast) in another style.
- Time series have [reference zones](/docs/dotnet/time-series#mark-a-date-or-a-level).
- You set how dates are written on the time axis.
- You set the span a time series [shows first](/docs/dotnet/time-series#choose-what-the-reader-sees-first).
- `Exceptions` lets you [show errors your way](/docs/dotnet/events-and-export#show-errors-your-way).
- `Culture` tells the data engine [how dates are written](/docs/dotnet/data-sources#dates-and-countries).

### Changed

- `TopRecords` gives you all rows when you ask for more than there are. It used to throw an exception.
- `RenderCompatibleDataInJson` takes three arguments. Don't use the call with only the model in new code.

## 1.0.6, August 26, 2019

- `PaletteColors` sets your own colors on every type of chart.
- `Binning` sets how a time series groups its rows.
- `JsonFileSource` reads more kinds of JSON.

## 1.0.4, July 23, 2019

- The package works with .NET Core and .NET Standard, next to .NET Framework.

## 1.0.2, July 12, 2019

- `Pivot` adds up the numbers with the function you choose.

## 1.0.1, April 8, 2019

- `CsvFileSource` reads files faster.
- `JsonFileSource` gives each column the right type.

## Related

```tiles
- [Your first chart](/docs/dotnet/overview) Install the latest version.
- [Classes and properties](/docs/dotnet/classes) Everything the library has.
- [FusionCharts 4](/docs/changelog/version-4) What is new in the charts themselves.
```
