---
title: Flutter
line: FusionCharts in a Flutter app
search: Flutter charts for Android and iOS apps
description: Add FusionCharts to a Flutter app for Android and iOS with one widget, then change the chart and react to taps.
---

`flutter_fusioncharts` is a Flutter package with a `FusionCharts` widget for Android and iOS. You give the widget a chart type and your data. The settings are the same as on the web.

The widget shows the chart in a web view, and FusionCharts itself comes with the package. The chart loads nothing from the internet, so your app needs no network permission for it, and no storage permission.

In this example, the buttons change the type of the chart you will draw:

```js example title="What Earth's crust is made of" height=380 try="Chart = type: doughnut2d|pie2d|bar2d"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What Earth's crust is made of",
      subCaption: "Share by weight",
      numberSuffix: "%",
      showPercentValues: 0,
      showLegend: 0,
      paletteColors: "#3E92F0,#C99A1E,#8A6EFF,#F0722A,#1FBD87",
    },
    data: [
      { label: "Oxygen", value: 46.6 },
      { label: "Silicon", value: 27.7 },
      { label: "Aluminum", value: 8.1 },
      { label: "Iron", value: 5 },
      { label: "Other", value: 12.6 },
    ],
  },
}
```

## Before you start

- You need a Flutter app for Android or iOS. `flutter create my_app` makes one.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](#set-your-license-key).

## Draw your first chart

### 1. Install the package

```bash
flutter pub add flutter_fusioncharts
```

You don't copy any FusionCharts files, and you don't list any assets.

### 2. Draw the chart

```dart title="crust_chart.dart"
import 'package:flutter/material.dart';
import 'package:flutter_fusioncharts/flutter_fusioncharts.dart';

class CrustChart extends StatelessWidget {
  const CrustChart({super.key});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 380,
      child: FusionCharts(
        type: 'doughnut2d',
        dataSource: const <String, dynamic>{
          'chart': <String, dynamic>{
            'theme': 'fusion',
            'caption': "What Earth's crust is made of",
            'numberSuffix': '%',
          },
          'data': <Map<String, String>>[
            <String, String>{'label': 'Oxygen', 'value': '46.6'},
            <String, String>{'label': 'Silicon', 'value': '27.7'},
            <String, String>{'label': 'Aluminum', 'value': '8.1'},
            <String, String>{'label': 'Iron', 'value': '5'},
            <String, String>{'label': 'Other', 'value': '12.6'},
          ],
        },
        onError: (FusionChartsError error) {
          debugPrint('${error.code}: ${error.message}');
        },
      ),
    );
  }
}
```

- **Data.** `dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each slice. Pass values as numbers or as text.
- **Height.** Keep the `SizedBox`. The chart fills its parent, and has no height when the parent gives it none, for example directly in a `Column`.
- **Errors.** Keep `onError`. It says in words why a chart stays blank.

### 3. Run the app

Put `CrustChart()` on a screen and run `flutter run`. You should see a donut with five slices under the title "What Earth's crust is made of". If you don't, look at the [common problems](#common-problems).

## Change the data

Rebuild the widget with a new map as its `dataSource`, and the chart moves to the new values. This example has a switch that leaves out the small moons:

```dart title="moons_chart.dart"
class MoonsChart extends StatefulWidget {
  const MoonsChart({super.key, required this.rows});
  final List<Map<String, dynamic>> rows;

  @override
  State<MoonsChart> createState() => _MoonsChartState();
}

class _MoonsChartState extends State<MoonsChart> {
  bool _largeOnly = false;

  Map<String, dynamic> get _dataSource => <String, dynamic>{
        'chart': <String, dynamic>{'theme': 'fusion', 'caption': 'The largest moons'},
        'data': widget.rows
            .where((Map<String, dynamic> row) => !_largeOnly || row['value'] > 4000)
            .toList(),
      };

  @override
  Widget build(BuildContext context) {
    return Column(
      children: <Widget>[
        SwitchListTile(
          title: const Text('Only the largest'),
          value: _largeOnly,
          onChanged: (bool value) => setState(() => _largeOnly = value),
        ),
        SizedBox(height: 380, child: FusionCharts(type: 'column2d', dataSource: _dataSource)),
      ],
    );
  }
}
```

Pass a new map each time. The widget doesn't look inside the old one, so a changed value in the map you already passed does nothing.

### Use a controller

A controller changes the chart from anywhere in your code, without a rebuild:

```dart
final FusionChartsController controller = FusionChartsController();

FusionCharts(
  type: 'column2d',
  dataSource: data,
  fusionChartsController: controller,
);

controller.setData(updatedData);
```

| Method | What it does |
| --- | --- |
| `setData(map)` | Replaces the settings and the data |
| `feedData('label=Now&value=42')` | Adds a point to a [real-time chart](/docs/charts/real-time) |
| `addEvents([...])`, `removeEvents([...])` | Changes which events you hear about |
| `exportChart(format)` | Makes a file from the chart |

Create the controller in a `State`, and dispose it there too. You can call it before the chart is ready, because the widget keeps the calls until then.

### Show live data

Real-time charts take their points one by one. Pass a `streamController`, and every text you add to it becomes a point:

```dart
final StreamController<String> readings = StreamController<String>();

FusionCharts(type: 'realtimeline', dataSource: data, streamController: readings);

readings.add('label=10:42&value=42');
```

[Real-time charts](/docs/charts/real-time) explains the text and the settings that go with it.

## Change the type or the theme

Rebuild the widget with other values:

- **A type** can change freely when both types read the same shape of data. If you listen for events, also give the widget a `key` with the type in it, such as `ValueKey<String>(type)`. The new chart then hears them too.
- **A theme** goes into the chart's settings, as `'theme': 'fusion'`. The package has eight themes, and [Themes](/docs/themes/overview) shows what each one looks like. The Nova themes from the web are not among them. Set your own colors with `paletteColors`.
- **A size** changes with `width` and `height`.

## Handle events

Name the [events](/docs/interactivity/events) you want. The names are the same as on the web. The callback gets the chart's id and the name of the event:

```dart
FusionCharts(
  type: 'column2d',
  dataSource: data,
  events: const <String>['dataPlotClick'],
  fusionChartEvent: (dynamic senderId, dynamic eventName) {
    debugPrint('$eventName from $senderId');
  },
);
```

A tap also shows the tooltip with the value, so you don't need an event for that.

To open more detail on a tap, put the detail into the data source as a linked chart. The chart then opens it by itself. See [drill-down](/docs/interactivity/drill-down).

## Draw other kinds of charts

Set another `type`, and pass data in the shape it reads. [Data format](/docs/data/format) shows the shape for each kind of chart.

### Maps

The world and the USA are in the package, as `maps/world` and `maps/usa`. Pass one as `type`, with a `colorRange` and your values in the data source. [Your first map](/docs/fusionmaps/overview) shows the data.

For another map, put three things into your app's assets:

- The FusionCharts files
- The file of the map
- A small HTML page

Then name that page in `source`:

```dart
FusionCharts(
  type: 'maps/europe',
  dataSource: data,
  source: FusionChartsSource.asset(
    assetKey: 'assets/fusioncharts_page.html',
    version: 'THE_VERSION_OF_YOUR_FILES',
  ),
);
```

The [package page](https://pub.dev/packages/flutter_fusioncharts) has the HTML page to copy and the list of files.

## Draw a time series

A FusionStock chart takes its rows and its columns apart from the rest. Pass them as `timeSeriesData` and `timeSeriesSchema`:

```dart title="daylight_chart.dart"
class DaylightChart extends StatelessWidget {
  const DaylightChart({super.key, required this.rows});
  final List<List<Object>> rows;

  static const List<Map<String, String>> _schema = <Map<String, String>>[
    <String, String>{'name': 'Date', 'type': 'date', 'format': '%Y-%m-%d'},
    <String, String>{'name': 'Daylight', 'type': 'number'},
  ];

  static const Map<String, dynamic> _dataSource = <String, dynamic>{
    'chart': <String, dynamic>{'theme': 'fusion'},
    'caption': <String, dynamic>{'text': 'Daylight in Tromsø'},
    'yAxis': <Map<String, dynamic>>[
      <String, dynamic>{'plot': 'Daylight', 'title': 'Hours of daylight'},
    ],
  };

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 420,
      child: FusionCharts(
        key: ObjectKey(rows),
        type: 'timeseries',
        dataSource: _dataSource,
        timeSeriesData: rows,
        timeSeriesSchema: _schema,
      ),
    );
  }
}
```

Each row is a list, such as `['2026-03-20', 12.3]`, with the oldest row first. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

- Keep the data source a constant, so that a rebuild doesn't replace it and lose the rows.
- Keep the `key`. It changes with the rows, so a new list draws a new chart.

## Save a chart as a file

`exportChart` hands the bytes to your app in `onExport`, and you decide where they go:

```dart
FusionCharts(
  type: 'column2d',
  dataSource: data,
  fusionChartsController: controller,
  onExport: (FusionChartsExport result) {
    // result.bytes, result.mimeType and result.suggestedFileName
  },
);

controller.exportChart(FusionChartsExportFormat.svg);
```

| Format | Android | iOS |
| --- | --- | --- |
| SVG | Yes | Yes |
| CSV and Excel | Yes | Yes |
| PNG and JPG | Yes | No |
| PDF | Yes | No |

The widget doesn't write files and doesn't ask for permissions. Save or share `result.bytes` with the packages your app already has. If a format isn't there on a phone, `onError` tells you.

## Set your license key

```dart
FusionCharts(
  type: 'column2d',
  dataSource: data,
  licenseKey: 'YOUR_LICENSE_KEY',
);
```

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing at all | The parent has no height. Wrap the chart in a `SizedBox` |
| New data doesn't show | You changed the old map. Pass a new one |
| "No data to display." in a time series after a rebuild | The rebuild made a new `dataSource`. Keep it as a constant |
| The Nova themes do nothing | They aren't in the package. Use `fusion`, or set `paletteColors` |
| `onError` says "unsupported-source" | Your code sets `isLocal: false`, which older versions used. Take it out |
| `onError` says "export-unsupported" | That format isn't there on this phone. Export an SVG instead |
| `onError` says "runtime-version-mismatch" | `version` in `source` doesn't match the FusionCharts files in your assets |

## Related

```tiles
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [Choose a chart](/docs/getting-started/choose-a-chart) Find the type for your question.
- [React Native](/docs/frameworks/react-native) The package for React Native apps.
```
