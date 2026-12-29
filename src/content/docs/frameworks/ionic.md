---
title: Ionic
line: FusionCharts in an Ionic app
search: Ionic charts that fit a phone screen
description: Add FusionCharts to an Ionic app with the component for your framework, and fit the charts to a phone.
---

An Ionic app runs in a web view on the phone, so FusionCharts works there without a package of its own. You use the FusionCharts component for the framework your app is built with. A chart from your website works in the app without a change.

This guide draws a first chart in each framework, and then covers what differs on a phone. If your app has no web view, read [React Native](/docs/frameworks/react-native) or [Flutter](/docs/frameworks/flutter) instead.

In this example, the buttons move the needle of the gauge you will draw:

```js example title="Land protected for nature" height=280 try="Value = dataSource.dials.dial.0.value: 18.7|30"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Land protected for nature",
      numberSuffix: "%",
      lowerLimit: 0,
      upperLimit: 40,
      showValue: 1,
      valueBelowPivot: 1,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 17, code: "#F0722A" },
        { minValue: 17, maxValue: 30, code: "#C99A1E" },
        { minValue: 30, maxValue: 40, code: "#1FBD87" },
      ],
    },
    dials: { dial: [{ value: 18.7 }] },
  },
}
```

## Before you start

- Install Node.js.
- A browser is enough to draw the chart. To put the app on a phone, you also need Xcode for iOS, or Android Studio for Android.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make an app

Skip this step if you have an Ionic app. Ionic's own tool makes one, and asks which framework you want:

```bash
npm install -g @ionic/cli
ionic start my-app blank
```

### 2. Install the packages

`fusioncharts` holds the charts. The second package holds the component for your framework.

```bash tab="React"
npm install fusioncharts react-fusioncharts
```

```bash tab="Angular"
npm install fusioncharts angular-fusioncharts
```

```bash tab="Vue"
npm install fusioncharts vue-fusioncharts
```

### 3. Draw the chart

A new Ionic app is written in TypeScript, and FusionCharts has no types for its separate files. Add this file first, or the build of your app stops:

```ts title="src/fusioncharts.d.ts"
declare module "fusioncharts/*";
declare module "react-fusioncharts";
declare module "vue-fusioncharts";
```

The last two lines are for the React and Vue components. `angular-fusioncharts` has types of its own.

Then follow the section for your framework:

- [With React](#with-react)
- [With Angular](#with-angular)
- [With Vue](#with-vue)

All three load `Widgets`, the part with the gauges. For a column chart, load `Charts` from `fusioncharts/charts` in the same way.

### 4. Run the app

Run `ionic serve`, which opens the app in your browser. You should see a gauge with its needle at 18.7%. If you don't, look at the [common problems](#common-problems).

## With React

Connect the component to FusionCharts once, in a file of its own:

```ts title="src/FusionChart.ts"
import FusionCharts from "fusioncharts/core";
import Widgets from "fusioncharts/widgets";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import ReactFusionCharts from "react-fusioncharts";

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, Widgets, NovaLightTheme);

export default ReactFC;
```

Then draw the chart in a card. A segment switches between land and ocean:

```tsx title="src/Protected.tsx"
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonLabel, IonSegment, IonSegmentButton } from "@ionic/react";
import { useState } from "react";
import ReactFC from "./FusionChart";

const SHARE = { Land: 18.7, Ocean: 10 };

export default function Protected() {
  const [area, setArea] = useState<keyof typeof SHARE>("Land");

  const dataSource = {
    chart: { theme: "nova-light", numberSuffix: "%", lowerLimit: 0, upperLimit: 40, showValue: 1 },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 30, code: "#C99A1E" },
        { minValue: 30, maxValue: 40, code: "#1FBD87" },
      ],
    },
    dials: { dial: [{ value: SHARE[area] }] },
  };

  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>{area} protected for nature</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        <ReactFC type="angulargauge" width="100%" height="240" dataFormat="json" dataSource={dataSource} />
        <IonSegment value={area} onIonChange={({ detail }) => setArea(detail.value === "Ocean" ? "Ocean" : "Land")}>
          <IonSegmentButton value="Land"><IonLabel>Land</IonLabel></IonSegmentButton>
          <IonSegmentButton value="Ocean"><IonLabel>Ocean</IonLabel></IonSegmentButton>
        </IonSegment>
      </IonCardContent>
    </IonCard>
  );
}
```

A tap on the segment changes `area`. That changes the value in `dials`, and the needle moves.

## With Angular

Import the module next to Ionic's own components. `fcRoot` is above the class, so it runs once, before the first chart:

```ts title="home.page.ts"
import { Component } from "@angular/core";
import { IonContent, IonHeader, IonTitle, IonToolbar } from "@ionic/angular";
import { FusionChartsModule } from "angular-fusioncharts";
import FusionCharts from "fusioncharts/core";
import Widgets from "fusioncharts/widgets";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionChartsModule.fcRoot(FusionCharts, Widgets, NovaLightTheme);

@Component({
  selector: "app-home",
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, FusionChartsModule],
  template: `
    <ion-header><ion-toolbar><ion-title>Protected land</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <fusioncharts type="angulargauge" width="100%" height="240" dataFormat="json" [dataSource]="dataSource"></fusioncharts>
    </ion-content>
  `,
})
export class HomePage {
  dataSource = {
    chart: { theme: "nova-light", numberSuffix: "%", lowerLimit: 0, upperLimit: 40 },
    colorRange: { color: [{ minValue: 0, maxValue: 40, code: "#1FBD87" }] },
    dials: { dial: [{ value: 18.7 }] },
  };
}
```

An app made with an older Ionic imports its own components from `@ionic/angular/standalone`.

To move the needle, set `dataSource` to a new object, or build it in a `computed` from your signals. In an app with modules, add `FusionChartsModule` to the `imports` of your page's module.

## With Vue

Register the plugin in `src/main.ts`, the file that starts the app. Add these imports, and add the last `use()` to the line that makes the app. Keep the other lines of the file:

```ts title="src/main.ts"
import FusionCharts from "fusioncharts/core";
import Widgets from "fusioncharts/widgets";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import VueFusionCharts from "vue-fusioncharts";

const app = createApp(App).use(IonicVue).use(router).use(VueFusionCharts, FusionCharts, Widgets, NovaLightTheme);
```

Then use the tag on any page:

```vue title="src/views/HomePage.vue"
<script setup lang="ts">
import { IonContent, IonPage } from "@ionic/vue";

const dataSource = {
  chart: { theme: "nova-light", numberSuffix: "%", lowerLimit: 0, upperLimit: 40 },
  colorRange: { color: [{ minValue: 0, maxValue: 40, code: "#1FBD87" }] },
  dials: { dial: [{ value: 18.7 }] },
};
</script>

<template>
  <ion-page>
    <ion-content>
      <fusioncharts type="angulargauge" width="100%" height="240" data-format="json" :data-source="dataSource" />
    </ion-content>
  </ion-page>
</template>
```

## Update the chart from your code

The component works as on a website. The guide for your framework shows how to change the data and how to handle a click:

- [React](/docs/frameworks/react)
- [Angular](/docs/frameworks/angular)
- [Vue](/docs/frameworks/vue)

## Fit the chart to a phone

| On a phone | What to do |
| --- | --- |
| Size | Set `width` to `"100%"` and `height` to a number of pixels. `ion-content` scrolls, so a height in percent has nothing to measure. The chart follows the width when the phone turns |
| Few labels fit | Draw bars and not columns, because long names fit next to a bar. See [size and small screens](/docs/customization/size) |
| Touch | A tap shows the tooltip. Keep columns wide enough for a finger, and print values that matter with `showValues: 1` |
| No connection | FusionCharts is part of your app's files, so only your own data needs a connection. Keep the last rows on the phone, and draw those until new ones arrive |
| Tabs and modals | A chart in a closed modal or another tab draws itself when it comes into view, at the right size |

### Pull to refresh

Load new rows when the reader pulls the page down. The chart moves to the new values when your state changes. In React:

```jsx
<IonContent>
  <IonRefresher slot="fixed" onIonRefresh={async ({ detail }) => { setRows(await loadRows()); detail.complete(); }}>
    <IonRefresherContent />
  </IonRefresher>
  <ReactFC type="column2d" width="100%" height="300" dataFormat="json" dataSource={toDataSource(rows)} />
</IonContent>
```

### Dark mode

Ask the phone for its color scheme, and give the chart the theme that fits. In React:

```js
const dark = window.matchMedia("(prefers-color-scheme: dark)");
const [theme, setTheme] = useState(dark.matches ? "nova-dark" : "nova-light");

useEffect(() => {
  const follow = () => setTheme(dark.matches ? "nova-dark" : "nova-light");
  dark.addEventListener("change", follow);
  return () => dark.removeEventListener("change", follow);
}, []);
```

Import both themes, and pass them to `fcRoot`.

## Share a chart

On a website, [`exportChart`](/docs/export/in-the-browser) downloads a file. An installed app has no browser that takes the download, so write the drawing to a file and share that:

```js
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

async function shareChart(chart) {
  const { uri } = await Filesystem.writeFile({
    path: "chart.svg",
    data: chart.getSVGString(),
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({ files: [uri] });
}
```

`chart` is the chart object. The guide for your framework shows how to reach it.

## Put the app on a phone

Capacitor builds the app for iOS or Android. Add the platform once, and run it:

```bash
ionic capacitor add ios
ionic capacitor run ios
```

For Android, write `android` in place of `ios`. The chart is part of the build and needs no setup.

## A finished app to start from

A native slider moves the needle of a gauge in this app. Take every file from the Code tab.

```integration ionic
```

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported." | Pass the part with your chart to `fcRoot` or `use()`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| The chart has no height | Set `height` in pixels. A page that scrolls has no height of its own to give |
| "Can't bind to 'dataSource'" in Angular | `FusionChartsModule` is missing from the page's `imports` |
| "Failed to resolve component: fusioncharts" in Vue | The plugin isn't registered in `main.ts` |
| "Could not find a declaration file for module" | Add `src/fusioncharts.d.ts` from [step 3](#3-draw-the-chart) |
| The chart works in the browser, but its data is missing on the phone | `localhost` means the phone itself there. Use the full address of your server |

## Related

```tiles
- [React](/docs/frameworks/react) Props, events and the chart object.
- [Angular](/docs/frameworks/angular) Inputs, outputs and signals.
- [React Native](/docs/frameworks/react-native) For apps without a web view of their own.
```
