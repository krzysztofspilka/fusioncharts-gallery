---
title: FusionGrid license key
line: Add your key once, before the first grid
search: Add your FusionGrid license key once
description: Add your FusionGrid license key once, before the first grid draws, to take the trial mark off every grid on the page.
---

A license key removes the words "FusionGrid Trial" under your grids. Without a key, FusionGrid has all its features and no time limit, so you can build and test before you buy.

Set the key once, and it covers every grid on the page. FusionGrid has a key of its own. If your page also draws charts with FusionCharts, set [the key for charts](/docs/getting-started/license) as well.

## Add your key

You need the key that came with your plan.

1. **Find the file that loads FusionGrid.** It is the one with `import FusionGrid`, or your page if you use the CDN.
2. **Add the call** after the import, before any code draws a grid.
3. **Put your key in**, in place of `YOUR_LICENSE_KEY`. Copy the whole key, without spaces around it.
4. **Reload the page.** The words under the table should be gone. If they aren't, see [If the trial mark stays](#if-the-trial-mark-stays).

```js title="main.js"
import FusionGrid from "fusiongrid";

FusionGrid.options.license({ key: "YOUR_LICENSE_KEY" });
```

With the CDN, call it in a script after the FusionGrid one:

```html title="index.html"
<script src="https://cdn.fusioncharts.com/fusiongrid/latest/fusiongrid.js"></script>
<script>
  FusionGrid.options.license({ key: "YOUR_LICENSE_KEY" });
</script>
```

FusionGrid doesn't need `creditLabel: false`, which FusionCharts asks for beside its key.

## In a framework

A component can draw a grid before the rest of your code has run. Set the key where you pass FusionGrid to the component:

```js tab="React"
import FusionGrid from "fusiongrid";
import { ReactFusionGrid } from "react-fusiongrid";

FusionGrid.options.license({ key: "YOUR_LICENSE_KEY" });
ReactFusionGrid.fgRoot(FusionGrid);
```

```ts tab="Angular"
import FusionGrid from "fusiongrid";
import { FusionGridModule } from "angular-fusiongrid";

FusionGrid.options.license({ key: "YOUR_LICENSE_KEY" });
FusionGridModule.setFGRoot(FusionGrid);
```

```js tab="Vue"
import FusionGrid from "fusiongrid";
import VueFusionGrid from "vue-fusiongrid";

FusionGrid.options.license({ key: "YOUR_LICENSE_KEY" });
app.use(VueFusionGrid, FusionGrid);
```

## Where a key works

A key contains the addresses it was made for. When you ask for a key, name every address where your page runs, also a test server or a second domain. An address that isn't in the key shows the trial mark.

On your own computer, at `localhost` or `127.0.0.1`, every key works.

Readers can see the key in the code of the page. That is intended, because the key only works for your addresses.

FusionGrid checks the key in the browser and sends no request. The key also works on a network without internet access.

## Set the key with an environment variable

An environment variable lets you change the key without changing a file, and use another key on your test server. Most build tools pass on only the variables whose names start in a certain way:

| Your project uses | Name it | Read it with |
| --- | --- | --- |
| Vite | `VITE_FUSIONGRID_KEY` | `import.meta.env.VITE_FUSIONGRID_KEY` |
| Next.js | `NEXT_PUBLIC_FUSIONGRID_KEY` | `process.env.NEXT_PUBLIC_FUSIONGRID_KEY` |

Add the variable to the settings of your build server too. If it is missing there, the live site shows the trial mark although your own computer doesn't.

## Before a key runs out

A key is valid until a date. In the last 45 days before that date, the browser's console says so when you open your page at `localhost`. Your readers never see that message.

Ask for the new key then, and put it in the place of the old one. The rest of your code stays the same.

## If the trial mark stays

A key that doesn't fit gives no error message. Check these points in order:

1. **The key came too late.** Call `license` before the first `new FusionGrid()`.
2. **The key isn't complete.** Copy it again.
3. **It is a key for another product.** FusionCharts and FusionGrid each have their own.
4. **The address isn't in the key.** Open the page at `localhost`. If the mark is gone there, ask for a key with your address.
5. **The key has run out.** Look at the date that came with it.
6. **FusionGrid is on the page twice.** A copy from npm and one from the CDN each need the key. Keep one of them.

If none of these help, [ask our support team](/enterprise/support). They can tell you what your key covers and until when.

### The mark appeared without a change in your code

The first releases of FusionGrid had no key. A page that loads `latest` from the CDN gets each new release by itself, and so gets one that asks for a key. Add your key, and the mark goes away.

## Related

```tiles
- [FusionCharts license key](/docs/getting-started/license) The key for charts and maps.
- [Your first grid](/docs/fusiongrid/overview) From install to a table on the page.
- [Get help](/docs/help/support) Ask for a new key, or about the one you have.
```
