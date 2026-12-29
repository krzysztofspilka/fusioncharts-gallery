---
title: Security in short
line: The setup that protects a page with charts
search: A secure setup for charts, and how to test it
description: The setup that protects a page with charts, a test that shows whether it works, and the limits of what it covers.
---

FusionCharts runs in your visitor's browser, from files that your page loads. Your server sends the data to the page, and the library draws the chart there. Drawing a chart sends no request.

Use this page before you publish a page with charts. It has a setup in six steps, a test for it, and [the limits](#what-the-setup-protects-and-what-it-doesn-t) of what the setup protects.

## Set up a page with charts

You need a page that already draws a chart, and access to the headers that your server sends.

1. **Host the library files yourself.** An app that installs `fusioncharts` with npm does so already. See [Host the files yourself](/docs/security/host-the-files).
2. **Send a content security policy.** The browser then refuses scripts that aren't yours. See [Content security policy](/docs/security/content-security-policy).
3. **Clean every text and check every link** that a user typed. See [Text and links from users](/docs/security/text-from-users).
4. **Set `exportMode` to `client`,** and leave `exportAction` at its default. The browser then makes the exported files, and the chart isn't sent to a server. See [Safe exports](/docs/security/export).
5. **Send only the data this visitor may see.** Visitors can read everything that reaches their browser, [drawn or not](/docs/security/export#everything-in-the-browser-can-be-read).
6. **Install new releases.** They contain the fixes. See [Keep the library up to date](/docs/security/host-the-files#keep-it-up-to-date).

### The whole setup in one place

These two files and one header cover steps 1 to 5. The page loads every file from its own address. The code of the chart is in a file of its own, because the policy blocks scripts written into the page.

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Orders by customer</title>
    <script src="/fusioncharts/fusioncharts.js"></script>
    <script src="/fusioncharts/fusioncharts.charts.js"></script>
    <script src="/fusioncharts/themes/fusioncharts.theme.nova-light.js"></script>
    <script src="/main.js" type="module"></script>
  </head>
  <body>
    <div id="chart"></div>
  </body>
</html>
```

```js title="main.js"
const plain = (text) =>
  String(text ?? "")
    .replace(/&(lt|gt|#\w+);?|[<>]/gi, " ")
    .trim()
    .slice(0, 60);

// The server checks who is asking, and answers with this person's rows only.
const response = await fetch("/api/orders");
const customers = await response.json();

new FusionCharts({
  type: "bar2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Orders by customer",
      exportEnabled: 1,
      exportMode: "client",
    },
    data: customers.map(({ name, orders }) => ({
      label: plain(name),
      value: Number(orders),
    })),
  },
}).render();
```

```text title="Content-Security-Policy"
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
connect-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'self'
```

| Part | What it does |
| --- | --- |
| `plain` | Replaces angle brackets in a customer's name, so that the name can't add HTML to the chart |
| `exportMode: "client"` | Makes exported files in the browser |
| `'unsafe-inline'` in `style-src` | Lets tooltips and menus have their styles. Scripts have a line of their own without it |
| `data:` in `img-src` | Lets the browser save the chart as a picture |

## Check that it works

1. Open your page and the console of your browser. No line should mention "Content Security Policy".
2. Open the Network tab and reload the page. Every request should go to your own address.
3. Save the chart as a PNG and as a CSV file. Both files should arrive, and no request should appear.
4. Name a test customer `<b>Ann</b>`. The chart should show the letter b on both sides of the name, and no bold text.

If a step fails, [read what the console says](/docs/security/content-security-policy#read-what-the-console-says) or [look up the request](/docs/security/requests-and-data#check-it-on-your-own-page).

## What the setup protects and what it doesn't

| You want to protect | The setup | It assumes that | It doesn't cover |
| --- | --- | --- | --- |
| The page, against code in the data | Removes HTML from texts, and blocks scripts written into the page | You clean every text and check every link from a user, for every chart | Scripts that are part of your own files |
| The numbers, against other companies | Keeps drawing and exporting inside the browser | The files come from your address, and `exportAction` is left at its default | Other scripts on your page |
| The numbers, against the visitor | Nothing | Your server sends only what this visitor may see | Data that is already in the browser |
| The library files, against changes | Serves the version in your lockfile | Your build and your server are under your control | Problems that a later release fixes |

## Where the data goes

| Step | What happens |
| --- | --- |
| The page loads the library | The browser asks for script files, from your address or from the FusionCharts CDN |
| Your server sends the data | The data arrives in the browser, like the rest of the page |
| The chart draws | In labels and titles, simple tags such as `<b>` work. In tooltips, all HTML counts |
| Someone clicks | A column with a `link` opens an address |
| Someone saves the chart | With `exportMode: "client"` and the default `exportAction`, the browser makes the file |

## Common questions

| Question | Answer |
| --- | --- |
| Can visitors see my license key? | Yes. The key is made to be [part of the page](/docs/getting-started/license) |
| Does FusionCharts set cookies? | No. The library [stores nothing](/docs/security/requests-and-data#cookies-and-storage) |
| Can I hide the data behind a chart? | Not in the browser. [Send less data](/docs/security/export#everything-in-the-browser-can-be-read), or send a picture |
| Do charts work without internet access? | Yes, with [files from your own server](/docs/security/host-the-files#run-charts-without-internet) |
| Where are the papers for our security review? | On the [security page](/enterprise/security) of this site |

## Related

```tiles
- [Report a problem](/docs/security/report-a-problem) Tell us in private.
- [License key](/docs/getting-started/license) Why the key may be public.
- [Export in the browser](/docs/export/in-the-browser) Files made without a server.
- [Drill-down](/docs/interactivity/drill-down) Everything a link can do.
```
