---
title: React Native
line: FusionCharts in an iOS or Android app
search: React Native charts for iOS and Android
description: Add FusionCharts to an iOS or Android app built with React Native or Expo, and keep each chart in step with your state.
---

`react-native-fusioncharts` is a component that draws a chart on a screen of your app. The settings and the data are the same as on the web.

The component is a small web view that brings its own copy of FusionCharts. That has two effects:

- The chart works without a connection.
- Your code runs outside the chart. You reach the chart through props, and through a function that the component hands you.

If your app runs in Expo Go, or draws a map, use an [Expo DOM component](#with-expo) instead.

In this example, the buttons change the type of the chart you will draw:

```js example title="Japan's centenarians" height=380 try="Chart = type: column2d|area2d|line"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Japan's centenarians",
      subCaption: "People aged 100 or over",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "2020", value: 80450 },
      { label: "2021", value: 86510 },
      { label: "2022", value: 90526 },
      { label: "2023", value: 92139 },
      { label: "2024", value: 95119 },
      { label: "2025", value: 99763 },
      { label: "2026", value: 107677 },
    ],
  },
}
```

## Before you start

- You need a React Native app that you build yourself, because the component has native parts. Expo Go can't run it.
- The app needs React Native 0.75 to 0.87, or Expo SDK 51 to 57. On a later release, npm stops with a conflict when you install the component.
- For a new app, run `npx @react-native-community/cli init MyApp --version 0.87.1`. With Expo, run `npx create-expo-app@latest my-app --template blank@sdk-57`.
- An Expo app on a later SDK can draw its charts in an [Expo DOM component](/docs/integrations/expo) instead.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](#set-your-license-key).

## Draw your first chart

### 1. Install the packages

Each release takes a range of versions for React Native and for five native packages. Ask npm for the ranges:

```bash
npm info react-native-fusioncharts dependencies peerDependencies
```

Then install the component together with the native packages. Put a version from its range in place of each `VERSION`:

```bash
npm install react-native-fusioncharts \
  @dr.pogodin/react-native-fs@VERSION \
  @notifee/react-native@VERSION \
  @react-native-camera-roll/camera-roll@VERSION \
  react-native-share@VERSION \
  react-native-webview@VERSION
```

Name all of them, because React Native links only the packages in your own `package.json`.

### 2. Set up iOS

Install the pods:

```bash
cd ios && pod install
```

Then say why the app may save a picture of a chart:

```xml title="ios/YourApp/Info.plist"
<key>NSPhotoLibraryUsageDescription</key>
<string>Save charts to your photo library</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>Save charts to your photo library</string>
```

### 3. Set up Android

On Android 10 and later, saving a picture needs no permission. If your app also supports older versions, add this one:

```xml title="android/app/src/main/AndroidManifest.xml"
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />
```

### 4. Draw the chart

```jsx title="Centenarians.jsx"
import { useState } from "react";
import { Text, View } from "react-native";
import ReactNativeFusionCharts from "react-native-fusioncharts";

export default function Centenarians({ rows }) {
  const [picked, setPicked] = useState("");

  return (
    <View style={{ width: "100%", height: 420 }}>
      <ReactNativeFusionCharts
        chartConfig={{
          type: "column2d",
          width: "100%",
          height: 380,
          dataFormat: "json",
          dataSource: {
            chart: {
              theme: "fusion",
              caption: "Japan's centenarians",
              paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
            },
            data: rows.map(({ year, people }) => ({ label: String(year), value: people })),
          },
        }}
        events={{ dataPlotClick: (event, args) => setPicked(args.categoryLabel) }}
      />
      <Text>{picked}</Text>
    </View>
  );
}
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each column.

The size matters more than on the web:

- Give `height` as a number. The chart is in a scrolling view, where a height in percent means nothing.
- Give the view around the chart a width. New Expo apps center everything on the screen, and a centered view without a width shrinks to nothing.

### 5. Build the app

Build the app again with `npm run ios` or `npm run android`. The native parts come in with a build, and a reload doesn't bring them.

You should see the text "Chart is loading...", and then one column for each row you pass. Tap a column, and its year appears under the chart. If you don't see the chart, look at the [common problems](#common-problems).

### With Expo

Install the package that sets up the Android build:

```bash
npx expo install expo-build-properties
```

Then add these entries to your `app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-build-properties",
        { "android": { "extraMavenRepos": ["$rootDir/../node_modules/@notifee/react-native/android/libs"] } }
      ],
      ["react-native-share", { "ios": [], "android": [] }]
    ]
  }
}
```

Then make a development build with `npx expo run:ios` or `npx expo run:android`.

To stay in Expo Go, draw the chart in a [DOM component](/docs/integrations/expo). That is a small web page inside your app, where the [React component](/docs/frameworks/react) works as on any site.

## Props

| Prop | What it takes |
| --- | --- |
| `chartConfig` | The type, the size and the `dataSource` of the chart, in one object |
| `events` | Functions to run when something happens |
| `modules` | The [parts and themes](#draw-other-kinds-of-charts) your chart needs. Read once |
| `onInitialized` | A function that gets another function, which [calls chart methods](#call-methods-on-the-chart) |

## Change the data or the type

Pass a new `chartConfig`, and the chart follows. New rows and new settings work like the type here:

```jsx
const [type, setType] = useState("column2d");

<Button title="Bars" onPress={() => setType("bar2d")} />
<ReactNativeFusionCharts chartConfig={{ ...config, type }} />
```

The component compares the content with what it had before. You can build the object on every render, and the chart redraws only when a value in it is different.

## Handle events

Pass an object of functions in `events`. Each function gets the event and an object with the details:

```jsx
<ReactNativeFusionCharts
  chartConfig={config}
  events={{
    dataPlotClick: (event, args) => Alert.alert(args.categoryLabel, args.displayValue),
    legendItemClicked: (event, args) => setHidden(args.datasetName),
  }}
/>
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `displayValue` its value as text. [Events](/docs/interactivity/events) lists every name.

The details arrive as plain data. `event.sender` is the component here and not the chart, so [call a method](#call-methods-on-the-chart) to change something.

A tap also shows the tooltip, so you don't need an event to show a value.

## Call methods on the chart

`onInitialized` gives you a function that runs a [chart method](/docs/interactivity/methods). Pass the call as text, because the chart is in the web view:

```jsx
const run = useRef(null);

<ReactNativeFusionCharts chartConfig={config} onInitialized={(fn) => { run.current = fn; }} />
<Button title="Rename" onPress={() => run.current("setChartAttribute('caption', 'A new title')")} />
```

The function sends the call and returns nothing. To learn the result, listen to an event.

## Draw other kinds of charts

The common charts and the `fusion` theme are always there. Name anything else in `modules`:

```jsx
<ReactNativeFusionCharts chartConfig={config} modules={["widgets", "candy"]} />
```

| For | Modules |
| --- | --- |
| More charts | `powercharts`, `gantt`, `treemap`, `zoomline`, `zoomscatter` |
| Gauges and small charts | `widgets` |
| FusionStock | `timeseries` |
| Themes | `candy`, `carbon`, `fint`, `gammel`, `ocean`, `umber`, `zune` |

The component reads `modules` once. To add one later, give the component a new `key`.

The Nova themes from the web are not among the modules. Set your own colors with `paletteColors`.

Each kind of chart reads its own shape of data. A gauge, for example, takes a range and a needle:

```jsx
<ReactNativeFusionCharts
  modules={["widgets"]}
  chartConfig={{
    type: "angulargauge",
    width: "100%",
    height: 260,
    dataFormat: "json",
    dataSource: {
      chart: { theme: "fusion", caption: "Battery", lowerLimit: 0, upperLimit: 100, numberSuffix: "%" },
      colorRange: {
        color: [
          { minValue: 0, maxValue: 20, code: "#F0507A" },
          { minValue: 20, maxValue: 100, code: "#1FBD87" },
        ],
      },
      dials: { dial: [{ value: battery }] },
    },
  }}
/>
```

[Data format](/docs/data/format) shows the shape for each kind of chart.

## Draw a time series

A FusionStock chart takes its rows and its columns apart from the rest. Pass them as `dataJson` and `schemaJson` inside `chartConfig`, and leave `data: null` in the data source:

```jsx title="Daylight.jsx"
import ReactNativeFusionCharts from "react-native-fusioncharts";

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

export default function Daylight({ rows }) {
  if (!rows) return null;

  return (
    <ReactNativeFusionCharts
      modules={["timeseries"]}
      chartConfig={{
        type: "timeseries",
        width: "100%",
        height: 420,
        dataFormat: "json",
        dataSource: {
          data: null,
          chart: { theme: "fusion" },
          caption: { text: "Daylight in Tromsø" },
          yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
        },
        dataJson: rows,
        schemaJson: schema,
      }}
    />
  );
}
```

Each row is an array, such as `["2026-03-20", 12.3]`, with the oldest row first. Keep the first line of the function, because the rows have to be there when the component starts. After that, a new list of rows redraws the chart. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Save a chart as a file

Set `exportEnabled: 1` in the chart's settings, and the chart gets a menu with the file types. You can also save it from a button of your own:

```js
run.current("exportChart({ exportFormat: 'png' })");
```

The component saves the file in your app's folder and opens the phone's share sheet. A PNG or JPG also goes to the photo library, which is why the app asks for permission. [Export options](/docs/export/options) lists the settings, such as the name of the file.

## Set your license key

Set the key once, before the first chart, such as at the top of `App.jsx`:

```js
global.licenseConfig = {
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
};
```

## A finished app to start from

This app draws one pie on phones and on the web. You see it here in a browser. Take every file from the Code tab.

```integration react-native
```

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing at all | The chart has no height or no width. Set `height` to a number, and give the view around it a width |
| npm stops with a conflict | Your React Native, or one of the native packages, is newer than the component supports. Compare the versions with the [ranges](#1-install-the-packages) |
| A native module is missing at start | Build the app again after installing. A reload isn't enough |
| "Chart type not supported." | The part with your chart isn't in `modules` |
| The chart ignores its theme | The theme isn't in `modules`, or it is one of the Nova themes |
| "Chart is loading..." never goes away in a time series | The rows arrived after the component. Wait for them before you draw it |

## Related

```tiles
- [React](/docs/frameworks/react) The same charts on a website.
- [Flutter](/docs/frameworks/flutter) The package for Flutter apps.
- [Data format](/docs/data/format) The shape each kind of chart needs.
```
