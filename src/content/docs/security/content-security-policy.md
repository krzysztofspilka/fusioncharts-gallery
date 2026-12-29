---
title: Content security policy
line: The policy that charts need, line by line
search: The Content Security Policy charts need
description: The policy that charts need, line by line. How to set the header on your server and test it, and a stricter policy.
---

A content security policy is a header that your server sends with each page. It lists the addresses that the page may load files from, and the browser refuses all others. A script that somebody slips into your page through a text doesn't run.

FusionCharts needs two entries beyond your own address:

- `'unsafe-inline'` for styles, because charts write the styles of tooltips and menus while they draw
- `data:` for pictures, because the browser draws an export into such a picture

The library is a script file and doesn't use `eval`. You need neither `'unsafe-eval'` nor scripts written into the page.

This page starts with a policy for most sites and the header for your server. If `'unsafe-inline'` isn't allowed on your site, use the [policy with a nonce](#a-stricter-policy-with-a-nonce).

## The policy for most pages

This policy covers all charts and maps, and the exports that the browser makes. It also covers [FusionStock](/docs/fusionstock/overview) and [FusionGrid](/docs/fusiongrid/overview). Your server sends it as one line. The line breaks are for reading.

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

| Line | What the browser allows | What charts need it for |
| --- | --- | --- |
| `default-src` | Files from your own address, for everything that no other line names | Nothing more |
| `script-src` | Script files from your address. Scripts written into the page don't run | The files of the library |
| `style-src` | Style files from your address, and styles written into the page | The styles of tooltips and menus |
| `img-src` | Picture files from your address, and `data:` addresses | Export to a picture or a PDF |
| `connect-src` | Requests from scripts to your address | Data from [`jsonurl`](/docs/data/from-a-url) and live charts |
| `object-src` | No plugins | Nothing |
| `base-uri` | Only your address as the base of relative links | Nothing |
| `form-action` | Forms that go to your address | Exports to [your own server](/docs/security/export) |
| `frame-ancestors` | Only your own pages may show this page in a frame | Nothing |

`'unsafe-inline'` in `style-src` covers styles only. Leave it out of `script-src`.

Keep `connect-src` and `form-action` even if your charts load no data. They also stop a chart from being sent to another server by mistake.

## Set the header on your server

You need access to the configuration of your server or of your app.

1. **Copy the tab of your server.** All tabs hold the policy above, except the one for Next.js, which holds the [policy with a nonce](#a-stricter-policy-with-a-nonce).
2. **Add the addresses your page needs.** See [What to add for some features](#what-to-add-for-some-features).
3. **Test the policy** [without blocking anything](#try-a-policy-without-breaking-anything), then turn it on.

```nginx tab="nginx" title="In the server block"
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" always;
```

```apache tab="Apache" title="In the site's configuration or in .htaccess"
Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
```

```text tab="Netlify" title="_headers, in the folder you publish"
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'
```

```js tab="Express" title="server.js"
app.use((request, response, next) => {
  response.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  );
  next();
});
```

```ts tab="Next.js" title="proxy.ts"
// Next.js reads the nonce from the header and puts it on its own scripts.
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  // React needs 'unsafe-eval' while you develop, and not in production.
  const dev = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}
```

Each server has a rule of its own:

- **nginx** drops this header in every `location` that has [an `add_header` of its own](https://nginx.org/en/docs/http/ngx_http_headers_module.html#add_header). Repeat the line there.
- **Apache** needs [its module `mod_headers`](https://httpd.apache.org/docs/2.4/mod/mod_headers.html). In `.htaccess` the line works only if your host allows it there.
- **Netlify** adds these headers to [files it serves itself](https://docs.netlify.com/manage/routing/headers/). A page that a function builds has to send its own.
- **Express** has a package for all security headers, [Helmet](https://helmet.js.org/), which can add a nonce too.
- **Next.js** writes small scripts into its pages, so it needs a nonce or `'unsafe-inline'` in `script-src`. [The Next.js guide](https://nextjs.org/docs/app/guides/content-security-policy) explains both. Next.js then builds the page for each request.

In Next.js, a server component reads the nonce from the request and passes it to your chart:

```tsx title="app/peaks/page.tsx"
import { headers } from "next/headers";
import PeaksChart from "./peaks-chart";

export default async function Page() {
  const nonce = (await headers()).get("x-nonce") ?? "";
  return <PeaksChart nonce={nonce} />;
}
```

### When you can't set a header

If your host doesn't let you set headers, put the policy in a `meta` tag before the first script. [Two features don't work there](https://www.w3.org/TR/CSP3/#meta-element): `frame-ancestors` and report-only mode.

```html title="index.html"
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:" />
```

## Try a policy without breaking anything

Browsers know a second header, [`Content-Security-Policy-Report-Only`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy-Report-Only). It takes the same text and blocks nothing. The browser writes to the console what it would have blocked.

1. Send your new policy under that name.
2. Open the console of your browser, then each kind of page that shows a chart.
3. Use the charts as your visitors do. Point at a column, and save one file in each format from the export menu.
4. Read [what the console says](#read-what-the-console-says), and fix the policy or the page.
5. When the console shows no more reports, send the policy as `Content-Security-Policy`.

Don't skip step 3. Under a policy that is too strict the chart often still draws, and only the tooltip or the export fails.

To collect reports from your visitors' browsers, name an address that receives them. Each report arrives as a `POST` with JSON in it.

```text
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy-Report-Only: default-src 'self'; report-to csp
```

## What to add for some features

Start with the policy for most pages. Add an address only when you use the feature.

| You use | Add |
| --- | --- |
| The library from the CDN | `https://cdn.fusioncharts.com/fusioncharts/` to `script-src` |
| FusionGrid from the CDN | `https://cdn.fusioncharts.com/fusiongrid/` to `script-src` and to `style-src` |
| Data from another address, with `jsonurl` or `dataStreamURL` | That address to `connect-src` |
| A logo or a background picture from another site | That address to `img-src` |
| An `exportHandler` on another address, with `exportAction: "save"` | That address to `connect-src` |
| An `exportHandler` on another address, with `exportMode: "server"` | That address to `form-action` and to `frame-src` |
| A preview of the chart from [`getSVGString`](/docs/export/in-the-browser) as a `blob:` address | `blob:` to `img-src` |

For the CDN, name the folder as in the table, and keep the slash at the end. The browser then accepts files from that folder only:

```text
script-src 'self' https://cdn.fusioncharts.com/fusioncharts/
```

Some [older themes](/docs/security/requests-and-data#requests-to-other-companies) load a font from Google, and so does the stylesheet of FusionGrid. The policy for most pages blocks that font, and the browser shows another one. Nothing else changes. To allow the font, add `font-src 'self' https://fonts.gstatic.com`. The Nova themes load no font.

## Read what the console says

When a policy blocks a file, the browser writes a message to the console. This one is from Chrome:

```text
Loading the script 'https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js'
violates the following Content Security Policy directive: "script-src 'self'".
The action has been blocked.
```

The message says what the browser refused, and which line of your policy refused it. The end says whether the file was blocked or only reported. To fix it, add the address to that line, or serve the file from an address that the line already allows.

| The console says | You see | What to do |
| --- | --- | --- |
| `Loading the script`, for `fusioncharts.js` | No chart, and "FusionCharts is not defined" | Add the CDN to `script-src`, or [host the files](/docs/security/host-the-files) |
| `Loading the script`, for another file of the library | `Loading chart` that stays | Add `'strict-dynamic'`, or give that file its own script tag |
| `Applying inline style` | Tooltips without a style | Set `nonce` in `chart`, or allow `'unsafe-inline'` in `style-src` |
| `Loading the image`, for a `data:` address | Export to a picture or a PDF gives no file | Add `data:` to `img-src` |
| `Connecting to` an address | "No data to display", or an export that never arrives | Add the address to `connect-src` |
| `Sending form data` to an address | A server export that never arrives | Add the address to `form-action` and `frame-src` |
| `Loading the font`, from `fonts.gstatic.com` | Another font in the chart | Use a Nova theme, or allow the font |

## A stricter policy with a nonce

Use this policy when `'unsafe-inline'` isn't allowed anywhere. A nonce is a random word that your server makes for each response. The browser runs a script, or accepts a style, only when it carries that word. A script that somebody slips into the page doesn't know the word.

```text title="Content-Security-Policy"
default-src 'self';
script-src 'nonce-R4nd0m' 'strict-dynamic';
style-src 'self' 'nonce-R4nd0m';
img-src 'self' data:;
connect-src 'self';
object-src 'none';
base-uri 'none'
```

`'strict-dynamic'` lets a script with the nonce load more scripts. `fusioncharts.js` has the nonce, so it may load the file of a chart type or a map that has no script tag on the page. Without `'strict-dynamic'`, give each file a script tag of its own.

The same nonce goes in three places:

- the header
- every script tag
- the setting `nonce` in `chart`

This server for Node.js sets all three:

```js title="server.js"
import { randomBytes } from "node:crypto";
import express from "express";

const app = express();
app.use("/fusioncharts", express.static("node_modules/fusioncharts"));

app.get("/", (request, response) => {
  const nonce = randomBytes(16).toString("base64");

  response.set({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": [
      "default-src 'self'",
      `script-src 'nonce-${nonce}' 'strict-dynamic'`,
      `style-src 'self' 'nonce-${nonce}'`,
      "img-src 'self' data:",
      "object-src 'none'",
      "base-uri 'none'",
    ].join("; "),
  });

  response.send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>The highest peaks</title>
    <script nonce="${nonce}" src="/fusioncharts/fusioncharts.js"></script>
    <script nonce="${nonce}" src="/fusioncharts/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <div id="chart"></div>
    <script nonce="${nonce}">
      new FusionCharts({
        type: "column2d",
        renderAt: "chart",
        width: "100%",
        height: 400,
        dataFormat: "json",
        dataSource: {
          chart: { theme: "nova-light", caption: "The highest peaks", numberSuffix: " m", nonce: "${nonce}" },
          data: [
            { label: "Asia", value: 8849 },
            { label: "Africa", value: 5895 },
            { label: "Europe", value: 5642 },
          ],
        },
      }).render();
    </script>
  </body>
</html>`);
});

app.listen(3000);
```

Three rules apply to every nonce policy:

- Set `nonce` in `chart`. Without it the chart draws, and its tooltips have no style.
- Make a new nonce for each response, and don't cache the page. [A nonce is good for one response only](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP#nonces).
- Don't write `'unsafe-inline'` next to a nonce. The browser ignores `'unsafe-inline'` as soon as the line has a nonce.

### Your own HTML in tooltips

A `style` attribute in [your own tooltip HTML](/docs/customization/tooltips) is an inline style too, and a nonce doesn't cover attributes. Give the element a class, and write the style in your stylesheet:

```js
chart: { plotToolText: '<b class="peak-name">$label</b> $dataValue' }
```

To keep the attributes, add `style-src-attr 'unsafe-inline'` to the policy. It covers attributes only.

### FusionStock

FusionStock reads the nonce from a `meta` tag. Keep the header and the `nonce` in `chart`. Then add this line to the head of the page, before the scripts:

```html
<meta http-equiv="Content-Security-Policy" content="style-src 'self' 'nonce-R4nd0m'" />
```

The browser then follows both policies. The one in the `meta` tag is about styles only, so nothing else changes.

Candlestick and OHLC charts still need `'unsafe-inline'` in `style-src` for the layout of their tooltips. Use the policy for most pages where you show them.

### FusionGrid

FusionGrid places its cells with `style` attributes. With a nonce policy, add `style-src-attr 'unsafe-inline'`. Without it, the rows have no size.

### Trusted types

[Trusted types](https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API) make the browser check every piece of HTML that a script writes into the page. Charts and FusionStock support them. FusionGrid doesn't, so leave these lines out on pages with a grid.

```text
require-trusted-types-for 'script';
trusted-types fusionChartsPolicy fusionChartsScriptPolicy#webpack dompurify 'allow-duplicates'
```

Your framework may need a name of its own in the second line. The console names the one that is missing.

## What the policy protects and what it doesn't

| Group | What belongs to it |
| --- | --- |
| Protected | Scripts written into the page don't run. Scripts from addresses that the policy doesn't name don't run either. Requests and forms go only to the addresses you listed |
| Assumed | Every page sends the header. Every script file on the addresses you listed is yours, so files that users upload are on another address |
| Not covered | A [link in the data](/docs/security/text-from-users#check-every-link) that opens another page or calls a function of your page. Text and links that a user adds to a label. Data that a visitor copies |

The policy is a second protection. The first one is to [clean text and links from users](/docs/security/text-from-users).

## Related

```tiles
- [Text and links from users](/docs/security/text-from-users) Clean what people type before a chart shows it.
- [Requests and your data](/docs/security/requests-and-data) Every address a chart can call.
- [Host the files yourself](/docs/security/host-the-files) No other address in your policy.
- [Installation](/docs/getting-started/quick-start) The files behind each chart type.
```
