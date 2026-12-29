---
title: Requests and your data
line: What a chart sends, and how to stop it
search: Does a chart send data? Every request listed
description: Every request a chart can make and what it sends. How to stop them, and the answers for a privacy review.
---

Your visitor's browser draws the chart, on your visitor's computer. The data goes from your server into your page, and stays there. Drawing a chart sends no request to FusionCharts or to anyone else.

Some features do call a server. Most call an address that you choose. A few call another company unless you turn them off.

Use this page to [stop every request to another company](#stop-requests-to-other-companies), or to [answer a privacy review](#answers-for-a-privacy-review).

The button under this chart draws the chart again, and counts the requests that the page makes while it draws:

```js example title="A chart that asks for nothing" height=400
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on every continent",
      numberSuffix: " m",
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
    "Draw it again and count": (chart) => {
      let count = 0;
      const watch = new PerformanceObserver((list) => (count += list.getEntries().length));
      watch.observe({ type: "resource" });
      chart.render();
      setTimeout(() => {
        watch.disconnect();
        console.log(`Requests: ${count}`);
      }, 1500);
    },
  },
}
```

The count comes from `PerformanceObserver`, a part of every modern browser. It reports each file and each call that the page asks for. Here it reports none.

## Stop requests to other companies

These five steps stop every request to another company. Charts then also work on a network without internet access.

1. **Host the files yourself,** from npm or from a folder on your server. See [Host the files yourself](/docs/security/host-the-files).
2. **Use a Nova theme.** It uses the font of your page.
3. **Load each file you need,** also the files for special chart types and for maps.
4. **Set `exportMode` to `client`,** and leave `exportAction` out.
5. **Send a [content security policy](/docs/security/content-security-policy)** that names only your address. The browser then blocks a request that you missed in steps 1 to 4.

```js program
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on three continents",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
      exportEnabled: 1,
      exportMode: "client",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
  },
}
```

```text title="Content-Security-Policy"
default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'self'
```

To use the same settings in every chart, put them [in a theme of your own](/docs/themes/create-your-own).

## Check it on your own page

1. Open the developer tools of your browser and choose Network.
2. Reload the page with the chart.
3. Use the chart as a visitor does, and save a file in each format.
4. Look at the column with the domain. Every name in it should be yours.

If you see another name, find it here:

| You see a request to | It comes from | What to do |
| --- | --- | --- |
| `fonts.gstatic.com` | An older theme, or FusionGrid | Use a Nova theme, or block the font in the policy |
| `cdn.fusioncharts.com` | A script tag | Load the files from your own address |
| `export.api3.fusioncharts.com` | An export | Set `exportMode: "client"`, and leave out `exportAction` |
| Your own server, for `fusioncharts.widgets.js` or a map | A chart type you haven't loaded | Nothing, or give the file a script tag |
| Any other address | A picture or data in the chart's settings | Look for the address in your `dataSource` |

## Requests to other companies

These features call another company. Each one has a setting or a step that stops the request.

| Feature | Where it goes | What it sends | To avoid it |
| --- | --- | --- | --- |
| The library from the CDN | `cdn.fusioncharts.com` | A request for a file | [Host the files](/docs/security/host-the-files) |
| An older theme: `fusion` `candy` `umber` | `fonts.gstatic.com`, which is Google | A request for a font | Use a Nova theme |
| The stylesheet of FusionGrid | `fonts.gstatic.com`, which is Google | A request for a font | Block fonts from other sites in your [policy](/docs/security/content-security-policy) |
| `exportMode: "server"` or `exportAction: "save"`, without an `exportHandler` | FusionCharts' export server | The chart with its title | Set `exportHandler`, or don't use them |
| Export to a picture, when the chart contains a picture that the browser can't read | FusionCharts' export server | The chart with its title | `exportMode: "client"` |
| `logEnabled: 1`, which is off unless you set it | FusionCharts' export server | Facts about the export, such as the chart's title and the visitor's time zone | Leave it off |

Two rows need more detail:

- **Export with a picture from another site.** The browser normally makes the exported file. A picture from another site can prevent that, and FusionCharts then sends the chart to its export server, which makes the file. With `exportMode: "client"` the browser makes the file, without that picture.
- **Fonts.** A request for a font contains none of your data. Like every request, it shows the visitor's IP address to the other side.

## Requests to an address you choose

These requests go to the address in your settings. If that is your own server, your data stays with you.

| Feature | What the browser asks for | To avoid it |
| --- | --- | --- |
| Data from [`jsonurl`](/docs/data/from-a-url) | The address you gave | Put the data into the page |
| [Live charts](/docs/interactivity/live-data) with `dataStreamURL` | The address you gave, again and again | Send new data with your own code |
| Pictures, such as `logoURL` and `bgImage` | The address of the picture | Leave the picture out |
| `exportHandler` | A `POST` with the chart | `exportMode: "client"` |
| A chart type or a map you haven't loaded, on a page with script tags | A file from the folder `fusioncharts.js` came from | [Load its file yourself](/docs/getting-started/quick-start#which-part-has-my-chart) |

## What works without a request

- Drawing a chart, and drawing it again with new data
- Everything a visitor does with the mouse, such as zooming
- Checking your [license key](/docs/getting-started/license), and the trial mark of a chart without a key
- Saving a file with `exportMode: "client"`

## Cookies and storage

FusionCharts stores nothing on the visitor's computer. The same is true for FusionStock and FusionGrid.

| Place | What the library puts there |
| --- | --- |
| Cookies | Nothing |
| `localStorage` and `sessionStorage` | Nothing |
| IndexedDB and the cache for offline use | Nothing |

A zoom or a hidden series is gone when the visitor closes the page. To keep it, [save it in your own code](/docs/interactivity/methods).

## Answers for a privacy review

These answers cover the FusionCharts library on a page that follows [the five steps](#stop-requests-to-other-companies).

| Question | Answer |
| --- | --- |
| Does FusionCharts receive our data? | No. Charts are drawn in the browser |
| Where is the data processed? | On the visitor's computer |
| Does the library store data? | No. The data is in the memory of the page and goes away with it |
| Does it set cookies or track people? | No |
| Which other companies take part? | None |
| Does the license check call you? | No. The key is checked in the browser |

They don't cover:

- **Your own page.** If a chart shows data about people, the rules for that data apply to the chart too. A visitor can read everything the chart gets, [also the parts it doesn't draw](/docs/security/export#everything-in-the-browser-can-be-read).
- **FusionCharts as a company.** The [security page](/enterprise/security) says how we treat what you tell our sales and support teams. It has papers to download for your review.

## Related

```tiles
- [Host the files yourself](/docs/security/host-the-files) No request leaves your network.
- [Safe exports](/docs/security/export) Keep exported charts on your own servers.
- [Content security policy](/docs/security/content-security-policy) Make the browser enforce it.
- [License key](/docs/getting-started/license) Why the key may be public.
```
