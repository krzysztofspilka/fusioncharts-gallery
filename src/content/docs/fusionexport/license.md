---
title: License key
line: Remove the trial mark from exported files
search: Add your license keys to FusionExport
description: Remove the trial mark from exported files by starting the FusionExport server with your license keys.
---

License keys remove the trial marks from the files that FusionExport makes. Without a key, FusionExport has all its features, so you can build and test your whole report before you buy.

A file can carry two marks, and each has a key of its own:

| Key | Removes the mark of |
| --- | --- |
| `--license-key` | FusionExport, which made the file |
| `--fusioncharts-license-key` | FusionCharts, which drew the chart in the file |

You set both keys on the server when you start it. Your code and your charts stay as they are. The key on your web pages doesn't count here, because the server draws with its own copy of FusionCharts.

## Add your keys

You need both keys, which came with your plan. FusionExport is in every FusionCharts plan. If you miss one of the keys, [write to us](/docs/help/support).

1. **Stop the server** if it is running.
2. **Start it with the keys:**

```bash
./fusionexport --license-key YOUR_FUSIONEXPORT_KEY --fusioncharts-license-key YOUR_FUSIONCHARTS_KEY
```

3. **Export a chart** and look at the file. Both marks should be gone. If one is left, see [The mark is still there](#the-mark-is-still-there).

## Where the key goes

A key in a command stays in the history of your terminal. On a server that runs all the time, use a settings file:

```json title="server.json"
{
  "host": "127.0.0.1",
  "port": 1337,
  "licenseKey": "YOUR_FUSIONEXPORT_KEY"
}
```

Start the server with `./fusionexport --config-file server.json`. Keep the file out of Git, because the key is yours alone.

The name of the key depends on how you start the server:

| You start the server with | The FusionExport key is called |
| --- | --- |
| A command | `--license-key` |
| A [settings file](/docs/fusionexport/installation#change-the-address-or-the-number-of-workers) | `licenseKey` |
| Docker | `license-key` |
| The Windows Service | `LicenseKey` |

Restart the server after a change. It reads the keys only when it starts.

## Before a key runs out

Each key is valid until a date, which came with it. Put the date in your calendar and ask for a new key in time. Then restart the server with the new key. Your code stays the same.

## Behind a firewall

The server checks the key by itself, without a request to FusionCharts or anyone else. It works on a machine without internet access.

## The mark is still there

Look at one file, and check these points in order:

1. **It is the other mark.** The FusionExport key doesn't remove the mark of FusionCharts.
2. **The key has a space or a line break in it.** Copy it again.
3. **The key has run out.** Look at the date that came with it.
4. **Your code talks to an old server** that still runs in the background. `./fusionexport list` shows the ones that run.

If the mark stays, [support](/docs/help/support) can look at your key.

## The mark appeared without a change in your code

The first releases of FusionExport had no key. If you updated the server, or installed it again on another machine, you now have a release that asks for one. Start it with your keys, and the marks are gone.

## Related

```tiles
- [License key for FusionCharts](/docs/getting-started/license) Set the key on your pages.
- [Install the server](/docs/fusionexport/installation) Start it and keep it running.
- [Options](/docs/fusionexport/options) Every setting of the server.
- [Support](/docs/help/support) Ask a person.
```
