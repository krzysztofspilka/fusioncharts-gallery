---
title: Charts in other languages
line: Charts in the language of your readers
search: Charts in other languages and number styles
description: Write numbers and dates the way your readers do, translate the chart's own words, and draw Arabic or Hebrew text.
---

Show a chart in your reader's language, with local numbers and dates. Translate the numbers as well as the words. In Germany, "1.234" means one thousand two hundred and thirty-four. In the US, it means a little more than one.

The text on a chart comes from different places, and you translate each one in its own way:

| Text | How to translate it |
| --- | --- |
| Titles and labels | Write them in any language |
| Numbers and units | Change [the number settings](#write-numbers-the-local-way) |
| Dates | [Write them as labels](#translate-dates), or set `lang` in FusionStock |
| The export menu | [Set `lang`](#translate-the-chart-s-own-words) |
| The messages, such as "No data to display" | [Write the words yourself](#translate-the-chart-s-own-words) |

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names another place.

## See one chart in four languages

Press a language, then open the menu in the corner:

```js example title="One chart in four languages" height=400
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solarstrom in Deutschland",
      decimalSeparator: ",",
      thousandSeparator: ".",
      numberScaleValue: "1000,1000,1000",
      numberScaleUnit: " Tsd., Mio., Mrd.",
      numberSuffix: " kWh",
      lang: "german",
      exportEnabled: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "2016", value: 37600000000 },
      { label: "2018", value: 44300000000 },
      { label: "2020", value: 49500000000 },
      { label: "2022", value: 60300000000 },
      { label: "2024", value: 74100000000 },
    ],
  },
  actions: {
    Deutsch: (chart) => chart.setChartAttribute({ caption: "Solarstrom in Deutschland", decimalSeparator: ",", numberScaleValue: "1000,1000,1000", numberScaleUnit: " Tsd., Mio., Mrd.", lang: "german" }),
    English: (chart) => chart.setChartAttribute({ caption: "Solar power in Germany", decimalSeparator: ".", numberScaleValue: "1000,1000,1000", numberScaleUnit: "K,M,B", lang: "english" }),
    "Français": (chart) => chart.setChartAttribute({ caption: "Électricité solaire en Allemagne", decimalSeparator: ",", numberScaleValue: "1000,1000,1000", numberScaleUnit: " k, M, Md", lang: "french" }),
    "日本語": (chart) => chart.setChartAttribute({ caption: "ドイツの太陽光発電", decimalSeparator: ".", numberScaleValue: "10000,10000", numberScaleUnit: "万,億", lang: "english" }),
  },
}
```

Press "日本語" and look at the axis. Japanese counts large numbers in steps of ten thousand, so 74.1 billion becomes 741億.

In your app, keep the settings of each language in one object, and add that object to every chart:

```js
const numbers = {
  de: { decimalSeparator: ",", thousandSeparator: ".", numberScaleValue: "1000,1000,1000", numberScaleUnit: " Tsd., Mio., Mrd.", lang: "german" },
  en: { decimalSeparator: ".", thousandSeparator: ",", numberScaleValue: "1000,1000,1000", numberScaleUnit: "K,M,B", lang: "english" },
};

const chart = { theme: "nova-light", caption: texts.solarPower, ...numbers[language] };
```

## Write numbers the local way

`decimalSeparator` sets the sign before the decimals, and `thousandSeparator` the sign between thousands. The browser knows both signs for every language:

```js
function separators(language) {
  const parts = new Intl.NumberFormat(language).formatToParts(1234567.8);
  const find = (type) => parts.find((part) => part.type === type).value;
  return { thousandSeparator: find("group"), decimalSeparator: find("decimal") };
}

const chart = { theme: "nova-light", ...separators("de-DE") };
```

With `de-DE`, the chart writes 1.234.567,8. Always set both settings. If you change only `decimalSeparator`, both signs are commas, and the chart writes 1,234,567,8.

### Shorten large numbers

A chart shortens large numbers with K and M. `numberScaleUnit` sets the letters, and `numberScaleValue` the size of each step:

| Language | `numberScaleValue` | `numberScaleUnit` | 74,100,000,000 becomes |
| --- | --- | --- | --- |
| German | `"1000,1000,1000"` | `" Tsd., Mio., Mrd."` | 74,1 Mrd. |
| French | `"1000,1000,1000"` | `" k, M, Md"` | 74,1 Md |
| Polish | `"1000,1000,1000"` | `" tys., mln, mld"` | 74,1 mld |
| Portuguese | `"1000,1000,1000"` | `" mil, mi, bi"` | 74,1 bi |
| Japanese | `"10000,10000"` | `"万,億"` | 741億 |
| Indian English | `"100000,100"` | `" lakh, crore"` | 7,410 crore |

Two more settings help here:

- `formatNumberScale: 0` shows numbers in full.
- `thousandSeparatorPosition: "2,3"` groups digits as in India: 12,34,567. Keep the quotes.

[Number formats](/docs/customization/numbers) has every setting.

### Put the currency sign on the correct side

Germans write 25 €, and Americans write €25. This function asks the browser which side is correct:

```js
function currency(language, code) {
  const parts = new Intl.NumberFormat(language, { style: "currency", currency: code }).formatToParts(1);
  const symbol = parts.find((part) => part.type === "currency").value;
  return parts[0].type === "currency" ? { numberPrefix: symbol } : { numberSuffix: ` ${symbol}` };
}

currency("de-DE", "EUR"); // { numberSuffix: " €" }
currency("en-US", "EUR"); // { numberPrefix: "€" }
```

The function changes only the sign, not the amount. Convert a price in dollars to euros before you show it with a euro sign.

### Read numbers with a comma

Your data should have plain numbers, such as `1234.5`. If it has text with a decimal comma, set `inDecimalSeparator` and `inThousandSeparator`. Without them, the chart drops everything after the comma:

```js
chart: { inDecimalSeparator: ",", inThousandSeparator: "." },
data: [{ label: "Berlin", value: "1.234,5" }]
```

## Translate dates

On most charts a date is a label. Write it in your reader's language:

```js
const month = new Intl.DateTimeFormat("fr-FR", { month: "long" });
const data = rows.map(({ date, value }) => ({ label: month.format(new Date(date)), value }));
```

FusionStock writes the dates itself, and `lang` sets their language. It also translates the buttons and the date picker:

```js example title="Strom aus Wind und Sonne" height=460 try="Language = dataSource.chart.lang: german|english|french|spanish"
{
  type: "timeseries",
  schema: [
    { name: "Monat", type: "date", format: "%Y-%m" },
    { name: "Quelle", type: "string" },
    { name: "Strom", type: "number" },
  ],
  data: "germany-power.json",
  dataSource: {
    chart: { theme: "nova-light", lang: "german" },
    caption: { text: "Strom aus Wind und Sonne" },
    subcaption: { text: "Deutschland 2025, in Terawattstunden" },
    series: "Quelle",
    yAxis: [
      {
        plot: [{ value: "Strom", type: "column" }],
        format: { formatter: ({ value }) => value.toLocaleString("de-DE", { maximumFractionDigits: 1 }) },
      },
    ],
    tooltip: { outputTimeFormat: { month: "%B %Y" } },
  },
}
```

`decimalSeparator` and `thousandSeparator` have no effect in FusionStock. Give its axis a `formatter` instead, as in this example.

## Translate the chart's own words

`lang` translates the export menu. It takes these values:

| Language | `lang` |
| --- | --- |
| Catalan | `catalan` |
| English, the default | `english` |
| French | `french` |
| German | `german` |
| Italian | `italian` |
| Portuguese | `portuguese` |
| Spanish | `spanish` |

Write the full name. Codes such as `"de"` have no effect, and the menu stays in English. The same happens with a language that isn't in the table.

The messages of a chart stay in English with every value of `lang`, so write them yourself. For a language that isn't in the table, write these texts too:

| Text | Where to set it |
| --- | --- |
| Entries of the export menu | `exportFormats: "PNG=Zapisz jako PNG\|PDF=Zapisz jako PDF"` |
| "No data to display." and other messages | Options beside `type`, such as `dataEmptyMessage`. See [messages](/docs/customization/messages) |
| Buttons of a zoom chart | `btnZoomOutToolText`, `btnResetChartToolText` and `btnSwitchToPinModeToolText` |
| Buttons of a draggable chart | `submitText` and `restoreText` |
| Back button of a [drill-down](/docs/interactivity/drill-down) | `overlayButton: { message: "Wstecz" }` in `link` |
| What a screen reader says | [Speak another language](/docs/accessibility/screen-readers#speak-another-language) |

The "Print" entry of the menu is always in English. Hide it with `showPrintMenuItem: 0`.

## Draw a chart in Arabic or Hebrew

Browsers draw Arabic and Hebrew letters correctly without any setting. `hasRTLText: 1` puts the unit on the correct side of the number:

```js example title="أطول المباني في العالم" height=400
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "أطول المباني في العالم",
      hasRTLText: 1,
      numberSuffix: "م ",
      showValues: 1,
      yAxisMaxValue: 1000,
      formatNumberScale: 0,
      plotToolText: "<div dir='rtl'>$label: <span dir='ltr'>$dataValue</span></div>",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "برج خليفة، دبي", value: 828 },
      { label: "مرديكا 118، كوالالمبور", value: 679 },
      { label: "برج شنغهاي", value: 632 },
      { label: "أبراج البيت، مكة", value: 601 },
      { label: "بينغ آن، شنجن", value: 599 },
    ],
  },
}
```

Follow these rules for right-to-left text:

- Write the unit first and then the space: `"م "`.
- Write `hasRTLText: 1` without quotes. `"1"` has no effect on numbers.
- Set the direction of the tooltip, as in the example. Without it, the words are in the wrong order.
- To show ١٢٣ instead of 123, give each point its own text: `displayValue: value.toLocaleString("ar-EG")`. The axis keeps its digits.

The chart itself still goes from left to right, also on a right-to-left page. [Right-to-left text](/docs/customization/right-to-left) has more about such pages.

## Choose a font that has the letters

If the font of the theme has no letters for your language, the browser uses another font from the reader's device. To choose the font yourself, load it on your page and name it in `baseFont`, as in `baseFont: "Noto Sans Thai, sans-serif"`. [Fonts](/docs/customization/fonts) shows how to load it.

## Check each language before you publish

Words often get longer in translation. "Speed limit" is "Geschwindigkeitsbegrenzung" in German. Open each chart in your longest language and check that:

- The labels don't overlap. If they do, see [Labels](/docs/customization/labels).
- The title fits on a phone.
- The numbers in the tooltip follow the language.
- The menu is translated.
- The message of an empty chart is translated.

## Common problems

| What you see | What to do |
| --- | --- |
| 1,234,567,8 | Set `thousandSeparator` together with `decimalSeparator` |
| K and M in a translated chart | Set `numberScaleUnit` and `numberScaleValue` |
| The menu stays in English | Write the language in full, such as `lang: "german"` |
| Numbers lost their decimals | The data has a comma in it. Set `inDecimalSeparator` |
| Letters such as é turn into odd signs | See [Special characters](/docs/data/special-characters) |
| FusionStock ignores the separators | Give its axis a `formatter` |

## Related

```tiles
- [Number formats](/docs/customization/numbers) Units, decimals and scales.
- [Messages](/docs/customization/messages) What a chart says while it loads or has no data.
- [Dates in FusionStock](/docs/fusionstock/axes) The order and parts of a date.
- [Export options](/docs/export/options) The menu and its entries.
```
