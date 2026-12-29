---
title: Background and borders
line: Change what stands behind the data
search: Chart backgrounds, borders and pictures
description: Remove the frame around a chart, make its background see-through, or put a color or a picture behind the data.
---

Remove the frame and the background of a chart, or give them your own look. By default, a chart has a background and a thin frame around it.

Remove the frame when the chart is inside a card that already has one. Keep it when the chart stands alone on a plain page.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`. Their names use two areas:

- The **background** is everything behind the chart, up to the frame. Its settings start with `bg`.
- The **canvas** is the area between the axes, where the columns are. Its settings start with `canvas`.

## Remove or change the frame and the background

`showBorder: 0` removes the frame around a chart. `bgAlpha: 0` makes the background see-through, so your page shows behind the chart:

```js example title="Wind and solar power" height=400 try="Frame = showBorder: 0|1" try="Background = bgAlpha: 0|12|30" try="Round corners = borderRadius: 0|12|24"
{
  type: "area2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and solar power in the world",
      subCaption: "Share of all electricity",
      numberSuffix: "%",
      bgColor: "#8A6EFF",
      bgAlpha: 12,
      showBorder: 1,
      borderColor: "#8A6EFF",
      borderThickness: 2,
      borderRadius: 12,
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "2016", value: 5.2 },
      { label: "2018", value: 7 },
      { label: "2020", value: 9.2 },
      { label: "2022", value: 11.9 },
      { label: "2024", value: 15.1 },
    ],
  },
}
```

Press "Off" for the frame and "0" for the background. Only the chart itself is left on the page. These settings style the frame:

| Setting | What it does |
| --- | --- |
| `borderColor` | The color of the frame |
| `borderThickness` | Its width in pixels |
| `borderRadius` | Round corners, in pixels |
| `borderAlpha` | How solid it is, from 0 to 100 |
| `borderDashed: 1` | Makes the line dashed |

### Choose for your page

| Your page | Good choice |
| --- | --- |
| The chart stands alone on a plain page | Keep the frame |
| It sits in a card with a frame | `showBorder: 0` |
| The page or card has a color | `showBorder: 0` and `bgAlpha: 0` |
| Many small charts side by side | `showBorder: 0`, because many frames distract from the data |

> [!TIP]
> Use a strong color with a low `bgAlpha`, such as `12`. It works on light and dark pages. A solid pale color makes the light text of the dark theme unreadable.

## Color only the area behind the data

`canvasBgColor` colors the canvas, which is the area between the axes. The Nova themes make the canvas see-through, so set `canvasBgAlpha` as well:

```js example title="Seafloor on the map" height=380 try="Canvas = canvasBgAlpha: 0|12|30" try="Frame = showCanvasBorder: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How much of the seafloor is mapped",
      numberSuffix: "%",
      showValues: 1,
      yAxisMaxValue: 40,
      canvasBgColor: "#3E92F0",
      canvasBgAlpha: 12,
      showCanvasBorder: 0,
      canvasBorderColor: "#3E92F0",
      canvasBorderThickness: 1,
      paletteColors: "#3E92F0,#12C0DE,#1FBD87,#8A6EFF",
    },
    data: [
      { label: "2020", value: 19 },
      { label: "2022", value: 23.4 },
      { label: "2024", value: 26.1 },
      { label: "2026", value: 28.7 },
    ],
  },
}
```

The color ends at the axes, and the title keeps its plain background. `showCanvasBorder: 1` draws a frame around the canvas. Pie charts and other charts without axes have no canvas, so these settings do nothing there.

To color only some rows of the canvas, see [Grid lines](/docs/customization/grid-lines).

### The canvas of a 3D chart

A 3D chart draws its canvas as a wall behind the columns and a floor under them:

- `showCanvasBg: 1` draws the wall.
- `showCanvasBase: 1` draws the floor.
- `canvasBaseColor` sets the color of the floor.
- `canvasBaseDepth` sets the thickness of the floor.

## Fade from one color to another

Write two colors into `bgColor`, with a comma between them. `bgAngle` sets the direction. At `90`, the first color is at the top. `bgRatio: "80,20"` keeps most of the chart in the first color.

```js
chart: { bgColor: "#FFFFFF,#D8D0FF", bgAngle: 90, bgRatio: "80,20" }
```

The canvas takes two colors in the same way. Its settings are `canvasBgColor` and `canvasBgAngle`.

## Put a picture behind the chart

`bgImage` takes the address of a picture. Any format that a browser can show works, such as SVG or PNG:

```js
chart: { bgImage: "/images/waves.svg", bgImageDisplayMode: "fill", bgImageAlpha: 15 }
```

`bgImageAlpha` makes the picture pale, so the data stays readable. Values from 10 to 20 work for most photos.

`bgImageDisplayMode` sets how the picture fills the chart:

| Mode | What it does |
| --- | --- |
| `none` | Keeps the size of the picture, at the top left |
| `center` | Keeps the size, in the middle |
| `fit` | Shows the whole picture, as large as it can be |
| `fill` | Covers the whole chart and cuts off what is left |
| `stretch` | Covers the chart and changes the shape of the picture |
| `tile` | Repeats the picture |

`bgImageHAlign` and `bgImageVAlign` move the picture to a side. `bgImageScale` changes its size in percent, for the modes that keep the size of the picture.

Store the picture on your own website. Pictures from other websites may be missing in [exported files](/docs/export/in-the-browser).

## Common problems

| What you see | What to do |
| --- | --- |
| `canvasBgColor` changes nothing | Set `canvasBgAlpha` too. The theme makes the canvas see-through |
| Two frames around the chart | Set `showBorder` to `0` |
| A white box on a colored page | Set `bgAlpha` to `0` |
| The text is hard to read on a dark page | Use the dark theme, or a lower `bgAlpha` |
| The picture covers the data | Lower `bgImageAlpha` |

## All background and border settings

```settings column2d
bgColor
bgAlpha
bgAngle
bgRatio
showBorder
borderColor
borderThickness
borderAlpha
borderRadius
canvasBgColor
canvasBgAlpha
canvasBgAngle
showCanvasBorder
canvasBorderColor
canvasBorderThickness
bgImage
bgImageAlpha
bgImageDisplayMode
bgImageScale
```

## Related

```tiles
- [Colors](/docs/customization/colors) The colors of the columns, lines and slices.
- [Spacing](/docs/customization/spacing) The room between the frame and the chart.
- [Logo](/docs/customization/logo) Put your logo in a corner.
```
