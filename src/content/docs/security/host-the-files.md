---
title: Host the files yourself
line: Serve FusionCharts from your own domain
search: Host the chart files yourself, or offline
description: Serve FusionCharts from npm or from your own domain, check CDN files with a hash, and run charts without internet access.
---

FusionCharts is a set of script files. A script file can do anything on the page that loads it, so it matters who can change the files. When your own server sends them, only you can.

Host the files yourself when:

- your page is in production
- your [content security policy](/docs/security/content-security-policy) should name only your own address
- charts have to work without internet access

Use the CDN to try things out, or [with a hash](#check-files-from-the-cdn) in each script tag.

## Choose where the files come from

| | npm and a build | Your own folder | The CDN |
| --- | --- | --- | --- |
| Best for | Apps built with a tool such as Vite | Pages with script tags | Trying things out |
| Who serves the files | You | You | FusionCharts |
| Works without internet | Yes | Yes | No |
| How to check the files | The lockfile does it | They are your own | A hash in each script tag |

The library is the same in all three, so you can change from one to another at any time. [Installation](/docs/getting-started/quick-start) has the first steps for each.

## With npm

If you install `fusioncharts` with npm and build your site, you host the files already. The build puts the library into the scripts of your site.

```bash
npm install fusioncharts
```

npm writes a lockfile, `package-lock.json`, with the exact version of each package and [a hash of its content](https://docs.npmjs.com/cli/configuring-npm/package-lock-json). npm refuses a package whose content doesn't match its hash. For this check to work on every build:

1. **Commit the lockfile** to your repository, together with `package.json`.
2. **Use `npm ci` on the server that builds your site.** It [installs what the lockfile says](https://docs.npmjs.com/cli/commands/npm-ci), and stops if the two files disagree. `npm install` may write a new lockfile instead.

Yarn and pnpm have a lockfile of their own. Follow the same two rules there.

## With script tags

You need Node.js and a folder that your server shows to visitors, here `public`.

1. **Save this script.** It copies the files your pages need from the npm package.

```js title="scripts/copy-charts.js"
import { cpSync, rmSync } from "node:fs";

const FILES = [
  "fusioncharts.js",
  "fusioncharts.charts.js",
  "fusioncharts.widgets.js",
  "themes/fusioncharts.theme.nova-light.js",
];

rmSync("public/fusioncharts", { recursive: true, force: true });
for (const file of FILES) {
  cpSync(`node_modules/fusioncharts/${file}`, `public/fusioncharts/${file}`);
}
```

2. **Run the script before each build,** so that the folder always holds the version from your lockfile:

```json title="package.json"
{
  "type": "module",
  "scripts": {
    "charts": "node scripts/copy-charts.js",
    "build": "npm run charts && vite build"
  }
}
```

3. **Load the files** from your own address:

```html title="index.html"
<script src="/fusioncharts/fusioncharts.js"></script>
<script src="/fusioncharts/fusioncharts.charts.js"></script>
<script src="/fusioncharts/themes/fusioncharts.theme.nova-light.js"></script>
```

4. **Check the result.** Open the page and the Network tab of your browser. Every file of the library should come from your own address.

Keep the names and the folders as they are. When a page draws a chart type whose file isn't loaded, `fusioncharts.js` looks for the file next to itself. A gauge makes it ask for `/fusioncharts/fusioncharts.widgets.js`, and a map for a file in `/fusioncharts/maps/`.

If `fusioncharts.js` isn't in that folder, for example because it is part of a script of your own, set the folder:

```js
FusionCharts.options.scriptBaseUri = "/fusioncharts/";
```

### Maps

Each map is a file with the outlines of its regions. The `fusioncharts` package has the world and the USA. The `fusionmaps` package has all other maps, in thousands of files. Copy the ones you draw, and put them all in one `maps` folder.

| To draw | Take |
| --- | --- |
| Any map | `fusioncharts/fusioncharts.maps.js` |
| The world | `fusioncharts/maps/fusioncharts.world.js` |
| The USA | `fusioncharts/maps/fusioncharts.usa.js` |
| Japan, or any other map | `fusionmaps/maps/fusioncharts.japan.js` |

### Themes and fonts

The Nova themes use the font of your page and load nothing. Three older themes load a font from Google. If you use one of those, read [how to avoid that request](/docs/security/requests-and-data#requests-to-other-companies).

## Check files from the CDN

A script tag can contain the hash of the file it expects. The browser computes the hash of the file it received, and runs the file only if the two match. If somebody changed the file on its way to the visitor, the page shows no charts and doesn't run the changed file. This is called [subresource integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity).

1. **Choose a version.** Write its full number in the address, in place of `VERSION`. The [releases page](/enterprise/releases) lists the versions.
2. **Make the hash** of each file you load:

```bash
curl -s https://cdn.fusioncharts.com/fusioncharts/VERSION/fusioncharts.js | openssl dgst -sha384 -binary | openssl base64 -A
```

3. **Compare it with the npm package.** The files are the same, so this command should print the same hash for the same version:

```bash
openssl dgst -sha384 -binary node_modules/fusioncharts/fusioncharts.js | openssl base64 -A
```

4. **Put the hash in the script tag,** with `sha384-` in front, and add `crossorigin`:

```html
<script
  src="https://cdn.fusioncharts.com/fusioncharts/VERSION/fusioncharts.js"
  integrity="sha384-THE_HASH_YOU_MADE"
  crossorigin="anonymous"
></script>
```

5. **Reload the page.** The chart should draw. If it doesn't, the console says which file failed the check.

Without `crossorigin="anonymous"` the browser can't read a file from another site, so it can't check the file and blocks it.

> [!WARNING]
> Don't use a hash with the address that contains `latest`. That address serves a new file after every release. The hash then no longer matches, and your charts disappear.

A hash covers one script tag. Files that `fusioncharts.js` loads by itself have no tag, so the browser doesn't check them. Give each file you need a tag with a hash of its own, also the files for special chart types and for maps.

## Run charts without internet

Charts work on a network without internet access. Drawing needs no server, and neither does the check of your [license key](/docs/getting-started/license).

1. **Build your site on a computer that has internet access,** or with your company's own copy of the npm registry.
2. **Copy the finished site to the closed network.** It contains the library if you host the files in one of the two ways above.
3. **Look for addresses outside the network** in your script tags and in the settings of your charts.
4. **Set `exportMode` to `client`,** so that exports don't wait for a server they can't reach.

[Requests and your data](/docs/security/requests-and-data#stop-requests-to-other-companies) has the whole setup, with a policy that blocks requests to other addresses.

## Keep it up to date

A file on your own server doesn't change until you replace it. Fixes, also those for security, arrive in new releases. Look for new releases on a fixed day, for example once a month.

| Command | What it tells you or does |
| --- | --- |
| `npm outdated` | Which packages have a newer version |
| `npm update fusioncharts` | Installs the newest one that your `package.json` accepts |
| `npm install fusioncharts@latest` | Installs the newest one of all |
| `npm audit` | Which packages have a known security problem |
| `npm audit signatures` | Whether your packages are the ones the npm registry signed |

After an update:

1. Read [what changed](/docs/changelog/version-4).
2. Look at your charts.
3. Commit the new lockfile.
4. If you load files by script tag, run the copy script again. For files from the CDN, make new hashes.

[Upgrade](/docs/changelog/upgrade) has the details.

### Check for known problems in your build

[`npm audit`](https://docs.npmjs.com/cli/commands/npm-audit) compares the packages in your lockfile with a public list of known problems. In a build, this command stops the build when it finds a serious one:

```bash
npm audit --omit=dev --audit-level=high
```

`npm audit` sees packages, and not what is inside a file. `fusioncharts.js` contains some open source libraries. They are updated with our releases, and the changelog names them. A clean audit therefore doesn't replace an update to the latest version.

[Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/about-dependabot-version-updates) and similar tools look for new versions for you. They open a pull request when one is out, and you test and merge it.

## What hosting protects and what it doesn't

| Group | What belongs to it |
| --- | --- |
| Protected | The library files on your page come from your server, in the version you installed. With a hash, the browser refuses a changed file from the CDN |
| Assumed | Nobody else can change your repository or your server. You compared the hash with the npm package |
| Not covered | Problems in the version you installed, until you update. Data and text on the page, which [other pages of this section](/docs/security/overview) cover |

## Common problems

| What you see | What to do |
| --- | --- |
| `Loading chart. Please wait.` that stays | A file is missing in your folder. The Network tab shows its name with a 404 |
| "FusionCharts is not defined" | The address in the script tag is wrong, or the hash doesn't fit |
| `Failed to find a valid digest` in the console | The file changed. Make a new hash, and look why it did |
| A message about `CORS` and an integrity attribute | Add `crossorigin="anonymous"` to the script tag |
| The old version after an update | The browser kept the old file. Put the version into the name of your folder |
| `npm ci` stops with an error | `package.json` and the lockfile disagree. Run `npm install` and commit both |

## Related

```tiles
- [Installation](/docs/getting-started/quick-start) Every way to add the library.
- [Content security policy](/docs/security/content-security-policy) Allow your own address and no other.
- [Upgrade](/docs/changelog/upgrade) Move to a newer version, step by step.
- [Report a problem](/docs/security/report-a-problem) If you find something we should fix.
```
