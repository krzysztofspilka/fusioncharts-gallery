---
title: Keyboard
line: Move through a chart without a mouse
search: Use a chart with the keyboard alone
description: Move through a chart without a mouse. Every key, the order of the stops, and how to show where the focus is.
---

With the accessibility extension, readers can use a chart with the keyboard alone. Tab reaches the chart, and the arrow keys move through its points. Enter does what a click does.

This page has [every key](#all-keys), and four additions you make yourself:

- [the order of the stops](#keep-the-order-of-your-page) on your page
- [a visible focus](#show-where-the-focus-is)
- [tooltips](#open-the-tooltip-with-the-keyboard) that open with keys
- [detail charts](#drill-down-without-a-mouse) that take the focus

Before you start, [set up the extension](/docs/accessibility/overview#set-it-up). Maps and FusionStock have [no stops of their own](#charts-without-keys).

## The stops in a chart

A stop is a place where Tab halts. This chart has all four kinds:

```js parts title="The stops in a chart" height=440
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nepal's wild tigers",
      subcaption: "Against the goal of 250",
      xAxisName: "Year",
      yAxisName: "Tigers",
      exportEnabled: 1,
      showValues: 1,
      paletteColors: "#8A6EFF,#F0722A",
    },
    categories: [
      { category: [{ label: "2009" }, { label: "2013" }, { label: "2018" }, { label: "2022" }, { label: "2026" }] },
    ],
    dataset: [
      { seriesName: "Goal", data: [{ value: 250 }, { value: 250 }, { value: 250 }, { value: 250 }, { value: 250 }] },
      { seriesName: "Counted", data: [{ value: 121 }, { value: 198 }, { value: 235 }, { value: 355 }, { value: 429 }] },
    ],
  },
}
---
- 40,40 **The chart** A screen reader says what the chart is about.
- 121,245 **The points** Tab stops at the first one. Arrow keys go on from there.
- 306,385 [The legend](/docs/customization/legend) Tab stops at the first entry. Arrow keys reach the others.
- 700,18 [The export button](/docs/customization/toolbar) Enter opens its menu.
```

A chart without a legend or a menu has fewer stops. A [detail chart](/docs/interactivity/drill-down) has one more, its back button.

## All keys

| Where you are | Key | What it does |
| --- | --- | --- |
| Anywhere | Tab | Goes to the next stop |
| Anywhere | Shift and Tab | Goes one stop back |
| A chart with one series | Any arrow | Goes to the next or the previous point, and from the last to the first |
| A chart with several series | Left, right | Moves along the series, and stops at its ends |
| A chart with several series | Up, down | Moves to the same place in another series |
| A heat map | Any arrow | Moves to the next cell in that direction |
| A point | Enter or Space | Does what a click does |
| The legend | Any arrow | Goes to another entry |
| The legend | Enter or Space | Hides the series, or shows it again |
| The export button | Enter or Space | Opens the menu |
| The export menu | Up, down | Moves through the menu |
| The export menu | Enter or Space | Saves the file |
| The export menu | Esc | Closes the menu, and goes back to the button |
| The range of a heat map | Left, right | Moves the end of the range |
| The back button | Enter | Returns from the detail chart |

- Enter on a point fires `dataPlotClick` and opens its link. A pie slice pulls out. You write no code for this.
- The arrow keys skip points without a value.
- In a stacked chart, the up arrow goes to the series above, as it is drawn.
- In the export menu, Tab doesn't leave the menu. Press Esc first.

## Keep the order of your page

Readers expect Tab to follow the page from top to bottom. The extension numbers its stops from 1 to 5, and a browser visits numbered stops before all others. So Tab goes to the chart first, even when links stand above it. With two charts on a page, Tab jumps between them.

The function `keepPageOrder` does three jobs:

- gives each stop its place in the order of the page
- adds the stop at the first point of line and area charts, which Tab would otherwise go past
- lets Tab leave the export button after the chart is drawn again, for example after a resize

Add the function to every chart with an export menu, also on a page without links:

```js title="keep-page-order.js"
export function keepPageOrder(box) {
  const fix = () => {
    const points = [...box.querySelectorAll('svg [role="img"]')].filter((point) => point.checkVisibility());
    if (points.length && points.every((point) => point.tabIndex < 0)) points[0].setAttribute("tabindex", "0");

    for (const part of box.querySelectorAll("[tabindex]")) {
      if (part.tabIndex > 0) part.setAttribute("tabindex", "0");
    }
  };

  // Lets Tab move on from the export button.
  box.addEventListener(
    "keydown",
    (event) => {
      const onExportButton = event.target.matches('[class$="toolbar"] > [class$="button"]');
      if (event.key === "Tab" && onExportButton) event.stopPropagation();
    },
    true,
  );

  new MutationObserver(fix).observe(box, { subtree: true, attributes: true, attributeFilter: ["tabindex"] });
  fix();
}
```

1. **Save the function** in a file of your project, or paste it into your script without the word `export`.
2. **Call it once** with the element that contains the chart, before or after `render()`.

::: javascript
```js
chart.render();
keepPageOrder(document.getElementById("chart"));
```
:::

::: react
```jsx
const box = useRef(null);
useEffect(() => keepPageOrder(box.current), []);

return <div ref={box}><ReactFC {...options} /></div>;
```
:::

::: angular
```ts
box = viewChild.required<ElementRef<HTMLElement>>("box");

constructor() {
  afterNextRender(() => keepPageOrder(this.box().nativeElement));
}
```

Put `#box` on the element around the chart: `<div #box>…</div>`.
:::

::: vue
```js
const box = useTemplateRef("box");
onMounted(() => keepPageOrder(box.value));
```

Put `ref="box"` on the element around the chart.
:::

::: svelte
```svelte
<div use:keepPageOrder>…</div>
```
:::

3. **Test it.** Click on the page above the chart, and press Tab until you are past the chart. Tab should go from the link above into the chart, and then to the link below. With an export menu, also change the width of the window. Then open the menu with Enter and close it with Esc. The next Tab should move on.

The function keeps watching the chart, because a chart numbers its stops again each time it is drawn. All keys work as in the table above.

## Show where the focus is

Readers who use keys need to see which part has the focus. The browser draws a thin ring, which is hard to see on a colored column. This rule draws a thick dark outline along the shape itself, so a slice gets the outline of a slice:

```css
#chart [role="img"]:focus-visible {
  outline: none;
  stroke: #1F2333;
  stroke-width: 3px;
  stroke-opacity: 1;
}
```

`:focus-visible` shows the outline to people who use keys, and not after a mouse click. On a dark chart, use a light color such as `#FFFFFF`.

The chart as a whole and its buttons need a ring instead of an outline:

```css
#chart svg:focus-visible,
#chart [role="button"]:focus-visible {
  outline: 3px solid #D9480F;
  outline-offset: 2px;
}
```

Both colors need a contrast of 3 to 1 or more against what is around them. [Color and contrast](/docs/accessibility/color-and-contrast#the-numbers-to-reach) explains the ratio.

## Open the tooltip with the keyboard

Tooltips open for the mouse. The focus alone doesn't open them, although a screen reader still speaks the value. For people who see the chart and use keys, this code sends the focus to the chart as a mouse move:

```js
const box = document.getElementById("chart");

const point = (types) => (event) => {
  if (event.target.getAttribute("role") !== "img") return;
  const { left, top, width, height } = event.target.getBoundingClientRect();
  const at = { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 };
  for (const type of types) event.target.dispatchEvent(new MouseEvent(type, at));
};

box.addEventListener("focusin", point(["mouseover", "mousemove"]));
box.addEventListener("focusout", point(["mouseout"]));
```

The code doesn't work on funnels. For a funnel, and for any chart where the exact number matters, [show the values](/docs/customization/values) on the chart.

## Drill down without a mouse

Enter on a point with a [link](/docs/interactivity/drill-down) opens the detail chart. The first chart then leaves the page, and the focus is lost with it. Move the focus to the new chart once it is drawn, and do the same on the way back:

```js
let move = false;

new FusionCharts({
  // your options
  events: {
    linkedItemOpened: () => { move = true; },
    linkedItemClosed: () => { move = true; },
    renderComplete() {
      if (move) document.querySelector("#chart svg").focus();
      move = false;
    },
  },
}).render();
```

A detail chart takes over the events of the first chart, so you write them once. A screen reader then speaks the name of the new chart.

## Charts without keys

Maps and FusionStock have no stops, and neither do some rarer chart types. The [list of types](/docs/accessibility/screen-readers#chart-types-with-sentences) names the ones that have them.

For the others, offer the same actions elsewhere on the page:

- a list of links that opens the same pages as a click on a map
- a row of buttons that [picks the months](/docs/fusionstock/time-navigator) of a time series

## Common problems

| What you see | What to do |
| --- | --- |
| Tab doesn't stop at the chart | Set `accessibility: 1`, and load [the extension](/docs/accessibility/overview#set-it-up) |
| Tab stops at a line chart, but not at its points | Add [`keepPageOrder`](#keep-the-order-of-your-page) |
| Tab jumps up to the chart from the end of the page | The same function solves it |
| Tab stays in the open export menu | Press Esc first |
| Tab stays on the export button | Add [`keepPageOrder`](#keep-the-order-of-your-page) |
| The focus is there, but nobody sees it | A CSS reset took the ring away. Add [a style of your own](#show-where-the-focus-is) |
| Safari on a Mac goes past the links around the chart | Press Option and Tab. Or turn on "Press Tab to highlight each item on a webpage" in the advanced settings of Safari |

## Related

```tiles
- [Screen readers](/docs/accessibility/screen-readers) What people hear at each stop.
- [Test your charts](/docs/accessibility/test-your-charts) A test that presses the keys for you.
- [Drill-down](/docs/interactivity/drill-down) Charts that open a detail chart.
- [Events](/docs/interactivity/events) What the chart tells your code.
```
