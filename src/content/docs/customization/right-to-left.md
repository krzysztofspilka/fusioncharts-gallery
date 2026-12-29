---
title: Right-to-left text
line: Charts that read from right to left
search: Right-to-left charts in Arabic and Hebrew
description: Draw a chart in Arabic, Hebrew or Persian, with units and dates in the right order and a layout that reads from right to left.
---

Arabic, Hebrew and Persian read from right to left. This page shows how to draw a FusionCharts chart for a page in such a language, with every unit, date and axis on the side readers expect.

The browser joins and orders the letters, so titles and labels in one language are right without any setting. You take care of the rest:

| What | Do you have to do something? |
| --- | --- |
| Titles and labels in one language | No |
| The unit beside a number | Yes, [set `hasRTLText`](#put-the-unit-on-the-left-of-the-number) |
| Text that mixes in digits or Latin words | Yes, [wrap it in two marks](#fix-text-with-digits-or-latin-words) |
| The sides of the chart | Yes, [mirror the layout](#mirror-the-layout). `dir="rtl"` on your page doesn't change a chart |
| Tooltips | Yes, [set their direction](#set-the-direction-of-tooltips) |

If you only need a title or a few labels in Arabic, write them as text and skip this page.

The chart below shows the highest peak on every continent, in meters. The first entry stands on the right, next to the value axis. Turn `hasRTLText` off to see the unit move to the other side of the numbers on the axis.

```js example title="أعلى قمة في كل قارة" height=420 try="hasRTLText = hasRTLText: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "أعلى قمة في كل قارة",
      captionAlignment: "right",
      yAxisPosition: "right",
      hasRTLText: 1,
      numberSuffix: "م ",
      formatNumberScale: 0,
      plotToolText: "<div dir='rtl'>$label: <span dir='ltr'>$dataValue</span></div>",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "أوقيانوسيا", value: 4884 },
      { label: "أنتاركتيكا", value: 4892 },
      { label: "أوروبا", value: 5642 },
      { label: "أفريقيا", value: 5895 },
      { label: "أمريكا الشمالية", value: 6190 },
      { label: "أمريكا الجنوبية", value: 6961 },
      { label: "آسيا", value: 8849 },
    ],
  },
  actions: {
    "עברית": (chart) => {
      const names = ["אוקיאניה", "אנטארקטיקה", "אירופה", "אפריקה", "צפון אמריקה", "דרום אמריקה", "אסיה"];
      const { chart: settings, data } = chart.getJSONData();
      chart.setJSONData({
        chart: { ...settings, caption: "הפסגה הגבוהה ביותר בכל יבשת", numberSuffix: "מ׳ " },
        data: data.map(({ value }, i) => ({ label: names[i], value })),
      });
    },
  },
}
```

Three settings make this layout. `yAxisPosition` moves the axis, `captionAlignment` moves the title, and `hasRTLText` puts the unit in its place. The data does the rest: it is listed backwards, because FusionCharts draws the first entry on the left.

## Draw a right-to-left chart

You need a page with `lang` and `dir="rtl"` on its `html` element, and a local web server.

1. Save the two functions as `rtl.js`.
2. Save the page as `index.html`, in the same folder.
3. Write your data in reading order, with the first entry first. `mirror` turns it around.
4. Wrap each text that contains a digit or a Latin word in `rtl()`.
5. Open the page through your web server.

```js title="rtl.js"
// Keeps the parts of a mixed text, such as "21 يونيو", in right-to-left order.
export const rtl = (text) => `\u2067${text}\u2069`;

// Returns the data source of a column, line or area chart, turned around.
export function mirror({ chart, data, categories, dataset, ...rest }) {
  return {
    ...rest,
    chart: { hasRTLText: 1, yAxisPosition: "right", captionAlignment: "right", toolbarHAlign: "left", ...chart },
    ...(data && { data: [...data].reverse() }),
    ...(categories && { categories: categories.map(({ category }) => ({ category: [...category].reverse() })) }),
    ...(dataset && { dataset: dataset.map((series) => ({ ...series, data: [...series.data].reverse() })).reverse() }),
  };
}
```

```html title="index.html"
<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>طول النهار في أربع مدن</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <div id="chart"></div>
    <script type="module">
      import { mirror, rtl } from "./rtl.js";

      const cities = ["ترومسو", "ستوكهولم", "روما", "سنغافورة"];

      new FusionCharts({
        type: "mscolumn2d",
        renderAt: "chart",
        width: "100%",
        height: 420,
        dataFormat: "json",
        dataSource: mirror({
          chart: { theme: "nova-light", caption: "طول النهار في أربع مدن", subCaption: "بالساعات" },
          categories: [{ category: cities.map((label) => ({ label })) }],
          dataset: [
            { seriesName: rtl("21 يونيو"), data: [{ value: 24 }, { value: 18.6 }, { value: 15.2 }, { value: 12.2 }] },
            { seriesName: rtl("21 ديسمبر"), data: [{ value: 0 }, { value: 6.1 }, { value: 9.1 }, { value: 12.1 }] },
          ],
        }),
      }).render();
    </script>
  </body>
</html>
```

You see the hours of daylight in four cities. Tromsø (ترومسو), the first city in the code, stands on the right, and so does the value axis. In the legend, the day comes before the month when you read from the right. If the order of day and month is wrong, a text isn't wrapped in `rtl()`.

## Put the unit on the left of the number

In Arabic and Hebrew you read the number first, on the right, and then the unit to its left. `hasRTLText: 1` places them so. Write the unit first and then a space, as in `numberSuffix: "م "`.

| Setting | Without `hasRTLText` | With `hasRTLText: 1` |
| --- | --- | --- |
| `numberSuffix` | Right of the number | Left of the number |
| `numberPrefix` | Left of the number | Right of the number |

Write the number `1` without quotes. The text `"1"` has no effect on units.

In Hebrew, use the letter mark `׳` in short units such as `מ׳`, not the apostrophe `'`. The apostrophe has no direction of its own and lands on the wrong side.

`hasRTLText` changes units only. It doesn't order the words in titles, and it doesn't mirror the chart.

## Fix text with digits or Latin words

A text on a chart is laid out from left to right. As long as all its letters are Arabic or Hebrew, that makes no difference. A text that starts with a digit, or ends with a Latin word or a full stop, comes out in the wrong order.

Two invisible Unicode characters fix it. Put `\u2067` in front of the text and `\u2069` after it. They tell the browser to read everything between them from right to left.

The legend and the subtitle below use them. The button takes them out, so you can see the difference.

```js example title="طول النهار في أربع مدن" height=420
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "طول النهار في أربع مدن",
      subCaption: "\u2067" + "بالساعات، المصدر: NOAA." + "\u2069",
      captionAlignment: "right",
      yAxisPosition: "right",
    },
    categories: [{ category: [{ label: "سنغافورة" }, { label: "روما" }, { label: "ستوكهولم" }, { label: "ترومسو" }] }],
    dataset: [
      { seriesName: "\u2067" + "21 ديسمبر" + "\u2069", data: [{ value: 12.1 }, { value: 9.1 }, { value: 6.1 }, { value: 0 }] },
      { seriesName: "\u2067" + "21 يونيو" + "\u2069", data: [{ value: 12.2 }, { value: 15.2 }, { value: 18.6 }, { value: 24 }] },
    ],
  },
  actions: {
    "Take the marks out": (chart) => {
      const text = JSON.stringify(chart.getJSONData());
      chart.setJSONData(JSON.parse(text.replace(/[\u2067\u2069]/g, "")));
    },
  },
}
```

Without the marks, the full stop of the subtitle moves to the right end, and the day in the legend moves to the wrong side of the month. The characters are called "right-to-left isolate" and "pop directional isolate". The W3C [explains when to use them](https://www.w3.org/International/questions/qa-bidi-unicode-controls).

In your code, wrap the text with the `rtl` function from `rtl.js`. It does no harm to a text that was right already.

## Mirror the layout

No single setting turns a whole chart around, but each part has one. The `mirror` function sets the first four for you.

| Part | What to do |
| --- | --- |
| Entries and series | Reverse `data`, or every list in `categories` and `dataset` |
| Value axis | `yAxisPosition: "right"` |
| Title and subtitle | `captionAlignment: "right"` |
| Menu button | `toolbarHAlign: "left"` |
| Legend, if you don't reverse the series | `reverseLegend: 1` |

Columns, lines and areas mirror completely this way. Bar charts don't: `xAxisPosition: "right"` moves the names to the right, but the bars still grow from the left. Choose columns where you can.

Reversing the series also changes which color each one gets. Give each series its own `color` if your page uses the same colors elsewhere.

## Show Arabic digits

FusionCharts writes 123 with the digits 0 to 9, which many Arabic and all Hebrew pages use too. To show ١٢٣ instead, give each entry its own text and hide the numbers of the axis, which keep their digits:

```js
const chart = { theme: "nova-light", showValues: 1, showYAxisValues: 0 };
const data = rows.map(({ name, height }) => ({
  label: name,
  value: height,
  displayValue: rtl(`${height.toLocaleString("ar-EG")} م`),
}));
```

`"ar-EG"` is Arabic as written in Egypt. For Persian digits, use `"fa-IR"`. The text in `displayValue` holds the unit as well, because `numberSuffix` doesn't reach it.

## Set the direction of tooltips

A tooltip is a small piece of HTML. Its words come out in the wrong order until you give it a direction:

```js
plotToolText: "<div dir='rtl'>$label: <span dir='ltr'>$dataValue</span></div>",
```

The outer `dir='rtl'` orders the sentence. The inner `dir='ltr'` keeps the number and its unit as `hasRTLText` placed them.

## Load a font with the letters you need

If the font of the theme has no Arabic or Hebrew letters, the browser takes them from a font on the reader's device. That works, but looks different on each device. To choose the font yourself, load it on your page and name it in `baseFont`:

```js
chart: { theme: "nova-light", baseFont: "Noto Sans Arabic, sans-serif" },
```

Draw the chart after the font has arrived. [Use a web font](/docs/customization/fonts#use-a-web-font) shows how to wait for it.

## Translate the menu and the dates

The setting `lang` has no Arabic, Hebrew or Persian. [Translate the chart's own words](/docs/customization/localization#translate-the-chart-s-own-words) shows how to write the entries of the menu and the messages yourself.

The same limit holds for [FusionStock](/docs/fusionstock/overview), which writes the names of months and the buttons itself. For a chart whose months must be in Arabic, use `msline` with labels you write.

## Common problems

| What you see | What to do |
| --- | --- |
| The unit stays on the right of the number | Write `hasRTLText: 1` without quotes |
| The unit touches the number | Put the space after the unit, as in `"م "` |
| The month stands before the day | Wrap the text in `rtl()` |
| A full stop or a Latin name is at the wrong end | Wrap the text in `rtl()` |
| The first entry is on the left | Reverse the data, or use `mirror` |
| The tooltip reads backwards | Add `dir='rtl'` to `plotToolText` |
| Squares instead of letters | The device has no font with these letters. Load one and set `baseFont` |

## Related

```tiles
- [Charts in other languages](/docs/customization/localization) Numbers, dates and words for each language.
- [Fonts](/docs/customization/fonts) Load a font and use it in the chart.
- [Special characters](/docs/data/special-characters) Accents, symbols and emoji in your data.
- [Tooltips](/docs/customization/tooltips) Write the text a reader sees on hover.
```
