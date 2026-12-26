# FusionCharts with React Native

One screen for iOS, Android and the web, with a pie that turns under a finger. Step through the years to see each country's share.

The phone screens use the official `react-native-fusioncharts` component. It has native parts, so it runs in a build of your own and not in Expo Go. iOS needs Xcode, and Android needs Android Studio.

```sh
pnpm install
pnpm ios
pnpm android
```

`pnpm web` opens the same screen in a browser, where the React component draws the chart.
