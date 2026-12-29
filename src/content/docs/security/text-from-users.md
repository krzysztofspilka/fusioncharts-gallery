---
title: Text and links from users
line: Show text from other people safely
search: Prevent XSS in chart text and links
description: How charts treat text and links that come from other people, and how to clean them before a chart shows them.
---

A chart often shows text that somebody typed, such as the name of a customer. A chart reads HTML in the texts it draws, so `<b>` in a label makes bold text and `<a>` makes a link. In a tooltip, all HTML counts. A user who types HTML or an address can therefore change what your page shows and does.

Clean text from users in your own code, before it reaches the chart. "Clean" on this page means that the text holds no angle brackets and no codes for them, so the chart finds no tag in it. Do this for every chart type. A chart can't know which texts are yours and which come from users.

You need this page when a chart shows text that you didn't write yourself. It covers four sources:

- [text](#clean-the-text) on the chart and in its tooltips
- [links](#check-every-link)
- [settings](#settings-from-users) that a user chose
- [text in a grid](#text-in-a-grid)

```js example title="A name with a link in it" height=400
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on three continents",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
    },
    data: [
      { label: "Asia <a href='https://example.com' target='_blank'>free gift</a>", value: 8849 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
  },
  actions: {
    "Clean the name": (chart) => {
      const plain = (text) => text.replace(/&(lt|gt|#\w+);?|[<>]/gi, " ");
      const { chart: settings, data } = chart.getJSONData();
      chart.setJSONData({ chart: settings, data: data.map(({ label, value }) => ({ label: plain(label), value })) });
    },
  },
}
```

The first name in this chart contains a link, and the chart shows "free gift" as a link that works. The tooltip of the column shows it too. "Clean the name" replaces the angle brackets with spaces. The label then shows the letters of the tag, and nothing can be clicked.

## Clean the text

This function replaces angle brackets with a space. It does the same with the codes that stand for them, such as `&lt;`.

```js title="plain.js"
export const plain = (text) =>
  String(text ?? "")
    .replace(/&(lt|gt|#\w+);?|[<>]/gi, " ")
    .trim()
    .slice(0, 60);
```

Names without HTML stay as they are, such as "AT&T" and "Zoë O'Neil". `slice` cuts long names, which would push other parts off the chart. Leave `slice` out where you need the whole text.

Use `plain` where your data turns into chart data:

1. **Name each field yourself.** Write `label` and `value`, as below. Don't copy a whole row with `...row`, because it may contain a `link` or a `toolText` that you didn't mean to show.
2. **Clean every text** with `plain`.
3. **Turn every number into a number** with `Number`.

```js
import { plain } from "./plain.js";

const data = customers.map((customer) => ({
  label: plain(customer.name),
  value: Number(customer.total),
}));
```

Clean the text at this point, and not when you save it. Your database then keeps what the person typed, and other parts of your product can clean it in their own way.

`plain` works for every chart type and every setting that holds text. Check these settings too:

- `seriesName`, for each series
- `displayValue` and `toolText`, for each point
- `caption` and `subCaption`, when a title contains a name
- the text of a trend line or a marker
- the text of an annotation

### Text inside your own HTML

A tooltip can mix your HTML with text from a user. Clean the text, and put it between two tags.

```js
toolText: `<b>${plain(customer.name)}</b><br>${customer.orders} orders`
```

Don't put text from users inside a tag, such as in a `style` or in the address of a picture. `plain` doesn't change quotes, and a quote inside a tag can end the attribute and start a new one.

### Let users write bold text

If users may format their own notes, allow a short list of tags and remove all others. The library [DOMPurify](https://github.com/cure53/DOMPurify) does this.

```js
import DOMPurify from "dompurify";

const note = DOMPurify.sanitize(text, { ALLOWED_TAGS: ["b", "i", "br"], ALLOWED_ATTR: [] });
```

Use the result in `toolText`. For labels and titles, use `plain`.

## Check every link

> [!WARNING]
> A `link` can open any address, and links that start with `javascript:` or `j-` call a function on your page. A content security policy doesn't stop these calls. Never pass on a link as a user typed it.

The same applies to every setting that holds an address:

| Setting | Belongs to |
| --- | --- |
| `link` | One point, or one annotation |
| `clickURL` | The whole chart |
| `logoLink` | The logo |
| `labelLink` | One label |

Pick one of three ways to handle links, the first where you can.

### Build the link yourself

Store the number of the record, and write the rest of the address in your code.

```js
const fromId = (id) => `/customers/${encodeURIComponent(id)}`;
```

```js
chart: { theme: "nova-light", unescapeLinks: 0 }
```

`encodeURIComponent` turns a slash into `%2F`, so an id such as `../admin` can't lead to another page of your site. Set `unescapeLinks: 0` along with it. Without that setting, the chart turns `%2F` back into a slash before it opens the address.

### Accept web addresses only

If users may link to any website, accept full `https:` addresses only.

```js
function webOnly(text) {
  if (!URL.canParse(text)) return undefined;
  const address = new URL(text);
  return address.protocol === "https:" ? address.href : undefined;
}
```

Every other text comes back as `undefined`, and the column has no link. To allow only some websites, compare `address.host` with a list of your own.

### Use an event and no link

Listen for the [click event](/docs/interactivity/events), look up the row by its number, and decide in your own code where to go:

```js
events: {
  dataPlotClick: (event, { dataIndex }) => openCustomer(customers[dataIndex].id),
}
```

## Settings from users

Some products let users edit a chart and save it. The JSON of a chart can't contain a function, but it can name a function of your page, as `exportCallback` and a `j-` link do. It can also contain addresses that the chart then calls. Treat a whole chart from a user as you would treat a script from that user.

Decide which settings users may change, and copy only those:

```js
const ALLOWED = ["caption", "subCaption", "xAxisName", "yAxisName", "numberPrefix"];

const chosen = Object.fromEntries(
  ALLOWED.filter((name) => name in saved).map((name) => [name, plain(saved[name])]),
);

const chart = { theme: "nova-light", ...chosen };
```

A setting that isn't on your list never reaches the chart. That includes settings that a later release adds.

### Data that your server writes into the page

If your server writes the data into a script tag, a name that contains `</script>` ends that tag early. Write each `<` as a code, which JavaScript reads as the same letter.

```js
const json = JSON.stringify(data).replace(/</g, "\\u003c");
```

Data that the page loads with `fetch` doesn't have this problem.

## Text in a grid

FusionGrid shows the text of a normal cell as letters. Three options take HTML and put it into the page as it is:

- `template`, in a column of the type `html`
- `cardTemplate`, in the layout
- `tooltip`, which shows the text of the cell or your own note

Clean every text from users with `plain` when you build the rows for the grid. The text is then clean in all three. [Put HTML in a cell](/docs/fusiongrid/columns#put-html-in-a-cell) shows a template.

## Test your charts

Type these names into your product, then look at each chart that shows them. Point at the columns as well.

| Type this as a name | If the text is clean, you see |
| --- | --- |
| `<b>Ann</b>` | The letter b on both sides of the name, and no bold text |
| `<u>Ann` | A `u` in front of the name, and nothing underlined |
| `&lt;b&gt;Ann` | A `b` in front of the name, and no code such as `&lt;` |
| `AT&T` | `AT&T` |

If you see bold or underlined text, that text doesn't go through `plain`. Look for the setting it is in.

Add an automatic test for the function:

```js
expect(plain("<b>Ann</b>")).toBe("b Ann /b");
```

## What a chart does with HTML

Use these tables to see what a tag does when nobody cleaned the text. They say how a tag looks, not that it is harmless, so clean every text from users.

### In a caption, a label or a value

Charts format these tags in captions, labels and values. A code such as `&lt;b&gt;` works like the tag it stands for.

| Tag | What you see |
| --- | --- |
| `<b>` or `<strong>` | Bold text |
| `<i>` or `<em>` | Italic text |
| `<u>` | Underlined text |
| `<s>` | Crossed-out text |
| `<sub>` or `<sup>` | Text below or above the line |
| `<br>` | A new line |
| `<a>` with an `href` | A link that works |
| `<span>` with a `style` | Text in another style, such as a larger one |

Don't count on a chart to show other tags as letters. Treat every tag in a text from a user as live HTML. Clean the text with [`plain`](#clean-the-text), on every chart type.

To write a symbol such as `<` in your own titles, see [Special characters](/docs/data/special-characters).

### In a tooltip

A tooltip is HTML, so nearly all tags work. That includes a tag in a label, because the tooltip shows the label too. FusionCharts keeps the tags that format a tooltip, and removes others:

| In a tooltip | What happens |
| --- | --- |
| Bold text and tables | Kept |
| Inline styles | Kept |
| Pictures and forms | Kept |
| `<script>` and `<iframe>` | Removed |
| Handlers such as `onerror` | Removed |
| Links that start with `javascript:` | The address is removed |
| Tags that HTML doesn't have, such as `<foo>` | Removed. The text inside stays |

[Your own tooltips](/docs/customization/tooltips) need the tags that are kept. In a text from a user, a picture can tell another site who opens your page, and a large picture can cover part of the page.

## What cleaning protects and what it doesn't

| Group | What belongs to it |
| --- | --- |
| Protected | A text that went through `plain` adds no HTML to a chart or a grid |
| Assumed | Every text and every link from a user goes through your code before a chart gets it |
| Not covered | A text that is false or offensive. A name that starts with `=` in an exported file, which [Safe exports](/docs/security/export#make-spreadsheet-cells-harmless) covers |

Also set a [content security policy](/docs/security/content-security-policy) without inline scripts. If a text reaches a chart without cleaning, the browser still doesn't run a script in it.

## Related

```tiles
- [Content security policy](/docs/security/content-security-policy) The browser's own guard behind your cleaning.
- [Safe exports](/docs/security/export) The same names in a spreadsheet.
- [Tooltips](/docs/customization/tooltips) HTML of your own in a tooltip.
- [Drill-down](/docs/interactivity/drill-down) Everything a link can do.
```
