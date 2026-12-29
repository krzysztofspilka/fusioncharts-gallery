---
title: Third-party licenses
line: The open-source code inside FusionCharts
search: Open-source licenses inside the library
description: The open-source code inside the FusionCharts and FusionGrid files, with the license and copyright holder of each part.
---

This page lists the open-source code that ships inside FusionCharts and FusionGrid. Use it when your company reviews the licenses of a product before it is released.

FusionCharts and FusionGrid themselves are commercial software, not open source. Their [license terms](https://www.ideracorp.com/legal/FusionCharts) are separate from the licenses below, and the [license guide](/docs/getting-started/license) shows how to add your key.

| Your question | Section |
| --- | --- |
| Which open-source code do the chart files hold? | [In fusioncharts.js](#in-fusioncharts-js) |
| Does the Excel export add anything? | [In the Excel export](#in-the-excel-export) |
| What about the data grid? | [In FusionGrid](#in-fusiongrid) |
| Is the React or Vue component open source? | [The framework packages](#the-framework-packages) |
| How do I keep the copyright notices? | [Keep the notices in your build](#keep-the-notices-in-your-build) |

The tables name each part as its own notice or its own package does. They don't give version numbers, because a release can update a part. [Make a list for your version](#make-a-list-for-your-version) shows how to get those.

## In fusioncharts.js

`fusioncharts.js` is the main file of the library, so every page with a chart loads these parts. The smaller `fusioncharts/core` is built from the same packages, DOMPurify and jsPDF included, so read this list for it as well.

### Drawing and browser support

| Part | License | Copyright | What it is |
| --- | --- | --- | --- |
| [Raphaël](https://github.com/DmitryBaranovskiy/raphael), modified | MIT | Dmitry Baranovskiy, Sencha Labs | Draws SVG shapes |
| [DOMPurify](https://github.com/cure53/DOMPurify) | Apache-2.0 or MPL-2.0 | Cure53 and other contributors | Cleans HTML in texts |
| [Ramda](https://github.com/ramda/ramda) | MIT | Scott Sauyet and Michael Hurley | Functions for lists and objects |
| [core-js](https://github.com/zloirock/core-js) | MIT | Denis Pushkarev, CoreJS Company | Newer JavaScript for older browsers |
| [Babel helpers](https://github.com/babel/babel) and regenerator-runtime | MIT | Sebastian McKenzie and other contributors, Facebook | Newer JavaScript syntax for older browsers |
| [promise-polyfill](https://github.com/taylorhakes/promise-polyfill) | MIT | Taylor Hakes, Forbes Lindesay | Promises for older browsers |
| [mutationobserver-shim](https://github.com/megawac/MutationObserver.js) | MIT | Graeme Yeates | Watches the page in older browsers |
| [raf](https://github.com/chrisdickinson/raf) | MIT | Chris Dickinson | Times animations |
| [performance-now](https://github.com/braveg1rl/performance-now) | MIT | Braveg1rl | Measures time |
| [TypeScript helpers](https://github.com/microsoft/tslib) | 0BSD | Microsoft | Small functions the compiler adds |

`fusioncharts.timeseries.js` holds a copy of core-js too. `fusioncharts.vml.js`, for very old browsers, holds a copy of Raphaël.

The notice at the top of `fusioncharts.js` also credits JSON v2 and Firebug Lite, with a link to each.

### Export to images and PDF

These parts turn a chart into a file [in the browser](/docs/export/in-the-browser). They are inside `fusioncharts.js` even if you never export.

| Part | License | Copyright | What it is |
| --- | --- | --- | --- |
| [jsPDF](https://github.com/parallax/jsPDF) | MIT | James Hall and other contributors | Writes PDF files |
| [html2canvas](https://github.com/niklasvh/html2canvas), with css-line-break and text-segmentation | MIT | Niklas von Hertzen | Turns HTML into a picture |
| [canvg](https://github.com/canvg/canvg) | MIT | Gabe Lerner | Turns SVG into a picture |
| [svg-pathdata](https://github.com/nfroidure/svg-pathdata) | MIT | Nicolas Froidure | Reads SVG paths |
| [StackBlur](https://github.com/flozz/StackBlur) | MIT | Mario Klingemann | Blurs a picture |
| [fast-png](https://github.com/image-js/fast-png) and [iobuffer](https://github.com/image-js/iobuffer) | MIT | Michaël Zasso | Reads PNG files |
| [fflate](https://github.com/101arrowz/fflate) | MIT | Arjun Barrett | Compresses data |
| [pako](https://github.com/nodeca/pako) | MIT and Zlib | Vitaly Puzrin and Andrei Tuputcyn | Compresses data |

jsPDF brings smaller pieces by other authors. Each has its own notice in the file.

| Piece of jsPDF | License in its notice | Author |
| --- | --- | --- |
| Plugins for outlines, forms and files | MIT | Aras Abbasi, Steven Spungin, Owen Leong |
| XMP metadata plugin | MIT text | Jussi Utunen |
| Unicode Bidi Engine | MIT | Alex Shensis |
| [omggif](https://github.com/deanm/omggif), a GIF reader | MIT text | Dean McNamee |
| WebP reader | MIT text | Dominik Homberger |
| JPEG encoder | BSD text with three conditions | Adobe Systems |
| Encryption script from FPDF | "A permissive license", with no usage restriction | FPDF |
| MD5 function | None given. The notice says the author "does not specify a particular license" | Joseph Myers |
| RGB color parser | "Use it if you like it" | Stoyan Stefanov |

"MIT text" means that the notice prints the words of the MIT license without its name. The last three rows have no standard license name, so a scanner may flag them for a person to read.

## In the Excel export

`fusioncharts.excelexport.js` is a file of its own. Without the [Excel export](/docs/export/in-the-browser), your page doesn't load it.

| Part | License | Copyright | What it is |
| --- | --- | --- | --- |
| [JSZip](https://github.com/Stuk/jszip) | MIT or GPLv3, as you choose | Stuart Knightley | Writes the zip file that an Excel file is |
| [pako](https://github.com/nodeca/pako) | MIT and Zlib | Vitaly Puzrin and Andrei Tuputcyn | Compresses data |

The other chart packs, the themes and the maps carry the FusionCharts notice only, or none.

## In FusionGrid

`fusiongrid.js` is the main file of the [data grid](/docs/fusiongrid/overview).

| Part | License | Copyright | What it is |
| --- | --- | --- | --- |
| [Svelte](https://github.com/sveltejs/svelte) | MIT | The Svelte contributors | Draws the grid |
| [SheetJS](https://sheetjs.com) (`xlsx`) | Apache-2.0 | SheetJS | Writes Excel files |
| [json-as-xlsx](https://github.com/LuisEnMarroquin/json-as-xlsx) | MIT | Luis En Marroquin | Turns rows into a sheet |
| [svelte-autocomplete-select](https://github.com/tiaanduplessis/svelte-autocomplete-select) | MIT | Tiaan du Plessis | A list with a search field |
| [core-js](https://github.com/zloirock/core-js) | MIT | Denis Pushkarev, CoreJS Company | Newer JavaScript for older browsers |
| [TypeScript helpers](https://github.com/microsoft/tslib) | 0BSD | Microsoft | Small functions the compiler adds |

## The framework packages

The packages that connect FusionCharts to a framework are open source, under the MIT license. They still need the commercial `fusioncharts` package to draw a chart.

| Package | License | Packages it installs |
| --- | --- | --- |
| `react-fusioncharts` | MIT | [uuid](https://github.com/uuidjs/uuid), MIT |
| `angular-fusioncharts` | MIT | [tslib](https://github.com/microsoft/tslib), 0BSD |
| `vue-fusioncharts` | MIT | [mixin-deep](https://github.com/jonschlinkert/mixin-deep), MIT |
| `vue-fusioncharts` | MIT | [underscore](https://github.com/jashkenas/underscore), MIT |
| `vue-fusioncharts` | MIT | [websocket-extensions](https://github.com/faye/websocket-extensions-node), Apache-2.0 |
| `svelte-fusioncharts` | MIT | None |
| `jquery-fusioncharts` | MIT | None |

## Keep the notices in your build

The MIT license asks you to include its copyright and permission notice in all copies of the code. What you do for that depends on how you load FusionCharts.

| You load FusionCharts | What to do |
| --- | --- |
| With script tags | Serve the files unchanged, so that their notices stay. Then [add the missing license texts](#add-the-missing-license-texts) |
| Through a bundler, such as Vite or webpack | Write the notices to a file of their own, because a bundler can drop them from the script. Then [add the missing license texts](#add-the-missing-license-texts) |

For a bundler, save this program in your project. It copies each license notice from the installed file into `licenses.txt`:

```js title="notices.mjs"
import { readFile, writeFile } from "node:fs/promises";

const files = ["fusioncharts.js", "fusioncharts.excelexport.js"];
const notices = new Set();

for (const file of files) {
  const code = await readFile(`node_modules/fusioncharts/${file}`, "utf8");
  for (const [comment] of code.matchAll(/\/\*[\s\S]*?\*\//g)) {
    if (/licen[sc]e|copyright/i.test(comment)) notices.add(comment);
  }
}

await writeFile("public/licenses.txt", [...notices].join("\n\n"));
console.log(`${notices.size} notices saved`);
```

1. Set `files` to the FusionCharts files you use, and `public` to the folder your site is published from.
2. Run `node notices.mjs` before each build.
3. Open `licenses.txt` and search for "Dmitry Baranovskiy". If the name is there, the program found the notices.
4. Publish the file with your site.

### Add the missing license texts

Not every part in the tables above has a notice comment inside the FusionCharts files. Ramda and core-js are two examples. The program collects comments, so `licenses.txt` doesn't hold those texts either.

1. Open `licenses.txt`, or the files you serve.
2. Find the parts in the tables that have no license text there.
3. Copy the license text of each one from its repository. The tables link to it.
4. Publish these texts with your site.

This page lists facts and isn't legal advice. If a notice raises a question, ask the person in your company who approves licenses.

## Make a list for your version

A license review needs the exact versions in your project. Your package manager can list them, with everything the `fusioncharts` package installs.

```bash tab="npm"
npm sbom --omit=dev --sbom-format=cyclonedx
```

```bash tab="pnpm"
pnpm licenses list --prod
```

npm prints a software bill of materials in the CycloneDX format, which most license scanners read. pnpm prints a table of packages and licenses.

These lists cover packages. They can't see code that was built into a file before it was published, such as html2canvas in `fusioncharts.js`. For that code, use the tables above. A search of the installed file for `@license` or `Copyright` doesn't find every part.

## Related

```tiles
- [License key](/docs/getting-started/license) Add your key to FusionCharts.
- [Bundle size](/docs/advanced/bundle-size) What each file weighs.
- [Host the files yourself](/docs/security/host-the-files) Serve the files unchanged, and update them.
- [Report a problem](/docs/security/report-a-problem) Answers for a security review.
```
