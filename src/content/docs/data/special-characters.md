---
title: Special characters
line: Any character or script, and no unwanted tags
search: Special characters and accents in charts
description: Use accents, symbols or any script in the text of a FusionCharts chart, and keep unwanted HTML tags out of it.
---

The text of a chart can hold accents, symbols and whole words in other scripts, such as Arabic. Write the character itself, not a code for it. FusionCharts reads plain Unicode, which covers nearly every script in the world.

This page shows what to write for characters that cause doubt, and how to handle text in other scripts and text from other people. If your chart already shows wrong characters, go to [when characters come out wrong](#when-characters-come-out-wrong).

```js example title="Shortest & longest day, by city" height=420 try="First city = dataSource.categories.0.category.0.label: Tromsø<br>70°N|Tromsø 🌅|特罗姆瑟|ترومسو"
{
  type: "msbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Shortest & longest day, by city",
      numberSuffix: " h",
      showValues: 1,
      showYAxisValues: 0,
    },
    categories: [
      {
        category: [
          { label: "Tromsø<br>70°N" },
          { label: "Stockholm<br>59°N" },
          { label: "Rome<br>42°N" },
          { label: "Singapore<br>1°N" },
        ],
      },
    ],
    dataset: [
      { seriesName: "21 December", data: [{ value: 0 }, { value: 6.1 }, { value: 9.1 }, { value: 12.1 }] },
      { seriesName: "21 June", data: [{ value: 24 }, { value: 18.6 }, { value: 15.2 }, { value: 12.2 }] },
    ],
  },
}
```

The caption has a plain `&`, and the labels have an `ø` and a degree sign, typed as they are. `<br>` splits each label into two lines. The buttons put other scripts in the place of Tromsø, and the chart draws them without any setting.

## What to write

| You want | Write | Don't write |
| --- | --- | --- |
| & | `&` | `&amp;` |
| € | `€` | `&euro;` |
| ° | `°` | `&deg;` |
| 50% | `50%` | `50%25` |
| m² or CO₂ | `m²`, `CO₂` | `m<sup>2</sup>` |
| An emoji | `🌅` | `&#127749;` |
| A new line | `<br>` or `{br}` | |

Titles and labels show HTML codes such as `&euro;` letter by letter. If your text arrives with such codes, decode it before you give it to the chart:

```js
const decode = (text) => new DOMParser().parseFromString(text, "text/html").body.textContent;

decode("Caf&eacute; &amp; Bar"); // "Café & Bar"
```

Decoding doesn't clean a text, because it turns the codes for brackets back into brackets. For a name from a form or from another company, decode first and then pass the result to [`plain`](#text-from-other-people): `plain(decode(name))`.

Quotes and backslashes matter only in your code, not in the chart. Inside a JavaScript or JSON text in double quotes, write `\"` for a quote and `\\` for a backslash. When you build JSON on a server, use the function your language has for it, for example `json_encode` in PHP or `json.dumps` in Python. JSON that you join by hand breaks at the first name with a quote in it.

## Currency and units

Put a sign that belongs to the number in a setting, not in the value. `numberPrefix` goes before every number, and `numberSuffix` after it.

```js
chart: { theme: "nova-light", numberPrefix: "€", numberSuffix: " per night" }
```

With a value of 120, the chart says "€120 per night". The value stays a plain number. A text such as `"€120"` would leave a gap, because FusionCharts can't read it as a number.

Every currency sign works, also longer ones such as `zł` or `CHF `. End a prefix with a space if you want one before the number. [Format numbers](/docs/customization/numbers) covers decimals and thousands separators.

## Names in other scripts

A chart can mix scripts without a setting. Each name in this chart is written the way people in that city write it.

```js example title="The tallest building in seven cities" height=400 try="Chart = type: bar2d|column2d"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The tallest building in seven cities",
      numberSuffix: " m",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "دبي", value: 828 },
      { label: "مكة", value: 601 },
      { label: "Санкт-Петербург", value: 462 },
      { label: "Москва", value: 374 },
      { label: "İstanbul", value: 354 },
      { label: "Warszawa", value: 310 },
      { label: "Madrid", value: 249 },
    ],
  },
}
```

The browser finds the letters in the fonts of the reader's device. It also joins Arabic letters and puts them in the right order.

If the look of the letters matters, name a font that has them in [`baseFont`](/docs/customization/fonts). Many web fonts cover Latin letters only, and the browser then takes the rest from another font.

### Right-to-left scripts

Arabic and Hebrew words need no setting. Numbers with a unit do, because the unit belongs on the other side. [Right-to-left text](/docs/customization/right-to-left) shows how to set up a whole chart in such a language.

## Tags in titles and labels

Titles and labels understand these HTML tags:

| Tag | What it does |
| --- | --- |
| `<br>` | Starts a new line |
| `<b>` | Makes text bold |
| `<i>` | Makes text italic |
| `<u>` | Underlines text |
| `<sub>` and `<sup>` | Lowers or raises text, as in CO₂ and m² |
| `<a>` | Makes a link |
| `<span>` with a `style` | Changes the color or the size of text |

A bracket that starts no tag stays in the text as you typed it, so "<5 years" works as a label.

Tooltips are different, because they are real HTML. A browser reads `a<b` in a tooltip as the start of a tag and drops the rest. Put a space after the bracket, as in `a < b`.

## Text from other people

Names from a form or from another company's data can hold tags, by accident or on purpose. Take the brackets out before the names reach the chart, along with the codes that stand for them. Run every such text through `plain`, and do it after any decoding:

```js
const plain = (text) => String(text ?? "").replace(/&(lt|gt|#\w+);?|[<>]/gi, " ").trim();

const data = rows.map((row) => ({ label: plain(row.name), value: row.total }));
```

To show a tag as text, put a space after the first bracket: `< b>`. [Text from your users](/docs/security/text-from-users) covers the rest.

## Keep the encoding right

An encoding says which bytes stand for which letters. UTF-8 holds every character, so use it in every step:

1. **Your files.** Save them as UTF-8. Every current editor does so on its own.
2. **Your page.** Put `<meta charset="utf-8">` first in the `<head>`.
3. **Your server.** Send `Content-Type: application/json; charset=utf-8` with your data.
4. **Your database.** Make tables and the connection use UTF-8. In MySQL the full version is called `utf8mb4`, and the older `utf8` can't store emoji.

If one step is wrong, only letters outside plain English break. Test with a name that has an accent, such as "Tromsø", so that you see the problem early.

## Characters in XML

If you give the chart [XML](/docs/data/format#json-xml-or-an-address) instead of JSON, write these five characters as codes:

| Character | In XML |
| --- | --- |
| `&` | `&amp;` |
| `<` | `&lt;` |
| `>` | `&gt;` |
| `"` | `&quot;` |
| `'` | `&apos;` |

The chart turns the codes back into characters. A bare `<` inside a value stops the chart with "Invalid data."

## When characters come out wrong

| What you see | What to do |
| --- | --- |
| `Ã©` in place of `é` | The text was read in another encoding than it was saved in. Go through [the four steps](#keep-the-encoding-right) |
| `&eacute;` or `&amp;` in a title | The text was encoded for HTML. [Decode it](#what-to-write) first. [Clean it](#text-from-other-people) too if it comes from other people |
| `%20` between words | The text comes from an address. Pass it through `decodeURIComponent()` |
| Empty boxes | The font has no such character. Pick another one with [`baseFont`](/docs/customization/fonts) |
| A question mark in place of a letter | The letter was lost when the text was saved. Repair the source, because the chart can't bring the letter back |
| A word is missing from a tooltip | The word stood behind a `<`. Put a space after the bracket |

## Related

```tiles
- [Numbers](/docs/customization/numbers) Currency, decimals and thousands separators.
- [Labels](/docs/customization/labels) Wrap, rotate or shorten long names.
- [Right-to-left text](/docs/customization/right-to-left) Whole charts in Arabic or Hebrew.
- [Fonts](/docs/customization/fonts) Pick a font that has every character you need.
```
