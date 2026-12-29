---
title: FusionGrid in React, Angular and Vue
line: A component for each framework
search: A data grid for React, Angular and Vue
description: Draw a FusionGrid with the component made for your framework, update it with new rows, and listen to its events.
---

FusionGrid has a component for three frameworks. The component draws the grid when its element is on the page, and passes new rows on to it. In React and Angular, the grid goes when the element goes. In Vue, your component [calls `dispose()` itself](#vue).

| Framework | Package |
| --- | --- |
| React | `react-fusiongrid` |
| Angular | `angular-fusiongrid` |
| Vue 3 | `vue-fusiongrid` |

For Svelte or another framework, [draw the grid yourself](#svelte-and-everything-else) in four steps.

The options and methods of the grid are the same in every framework, so all other pages about FusionGrid apply too. If you are new to the grid, read [Your first grid](/docs/fusiongrid/overview) for the schema and the table.

Every example on this page draws a small table of peaks, which readers can sort by its headers.

## React

Install the grid and the component:

```bash tab="npm"
npm install fusiongrid react-fusiongrid
```

```bash tab="pnpm"
pnpm add fusiongrid react-fusiongrid
```

```bash tab="yarn"
yarn add fusiongrid react-fusiongrid
```

Then draw the grid:

1. Import FusionGrid with its stylesheet, and the component.
2. Pass FusionGrid to the component with `fgRoot`, once for the whole app.
3. Make the table and the options **outside** your component. Inside it, every render would build them again.
4. Return `ReactFusionGrid` with a height.

```jsx title="PeaksGrid.jsx"
import FusionGrid from "fusiongrid";
import { ReactFusionGrid } from "react-fusiongrid";
import "fusiongrid/dist/fusiongrid.css";

ReactFusionGrid.fgRoot(FusionGrid);

const schema = [{ name: "Peak" }, { name: "Height (m)", type: "number" }];
const data = [
  ["Everest", 8849],
  ["Aconcagua", 6961],
  ["Denali", 6190],
];
const table = new FusionGrid.DataStore().createDataTable(data, schema);

const config = {
  columns: [
    { field: "Peak", width: "60%" },
    { field: "Height (m)", width: "40%" },
  ],
  defaultColumnOptions: { sortable: true },
};

export function PeaksGrid() {
  return <ReactFusionGrid width="100%" height={300} data={table} config={config} />;
}
```

These are all the props of `ReactFusionGrid`:

| Prop | What it takes |
| --- | --- |
| `data` | The table from `createDataTable` |
| `config` | The grid's [options](/docs/fusiongrid/options). Always pass an object, even an empty one |
| `width` and `height` | A number of pixels, or any CSS size |
| `className` | A class for the grid's box |
| `onRender` | A function that gets the grid before it first draws |

### Listen to events and call methods

`onRender` gets the grid. Use it to listen to [events](/docs/fusiongrid/events-and-methods), and to keep the grid for its methods. It runs once, before the first drawing, so your code misses no event.

```jsx
const gridRef = useRef(null);

return (
  <ReactFusionGrid
    height={300}
    data={table}
    config={config}
    onRender={(grid) => {
      gridRef.current = grid;
      grid.on("rowClicked", (event, row) => console.log(row.rowData));
    }}
  />
);
```

For a function that needs no details, use a prop named `fgEvent-` and the event, such as `fgEvent-pageChanged`. It runs your function without arguments.

### Show new rows

`ReactFusionGrid` compares its props with those of the last render. A new table in `data` replaces the rows. In `config`, a new value for these parts changes the grid in place:

| Part of `config` | What changes in place |
| --- | --- |
| `columns` | The columns |
| `layout` | The layout of the grid |
| `rowOptions` | `rowHeight` |
| `pagination` | `showRecordCount`, and turning pages off |

Everything else counts only when the grid is made, such as `defaultColumnOptions` or turning pages on. A new page size or row style in `config` has no effect either. To change one of these, give the component a new `key`, and React draws a new grid.

Two of them also have a method on the grid from `onRender`: `setPageSize()` and `setRowOptions("style", …)`.

When the rows come from your server, build the table with `useMemo`, so that it only changes with the rows:

```jsx title="PeaksGrid.jsx"
export function PeaksGrid({ rows }) {
  const table = useMemo(() => new FusionGrid.DataStore().createDataTable(rows, schema), [rows]);
  return <ReactFusionGrid width="100%" height={300} data={table} config={config} />;
}
```

> [!NOTE]
> The package names React 17 and 18, so npm stops the install next to React 19. Add `--legacy-peer-deps` to the command. The component draws and updates there in the same way.

### Next.js

FusionGrid needs the browser, so the server can't draw it. Load your component with `next/dynamic` and `ssr: false`, from a file that starts with `"use client"`.

## Angular

Install the grid and the component:

```bash
npm install fusiongrid angular-fusiongrid
```

Add the stylesheet to `styles` in `angular.json`:

```json title="angular.json"
"styles": ["src/styles.css", "node_modules/fusiongrid/dist/fusiongrid.css"]
```

Then import the module in your component. Call `setFGRoot` at the top of the file, because it has to run before the first grid draws.

```ts title="peaks-grid.component.ts"
import { Component } from "@angular/core";
import FusionGrid from "fusiongrid";
import { FusionGridModule } from "angular-fusiongrid";

FusionGridModule.setFGRoot(FusionGrid);

const schema = [{ name: "Peak" }, { name: "Height (m)", type: "number" }];
const data = [
  ["Everest", 8849],
  ["Aconcagua", 6961],
  ["Denali", 6190],
];

@Component({
  selector: "app-peaks-grid",
  imports: [FusionGridModule],
  template: `
    <fusion-grid
      style="height: 300px"
      [dataTable]="table"
      [gridConfig]="config"
      (initialized)="onReady($event.grid)"
    ></fusion-grid>
  `,
})
export class PeaksGridComponent {
  table = new FusionGrid.DataStore().createDataTable(data, schema);

  config = {
    columns: [
      { field: "Peak", width: "60%" },
      { field: "Height (m)", width: "40%" },
    ],
    defaultColumnOptions: { sortable: true },
  };

  onReady(grid: any) {
    grid.on("rowClicked", (event: any, row: any) => console.log(row.rowData));
  }
}
```

The element is called `fusion-grid`, and takes its height from its `style`.

| Name | What it is |
| --- | --- |
| `[dataTable]` | The table from `createDataTable`. A new one replaces the rows |
| `[gridConfig]` | The grid's [options](/docs/fusiongrid/options). A new object changes the [same parts as in React](#show-new-rows) |
| `(initialized)` | Hands you the grid as `$event.grid`, for its events and methods |

Some events have an output of their own, such as `(recordClicked)` and `(headerClicked)`. They pass the details in `$event.data`. Listen to all other events on the grid itself, as `onReady` does with `rowClicked`.

If your app is built from modules and not from standalone components, add `FusionGridModule` to the `imports` of the module.

## Vue

Install the grid and the component:

```bash
npm install fusiongrid vue-fusiongrid
```

Register the component once, and every template in your app can use it. Pass FusionGrid to `use` as the second argument.

```js title="main.js"
import { createApp } from "vue";
import FusionGrid from "fusiongrid";
import VueFusionGrid from "vue-fusiongrid";
import "fusiongrid/dist/fusiongrid.css";
import App from "./App.vue";

createApp(App).use(VueFusionGrid, FusionGrid).mount("#app");
```

If only one page needs a grid, register the component on that page. The code of the grid then loads with that page:

```js
import FusionGrid from "fusiongrid";
import { fusionGridComponent } from "vue-fusiongrid";

const VueFusiongrid = fusionGridComponent(FusionGrid);
```

In your component, put the table in an object with a `data` key:

```vue title="PeaksGrid.vue"
<script setup>
import { onBeforeUnmount, shallowReactive } from "vue";
import FusionGrid from "fusiongrid";

const schema = [{ name: "Peak" }, { name: "Height (m)", type: "number" }];
const toTable = (rows) => new FusionGrid.DataStore().createDataTable(rows, schema);

const dataSource = shallowReactive({
  data: toTable([
    ["Everest", 8849],
    ["Aconcagua", 6961],
    ["Denali", 6190],
  ]),
});

const config = {
  columns: [
    { field: "Peak", width: "60%" },
    { field: "Height (m)", width: "40%" },
  ],
  defaultColumnOptions: { sortable: true },
};

let grid;
const keepGrid = (made) => (grid = made);
const onRowClicked = (event, row) => console.log(row.rowData);

onBeforeUnmount(() => grid?.dispose());
</script>

<template>
  <vue-fusiongrid
    :width="600"
    :height="300"
    :dataSource="dataSource"
    :config="config"
    :getFGInstance="keepGrid"
    @rowClicked="onRowClicked"
  />
</template>
```

To change the rows, set `dataSource.data` to a new table. `shallowReactive` lets Vue notice the new table without looking into its rows.

Keep the `onBeforeUnmount` line. The component takes its element off the page, but it doesn't call `dispose()` on the grid. That line does.

| Prop | What it takes |
| --- | --- |
| `dataSource` | An object that holds the table in `data` |
| `config` | The grid's [options](/docs/fusiongrid/options). A new value changes the [same parts as in React](#show-new-rows) |
| `width` and `height` | Numbers of pixels |
| `getFGInstance` | A function that gets the grid, for its methods |

Clicks and page changes are events of the component, so `@rowClicked` works in the template. For the others, such as `rowSelected`, call `grid.on()` on the grid that `keepGrid` got.

## Svelte and everything else

These steps work in any framework that tells you when an element appears and when it leaves:

1. Wait until the element is on the page.
2. Make the table and the grid, and call `render()`.
3. For new rows, call `grid.setDataTable()` with a new table.
4. Call `grid.dispose()` when the element goes.

```svelte title="PeaksGrid.svelte"
<script>
  import { onMount } from "svelte";
  import "fusiongrid/dist/fusiongrid.css";

  let box;

  onMount(() => {
    let grid;
    let gone = false;

    import("fusiongrid").then(({ default: FusionGrid }) => {
      if (gone) return;
      const table = new FusionGrid.DataStore().createDataTable(
        [["Everest", 8849], ["Aconcagua", 6961]],
        [{ name: "Peak" }, { name: "Height (m)", type: "number" }],
      );
      grid = new FusionGrid(box, table, { defaultColumnOptions: { sortable: true } });
      grid.render();
    });

    return () => {
      gone = true;
      grid?.dispose();
    };
  });
</script>

<div bind:this={box} style="height: 300px"></div>
```

FusionGrid reads `window` as soon as it is imported. The `import()` inside `onMount` runs only in the browser, so the server never loads it.

## TypeScript

FusionGrid and its React and Vue components come without types. This file tells TypeScript to accept them:

```ts title="src/fusiongrid.d.ts"
declare module "fusiongrid";
declare module "react-fusiongrid";
declare module "vue-fusiongrid";
```

## Common problems

| What you see | What to do |
| --- | --- |
| An empty box | Give the component a height. In Angular, set it in the element's `style` |
| No lines or colors | Import `fusiongrid/dist/fusiongrid.css`. In Angular, add it to `angular.json` |
| "window is not defined" | The grid was loaded on the server. Load it in the browser alone, as shown for Next.js and Svelte |
| `Please Configure the fusion Grid` in Angular | `setFGRoot` ran too late or not at all |
| The grid jumps back to its first row while you type elsewhere | The table is built again on every render. Move it out of the component, or keep it with `useMemo` |
| A changed option has no effect | Only what [Show new rows](#show-new-rows) lists can change in place |

## Related

```tiles
- [Update rows](/docs/fusiongrid/update) Add, change and remove rows without drawing again.
- [Events and methods](/docs/fusiongrid/events-and-methods) What the grid tells you, and what you can ask of it.
- [Charts in React](/docs/frameworks/react) The same setup for FusionCharts.
```
