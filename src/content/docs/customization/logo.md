---
title: Logo
line: Put your logo on a chart
search: Add your logo or a watermark to a chart
description: Put your logo on a chart, choose its corner and size, link it to your website, or use it as a watermark.
---

Put your own logo on a chart, so people can see where the chart comes from. The logo is also in the file when a reader saves the chart.

Use a logo on charts that people copy into other documents. On charts inside your own app, readers already know the source.

You need a chart on your page and a picture of your logo, such as an SVG file. All settings here go into `chart`, inside `dataSource`.

## Add your logo

`logoURL` takes the address of the picture. `logoPosition` sets its place:

```js example title="Vitamin C in fruit" height=400 try="Corner = logoPosition: TL|TR|BR" try="Size = logoScale: 70|100|150" try="Opacity = logoAlpha: 30|100"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Vitamin C in 100 grams of fruit",
      numberSuffix: " mg",
      showValues: 1,
      yAxisMaxValue: 260,
      logoURL: "/favicon.svg",
      logoPosition: "TR",
      logoScale: 100,
      logoAlpha: 100,
      paletteColors: "#1FBD87,#C99A1E,#F0722A,#F0507A,#8A6EFF",
    },
    data: [
      { label: "Guava", value: 228 },
      { label: "Kiwifruit", value: 92.7 },
      { label: "Papaya", value: 60.9 },
      { label: "Orange", value: 53.2 },
      { label: "Pineapple", value: 47.8 },
    ],
  },
}
```

The logo appears in the corner that you chose. If you see no logo, open the address in a browser tab to check it. `logoPosition` takes these values:

| Value | Place |
| --- | --- |
| `TL` | Top left, the default |
| `TR` | Top right |
| `BL` | Bottom left |
| `BR` | Bottom right |
| `CC` | In the middle |

The logo has the size of its file. `logoScale` changes the size in percent, so `50` makes the logo half as large. An SVG file stays sharp at any size. Use a PNG file at its own size or smaller.

`logoAlpha` sets how solid the logo is, from 0 to 100. A value around `60` keeps the attention on the data.

> [!TIP]
> Keep the file on your own website. A picture from another website can be missing in [exported files](/docs/export/in-the-browser).

## Move the logo away from the edge

The logo touches the edge of the chart. `logoLeftMargin` moves it to the right, and `logoTopMargin` moves it down, in pixels. For a logo on the right or at the bottom, use negative numbers:

```js
chart: { logoURL: "/logo.svg", logoPosition: "TR", logoLeftMargin: -16, logoTopMargin: 16 }
```

The chart keeps no space free for the logo. If it covers something, raise `chartTopMargin` or another [margin](/docs/customization/spacing).

## Make the logo a link

`logoLink` opens a page when a reader clicks the logo. Put `n-` in front of the address to open it in a new tab:

```js
chart: { logoURL: "/logo.svg", logoLink: "n-https://example.com" }
```

## Use a pale logo as a watermark

A watermark is a large, pale logo in the middle of the chart. It is over the columns, so keep `logoAlpha` low:

```js
chart: { logoURL: "/logo.svg", logoPosition: "CC", logoScale: 300, logoAlpha: 8 }
```

## Remove the FusionCharts mark

The small text at the bottom left of a chart belongs to the trial version. It disappears when you add [your license key](/docs/getting-started/license).

## Put the logo on every chart

Write the logo settings into [your own theme](/docs/themes/create-your-own). Every chart with that theme then has the logo. To leave it out of one chart, set `logoURL: ""` there.

## Common problems

| What you see | What to do |
| --- | --- |
| No logo | Open the address in a browser tab. If you see no picture there, the address is wrong |
| The logo covers the title or the menu button | Choose another corner, or raise `chartTopMargin` |
| The logo is too large | Set a lower `logoScale`, such as `30` |
| The logo is missing in a saved file | Keep the picture on the same website as the chart |
| The logo is hard to see on a dark page | Use a file that works on both, or set another `logoURL` in your dark theme |

## All logo settings

```settings column2d
logoURL
logoPosition
logoScale
logoAlpha
logoLeftMargin
logoTopMargin
logoLink
```

## Related

```tiles
- [Background and borders](/docs/customization/background-and-borders) Put a picture behind the whole chart.
- [Annotations](/docs/customization/annotations) Draw shapes and text at any place.
- [Create your own theme](/docs/themes/create-your-own) Add the logo to every chart at once.
```
