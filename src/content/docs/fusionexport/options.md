---
title: Options
line: Every option of the server and its clients
search: Every FusionExport option in one place
description: Every option of the FusionExport server and its clients, with the value each one starts with and the HTTP address.
---

This reference lists every option of the FusionExport server and its clients, with what it takes and what it starts with. There are two sets:

| Set | Where you set it | What it decides |
| --- | --- | --- |
| [Server options](#server-options) | Once, when you start the server | The address, the license keys, and how many charts it draws at a time |
| [Client options](#client-options) | In your code, for each export | What is exported, and how the file looks |

The `fe` command has a set of its own, on the [command line page](/docs/fusionexport/command-line#every-option).

A first export only needs the chart and the `type`. If you are new to FusionExport, start with [your first chart](/docs/fusionexport/overview#export-your-first-chart).

## Server options

Write server options after the command that starts the server. All of them are optional.

```bash
./fusionexport --port 8080 --worker-count 4
```

On a Mac, put `--` before the options.

| Option | What it sets |
| --- | --- |
| `--host` `-H` | The address to listen on. Starts as `127.0.0.1` |
| `--port` `-P` | The port. Starts as `1337` |
| `--worker-count` `-W` | The most workers at once. Starts as `2` |
| `--timeout` `-T` | The longest wait, in milliseconds. Starts as `3000` |
| `--config-file` `-C` | A file with these options |
| `--library-directory-path` `-L` | [Your own copy of FusionCharts](/docs/fusionexport/charts#draw-with-your-own-copy-of-fusioncharts) |
| `--license-key` | The key for [FusionExport](/docs/fusionexport/license) |
| `--fusioncharts-license-key` | The key for the charts |
| `--ssh-key` | The private key for HTTPS |
| `--ssh-certificate` | The certificate for HTTPS |
| `--cors` | The websites that may call the server from a browser |
| `--log` | Where to write the log |
| `--max-log-size` | The largest size of the log |
| `--background` | Runs without the terminal |
| `--startup` | Starts with the machine |
| `--unstartup` | Stops starting with the machine |
| `--version` `-v` | Shows the version |
| `--help` `-h` | Lists the options |

`--background`, `--startup` and `--unstartup` are for Linux and Mac. Windows has a [service](/docs/fusionexport/installation#install-the-windows-service) instead.

### Keep the options in a file

Put the options in a JSON file, and start the server with `./fusionexport --config-file server.json`. In the file, the names have no dashes, and each new word starts with a capital letter.

```json title="server.json"
{
  "host": "127.0.0.1",
  "port": 1337,
  "workerCount": 2,
  "timeout": 3000,
  "libraryDirectoryPath": "./fusioncharts",
  "licenseKey": "YOUR_FUSIONEXPORT_KEY"
}
```

Restart the server after a change. It reads the file only when it starts.

### Write a log

When an export fails and the message doesn't say enough, let the server write down what it does:

```bash
./fusionexport --log logs/server.log
```

On a machine that runs for months, set `--max-log-size` as well, so that the file doesn't fill the disk.

The command line has [a log of its own](/docs/fusionexport/command-line#common-problems).

### Let a browser call the server

Normally your own server talks to FusionExport, and the browser never does. If a page of yours has to call FusionExport directly, name its address in `--cors`:

```bash
./fusionexport --cors https://dashboard.example.com
```

> [!WARNING]
> Do this inside your own network only. The server draws for everyone who can reach it.

## Client options

Set client options on `ExportConfig`. `set` returns the config, so you can chain the calls. That doesn't work in Python and C#, so give each option a line of its own there.

```js
const config = new ExportConfig()
  .set("chartConfig", "chart.json")
  .set("type", "pdf");
```

The names are the same in every language. Some clients don't know all of them, and the tables say so.

A name that doesn't exist stops the export with an error. A value of the wrong kind does too.

### What to export

An export needs one of the first four:

| Option | Takes |
| --- | --- |
| `chartConfig` | A chart, a list of charts, or the path of a `.json` file |
| `inputSVG` | The path of an SVG file |
| `templateFilePath` | The path of the HTML page of a [dashboard](/docs/fusionexport/dashboards) |
| `template` | The same page as text |
| `resourceFilePath` | A JSON file that lists [more files the page needs](/docs/fusionexport/dashboards#files-the-page-needs). Not in Node.js |

If you set both `template` and `templateFilePath`, `template` wins.

### The file

| Option | Takes |
| --- | --- |
| `type` | A [format](/docs/fusionexport/output#choose-a-format). Starts as `png` |
| `quality` | `good`, `better` or `best`. Starts as `better` |
| `outputFile` | A [name with places to fill in](/docs/fusionexport/output#name-the-files) |
| `outputFileDefinition` | The path of a script with names |

If a value isn't on the list, the error names those that are.

### Size and paper

These options set the page around the charts. The size of a single chart is in the chart itself, as its `width` and `height`.

| Option | Takes |
| --- | --- |
| `templateWidth` | Pixels |
| `templateHeight` | Pixels |
| `templateFormat` | A paper size, such as `A4` or `Letter` |
| `orientation` | `portrait` or `landscape`. Node.js and PHP only |
| `pageMargin` | One margin for all sides, such as `"15mm"`, or an object with `top`, `right`, `bottom` and `left` |
| `headerEnabled` | `true` for a line at the top of each page |
| `footerEnabled` | `true` for a line at the bottom |
| `headerComponents` | [What the top line shows](/docs/fusionexport/output#add-page-numbers) |
| `footerComponents` | What the bottom line shows |

### Around the dashboard

| Option | Takes |
| --- | --- |
| `dashboardLogo` | The path of a picture |
| `dashboardHeading` | A title |
| `dashboardSubheading` | A line under it |
| `header` | A title for the [page that comes with the server](/docs/fusionexport/dashboards#skip-the-page). Not in C# |
| `subheader` | A line under it. Not in C# |

### Scripts

| Option | Takes |
| --- | --- |
| `callbackFilePath` | The path of a script to run in the page |
| `asyncCapture` | `true` to wait for `CAPTURE_EXIT` |
| `maxWaitForCaptureExit` | The longest wait, up to `60000` milliseconds. Starts as `6000` |

## Where the server is

`ExportManager` takes the address of the server. One manager can serve every export of your program.

| Setting | Starts as | What it sets |
| --- | --- | --- |
| Host | `127.0.0.1` | The address of the server |
| Port | `1337` | The port of the server |
| Secure | `false` | Whether to use HTTPS |
| Minify | `false` | Whether to make the files of a dashboard smaller before they are sent |

In Node.js the settings have names. The other languages take them in the order of the table:

```js tab="Node.js"
new ExportManager({ host: "10.0.0.5", port: 1337, isSecure: false, minifyResources: true });
```

```python tab="Python"
ExportManager("10.0.0.5", 1337, False, True)
```

```php tab="PHP"
new ExportManager('10.0.0.5', 1337, false, true);
```

```csharp tab="C#"
new ExportManager("10.0.0.5", 1337, false, true);
```

```java tab="Java"
server.setHostAndPort("10.0.0.5", 1337, false);
server.setMinifyResources(true);
```

Turn on Minify only for a dashboard with large scripts and a server far away.

## Methods

These are the Node.js names. The other languages use the same ones, and C# starts each with a capital letter.

| Method | What it does |
| --- | --- |
| `server.export(config, folder, unpack, separate)` | Saves the files and returns their paths |
| `server.exportAsStream(config)` | Returns the files as bytes |
| `config.set(name, value)` | Sets an option |
| `config.get(name)` | Returns the value of an option |
| `config.has(name)` | Returns whether an option is set |
| `config.remove(name)` | Removes an option |
| `config.clear()` | Removes all options |

`export` takes three arguments after the config:

| Argument | Starts as | What it does |
| --- | --- | --- |
| `folder` | The folder you are in | Says where the files go |
| `unpack` | `true` | With `false`, you get [one zip file](/docs/fusionexport/output#get-one-zip-file) |
| `separate` | `true` | With `false`, all charts go [on one page](/docs/fusionexport/dashboards#skip-the-page) |

To make several exports that differ in one option, change the config between them:

```js
for (const type of ["png", "pdf"]) {
  config.set("type", type);
  await server.export(config, "exports");
}
```

## Call the server without a client

If there is no client for your language, such as Ruby or Rust, post a form to the server yourself. The clients do the same.

```bash
curl http://127.0.0.1:1337/api/v2.0/export \
  --form-string 'type=png' \
  --form-string 'chartConfig=[{"type":"column2d","width":700,"height":400,"dataSource":{"data":[{"label":"Oct","value":5.1}]}}]' \
  --output charts.zip
```

Unzip `charts.zip` to see the picture. This command is also a quick test of a new server, because it needs only `curl`.

- **Fields** have the names of the client options.
- **`chartConfig`** is always a list here, even for a single chart.
- **The answer** is always a zip file, even for a single chart.
- **Files,** such as the page of a dashboard, go together in a zip in the field `payload`. Their options hold the path inside it.
- **An error** has the status 500, and its body is JSON with the reason in `error`.

## Related

```tiles
- [Command line](/docs/fusionexport/command-line) The options of the fe command.
- [Languages](/docs/fusionexport/languages) A first export in five languages.
- [Install the server](/docs/fusionexport/installation) Start it and keep it running.
- [Export dashboards](/docs/fusionexport/dashboards) Pages, logos and scripts.
```
