---
title: Motion and zoom
line: Charts for readers who want less motion or larger text
search: Charts with less motion and larger text
description: Turn off movement for readers who ask for less of it, and keep charts readable on a page that somebody enlarged.
---

Some readers feel sick when things move on the screen, and many enlarge a page to read it. Their devices tell your page about both. A chart doesn't react by itself, so your code has to.

| If your chart | Do this |
| --- | --- |
| Animates when it draws, which is the default | [Turn the animation off](#respect-the-wish-for-less-motion) for readers who ask for less motion |
| Gets new points by itself | [Add a pause button](#give-live-charts-a-pause-button) |
| Is on a page that readers can zoom | [Test it at 400 percent](#zoom-in-to-400-percent) |
| Is used on phones | [Make its targets large enough](#small-screens-and-fingers) |

## Respect the wish for less motion

Every system has a switch for less movement, and the browser reports it as `prefers-reduced-motion`. Read it, and set `animation`:

```js
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const chart = { theme: "nova-light", caption: "Hours of sleep a day", animation: calm ? 0 : 1 };
```

Readers lose no facts, because the finished chart is the same. To do this for all charts at once, put it in [a small theme](/docs/customization/animation#respect-readers-who-want-less-motion).

To test it without changing your system:

1. Open the developer tools of Chrome and choose the Rendering tab.
2. Choose "Emulate CSS media feature prefers-reduced-motion".
3. Reload the page. The chart should appear at once.

## Give live charts a pause button

A [live chart](/docs/interactivity/live-data) updates by itself. WCAG says that people must be able to [stop such information](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) when it is beside other content. Add a button:

```html
<button type="button" id="pause">Pause</button>
```

```js
let paused = false;
const button = document.getElementById("pause");

button.addEventListener("click", () => {
  paused = !paused;
  button.textContent = paused ? "Go on" : "Pause";
});

setInterval(() => {
  if (!paused) chart.feedData(`label=${time()}&value=${latest()}`);
}, 1000);
```

`time` and `latest` stand for your own functions. While the chart is paused, new points are left out. If they matter, keep them in a list and send them when the reader goes on.

If the chart [asks your server](/docs/interactivity/live-data#let-the-chart-ask-your-server) by itself, call `chart.stopUpdate()` and `chart.restartUpdate()` instead.

- **Start paused for readers who want less motion.** Set `paused` from `calm`, and give the button the matching word.
- **Update less often.** One new point every ten seconds is easier to follow than ten a second.
- **Don't let anything flash.** Flashing can cause seizures, and WCAG has a [limit of three flashes a second](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html). Show an alarm with a color and a word.

## Zoom in to 400 percent

Readers zoom a page with Ctrl or Cmd and the plus key. Nearly all charts are drawn with vectors, so their text and lines stay sharp at any size. The room gets smaller: at 400 percent, a window that is 1,280 pixels wide has room for 320.

WCAG has two rules for this:

| Rule | What it asks for |
| --- | --- |
| [1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) | Text can be read at 200 percent |
| [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | At a width of 320 pixels, nobody has to scroll in two directions |

The second rule makes an exception for content that needs two dimensions, such as maps and diagrams. The page around the chart has no such exception.

1. **Let the chart follow the page** with `width: "100%"`.
2. **Don't lock the zoom.** Leave `user-scalable=no` and `maximum-scale` out of the `viewport` tag.
3. **Zoom to 200 and to 400 percent,** or make the window 320 pixels wide.
4. **Look for text that is cut off,** and for labels that overlap.
5. **Show less where there is little room.**

This chart shows step 5. Press "At 400 percent" to see it in a width of 320 pixels:

```js example title="Mountains on an enlarged page" height=440 try="Chart = type: bar2d|column2d"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Highest mountains",
      subcaption: "One for each continent, in meters",
      formatNumberScale: 0,
      showValues: 1,
      showYAxisValues: 0,
      numDivLines: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
      { label: "Antarctica", value: 4892 },
      { label: "Oceania", value: 4884 },
    ],
  },
  actions: {
    "At 400 percent": (chart) => chart.resizeTo(320, 440),
    "At 100 percent": (chart) => chart.resizeTo("100%", 440),
  },
}
```

The chart stays readable at 320 pixels for three reasons:

- Bars give each long name a line of its own.
- The values are on the bars, so the axis and its grid lines are turned off.
- The title is short.

[Show less on small screens](/docs/customization/size#show-less-on-small-screens) changes such settings by the width of the page. It works for zoom as well, because a zoomed page is a narrow page to the browser. If the chart doesn't shrink, see [When a chart grows but never shrinks](/docs/customization/size#when-a-chart-grows-but-never-shrinks).

## Follow the reader's text size

Some readers set a larger text size in their browser and don't zoom. Pages that measure text in `rem` follow that size. Charts measure in pixels unless you give them `rem`.

Most font settings take `rem`. Put them into a theme of your own, and add it to Nova:

```js title="readable-theme.js"
const root = parseFloat(getComputedStyle(document.documentElement).fontSize);

FusionCharts.register("theme", {
  name: "readable",
  theme: {
    base: {
      chart: {
        captionFontSize: "1.125rem",
        subCaptionFontSize: "0.875rem",
        labelFontSize: "0.8125rem",
        xAxisNameFontSize: "0.8125rem",
        yAxisNameFontSize: "0.8125rem",
        yAxisValueFontSize: "0.75rem",
        valueFontSize: "0.8125rem",
        legendItemFontSize: Math.round(root * 0.875),
      },
    },
  },
});

const chart = { theme: "nova-light,readable" };
```

These are the sizes of Nova Light, written in `rem`. At the normal text size nothing changes. At a larger one, all text of the chart grows with the page. The legend takes plain numbers only, so the code computes that size.

`baseFontSize` alone doesn't work here. Nova sets a size for each part, and those sizes win.

## Small screens and fingers

- **Make targets large enough.** WCAG asks for [24 by 24 pixels](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) for things people tap, or for enough space around them. Markers are smaller, so raise `anchorRadius` on charts people click. A radius of 12 gives 24 pixels.
- **Offer a button for each gesture.** Not everyone can drag a point or a range. A number field beside a [draggable chart](/docs/charts/draggable) does the same.
- **Don't lock a page to portrait.** Some people have their device mounted on a wheelchair and can't turn it.

## Common problems

| What you see | What to do |
| --- | --- |
| The chart still animates | `animationDuration: 0` doesn't turn it off, `animation: 0` does. And a setting in your data wins over one in a theme |
| The chart ignores a change of the system | Your code reads the wish once. Listen for `change` on the `matchMedia` object, and update the chart |
| Labels overlap when zoomed | Use bars, or show every second label with `labelStep: 2` |
| Text is cut off at the side | The element around the chart has a fixed width. Give it `100%` |
| The page scrolls sideways | A flex or grid box refuses to shrink. Give it `min-width: 0` |

## Related

```tiles
- [Animation](/docs/customization/animation) Every kind of motion, and how to set it.
- [Size and responsive charts](/docs/customization/size) Charts that follow the page.
- [Live data](/docs/interactivity/live-data) Points that arrive while you watch.
- [Fonts](/docs/customization/fonts) Size and style of each part.
```
