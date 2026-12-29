---
title: Safe exports
line: Control what leaves your page
search: Safe chart exports on your own servers
description: Keep exported charts on your own servers, stop spreadsheet cells from running as formulas, and decide who may export.
---

An export turns a chart into a file that leaves your page, as a picture or as a spreadsheet. This page is for charts with an export menu, or with code that calls `exportChart`. An export is safe in the sense of this page when three things are true:

1. The chart goes [only to servers you chose](#decide-where-the-file-is-made).
2. No cell of the file [runs as a formula](#make-spreadsheet-cells-harmless).
3. The visitor was [allowed to have the data](#everything-in-the-browser-can-be-read) before the page got it.

For the export menu itself, start with [Export in the browser](/docs/export/in-the-browser).

## Decide where the file is made

Set `exportMode` to `client`, and leave `exportAction` at its default. The browser then makes every file, and the chart isn't sent anywhere:

```js
chart: { theme: "nova-light", exportEnabled: 1, exportMode: "client" }
```

To check it, open the Network tab of your browser and save a file. No request should appear.

`exportMode` decides who makes the file:

| `exportMode` | Who makes the file |
| --- | --- |
| `auto`, the default | The browser. If the chart contains a picture from a site that doesn't share it, FusionCharts' export server makes the file |
| `client` | Always the browser |
| `server` | The server in `exportHandler`, or FusionCharts' export server if you name none |

An `exportAction` of `save` or `download-save` works in another way. It sends the chart to a server in every mode. Always set `exportHandler` along with it, so that the chart goes to your own server. [Requests and your data](/docs/security/requests-and-data) lists every other request.

## Make spreadsheet cells harmless

CSV and Excel files contain the names and titles of your chart. When a cell in a CSV file starts with `=`, a spreadsheet program can run it as a formula. Some other signs have the same effect. [OWASP calls this CSV injection](https://community.owasp.org/attacks/CSV_Injection) and advises to put a tab in front of such text.

You need this step when names in your chart come from users.

```js example title="A name that starts with =" height=400
{
  type: "column2d",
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
      { label: "=Asia", value: 8849 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
  },
  actions: {
    "Read the spreadsheet": (chart) => console.log(chart.getDataAsCSV().replaceAll("\t", "\\t")),
    "Clean the names": (chart) => {
      const cell = (text) => (/^[=+\-@]/.test(text) ? `\t${text}` : text);
      const { chart: settings, data } = chart.getJSONData();
      chart.setJSONData({ chart: settings, data: data.map(({ label, value }) => ({ label: cell(label), value })) });
    },
  },
}
```

The first name in this chart is `=Asia`. "Read the spreadsheet" shows the CSV text, with `=Asia` as typed. "Clean the names" puts a tab in front of the name. Read the spreadsheet again, and you see the tab as `\t`. The chart looks the same, and a spreadsheet now treats the cell as text.

This function cleans a name for the chart and for the file. It uses [`plain`](/docs/security/text-from-users#clean-the-text) to remove HTML.

```js
import { plain } from "./plain.js";

export function cell(text) {
  const line = plain(text).replaceAll('"', "'").replace(/\s+/g, " ");
  return /^[=+\-@＝＋－＠]/.test(line) ? `\t${line}` : line;
}
```

In a CSV file, a double quote or a line break can start a new cell, and that cell could begin with `=` again. So `cell` replaces them too. The four wide signs in the second line are the ones people type on a Japanese keyboard, and some spreadsheet programs treat them in the same way.

Use `cell` for every text that goes into the file:

- the labels
- the names of the series
- the title of the axis

Numbers need no cleaning, not even negative ones, as long as they are numbers in your data.

In Excel files, FusionCharts marks each text as text, so `=1+1` stays as it is. Clean the names anyway, because the same chart offers both formats.

## Receive files on your own server

With `exportAction: "save"` the browser sends each export to [an address of yours](/docs/export/on-your-server). Anyone who knows the address can send files to it, so check each one like any other upload.

| Check | Why |
| --- | --- |
| Who is signed in | Anybody can send a request to the address |
| Which page it came from | Another website could send one in the name of your visitor |
| How large it is | A huge file fills your disk |
| What it is | A file can claim to be a picture and be something else |

This handler for Node.js makes all four checks, and chooses the name of the file itself. `currentUser` stands for your own login.

```js title="api/charts.js"
import { writeFile } from "node:fs/promises";

const LARGEST = 5_000_000;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const answer = (code, message) => new Response(`statusCode=${code}&statusMessage=${message}`);

export async function POST(request) {
  const user = await currentUser(request);
  if (!user?.mayExport) return answer(0, "Not allowed");
  if (request.headers.get("origin") !== "https://app.example.com") return answer(0, "Wrong page");
  if (Number(request.headers.get("content-length")) > LARGEST) return answer(0, "Too large");

  const form = await request.formData();
  const [, body = ""] = String(form.get("stream")).split(",");
  const picture = Buffer.from(body, "base64");
  if (!picture.subarray(0, 8).equals(PNG)) return answer(0, "Only PNG files");

  await writeFile(`/var/charts/${crypto.randomUUID()}.png`, picture);
  return answer(1, "Saved");
}
```

The handler answers `statusCode=1` when it saved the file, and `statusCode=0` with a reason when a check fails. The eight numbers in `PNG` are the start of every PNG file, so the handler checks the content of the file and not its name. Set the largest size in your web server too, because the web server can stop a large upload before your code runs.

Protect the saved files as well:

- Keep the folder outside the part of your disk that the web server shows to everyone.
- Check who is asking again when somebody opens a saved file.
- Accept PNG or JPG where you can. An SVG file can contain scripts, so offer it as a download and don't show it as a page.

> [!WARNING]
> The browser sends a file name in `parameters`. Never use it as the name on your disk. It can contain a path such as `../../`, and the file then lands in another folder.

## Choose who may export

`exportEnabled: 0` removes the menu, and `exportChart` then does nothing either. To decide for each person, use the event `beforeExport`. It runs before the file is made, and `preventDefault` stops the export.

```js example title="An export that is refused" height=400
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the universe is made of",
      numberSuffix: "%",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
      exportEnabled: 1,
      exportMode: "client",
    },
    data: [
      { label: "Dark energy", value: 68.3 },
      { label: "Dark matter", value: 26.8 },
      { label: "Ordinary matter", value: 4.9 },
    ],
  },
  events: {
    beforeExport(event, { exportformat }) {
      const mayExport = false;
      if (mayExport) return;
      event.preventDefault();
      console.log(`Refused: ${exportformat}`);
    },
  },
  actions: {
    "Try to save a PNG": (chart) => chart.exportChart({ exportFormat: "png" }),
  },
}
```

The menu in the corner and the button both end in this event, so neither gives you a file. The box under the chart shows "Refused". In your product, read `mayExport` from the person's account. The event is also a place to record who exported what, with a request to your own server.

Two exports need a check of their own:

- **`FusionCharts.batchExport`** doesn't fire `beforeExport`. Call it only for people who may export.
- **`exportFormats`** shortens the menu. Code on the page can still ask for the other formats.

> [!NOTE]
> A refused export doesn't protect the data. The visitor's browser already has the numbers.

## Everything in the browser can be read

Decide on your server who may have the data, before you send it. After the page has the data, three lines in the browser's console show all of it:

```js
const [chart] = Object.values(FusionCharts.items);
chart.getJSONData(); // every row and every field you passed in
chart.getDataAsCSV(); // the same as a table, also with the menu turned off
```

The output includes what the chart doesn't draw, such as a hidden series or a field that the chart has no use for.

| Instead of | Send |
| --- | --- |
| Every row, and a filter in the page | The rows this person may see |
| The salaries of ten people, drawn as an average | The average |
| Whole records from your database | The two fields the chart draws |
| Data at an address that anybody can open | Data at an address that checks the login each time |

Add `Cache-Control: private, no-store` to the response. It keeps private numbers out of shared caches and off the disk.

When people may see a chart but not get its numbers in a table, send them a picture. [FusionExport](/docs/fusionexport/overview) draws charts on your server. The page then contains an image and no data.

## What these steps protect and what they don't

| Group | What belongs to it |
| --- | --- |
| Protected | With `exportMode: "client"` and the default `exportAction`, the chart stays in the browser during an export. Names that went through `cell` don't start a formula |
| Assumed | Your server checks who is asking before it sends data. A chart that sends its export to a server names an `exportHandler` of yours |
| Not covered | What people do with a file they saved. A screenshot. Data that the browser already has |

## Common problems

| What you see | What to do |
| --- | --- |
| The network tab shows `export.api3.fusioncharts.com` | Set `exportMode: "client"` and remove `exportAction`, or name your own `exportHandler` |
| A picture is missing in the exported file | It comes from another site. Serve it from your own address |
| "Wrong page" for every upload | The address in the check has to match the page exactly, with `https://` and without a path |
| A cell shows an error such as `#NAME?` | A name starts with `=`. Send it through `cell` |
| An apostrophe where a name had a quote | `cell` replaced the quote. Leave out `replaceAll` for charts without CSV export |

## Related

```tiles
- [Export on your server](/docs/export/on-your-server) What the browser sends, field by field.
- [Export options](/docs/export/options) Every export setting in one table.
- [Text and links from users](/docs/security/text-from-users) The function `plain`, explained.
- [FusionExport](/docs/fusionexport/overview) Charts drawn on your own server.
```
