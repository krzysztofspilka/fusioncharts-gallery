---
title: FusionCharts with Expo
line: A chart between the native parts of an app
search: Expo charts between native components
description: Show a FusionCharts chart between the native parts of an Expo app. One project runs on phones and on the web.
---

```integration expo
```

Expo runs one React Native project on phones and on the web. A DOM component places a web chart between native ones, and your app hears about every tap on a column. The demo shows the app in a browser.

## How the two work together

- `SolarChart.tsx` starts with `"use dom"`, so on a phone Expo shows the chart in a web view.
- `onYear` is an async function of the application. The chart calls the function when a user taps a column.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Healthcare:** blood pressure by day, with the tapped value in large text
- **Personal finance:** monthly spending where a tapped column opens the transactions
- **Smart homes:** energy use by hour on iOS and Android from one project
- **Startups:** a first mobile release from a team of web developers

## Related

```tiles
- [React Native](/docs/frameworks/react-native) The official component for phones.
- [Events](/docs/interactivity/events) What a tap on a chart sends.
```
