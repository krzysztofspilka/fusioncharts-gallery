---
title: License key
line: Remove the trial mark from your charts
search: Add a license key, remove the trial mark
description: Remove the trial mark from your charts with one call to FusionCharts, and find out why a mark stays after you added the key.
---

A license key removes the trial mark, the words "FusionCharts Trial" in the lower left corner of each chart. Add your key once, in the file that loads FusionCharts, and the mark is gone from every chart on the page.

You need this page when you have a plan. While you try FusionCharts you don't need a key: every chart and every feature works without one. Before you use FusionCharts in your product, you need a license.

## Before you start

- **Your license key.** The key is a long text that comes with your plan. If you bought a plan and have no key, [ask our support team](/enterprise/support). [Pricing](/pricing) shows the plans.
- **A chart that draws.** If you don't have one, start with the [quick start](/docs/getting-started/quick-start).

You keep the packages and the files you have. Going from the trial to a plan changes nothing else in your code.

## Add your key

1. **Find the file that loads FusionCharts.** It is the one with `addDep` or `fcRoot`. The [installation page](/docs/getting-started/quick-start) calls it `fusioncharts.js`.
2. **Add the call** `FusionCharts.options.license()` right after the imports, before anything draws a chart.
3. **Put your key in**, in place of `YOUR_LICENSE_KEY`. Copy the whole key, without spaces around it.
4. **Reload the page.** The mark in the corner should be gone. If you still see it, go to [when the mark is still there](#when-the-mark-is-still-there).

This is the whole file for your framework:

::: javascript
```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
});

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

export default FusionCharts;
```
:::

::: react
```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import ReactFusionCharts from "react-fusioncharts";

FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
});

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, Charts, NovaLightTheme);

export default ReactFC;
```
:::

::: angular
```ts title="fusioncharts.ts"
import { FusionChartsModule } from "angular-fusioncharts";
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
});

FusionChartsModule.fcRoot(FusionCharts, Charts, NovaLightTheme);
```
:::

::: vue
```js title="main.js"
import { createApp } from "vue";
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import VueFusionCharts from "vue-fusioncharts";
import App from "./App.vue";

FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
});

createApp(App).use(VueFusionCharts, FusionCharts, Charts, NovaLightTheme).mount("#app");
```
:::

::: svelte
```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import SvelteFC, { fcRoot } from "svelte-fusioncharts";

FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
});

fcRoot(FusionCharts, Charts, NovaLightTheme);

export default SvelteFC;
```
:::

On a page with script tags, put the same call right after them, before you make a chart:

```html
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
<script>
  FusionCharts.options.license({ key: "YOUR_LICENSE_KEY", creditLabel: false });
</script>
```

The call takes two values, and you need both:

| Value | What it does |
| --- | --- |
| `key` | Your license key, as a text |
| `creditLabel` | Set it to `false`. Otherwise charts show a credit line, even with a valid key |

## What a key covers

Every plan has all the charts and maps, so one key removes the mark from all of them. An older license may name only some products. Then the charts of the other products still work, and still carry the mark. [Licensing](/enterprise/licensing) explains the terms in plain words.

Two products take their key in another way:

- **FusionGrid** has a [license key of its own](/docs/fusiongrid/license).
- **FusionExport** doesn't use the key in your pages when it makes images on your server. You [give it both keys there](/docs/fusionexport/license).

## Keep the key in an environment variable

The key ends up in the code your visitors download, as everything in a web page does. That is how it is meant to work, so you don't have to hide the key.

An environment variable lets you change the key without changing the code, and lets a test server use another key. Most build tools pass a variable to the browser only if its name starts in a certain way:

| Your project uses | Name it | Read it with |
| --- | --- | --- |
| Vite, with or without a framework | `VITE_FUSIONCHARTS_KEY` | `import.meta.env.VITE_FUSIONCHARTS_KEY` |
| Next.js | `NEXT_PUBLIC_FUSIONCHARTS_KEY` | `process.env.NEXT_PUBLIC_FUSIONCHARTS_KEY` |

```js
FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY", // such as import.meta.env.VITE_FUSIONCHARTS_KEY
  creditLabel: false,
});
```

Add the variable to your build server too. If the variable is missing there, the charts on your live site carry the mark, although the ones on your computer don't.

## The key is checked without a connection

FusionCharts checks the license key in the browser and calls no server to do it. Nothing about your site or your visitors is sent to us, and charts work on a closed network.

## When the mark is still there

Go through these causes in order. The first two explain most cases.

| Cause | What to do |
| --- | --- |
| The key is set too late | Make the call before the first chart is drawn, in the file that loads FusionCharts |
| The key has a typing error | Copy the key again, without spaces around it. A wrong key gives no message |
| `creditLabel: false` is missing | Add it. The key alone isn't enough |
| Your browser shows the old page | Reload the page without the cache |
| FusionCharts is loaded twice, for example from npm and the CDN | Keep one copy. Each copy needs the key |
| Your code uses an old setting | Replace `FusionCharts.options.creditLabel = false` with the call above. The old setting only prints a warning |
| The key doesn't cover the product | If only some charts have the mark, ask [support](/enterprise/support) what your key covers |

### The mark appeared without a change in your code

Old releases of FusionCharts had no key. If your page loads `latest` from the CDN, or your `package.json` accepts any newer version, an old project can move to a release that asks for one. Add your key to remove the mark. To choose the moment of the next update yourself, [stay on one version](/docs/getting-started/quick-start#stay-on-one-version).

## Related

```tiles
- [Installation and quick start](/docs/getting-started/quick-start) npm, the CDN or your own server, and a first chart.
- [Troubleshooting](/docs/help/troubleshooting) Other things that can go wrong.
```
