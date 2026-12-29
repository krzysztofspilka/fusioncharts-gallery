---
title: Save to cloud storage
line: Send exports to Amazon S3 or an FTP server
search: Send chart exports to Amazon S3 or FTP
description: Send exported charts and dashboards to Amazon S3 or an FTP server, from the command line or from your own code.
---

You can send the files that FusionExport makes to a storage service. There are two ways:

| You export with | It can send files to | Use it for |
| --- | --- | --- |
| The [command line](/docs/fusionexport/command-line) | Amazon S3 or an FTP server | A script that runs at night. You need no program |
| [Your own code](/docs/fusionexport/languages) | Any storage | An application. Your keys can stay where you keep them already |

In both cases the FusionExport server only draws, and never sees your keys.

## Amazon S3 from the command line

You need a bucket, and a key that may write to it.

1. Save the name of the bucket and the key in a file. To use a folder in the bucket, add it after a slash.

```json title="s3.json"
{
  "bucket": "my-reports/weekly",
  "accessKey": "YOUR_ACCESS_KEY",
  "secretAccessKey": "YOUR_SECRET_KEY"
}
```

2. Start the name of the output with `s3:`, and pass your file as `--s3-config`.

```bash
fe --chart-config fog.json --output-file s3:fog.png --s3-config s3.json --host 127.0.0.1
```

When it worked, the terminal shows `s3:fog.png`, and the file is in your bucket. If it isn't, see [Common problems](#common-problems).

- The part after `s3:` is the name of the file. `fe` leaves out a folder in it, so put the folder in `bucket`.
- An export of several charts goes to the folder `fusioncharts_export` there.

> [!WARNING]
> `s3.json` opens your bucket to whoever reads it. Keep it out of Git, and use keys that can only write to this one bucket.

## An FTP server from the command line

> [!WARNING]
> FTP sends the password as plain text. Use it inside your own network only.

1. Save the address and the user in a file.

```json title="ftp.json"
{
  "host": "ftp.example.com",
  "port": 21,
  "user": "YOUR_USER",
  "password": "YOUR_PASSWORD"
}
```

2. Start the name of the output with `ftp:`, and pass your file as `--ftp-config`.

```bash
fe --chart-config fog.json --output-file ftp:fog.png --ftp-config ftp.json --host 127.0.0.1
```

The file goes to the folder the user starts in, so give reports a user of their own.

## Amazon S3 from your code

`exportAsStream` returns each file under its name, and saves nothing on your disk. You then send the files with Amazon's own library, where you also decide who may read them.

This program names a region but no key, because Amazon's library can take the key from the machine. No file has a secret in it.

```js
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const s3 = new S3Client({ region: "eu-central-1" });
const server = new ExportManager({ host: "127.0.0.1", port: 1337 });

const config = new ExportConfig().set("chartConfig", "charts.json").set("type", "png");
const files = await server.exportAsStream(config);

for (const [name, bytes] of Object.entries(files)) {
  await s3.send(
    new PutObjectCommand({
      Bucket: "my-reports",
      Key: `weekly/${name}`,
      Body: bytes,
      ContentType: "image/png",
    }),
  );
}
```

Set `ContentType` to the format you export, such as `application/pdf`. Browsers use it to decide whether to show a file or to save it.

Each run overwrites the files of the last one. To keep them all, put the date into the `Key`:

```js
const day = new Date().toISOString().slice(0, 10);
const key = `reports/${day}/${name}`; // reports/2026-01-05/export--1.png
```

## Other storage

Most storage services have a client that takes a name and the bytes of a file. Use it in place of the lines that send to S3, and keep the rest. The [languages page](/docs/fusionexport/languages#send-the-file-to-a-browser) shows what `exportAsStream` returns in each language.

## Common problems

| What you see | What to do |
| --- | --- |
| The file is on your computer and not in the bucket | The name has to start with `s3:` or `ftp:` |
| `Access Denied` from Amazon | The key may not write to this bucket. Allow it to put objects there |
| An FTP server that never answers | A firewall blocks port 21, or the server wants SFTP. For SFTP, use your own code |
| Several files, but one in the bucket | They have the same name. Put `<%= number(1) %>` in `outputFile` |

## Related

```tiles
- [Languages](/docs/fusionexport/languages) Get the files as bytes.
- [Command line](/docs/fusionexport/command-line) Every option of the fe command.
- [Export in bulk](/docs/fusionexport/bulk) Many charts in one go.
- [Files, sizes and quality](/docs/fusionexport/output) Name the files and choose the format.
```
