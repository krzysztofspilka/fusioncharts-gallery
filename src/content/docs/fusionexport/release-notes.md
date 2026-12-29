---
title: Release notes
line: What changed in each version
search: FusionExport release notes, by version
description: What changed in each version of FusionExport, for the server, the command line and the clients for your language.
---

The newest version comes first. `./fusionexport --version` shows the one you run.

## PHP client 2.1, June 2024

- The client works with Guzzle 7 and PHP 8. The server stays at 2.0.

## 2.0, July 20, 2021

- **Excel and CSV.** Charts export their numbers as a table.
- **HTTPS** for the server and the clients.
- **License keys** remove the trial mark. See [License key](/docs/fusionexport/license).
- **Your own fonts.** Fonts on your disk that a page or its stylesheet names are used in the file.
- **New pages for dashboards** that have no page of their own.
- `--cors` lets web pages call the server.
- `--timeout` sets how long the server waits.
- `--worker-count` starts the number of workers you ask for.
- On Windows, the program is now called `fusionexport-service.exe`.
- The server runs on Red Hat 7.

## 1.2.3, April 21, 2020

- FusionStock charts export without extra files.
- The download is smaller.
- The server works with a FusionCharts package that holds only some of the files.

## 1.2.2, January 20, 2020

- `exportAsStream` gives you the files as bytes.
- The packages come with examples.
- The command line tells you when there is a new version.

## 1.2.1, August 28, 2019

- Everything the server needs is in the download again, so it starts behind a firewall.

## 1.2.0, August 8, 2019

- PDF files can have a header and a footer.
- The server can run in the background on Linux.
- The built-in FusionCharts is 3.14.

## 1.1.1, April 23, 2019

- The download is 30 MB instead of 100 MB.

## 1.1.0, March 13, 2019

- Exported dashboards can have a header and a footer.
- PDF files are no longer cut off at the edge.
- Annotations look the same in the file as on the page.

## 1.0.3, February 27, 2019

- Annotations no longer mix with each other.

## 1.0.2, January 7, 2019

- A Windows Service for the server.
- Clearer messages from the HTTP addresses.
- Files made without a license carry a trial mark.
- The server no longer restarts without end after an error.
- PNG files with a transparent background export as they should.
- The built-in FusionCharts is 3.13.3.

## 1.0.0, October 1, 2018

- `quality` sets how sharp a picture is.
- One server for the clients and the command line, in place of FusionExport Desktop and the web service.
- The keys for Amazon S3 and FTP can come from a file.
- More ways to name the files.
- The server can draw with your own copy of FusionCharts.

## Related

```tiles
- [Install the server](/docs/fusionexport/installation) Get the latest version.
- [Languages](/docs/fusionexport/languages) Install the client for your language.
- [Options](/docs/fusionexport/options) Every setting in one place.
```
