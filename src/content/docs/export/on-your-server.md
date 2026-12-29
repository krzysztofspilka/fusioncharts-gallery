---
title: Export on your server
line: Keep exported charts on your own server
search: Save exported charts on your own server
description: Keep exported charts on your own server, with a small handler that receives the picture the browser made.
---

This page shows how to send an exported chart to your own server instead of the reader's downloads. Use it when your application needs the file, for example for a report or an email. The browser makes the picture, so your server needs no extra software.

If nobody has the page open, or if you want the file only on the reader's computer, use another way:

| You want to | Use |
| --- | --- |
| Keep what people export | `exportAction: "save"`, on this page |
| Make files on a schedule, or thousands of them | [FusionExport](/docs/fusionexport/overview) |
| Give people a file on their computer | [Export in the browser](/docs/export/in-the-browser). You need no server for that |

## Before you start

You need two things:

- A chart that [exports in the browser](/docs/export/in-the-browser)
- A server where you can add an address, such as `/api/charts`

This is what happens in an export:

1. Somebody exports the chart, from its menu or with your button.
2. The browser makes the picture and sends it to the address in `exportHandler`.
3. Your handler checks the picture and keeps it as a file.
4. Your handler answers, and the page can say that it worked.

## Send the file to your server

Set `exportAction` to `save`, and set `exportHandler` to the address on your server.

```js program
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the universe is made of",
      numberSuffix: "%",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
      exportEnabled: 1,
      exportFormats: "PNG=Keep a copy",
      exportFileName: "universe",
      exportAction: "save",
      exportHandler: "/api/charts",
    },
    data: [
      { label: "Dark energy", value: 68.3 },
      { label: "Dark matter", value: 26.8 },
      { label: "Ordinary matter", value: 4.9 },
    ],
  },
}
```

`exportFormats` leaves one entry in the menu, and its text says what it does. With "Export As PNG", people would look for the file in their downloads.

With a button of your own, you can offer both. This chart keeps its normal menu, and the button sends a copy to your server:

```js
document.getElementById("keep").addEventListener("click", () => {
  chart.exportChart({ exportFormat: "png", exportAction: "save", exportHandler: "/api/charts" });
});
```

To do both with one click, set `exportAction` to `download-save`. The reader gets the file, and your server gets a copy. The page can't read your server's answer then. [`exportCallback`](#tell-readers-that-it-worked) reports success even when your handler refuses the file, so use `save` when your code must know the result.

To send [several charts at once](/docs/export/many-charts), pass the two settings to `batchExport`. Your handler receives one picture with all of them.

## Receive the file

The browser posts a form. The picture is in the field `stream`, written as a data address. This handler for Node.js keeps it as a file. It takes a standard request and returns a standard response, as the route handlers of many frameworks do.

```js
import { writeFile } from "node:fs/promises";

const largest = 5_000_000;

export async function POST(request) {
  const form = await request.formData();
  const [head, body] = String(form.get("stream")).split(",");
  if (head !== "data:image/png;base64" || body.length > largest) {
    return new Response("statusCode=0&statusMessage=Only PNG files up to 5 MB");
  }

  const name = `${crypto.randomUUID()}.png`;
  await writeFile(`charts/${name}`, Buffer.from(body, "base64"));
  return new Response(`statusCode=1&statusMessage=Saved&fileName=${name}`);
}
```

In another language, the steps are the same:

1. Read the form field `stream`.
2. Split it at the comma. The first half names the format, and the second half is the file in base64.
3. Refuse every format you don't expect.
4. Decode the second half, and save it under a name you make up.
5. Answer with one line of text, such as `statusCode=1&statusMessage=Saved`.

> [!WARNING]
> Anyone can post to this address. Check who is signed in, and limit the size. Never use the file name the browser sends.

Export the chart once to test it. A new file should be on your server, and nothing in your downloads.

## What the browser sends

| Field | What it holds |
| --- | --- |
| `stream` | The picture as a data address |
| `parameters` | Your export settings, split by `\|`, such as `exportfilename=universe` |
| `meta_width` `meta_height` | The size of the chart in pixels |
| `chart_caption` | The title |
| `charttype` | The chart type |

What `stream` holds depends on the format:

| Format | You receive |
| --- | --- |
| `png` | A PNG picture |
| `jpg` | A JPG picture |
| `svg` | The SVG file |
| `pdf` | A JPG picture, for your server to put in a PDF |

### Add a field of your own

To know which customer or which filter a chart belongs to, set `exportParameters`. The text arrives inside `parameters`.

```js
chart: { exportParameters: "customer=42" }
```

This code splits `parameters` into its fields, for use in the handler:

```js
const parameters = Object.fromEntries(
  String(form.get("parameters"))
    .split("|")
    .map((part) => {
      const at = part.indexOf("=");
      return [part.slice(0, at), part.slice(at + 1)];
    }),
);

parameters.exportparameters; // "customer=42"
```

> [!WARNING]
> People can change this text in their browser. Check on the server whether this person may save a chart for customer 42.

## Send the data

Your handler can't receive CSV or Excel files. On a chart that saves to your server, leave both out of `exportFormats`, and send the numbers yourself:

```js
await fetch("/api/numbers", { method: "POST", body: chart.getDataAsCSV() });
```

You can send the drawing in the same way. `getSVGString` returns it as text. Use this for code that saves a chart without a click. It needs no export settings.

```js
await fetch("/api/drawings", {
  method: "POST",
  headers: { "Content-Type": "image/svg+xml" },
  body: chart.getSVGString(),
});
```

## Tell readers that it worked

After an export to your server, nothing happens on the screen, so tell the reader. With `exportAction: "save"`, `exportCallback` names a global function that gets the answer of your handler as an object.

```js
window.chartSaved = (answer) => {
  if (answer.statusCode === "1") showLink(answer.fileName);
  else showError(answer.statusMessage ?? "The chart wasn't saved");
};
```

```js
chart: { exportCallback: "chartSaved" }
```

- **The answer has to be text** of the form `statusCode=1&statusMessage=Saved`. You can add fields of your own, such as `fileName`.
- **The values arrive as text.** Compare with `"1"`, not with `1`.
- **Don't use the `exported` event for this.** It fires when the picture is on its way, even if your server then refuses it.

## Send nothing to FusionCharts

Always set `exportHandler` to your own address. Without it, an `exportAction` of `save` or `download-save` sends the chart to FusionCharts' own export server, and so does `exportMode: "server"`. [Requests and data](/docs/security/requests-and-data) lists everything a chart can send.

## Common problems

| What you see | What to do |
| --- | --- |
| The file still lands in the downloads | Set `exportAction` to `save` |
| `exportCallback` gets an empty object | Your handler answers with JSON. Send `statusCode=1&statusMessage=Saved` as text |
| The handler receives `[object Blob]` | Someone picked CSV or Excel. Leave them out of `exportFormats`, and [send the data](#send-the-data) yourself |
| The server answers with 413 | The picture is larger than your server accepts. Raise its limit for this address |
| The request is blocked | The handler is on another domain. Allow your page there, as for any [data from a URL](/docs/data/from-a-url) |

## Related

```tiles
- [FusionExport](/docs/fusionexport/overview) Draw charts on a server, from a command or your code.
- [Export options](/docs/export/options) Every export setting in one table.
- [Export in the browser](/docs/export/in-the-browser) The usual way, with no server.
```
