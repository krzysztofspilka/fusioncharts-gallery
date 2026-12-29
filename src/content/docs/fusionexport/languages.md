---
title: Node.js, Java, C#, Python and PHP
line: Export charts from your own code
search: Export charts from Node.js, Java or Python
description: Export charts from your own code. Install the FusionExport client for your language and send it a chart.
---

A FusionExport client starts exports from your own code, for example when a reader clicks a button, or every morning at six. There is one for each of five languages. The client sends the chart to [the server](/docs/fusionexport/installation) and returns the files. It doesn't draw anything itself.

All five clients have the same two classes:

- **`ExportConfig`** holds what to export, such as the chart and the format.
- **`ExportManager`** knows where the server is. It sends the config there and saves the files.

If your language isn't here, you can [call the server without a client](/docs/fusionexport/options#call-the-server-without-a-client). For an export without code, use the [command line](/docs/fusionexport/command-line).

## Install the client

```bash tab="Node.js"
npm install fusionexport-node-client
```

```bash tab="Python"
pip install fusionexport
```

```bash tab="PHP"
composer require fusioncharts/fusionexport
```

```bash tab="C#"
dotnet add package FusionExport
```

For Java, add `com.fusioncharts.fusionexport:fusionexport` from Maven Central to your `pom.xml` or `build.gradle`.

Install the client where your code runs. The server can be on the same machine or on another one.

## Export a chart

1. **Start the server,** if it isn't running yet.
2. **Save the options of a chart** as `chart.json`. The [command line page](/docs/fusionexport/command-line#export-a-chart) has one you can copy.
3. **Prepare the folder** in two languages. In PHP, make the folder `exports` first, because the client doesn't make it. In C#, always give the full path of the folder, as in the program.
4. **Run this program** in the folder of `chart.json`.

```js tab="Node.js"
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const config = new ExportConfig();
config.set("chartConfig", "chart.json");
config.set("type", "pdf");

const server = new ExportManager({ host: "127.0.0.1", port: 1337 });
const files = await server.export(config, "exports");
console.log(files);
```

```python tab="Python"
from fusionexport import ExportConfig, ExportManager

config = ExportConfig()
config.set("chartConfig", "chart.json")
config.set("type", "pdf")

server = ExportManager("127.0.0.1", 1337)
files = server.export(config, "exports")
print(files)
```

```php tab="PHP"
<?php
require __DIR__ . '/vendor/autoload.php';

use FusionExport\ExportConfig;
use FusionExport\ExportManager;

$config = new ExportConfig();
$config->set('chartConfig', __DIR__ . '/chart.json');
$config->set('type', 'pdf');

$server = new ExportManager('127.0.0.1', 1337);
$files = $server->export($config, __DIR__ . '/exports');
print_r($files);
```

```csharp tab="C#"
using System;
using System.Collections.Generic;
using System.IO;
using FusionCharts.FusionExport.Client;

var config = new ExportConfig();
config.Set("chartConfig", "chart.json");
config.Set("type", "pdf");

using var server = new ExportManager("127.0.0.1", 1337, false);
List<string> files = server.Export(config, Path.GetFullPath("exports"));
Console.WriteLine(string.Join(Environment.NewLine, files));
```

```java tab="Java"
import com.fusioncharts.fusionexport.client.ExportConfig;
import com.fusioncharts.fusionexport.client.ExportManager;

public class Export {
    public static void main(String[] args) throws Exception {
        ExportConfig config = new ExportConfig();
        config.set("chartConfig", "chart.json");
        config.set("type", "pdf");

        ExportManager server = new ExportManager();
        server.setHostAndPort("127.0.0.1", 1337, false);
        String[] files = server.export(config, "exports", true);
        System.out.println(String.join("\n", files));
    }
}
```

The program prints the list of files it saved, and the PDF is in the folder `exports`. One chart gives one file, and [a list of charts](/docs/fusionexport/bulk) gives one for each. If the program prints a message instead, look it up under [Catch what goes wrong](#catch-what-goes-wrong).

You set every option on the [options page](/docs/fusionexport/options#client-options) the same way, with the same name in each language.

## Skip the chart file

When your code builds the chart from fresh numbers, pass the chart itself and write no file. In Node.js and Python, `chartConfig` takes the chart as an object. The other clients take it as a JSON text.

```js tab="Node.js"
config.set("chartConfig", { type: "column2d", width: 700, height: 400, dataSource });
```

```python tab="Python"
config.set("chartConfig", {"type": "column2d", "width": 700, "height": 400, "dataSource": source})
```

```php tab="PHP"
$config->set('chartConfig', json_encode([
    'type' => 'column2d', 'width' => 700, 'height' => 400, 'dataSource' => $source,
]));
```

```csharp tab="C#"
// using System.Text.Json;
config.Set("chartConfig", JsonSerializer.Serialize(
    new { type = "column2d", width = 700, height = 400, dataSource = source }));
```

`source` stands for the `dataSource` of your chart, with the rows from your database in it. In Node.js its name is `dataSource`. [Data from a database](/docs/data/from-a-database) shows how to turn rows into one.

## Send the file to a browser

`exportAsStream` returns the files as bytes and saves nothing on your disk. Use it behind a "Download as PDF" button, or to attach a file to an email.

This is a whole web server in Node.js. Open `http://localhost:8080` to download the chart.

```js
import { createServer } from "node:http";
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const fusionExport = new ExportManager({ host: "127.0.0.1", port: 1337 });

createServer(async (request, response) => {
  try {
    const config = new ExportConfig().set("chartConfig", "chart.json").set("type", "pdf");
    const [file] = Object.values(await fusionExport.exportAsStream(config));
    response.writeHead(200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="chart.pdf"',
    });
    response.end(file);
  } catch (error) {
    console.error(error);
    response.writeHead(502).end("The export failed. Try again.");
  }
}).listen(8080);
```

- The `Content-Disposition` line makes the browser save the file. Without it, the browser opens the file.
- The code makes the manager once and uses it for every request.
- When the export fails, the reader gets a short message, and the reason goes to your log.

The answer has one entry for each file, under the name of the file. The code takes the first one.

| Language | Call | Gives you |
| --- | --- | --- |
| Node.js | `exportAsStream(config)` | An object of `Buffer` |
| Python | `exportAsStream(config)` | A dictionary of `bytes` |
| PHP | `exportAsStream($config)` | An array of strings |
| C# | `ExportAsStream(config)` | A `Dictionary<string, Stream>` |
| Java | `exportAsStream(config)` | A `HashMap<String, ByteArrayOutputStream>` |

## Email a report on a schedule

This script exports the charts and sends them as attachments. It is for Node.js, with the package `nodemailer`.

```js title="weekly-report.mjs"
import nodemailer from "nodemailer";
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const config = new ExportConfig().set("chartConfig", "charts.json").set("type", "pdf");
const server = new ExportManager({ host: "127.0.0.1", port: 1337 });
const files = await server.export(config, "exports");

const mail = nodemailer.createTransport({
  host: "smtp.example.com",
  port: 587,
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
});

await mail.sendMail({
  from: "reports@example.com",
  to: "team@example.com",
  subject: "The weekly report",
  text: "This week's charts are attached.",
  attachments: files.map((path) => ({ path })),
});
```

Then let your system run the script. On Linux and Mac, this line in `crontab` runs it every Monday at six:

```text
0 6 * * 1 cd /opt/reports && node weekly-report.mjs
```

On Windows, use the Task Scheduler.

To show a chart inside the email, export a `png`. Mail programs show pictures, but no PDF files and no scripts.

## Connect to another server

In production, the server often has a machine of its own. Give its address when you create the manager. The third setting turns on HTTPS, for a server that was [started with a certificate](/docs/fusionexport/installation#use-https).

```js tab="Node.js"
new ExportManager({ host: "export.example.com", port: 8443, isSecure: true });
```

```python tab="Python"
ExportManager("export.example.com", 8443, True)
```

```php tab="PHP"
new ExportManager('export.example.com', 8443, true);
```

```csharp tab="C#"
new ExportManager("export.example.com", 8443, true);
```

```java tab="Java"
server.setHostAndPort("export.example.com", 8443, true);
```

> [!WARNING]
> Keep the server and your code on the same private network, also with HTTPS. Don't count on HTTPS alone to protect the connection. The server draws for everyone who can reach it.

Keep the address in a setting such as an environment variable. The same program can then run on your own computer and on the live system.

## Catch what goes wrong

An export can fail for reasons outside your code, such as a server that restarts. Put the export in a `try`, and write the message to your log:

```js
try {
  await server.export(config, "exports");
} catch (error) {
  console.error("The export failed:", error.message ?? error);
}
```

| Message | What it means |
| --- | --- |
| `Unable to connect to FusionExport server` | The server is off, or the address is wrong. |
| `width is not allowed` | That option doesn't exist. Set `width` inside the chart. |
| `JSON structure is invalid` | The chart has no `type` or no `dataSource`. |
| `gif is not in supported set` | The value isn't one the option takes. The message lists the right ones. |
| `The file … which you have provided does not exist` | Check the path. It starts at the folder you run the program from. |
| `File not found: … Ignoring file.` | A logo or a script is missing. The export goes on without it. |

Two clients behave in their own way:

- In Node.js, a missing file stops the whole program, and `catch` doesn't see it. Check that the file exists before you export.
- In Java, `export` prints the reason and returns `null` when it can't reach the server.

## Related

```tiles
- [Export charts](/docs/fusionexport/charts) FusionStock, SVG files and your own copy of FusionCharts.
- [Export dashboards](/docs/fusionexport/dashboards) Several charts on one page.
- [Options](/docs/fusionexport/options) Everything you can set.
- [Command line](/docs/fusionexport/command-line) The same without code.
```
