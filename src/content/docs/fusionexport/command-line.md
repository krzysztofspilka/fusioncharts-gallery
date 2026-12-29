---
title: Command line
line: Export charts from a terminal
search: Export charts from the command line
description: Export charts from a terminal with the fe command. Give it a chart as a JSON file, and it saves a picture or a PDF.
---

The command `fe` exports a chart from your terminal, without a program. It sends a chart file to the FusionExport server and saves the file that comes back.

Use it for a single picture, or to try out settings such as `--quality best` before you use them in your code. A script that runs at night can call `fe` too. When charts are made from live data, or a reader waits for the file, use [a client for your language](/docs/fusionexport/languages) instead.

If you know the command and look for an option, go to the [full list](#every-option).

## Install the command

You need Node.js, and a [server that is running](/docs/fusionexport/installation). Install the command once, for your whole computer:

```bash
npm install --global fusionexport-cli
```

`fe --help` then lists the options. `fusionexport` is the long name of the same command.

## Export a chart

1. **Save the chart as a file.** It holds the options you would pass to `new FusionCharts()`, as JSON. Put the names in quotation marks, and set a `width` and a `height`.

```json title="fog.json"
{
  "type": "column2d",
  "width": 700,
  "height": 400,
  "dataSource": {
    "chart": { "caption": "Foggy days in Milan", "theme": "fusion" },
    "data": [
      { "label": "Oct", "value": 5.1 },
      { "label": "Nov", "value": 9.1 },
      { "label": "Dec", "value": 14.2 }
    ]
  }
}
```

2. **Run the command** in the same folder. `--host` says where the server is.

```bash
fe --chart-config fog.json --host 127.0.0.1
```

3. **Open the picture.** The terminal shows where it is. It is saved as `export--1.png` in the folder you are in.

With a few more months in the file, the picture shows this:

```js example title="What the file shows" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Foggy days a month in Milan",
      numberSuffix: " days",
      showValues: 0,
      paletteColors: "#3E92F0,#8A6EFF,#12C0DE,#1FBD87,#C99A1E,#F0722A,#F0507A",
    },
    data: [
      { label: "Sep", value: 0.5 },
      { label: "Oct", value: 5.1 },
      { label: "Nov", value: 9.1 },
      { label: "Dec", value: 14.2 },
      { label: "Jan", value: 9.9 },
      { label: "Feb", value: 6.6 },
      { label: "Mar", value: 1.8 },
    ],
  },
}
```

If you see `connect ECONNREFUSED` instead, the server isn't running or has another address. [Common problems](#common-problems) lists the other messages.

## Choose the file

Options go after the command, in any order. These are used most:

| To | Add |
| --- | --- |
| Get a PDF | `--type pdf` |
| Get a sharper picture | `--quality best` |
| Change the size | `--width 1200 --height 600` |
| Save in another folder | `--output-file reports/` |
| Name the file | `--output-file fog.pdf` |

The ending of the name sets the format too, unless you give a `--type`. Each option has a short form with one dash. This command makes a sharp PDF in the folder `reports`:

```bash
fe -c fog.json -S 127.0.0.1 -o reports/fog.pdf -q best
```

## Keep the options in a file

A file is easier to repeat than a long command, and your team can share it in Git. The names are the same as in the command, without the dashes in front:

```json title="report.json"
{
  "host": "127.0.0.1",
  "chart-config": "fog.json",
  "output-file": "reports/fog.pdf",
  "quality": "best"
}
```

```bash
fe --config report.json
```

Paths inside the file start at the folder of that file, so the command works from anywhere. If you name the file `fusioncharts_export.json`, `fe` alone finds it in the folder you are in.

## Change a chart while it exports

A chart often has to look different on paper than on the web. `--chart-config-options` changes settings for one export, and leaves the chart file as it is. A dot in the name steps into an object:

```bash
fe -c fog.json -S 127.0.0.1 -O '{"dataSource.chart.theme": "candy"}'
```

To change more than one setting, put them in a file. In the terminal, `fe` misreads a list at the comma.

```json title="changes.json"
{
  "dataSource.chart.theme": "candy",
  "dataSource.chart.showValues": 1
}
```

```bash
fe -c fog.json -S 127.0.0.1 -O changes.json
```

With several charts, the change applies to all of them.

## Export several files

One command can take many files. Put the names in quotes with a comma between them, or use a pattern:

```bash
fe -c 'fog.json,rain.json' -S 127.0.0.1
fe -c 'charts/*.json' -S 127.0.0.1
```

The files go to the folder `fusioncharts_export`. A chart file with several charts gets a folder of its own in there. [Export in bulk](/docs/fusionexport/bulk) has more on names and folders.

## Export a dashboard or an SVG file

`fe` takes the same input as the clients. For a [dashboard](/docs/fusionexport/dashboards), name the page and the charts:

```bash
fe --template dashboard.html --chart-config charts.json --type pdf --host 127.0.0.1
```

An SVG file needs no chart file. Its picture keeps the size of the drawing.

```bash
fe --input-file logo.svg --type png --host 127.0.0.1
```

## Run it from a script

`fe` prints what went wrong, but its exit code is `0` even when the server didn't answer. Let your script look for the file instead:

```bash title="report.sh"
#!/bin/sh
rm -f reports/fog.pdf
fe --chart-config fog.json --host 127.0.0.1 --output-file reports/fog.pdf

if [ ! -f reports/fog.pdf ]; then
  echo "The export failed" >&2
  exit 1
fi
```

The second line removes the file of the last run, so that your script doesn't take it for a new one.

## Common problems

| You see | What to do |
| --- | --- |
| `connect ECONNREFUSED` | Start the server, or correct `--host` and `--port`. On Windows, always set `--host 127.0.0.1`. |
| `Minimum requirements not satisfied` | Name a chart file, a page or an SVG file. |
| `JSON not valid` | Put all names in quotation marks, and remove a comma after the last entry. |
| `Dashboard export as svg is not supported` | Choose `png`, `jpg`, `pdf` or `html`. |
| `No chart config was found` | Check the file name, and put commas between several names. |
| `exportAsZip is not allowed` | Leave out `--output-as-zip`. To get one zip file, [use a client](/docs/fusionexport/output#get-one-zip-file). |
| A dashboard instead of a chart | A `template.html` in the same folder is used without asking. Rename it, or run the command elsewhere. |

For more details, read the log. `fe` writes it as `fusioncharts_export.log` into the folder you are in. This command puts it in the folder `logs`, with every detail:

```bash
fe -c fog.json -S 127.0.0.1 --log-dest logs --log-level 5
```

## Every option

Some options start with a file name, such as `template.html`. If a file with that name is in the folder you are in, `fe` uses it without being told.

| Option | What it sets |
| --- | --- |
| `--chart-config` `-c` | The chart file. JSON, or JavaScript with `module.exports`. Starts as `fusioncharts_chart.json` |
| `--chart-config-options` `-O` | Settings to change in every chart |
| `--config` `-e` | A file with these options. Starts as `fusioncharts_export.json` |
| `--input-file` `-i` | An SVG file to convert. Starts as `chart.svg` |
| `--template` `-T` | The page of a [dashboard](/docs/fusionexport/dashboards). Starts as `template.html` |
| `--resources` `-r` | More files the page needs. Starts as `resources.json` |
| `--dashboard-heading` `-D` | A title above the dashboard |
| `--dashboard-subheading` `-B` | A line under that title |
| `--dashboard-logo` `-G` | A picture above the dashboard |
| `--callbacks` `-b` | A script to run in the page. Starts as `fusioncharts_export_callbacks.js` |
| `--async-capture` `-a` | Waits until your script says it is done. Starts as `false` |
| `--async-capture-timeout` `-m` | The longest wait, in milliseconds. Starts as `6000` |
| `--type` `-t` | The [format](/docs/fusionexport/output). Starts as `png` |
| `--quality` `-q` | `good`, `better` or `best`. Starts as `better` |
| `--width` `-W` | The width of each chart |
| `--height` `-H` | The height of each chart |
| `--output-file` `-o` | The [file name](/docs/fusionexport/output#name-the-files). Starts as `export--<%= number(1) %>` |
| `--output-file-definition` `-F` | A script with names for the files |
| `--host` `-S` | The address of the server. Starts as `0.0.0.0` |
| `--port` `-P` | The port of the server. Starts as `1337` |
| `--s3-config` `-s` | [Amazon S3](/docs/fusionexport/storage) |
| `--ftp-config` `-p` | [An FTP server](/docs/fusionexport/storage) |
| `--log-dest` `-d` | The folder for the log. Starts as the folder you are in |
| `--log-file` `-f` | The name of the log. Starts as `fusioncharts_export.log` |
| `--log-level` `-l` | From `0`, errors only, to `5`, everything. Starts as `2` |

## Related

```tiles
- [Files, sizes and quality](/docs/fusionexport/output) Formats, paper and file names.
- [Export in bulk](/docs/fusionexport/bulk) Many charts in one go.
- [Save to cloud storage](/docs/fusionexport/storage) Send the files to Amazon S3 or FTP.
- [Languages](/docs/fusionexport/languages) Do the same from your code.
```
