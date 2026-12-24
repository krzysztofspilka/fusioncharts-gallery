# Lens

Lens helps a person who is about to make a decision check what their data actually establishes.

Give it a chart the app already shows, an HTML table, or data in the form the app already has it: rows, columns, a SQL result, CSV, JSON, an Excel file, or a URL. It answers a small set of checkable questions with exact arithmetic, gives averages, distributions, trends, forecasts, unusual values and correlations as clearly labelled statistics and estimates kept apart from the checked figures, shows the source values and the working behind every sentence, produces a short brief to share, and says plainly what the data cannot establish: a cause, a what-if, a breakdown that is not there.

It runs entirely in the browser. Nothing leaves the page unless the host configures an AI endpoint, and then only what `ai.share` allows goes to the host's own endpoint; every figure is still computed in the browser (see [AI](#ai)). When the host passes a data URL as the data, Lens fetches that URL from the page (see [Data](#data)). Every graph it draws is drawn with FusionCharts.

The package and API name is `FusionLens` (`@fusioncharts/lens`). This folder holds the local pilot build, version 0.1.0.

## Run it

Lens is a pnpm workspace package of the FusionCharts website. Install once from the repository root:

```bash
pnpm install
```

Then, from the root:

```bash
pnpm lens:test
```

```bash
pnpm lens:typecheck
```

Or run any script below inside this folder with `pnpm <script>`. `pnpm demo` builds the bundles and the example data, then serves the site at http://localhost:4173. Set `PORT` to change the port and `LENS_CSP=strict` to serve under a policy with no inline styles.

| Command | What it does |
| --- | --- |
| `pnpm test` | Runs the whole suite, the 295 example cases among them. CI runs it as `pnpm lens:test`. |
| `pnpm typecheck` | `tsc --noEmit` over `src`, `test` and `examples`. CI runs it as `pnpm lens:typecheck`. |
| `pnpm build` | Writes `dist/index.js` (ES module), `dist/fusionlens.js` (global), `dist/auto.js` (auto-install), type declarations, and `demo/examples.json`. |
| `pnpm examples` | Rebuilds `demo/examples.json` from `examples/`. |

## Install in an app

**Existing charts, one script.** On a page that already loads FusionCharts, serve the bundle with the app. Lens finds supported charts, including ones rendered later.

```html
<script defer src="/vendor/fusionlens/0.1.0/auto.js"></script>
```

**Rows, one call.** The host passes its own FusionCharts constructor.

```js
import FusionCharts from 'fusioncharts';
import { FusionLens } from '@fusioncharts/lens';

const lens = FusionLens.init(FusionCharts, { attach: 'manual' });
const view = lens.explore(document.querySelector('#weekly'), [
  { date: '2026-03-02', tickets: 35 },
  { date: '2026-03-09', tickets: 42 },
]);
```

## API

| Call | Use |
| --- | --- |
| `FusionLens.init(FusionCharts, config?)` | Starts an installation. Safe to call more than once; installations are shared across copies of the SDK on a page. |
| `lens.attach(chart, dataset?)` | Adds Lens to a chart the host already renders. The chart is never altered. |
| `lens.explore(element, data, dataset?)` | Draws a Lens-owned view of the data (rows, or any [source](#data)): a FusionCharts line or bar, or a table when neither fits. |
| `lens.table(tableElement, { dataset?, total?, contextMenu? })` | Adds Lens to an HTML table the host renders. Reads the rendered rows only, and follows a row selection. `contextMenu: true` adds "Analyze in Lens" to the table's right-click and Menu-key menu. |
| `lens.analyze(data, { dataset?, title?, selection?, total?, surface? })` | Analyses rows (or any [source](#data)) without drawing a view, for a selection in a host grid. |
| `lens.workspace(element)` | Mounts the full-page workspace: every view of the installation as a source, and one review across up to three. Returns `{ brief(), destroy() }`. |
| `view.open({ surface? })`, `view.close()` | Opens or closes a view's analysis. |
| `view.ask(question)` | Opens the view and asks a question, exactly as if the viewer had typed it. |
| `view.chat(question?)`, `view.closeChat()` | Opens the chat beside the view (asking the question there when given), or closes it and gives the chart its width back. |
| `view.configure({ toolbar })` | This view's own [toolbar settings](#the-toolbar-uitoolbar-and-uilang), over the installation's `ui.toolbar`; `{ toolbar: null }` goes back to the installation's. Invalid settings are reported and change nothing. |
| `view.estimate(id)` | Opens the view and makes one [statistic or estimate](#estimates) (`'forecast'`, `'trend'` …) with its default question. Does nothing for one the view cannot support or the app turned off. |
| `view.inspect()` | Returns the recognized fields, the eligible checks, the reason for each disabled one, the statistics and estimates with their questions or reasons, diagnostics, and the mapping as JSON. |
| `view.replace(data, dataset?)` | Rows views only. Supplies new data, from any [source](#data); any answer on screen expires at once. |
| `view.reload()` | Rows views only. Loads a URL or function source again now; resolves when the load has settled. |
| `view.destroy()` | Removes Lens from this view; Lens does not attach to the same chart again by itself. |
| `lens.config`, `lens.diagnostics()`, `lens.destroy()` | The resolved configuration, installation diagnostics, and teardown. |

### Configuration

`FusionLens-Config.schema.json` is the reference. Everything is optional.

| Option | Default | Meaning |
| --- | --- | --- |
| `attach` | `'page'` | `'manual'` attaches only what the host passes to `attach`, `explore`, `table` or `analyze`. |
| `scope` | the document | A CSS selector for one container. |
| `tools` | all four | An allowlist of `summary`, `rank`, `compare`, `contribution`. |
| `estimates` | `true` | [Statistics and estimates](#estimates): `true` all of them, `false` none (for a regulated host), or a list of `statistics`, `distribution`, `trend`, `forecast`, `anomalies`, `control-limits`, `correlation`, `spread`. |
| `ui.entry` | `'toolbar'` | `'toolbar'` the full Lens toolbar on each view; `'button'` one button; `'hover'` a button on hover; `'api'` the host opens views itself. |
| `ui.surface` | `'drawer'` | Where an analysis opens: `'drawer'` or `'modal'`. |
| `ui.locale` | `'auto'` | Number and date formatting. |
| `ai.mode` | `'off'` | `'off'`: the chat answers locally. `'host'`: a model behind the host's own `ai.endpoint` (or `ai.request` function) words the replies; Lens computes every figure. `'intent'` and `'customer'` are accepted by the schema, reported as not part of this build, and answered locally. See [AI](#ai). |
| `ai.share` | `'lexicon'` | What goes to the host's endpoint: `'lexicon'` (labels, units, category values, period keys, declarations, computed claims; never a source row) or `'rows'` (also up to 200 source rows). |
| `ui.chat` | right, 360 px, closed | `{ position: 'right' \| 'left', width: 280–640, open: boolean, target: selector or element }`: the chat beside the chart. |
| `ui.toolbar` | the `full` preset | Which items the toolbar has, in what order, where it goes and how it looks. See [below](#the-toolbar-uitoolbar-and-uilang). |
| `ui.lang` | English | The toolbar's words, by key. See [below](#the-toolbar-uitoolbar-and-uilang). |

An element with `data-fusionlens="off"` excludes itself and everything inside it, including from manual calls and across shadow roots.

### The toolbar: ui.toolbar and ui.lang

Configured the way every charting toolbar is: a named set or your own list, its order and separators, your own items, where it goes, how it shows and how it looks, and every word. All of it is optional.

```js
FusionLens.init(FusionCharts, {
  ui: {
    toolbar: {
      preset: 'analyst',
      items: ['lens', '|', 'check', 'ask', '|', 'chart', 'table', 'population', 'evidence', 'export',
              { id: 'share', label: 'Share', icon: 'share', title: 'Send the brief to the team',
                onClick: ({ brief, view }) => shareBrief(brief) },
              'more'],
      hide: ['review'],
      position: 'top', align: 'start', visibility: 'always',
      labels: 'auto', density: 'comfortable', appearance: { variant: 'quiet' },
      initial: 'figures',
      exportMenu: ['copy-brief', 'download-brief', '|', 'png', 'svg', 'pdf', 'print'],
    },
    lang: { check: 'Prüfen', ask: 'Fragen', reviewCount: 'Review, {count} von {limit}' },
  },
});
view.configure({ toolbar: { preset: 'minimal', position: 'right' } }); // one view's own
```

| Option | Values (default first) | Meaning |
| --- | --- | --- |
| `preset` | `'full'`, `'analyst'`, `'viewer'`, `'compact'`, `'minimal'` | A named set, below. |
| `items` | item ids, `'\|'`, custom items | The order on screen, replacing the preset's list. Chart, Table and Figures form one switch, placed where the first of them is listed; a switch always keeps Chart. |
| `hide` | item ids | Takes items out of the preset or the list without restating it. |
| `position` | `'top'`, `'bottom'`, `'left'`, `'right'` | Top and bottom: a row of its own above or below the subject. Left and right: a vertical strip beside the plot: icons one under another, moved with the arrow keys up and down, its menus opening beside it. Room is made the way the chat docks: the FusionCharts chart is narrowed with its own `resizeTo` (and, on the left, moved over by a margin on FusionCharts' own element), so the chart's box and the page around it keep their size and the strip never covers the chart; with the chat docked in the same box both are counted, and the strip stands next to the chat on the same side. The chart gets its configured size back when the position changes, on `configure()` and on `destroy()`. Where room cannot be made (an HTML table, a card too narrow to keep 240 px of chart, a box that would follow the chart), the strip goes above the subject and a warning says so; Lens remembers the width at which the room went and brings the strip back to the side, once, when the box grows past it. A Lens view keeps its strip in its own slot. |
| `target` | an element, or an element id | The strip renders there instead (an app header, a side rail). The answer and the table layer stay with the subject, after it. Fullscreen then shows the subject and its answer; the strip stays in its place. |
| `align` | `'start'`, `'end'` | Where the items gather when nothing in the strip stretches (no `population`), and where a vertical strip sits: at its top or its bottom. |
| `visibility` | `'always'`, `'hover'`, `'compact'` | `hover`: out of sight until the pointer is over the subject or the strip, or focus is in it (always shown where there is no hover; a row keeps its height). `compact`: the Lens mark alone, which opens and folds the strip (Escape folds it). |
| `labels` | `'auto'`, `'icons'`, `'text'` | `auto`: words give way to icons as the strip narrows. `icons`: icons, with their names as tooltips. `text`: words always; what does not fit moves into More. A vertical strip is always icons. |
| `density` | `'comfortable'`, `'compact'` | 30 or 26 px controls. |
| `appearance.variant` | `'quiet'`, `'outlined'`, `'filled'` | `quiet`: a hairline frame and plain controls. `outlined`: no frame, each control outlined. `filled`: a tinted band. |
| `initial` | `'chart'`, `'table'`, `'figures'`, `'check'`, `'estimate'`, `'ask'`, `'evidence'`, `'export'`, `'review'`, `'more'` | Opened when the toolbar first appears, without moving focus. With a chat, `'ask'` opens the chat. |
| `exportMenu` | `'copy-brief'`, `'download-brief'`, `'csv'`, `'mapping'`, `'png'`, `'jpeg'`, `'svg'`, `'pdf'`, `'print'`, `'\|'` | The Export menu's items in order. The picture items appear on a host chart only. |

**Item ids:** `lens`, `check`, `estimate` (the Estimate menu, shown only where the view has [statistics or estimates](#estimates)), `ask`, `chart`, `table`, `figures`, `population` (the population the answer covers, and the "Data changed" warning, which shows even where the population is not listed), `evidence`, `export`, `review`, `fullscreen`, `more`. An id this build does not know, in `items`, `hide`, `initial` or `exportMenu`, is reported as a warning (`lens.diagnostics()`) and left out; it is never an error, so a configuration written for a later version still starts. Anything else that is not valid is an error, and as with every option nothing is attached. More is added by itself where the strip has to move items into it, even when it is not listed.

**Custom items:** `{ id, label, icon?, title?, onClick(context) }`. `id` is lowercase letters, digits and hyphens and not a built-in id; `label` is the words and the accessible name; `title` is the tooltip; `icon` is one of Lens's own signs (`check`, `ask`, `chart`, `table`, `figures`, `evidence`, `export`, `review`, `open`, `copy`, `workspace`, `code`, `filter`, `fullscreen`, `image`, `print`, `share`, `link`, `mail`, `star`, `bell`, `flag`, `pin`, `info`, `settings`, `chat`, `download`, `calendar`); no markup is accepted. `onClick` receives `{ id, trigger, subject, title, brief, view }`, where `brief` is the brief of the answer on screen, or `null` when there is none or it has expired. A handler that throws is reported and the toolbar carries on. JSON cannot hold a function, so the schema describes `onClick` and the SDK requires it.

**Presets:**

| Preset | Items | Also |
| --- | --- | --- |
| `full` | `lens \| check estimate ask \| chart table figures population evidence export review fullscreen more` | Every item. The default. |
| `analyst` | `lens \| check estimate ask \| chart table population evidence export review more` | The checking work, with the estimates beside it: no key-figure tiles, no fullscreen. |
| `viewer` | `lens \| ask \| chart figures population export fullscreen` | Reading, not working: no Check and no Estimate menu (a viewer asks in the chat). Export menu: `copy-brief download-brief \| png svg pdf print`. |
| `compact` | as `full` | `visibility: 'compact'`. |
| `minimal` | `lens ask export more` | `labels: 'icons'`, `density: 'compact'`, `align: 'end'`. |

What a host sets wins over what the preset sets. A view's `configure({ toolbar })` replaces the keys it gives; naming a `preset` there also replaces the installation's `items`, `hide` and `exportMenu`.

**`ui.entry` and the toolbar.** Without `ui.toolbar`, `ui.entry` works as it always has: `'toolbar'` the toolbar, `'button'` and `'hover'` the compact entries, `'api'` nothing. With `ui.toolbar`, the toolbar is the entry and `ui.entry` only sets its visibility, unless `ui.toolbar.visibility` does: `'toolbar'` → `'always'`, `'hover'` → `'hover'`, `'button'` → `'compact'`; `'api'` still adds nothing.

**Theming.** The toolbar follows the `--fusionlens-*` colour, font, radius and space properties, and has its own: `--fusionlens-toolbar-background`, `--fusionlens-toolbar-border`, `--fusionlens-toolbar-radius`, `--fusionlens-toolbar-height`, `--fusionlens-toolbar-gap` (between the strip and the subject), `--fusionlens-tool-color`, `--fusionlens-tool-hover-background`, `--fusionlens-tool-active-color` (the ink of an item under the pointer, open or on screen, and of the Lens mark), `--fusionlens-tool-radius`, `--fusionlens-tool-mark` (the line under the view on screen). Parts for `::part()` on the toolbar's host element: `toolbar-frame`, `toolbar`, `tool`, `tool-<id>` (custom items too), `separator`, `population`, `menu`, `menu-<name>`, `menu-item`, `tooltip`, `confirmation`, `answer`, `kind-tag`, `layer`. The host element carries `data-position`, `data-variant`, `data-density`, `data-visibility` and `data-align`.

**`ui.lang`** replaces any of the toolbar's words. Values are plain text (never markup); `{name}` is filled in. A key the toolbar does not use is reported as a warning and ignored. The answer's own sentences come from the engine and are English in this build. The keys:

- Strip: `toolbarName`, `toolbarNameWithTitle` ({title}), `lens`, `lensOpen`, `lensOpenWithTitle` ({title}), `lensTools`, `lensToolsWithTitle` ({title}), `dataChanged`, `populationTitle` ({population}).
- Check: `check`, `checkMenu`, `checkUnavailable` ({name}), `checkNone`, and the note on what Lens does not do: `checkBoundary` ("It does not explain causes."), `checkBoundaryEstimates` (beside an Estimate menu: forecasts and averages are under Estimate) and `checkBoundaryNoForecast` ("It does not forecast or explain causes.", only where the app turned forecasts off with `estimates`).
- Estimate: `estimate`, `estimateMenu`, `estimateUnavailable` ({name}), `estimateNote`.
- What an answer is: `kindChecked`, `kindStatistic`, `kindEstimate`.
- Ask: `ask`, `askLabel`, `askSubmit`.
- Views: `showAs`, `chart`, `table`, `figures`, `layerTable`, `layerFigures`, `layerEmpty`, `showingTable`, `showingFigures`.
- Evidence: `evidence`, `evidencePopulation`, `evidenceSelection`, `notReadYet`, `showWork`, `showWorkUnavailable`, `sourceValues`, `computedHere`.
- Export: `export`, `copyBrief`, `copyBriefDetail`, `downloadBrief`, `downloadBriefDetail`, `exportCsv`, `exportCsvDetail`, `copyMapping`, `copyMappingDetail`, `needAnswer`, `needRerun`, `noSourceValues`, `noMapping`, `downloadPng`, `downloadPngDetail`, `downloadJpeg`, `downloadJpegDetail`, `downloadSvg`, `downloadSvgDetail`, `downloadPdf`, `downloadPdfDetail`, `print`, `printDetail`.
- Review: `review`, `reviewCount` ({count}, {limit}), `addToReview`, `inReview`, `removeFromReview`, `reviewFull` ({limit}), `reviewCountDetail` ({count}, {limit}), `openWorkspace`, `openWorkspaceDetail`.
- Fullscreen and More: `fullscreen`, `exitFullscreen`, `more`, `moreAsk`, `changeSelection`, `openInvestigation`, `developer`, `developerDetail`.
- The answer under the strip: `answer`, `open`, `dismiss`, `runAgain`, `expired`.
- Confirmations: `briefCopied`, `mappingCopied`, `copyFailed`, `csvSaved`, `briefSaved`, `saveFailed`, `noCsv`, `addedToReview`, `removedFromReview`, `imageSaved` ({format}), `imageFailed` ({format}), `printing`.

### Declarations: what Lens will not guess

Lens recognizes dates, numbers, categories and identifiers on its own. It never guesses business meaning: whether a number may be added up, whether a month is complete, whether a set of groups is the whole. The host declares those per view.

```js
lens.explore(element, rows, {
  fields: {
    balance_date: { role: 'time', type: 'date', format: 'YYYY-MM' },
    customer:     { role: 'dimension', label: 'Customer' },
    ar_over60:    { role: 'measure', type: 'number', unit: 'USD', aggregation: 'balance',
                    label: '60-day-plus receivables', aliases: ['overdue receivables'] },
  },
  rowKey: ['balance_date', 'customer'],
  periods: { field: 'balance_date', grain: 'month', complete: ['2026-08', '2026-09'] },
  partition: { field: 'customer', measure: 'ar_over60', exclusive: true, exhaustive: true },
});
```

| Declaration | Effect |
| --- | --- |
| `aggregation: 'sum'` | A flow. May be added across groups and across time. |
| `aggregation: 'balance'` | A stock at a point in time. Added across groups at one date, never across dates. |
| `aggregation: 'none'` (default) | Never added. Values are compared and ranked one at a time. |
| `unit: '%'` with `percentScale` | A rate. Never summed; differences are in percentage points. |
| `additive: false` on a dimension | The values are versions of the same figures (Budget and Actual). No figure is added across them: a question holds one, or compares two. |
| `currencyField` | Checks the currency of every contributing row; totals across currencies are refused. |
| `periods.complete` | The periods the host attests are complete. Period comparisons use only these. |
| `partition` | The groups are the whole and do not overlap, so a change can be broken down by group. `controlTotals` are checked. |
| `label`, `aliases` | The names a viewer sees and may type. |

A declaration that conflicts with the data disables the affected check and produces a diagnostic. It is never silently repaired.

## Data

`lens.explore`, `lens.analyze` and `view.replace` take the data in the form the app already has it. Rows are copied exactly as before; every other form becomes rows of the same kind, and the same answers follow.

| Source | Example | |
| --- | --- | --- |
| Rows | `[{ month: '2026-03', revenue: 105000 }, …]` | read at once |
| A header row, then values | `[['month', 'revenue'], ['2026-03', 105000], …]` | read at once |
| Columns | `{ month: ['2026-02', '2026-03'], revenue: [120000, 105000] }` | read at once |
| A SQL result | `{ columns: [{ name, type? }], rows: [[…]] }`; node-postgres `{ fields, rows }`; BigQuery REST `{ schema: { fields }, rows: [{ f: [{ v }] }] }`; Snowflake SQL API `{ resultSetMetaData: { rowType }, data }`; Trino, ClickHouse and Databricks results too | read at once |
| Text | `{ text, format?, delimiter?, locale? }`: CSV, TSV, JSON or NDJSON | read at once |
| A File or Blob | `file`, or `{ file, sheet? }`: CSV, TSV, JSON, NDJSON or XLSX, by MIME type, extension or content | loads |
| A fetch Response | `await fetch('/api/export')` | loads |
| A URL | `{ url, format?, headers?, credentials?, refresh? }`, or a `URL` | loads; `reload()` fetches again |
| A function | `async ({ signal }) => source`, returning any of the above | loads; `reload()` calls it again |

A bare string is not a source, because it could be text or an address: pass `{ text }` or `{ url }`. A published Google Sheets CSV link is simply a URL.

```js
lens.explore(element, { url: '/api/reports/revenue.csv', refresh: 60 }, dataset);
lens.explore(element, fileInput.files[0], dataset);                 // CSV, JSON or XLSX
lens.explore(element, await api.get('/revenue-query'), dataset);    // a SQL result the app's API passes through
lens.explore(element, ({ signal }) => api.get('/revenue', { signal }), dataset);
```

**Loading.** A source that loads makes the view at once. It says "Loading the data…", then shows the analysis. When the data cannot be read the view says why, plainly: the request did not complete, the server answered with a status ("404 Not Found"), the text is not valid, with the line and column ("The CSV could not be read: line 4, column 12: a quoted field is never closed."), or the format is not one Lens reads. The same reason is a diagnostic (`data-network`, `data-http`, `data-parse`, `data-unsupported`, `data-timeout`, `data-too-large`, `data-loader`). No message holds a cell value or the URL, which can carry a token. A question asked while the data loads is answered when it arrives. A load is abandoned after 60 seconds.

**Revisions.** Each load that brings data is a new revision: an answer on screen expires, as it does on `replace()`. `refresh: 60` fetches again every 60 seconds (at least 5), and a hidden page waits until it is visible. `view.reload()` loads again now; the data on screen stays until the new data arrives, and a reload that fails leaves it in use and reports `data-reload-failed`.

**Numbers and dates.** Numbers written as text become exact decimal strings; nothing passes through floating point. JSON is read exactly as well: 0.1 stays 0.1, and a 19-digit identifier keeps every digit. A CSV or TSV column becomes numbers only as a whole, and only when every cell reads one way, the rule Lens applies to an HTML table: "1,234.50", "$980" and "12.5%" are numbers, but "1,234" alone could be one thousand two hundred thirty-four or one point two three four, so it stays text and the field asks for a mapping. State the number format with `locale` (`locale: 'de-DE'` reads "1.234,5" as 1234.5). Leading zeros keep an identifier ("02134") as text. Dates follow the profiler's rules: ISO dates and months are recognized, and a slash date that reads both ways (03/04/2026) is never guessed. `dataset.fields` declares formats and meaning, as for any view: `format: 'DD/MM/YYYY'` or `'MM/DD/YYYY'`, `type`, `role`, `unit`.

**XLSX.** Read with no dependency: the browser's `DecompressionStream` inflates the workbook and `DOMParser` reads its XML. Lens reads the first visible sheet, or `sheet` (a name, or a position counted from 0), and the first row that holds a value names the fields. Shared, inline and rich strings, booleans, formula results and numbers are read exactly. A number in a date format becomes an ISO date, or a local date and time when the format shows a time, in Excel's 1900 date system (its fictitious 29 February 1900 included) or the 1904 system. A column formatted as a percentage or in one currency symbol carries that as a hint; values are never rescaled. Legacy `.xls`, encrypted and ZIP64 workbooks are refused with that reason.

**SQL results.** Typed values are converted exactly: numbers stay decimal strings, epoch days and timestamps become ISO dates and instants, booleans become booleans. Nested fields (RECORD, REPEATED, VARIANT, ARRAY) are left out, with a diagnostic. A response that holds one page of a larger result says so (`data-partial-result`), and the population reads "40 of 1,847 rows".

**Limits.** As for rows: more than 10,000 rows or 20 fields is refused, not sampled, with the usual prompt to pass a smaller slice. Text, files and responses over 50 MB are refused before they are read.

**Content-Security-Policy.** Lens fetches only the URLs the host passes, from the page itself, with `credentials: 'same-origin'` unless told otherwise. The page's `connect-src` must allow the host's data URLs: `connect-src 'self'` covers the app's own endpoints; a published Google Sheets link needs `https://docs.google.com` and `https://*.googleusercontent.com`, where it redirects. A request the policy blocks shows as "the request did not complete". XLSX needs no extra directive: no worker, no `eval`, no `blob:` URL.

## AI

The chat sits beside the chart. A viewer asks in their own words; the reply comes with the line it rests on, Show work and Copy. The model never produces a number.

```js
FusionLens.init(FusionCharts, {
  ui: { chat: { position: 'right', width: 360 } },
  ai: { mode: 'host', endpoint: '/api/lens/chat', headers: { 'X-CSRF-Token': csrf }, share: 'lexicon',
        context: { text: ['Figures are for the EMEA sales team.'] } },
});
view.chat('Which region drove the change in March?');
```

**Modes.** With `ai.mode: 'off'` (the default) the chat is fully working: the local parser reads the question and the engine answers it, and the status line says "Local answers, computed in this browser". With `'host'` the status line says "AI wording, every figure computed by Lens", and each card says who worded it. `'intent'` and `'customer'` stay valid and answer locally: `'host'` is the built form of the customer-model idea (the host's server calls its own model account), without a token exchange.

**The flow.**

1. Lens reads the question itself first. What its parser declines (what-ifs, seasonal patterns, percentiles, and statistics or estimates this data cannot support), what names a cause, and what uses words the view does not have are answered by Lens alone, with no model call. Those refusals stand with AI on.
2. Otherwise the question, a compact description of the view (the lexicon) and the eligible checks as tools go to the host's endpoint.
3. The model returns tool calls. Lens validates each one (known options only, the request shapes of `src/types.ts`, and no category value the viewer did not name) and runs it exactly through the engine. The typed claims (each with its value as Lens writes it) and Lens's own sentences go back. Up to four rounds.
4. The model writes a short reply. The number guard checks it. An engine refusal is shown in Lens's words, never the model's.
5. If the endpoint fails, times out (20 s a round), declines, or replies outside the contract, the chat gives the local answer and a note saying why.

Answers expire the moment the data changes, as in the drawer; a question in flight is abandoned.

**The number guard.** Every number, percentage, money amount and date in the reply must match a value in the claims of the conversation's checks on the current data, in any form Lens writes it (exact decimal, formatted measure or change, signed or unsigned, the observation dates). A change stated against its sign ("rose" for a fall) also fails. A failing sentence is replaced by the engine's own sentence (shown with a dotted underline) or removed, and the card says it was corrected. Example, with the claims net change `-15000` USD and relative change `-12.5` %:

| Model wrote | Card shows |
| --- | --- |
| Revenue fell by $15,000 (12.5%) from February 2026 to March 2026. | as written |
| Revenue fell by $16,000 in March. Spending was steady. | Revenue fell $15,000 (12.5%), from $120,000 in February to $105,000 in March. Spending was steady. *(corrected)* |
| Revenue fell 15%. Or: Revenue rose by $15,000. Or: Revenue fell in January 2026. | the engine's sentence *(corrected)* |

**Transport.** `ai.endpoint` is a same-origin path (`/api/lens/chat`); Lens POSTs JSON with `credentials: 'same-origin'` and refuses redirects. `ai.headers` are for the host's own endpoint (a CSRF token), never a provider key. In code, `ai.request: (payload, signal) => Promise<response>` replaces the endpoint for any other route the host controls.

**What is sent.** With `share: 'lexicon'` (the default): metric labels, units and aggregation, category values (up to 100 per field), period keys (up to 200 per axis), the declarations in a line each, which checks can run, the conversation on the current data, and the claims Lens computed. Never a source row. `share: 'rows'` adds up to 200 source rows of the visible fields as normalized values. Identifier and likely-sensitive fields are never sent.

**The contract** (types in `src/types.ts`, "AI chat"):

```ts
// Lens → host endpoint (POST, application/json)
{ protocol: 'fusionlens.ai/1', system: string, view: AiViewDescription, context: string[],
  tools: { name: 'summary' | 'rank' | 'compare' | 'contribution', description: string, parameters: JSONSchema }[],
  toolChoice: 'auto' | 'none',            // 'none' on the last round
  share: 'lexicon' | 'rows',
  messages: ( { role: 'user', text }
            | { role: 'assistant', text, toolCalls?: { id, name, input }[], opaque? }
            | { role: 'tool', results: { callId, status: 'ok' | 'refused' | 'invalid', tool, question?,
                                         sentences?, claims?: { id, kind, value, formatted, unit, observations, … }[],
                                         reason?, hint? }[] } )[] }
// host endpoint → Lens
{ text: string, toolCalls?: { id, name, input }[], stop: 'end' | 'tools' | 'refused' | 'length',
  opaque?: unknown /* provider state, returned unchanged with that assistant turn, ≤ 64 KB */, model?: string }
```

**A relay.** `scripts/ai-relay.mjs` is a small Node relay to the Anthropic Messages API with tool use. It reads `ANTHROPIC_API_KEY` on the server and never returns it; upstream errors reach the browser only as a plain 502 or 429. The header comment says how to adapt it to OpenAI, Gemini, Bedrock, Vertex AI or Foundry: only its two translation functions change.

The relay is closed by default, and refuses to start without these two settings:

- **Who may call it.** Pass `authorize(req)`, the app's own session check, to `createRelay`. Or set `LENS_RELAY_SECRET` (32 characters or more) and have the app's proxy add it as the `X-Lens-Relay-Secret` header after its own session check. The browser never sees the secret.
- **Which pages may call it.** `LENS_ALLOWED_ORIGIN` lists the app's origins, separated by commas. A request with no `Origin` header, or another one, gets a 403.

It also holds the parts a page could abuse:

- **The system prompt and the tools are fixed on the server.** The relay builds the prompt from Lens's own rules and the request's view and context, and ignores the request's `system`. Only Lens's tool names are offered, and an assistant turn may carry back only the content the relay returned.
- **Output is capped.** `max_tokens` is 2,000 a round by default (`LENS_AI_MAX_TOKENS`, at most 16,000). Thinking counts against it, so the default effort is `low` (`LENS_AI_EFFORT`). The default model is `claude-opus-5-5` (`LENS_AI_MODEL`).
- **Each client address gets 20 requests a minute** (`LENS_RATE_LIMIT`). A question takes up to four. Behind a proxy, set `LENS_TRUST_PROXY=1` to count the address the proxy adds to `X-Forwarded-For`. The count is kept in memory, per process.

Mount it on the app's origin. Lens posts with same-origin credentials, so the app's cookies reach the proxy as on any other route.

**Where the chat goes.** Docked inside the subject's own box: Lens narrows the FusionCharts chart with its instance API (`resizeTo`; on the left also a margin on FusionCharts's own element) and restores the configured size on close, so the host's layout never moves; if narrowing would resize the host's box after all, the chart is restored and the sheet is used. On a subject narrower than 560 px or shorter than 280 px, and on HTML tables, the chat opens as a side sheet at the window's edge, like the drawer (a bottom sheet on a phone): opening it below the subject would either push the host's content down or cover it. `ui.chat.target` renders it into a host element instead. One chat is open per installation; `ui.chat.open: true` opens the first view's chat on load without taking focus, where it can dock beside the chart or has its target: where it would be a sheet over the page (a phone, a narrow card) it waits for the viewer. The toolbar's Ask opens the chat.

The chat is keyboard-operable (Enter asks, Escape closes and returns focus; as a bottom sheet on a phone it holds Tab, like the drawer there), announces each settled answer politely, follows light and dark, respects reduced motion, and runs under a strict Content-Security-Policy.

## The interface

**The toolbar** is the default entry: one strip on each chart, table and Lens-owned view. On a host chart or table it takes a row of its own above the subject (or below it, beside it, or in a host element: see [`ui.toolbar`](#the-toolbar-uitoolbar-and-uilang)) and never alters the subject.

| Item | What it does |
| --- | --- |
| Lens | Opens the full investigation in a drawer or modal. |
| Check | The checks available on this view, each as its concrete question, or the reason it is not available. |
| Estimate | The [statistics and estimates](#estimates) this view supports (averages, distributions, trend lines, forecasts, unusual values, control limits, correlation, spread), each as its concrete question or the reason it is not available. Shown only where the view has them. |
| Ask | A question in the viewer's own words. |
| Chart, Table, Figures | The view as drawn, its source values as a sortable table, or up to four verified key figures. On a host chart the table and figures appear in a layer the viewer dismisses. |
| Evidence | The population the answer covers, the selection behind it, the working, and the source values. |
| Export | Copy or download the brief, export the source values as CSV, copy the field mapping. On a host chart also the chart's picture as PNG, JPEG, SVG or PDF, and Print: made by FusionCharts in the browser (`getSVGString()`, `FusionCharts.batchExport` in its client mode, `print()`), never by an export server. PNG, JPEG and PDF need `img-src data:` in the page's policy; on an iPad, where FusionCharts would send them to its server, only SVG and Print are offered. |
| Review | Add the view to a review of up to three sources, and open the workspace. |
| Fullscreen | The subject with its strip and its answer on the whole screen; Escape returns. Lens puts the element that holds both (the subject's parent) full screen and, only while it is, lays it out as a column in which the subject takes the room left: a chart drawn at a percentage size grows with it. (Resizing the chart alone with `resizeTo` was not used: the chart's box keeps its own height from the page's stylesheet, so a taller chart would overflow its box and cover what follows it.) Offered where the browser has the Fullscreen API. |
| More | Whatever the strip has no room for, as one flat list, and the developer details. |

An answer appears under the strip with the line it rests on: how many source values, which revision of the data, and that it was computed in the browser. Every answer carries a small tag saying what it is, "Checked", "Statistic" or "Estimate" (`.fl-kind-tag`, part `kind-tag`; an estimate's tag has a dashed frame, so the difference never rests on colour). A question Lens declines is shown the same way: "Not answered", the question as asked, the reason, and the checks it can offer instead. Nothing is computed for a host chart until the viewer reaches for the toolbar.

**The drawer and the modal** hold the full investigation: the answer, its working and source values, the checks, the evidence and the developer details. The drawer is a non-modal dialog at the window's edge, and the page stays usable beside it; the modal is centred over a dimmed page and holds focus. Below 640 px both are bottom sheets over most of the page, and both hold focus there, so Tab never reaches a control the sheet covers. Escape closes either and hands focus back.

**Charts Lens draws.** A Lens view draws its data as a FusionCharts line or horizontal bar with the host's constructor (or a table when neither fits), fitted to the width it has, in FusionCharts' own attributes: values on the marks only where the plot has room for them (otherwise they are in the tooltips), x-axis labels on one line, on two, or every n-th one (`labelStep`), never over each other, and a bar's axis reaching far enough past the longest bar for its value. It fits them again when its box is resized. Its numbers are written as the sentences write them: the same fraction digits for the unit (money shows cents only when a value has them, and then on every value), the same currency or percent sign, the locale's separators.

**The workspace** (`lens.workspace(element)`, or "Open workspace" from any toolbar) lists every view as a source with its facts and its most useful verified finding, opens any source's investigation in place, says how the sources line up (different cut-off dates, grains or units; the same metric agreeing or disagreeing), and produces one review brief. Sources are shown side by side. Lens never joins them or adds one to another. Without a mounted workspace, "Open workspace" opens the same component in a full-window dialog. Every toolbar's Review says how full the review is ("Review, 2 of 3"), whichever view was added.

The interface is keyboard-operable throughout (toolbar and menu patterns, one tab stop per toolbar), follows the host's light or dark mode, and respects reduced motion.

## What a viewer can ask

Four checks, each computed exactly and each available only when the data supports it:

- **Change**: the difference between two observations or two complete periods, absolute and relative.
- **Ranking**: groups in order by value, or by how much each changed between two observations.
- **Breakdown**: which groups account for a change, reconciled to the net change.
- **Summary**: count, range, and a total where one may be stated.

Beside them, labelled and kept apart, the [statistics and estimates](#estimates): averages and medians, distributions, trend lines, forecasts, unusual values, control limits, correlations and standard deviations.

Questions are typed in plain English and read by a deterministic local parser. [src/intent/PHRASES.md](src/intent/PHRASES.md) lists the phrasings that are tested, and every refusal with its wording.

A typed question is answered exactly as asked, or declined with a reason. Lens does not substitute a nearby question. It will fix a date for the viewer (the latest) and say so; it never chooses a category for them. It declines causes, what-ifs, thresholds and targets that are not in the data, and anything the data does not hold.

Every answer carries its working, the source values it used, the population it covers, and a brief to copy. When the underlying data changes, the answer expires immediately.

## Estimates

Lens answers three kinds of question, and every answer says which it is, in a word beside it, wherever it appears: the drawer, a Lens view, the chat card, the brief and the evidence.

| Label | What it is | Examples |
| --- | --- | --- |
| **Checked** | Exact figures from the four checks. Nothing to qualify. | Change, ranking, breakdown, summary |
| **Statistic** | Exact descriptive figures that rest on a summarising choice. The method and the population are stated ("unweighted mean of 4 regions' March revenue"). A mean that does not terminate is shown rounded, with "about". | Mean, median, lowest, highest, count, distribution |
| **Estimate** | Model-based figures. Each states its method, its inputs (which observations; complete periods only), its fit, its uncertainty (a range, its level and how it was computed) and its assumptions. Never stated as fact; rounded to about three significant figures (or the unit's step) and always said with "about". | Trend line, forecast, unusual values, control limits, correlation, standard deviation |

> If the straight-line trend of the last 12 months continued, revenue in January 2026 would be about $126,000 (95% range $122,000 to $130,000). … Lens does not say whether this will happen: the range shows how far it could reasonably go if the pattern held.

Statistics and estimates are typed results of their own (`src/estimates`), never inside a checked result. Lens still declines causes and what-ifs.

### The methods

| Id | Label | Method | Needs | Uncertainty | Wording |
| --- | --- | --- | --- | --- | --- |
| `statistics` | Statistic | Unweighted mean, median, lowest, highest and count, in exact decimal arithmetic | 2 values | none: exact (a mean that does not terminate is "about") | "Across the 8 reps, the unweighted mean quota attainment is 95.08125%." |
| `distribution` | Statistic | Histogram: Sturges' rule, ⌈log₂ n⌉ + 1 bins, widened to a round width (1, 2, 2.5 or 5 × 10ⁿ); each bin from its lower edge to under its upper, the last one closed | 8 values | none: exact counts | "The most common range is 400 to under 425, with 10 of the 59 values (8 bins of 25)." |
| `trend` | Estimate | Least squares on the period index, t = 0 … n − 1 | 4 evenly spaced periods | 95% range of the slope: b ± t(n − 2) × s / √Sxx; fit R² and residual spread | "On a straight-line fit, revenue rose by about $2,140 a month (95% range +$1,870 to +$2,410 a month)." When the range includes zero: "the data does not establish a direction." |
| `forecast` | Estimate | Linear regression when R² ≥ 0.3, else the mean of the last 3 periods; at most min(6, ⌊n/3⌋) periods ahead | 6 evenly spaced complete periods | 95% prediction range: linear ŷ ± t(n − 2) × s × √(1 + 1/n + (t₀ − t̄)²/Sxx); moving average ŷ ± t(m − 1) × s₁ × √h, s₁ the RMS of the average's own one-step errors | "If the straight-line trend of the last 12 months continued, … would be about …". Always: "Lens does not say whether this will happen." |
| `anomalies` | Estimate | Robust z-score, 0.6745 × (x − median) / MAD, flagged at \|z\| ≥ 3.5 (mean absolute deviation × 1.2533 when the MAD is zero); along time also the change from one period to the next | 8 values | the usual band: median ± 3.5 × MAD / 0.6745 | "… is unusual compared with the rest of this series … Lens flags them; it does not say why." Never a cause. |
| `control-limits` | Estimate | Individuals chart: centre at the mean, σ = average moving range ÷ 1.128 (the standard for individual values; robust to a shift), warning ±2σ, action ±3σ | 8 evenly spaced periods | the ±3σ action limits (about 99.7% of a steady, roughly normal process) | "One month is outside the action limits: …" |
| `correlation` | Estimate | Pearson's r on aligned keys (the same month, the same campaign); strength below 0.1 none, below 0.3 weak, below 0.7 moderate, else strong | 6 pairs | 95% range by Fisher's z: tanh(atanh r ± 1.96 / √(n − 3)) | "… moved together, strongly: Pearson r is about 0.93 (95% range 0.64 to 0.99). Moving together does not show that one causes the other." |
| `spread` | Estimate | Sample standard deviation (n − 1); the variance when asked | 3 values | 95% range from χ² with n − 1 degrees of freedom | "the standard deviation … is about 16.6 percentage points (95% range 11.0 to 33.9 percentage points)" |

The rules every method follows, as the checks do:

- **Complete periods only.** With `periods` declared on the time axis, only complete periods are used and the ones left out are named. A day inside a complete month counts as complete. With no declaration the observations are taken as supplied, and the answer says a period still in progress would pull the figures down.
- **Evenly spaced.** A trend, a forecast and control limits need consecutive months, or days a constant number apart (daily, weekly). A missing value is a gap, never a zero, and the reason says which.
- **One series.** Values at one key are added only where a total may be stated: a flow at a complete period, a balance at one date. A rate, or a measure not declared additive, is never added; the answer asks the viewer to choose one group and offers the values. A version dimension (`additive: false`, Budget and Actual) is held to one value. Every period must add up the same groups.
- **Rates across groups** are an unweighted mean, and the note says it is not the overall rate (which would weight each group by its volume). **Balances over time** are an average balance, and say so. **Across groups**, each group counts once, and a date the question leaves open is fixed to the latest complete one, and said.
- **Rounding.** An estimate is stated at the step of about three significant figures of the largest of the figure and its range, never finer than a whole unit for a count of whole things; R² and r at two decimals.
- **Never below zero** for a measure that is never negative: a projection or range that would dip below zero starts at zero, and a note says so.

Exact Decimal arithmetic is used for every statistic (sums, means, medians, lowest, highest, bins). Floating point is used only inside estimates, and their figures are rounded on output.

### Questions

The parser reads averages, medians, "per day", distributions, trends, forecasts ("what will", "next month", "where is … heading", "will …"), unusual values, control limits, "move together" and correlations, and standard deviations, and binds the rest of the question as for a check (see [PHRASES.md](src/intent/PHRASES.md), "Statistics and estimates"). When the data cannot support one it says why, plainly: "This view is a single snapshot by expense line, so it has no history to project", "A forecast needs at least 6 complete months; there are 4." A forecast further ahead than the horizon, a whole quarter, several groups at once ("which region will grow most") and "when will …" are declined; a cause ("will the promotion lift revenue") and a what-if stay declined.

A yes/no question about the future ("Will we finish over budget?") gets the projection and its range, and the plain statement that Lens does not say whether it will happen. A verdict against a line is given only when the line is itself in the data (a Budget value for the projected period, beside the Actuals being projected) and the whole range lies on one side of it; even then it is labelled Estimate. A line that is not in the data ("over 120,000") gets no verdict, and the answer says so.

### Where they appear

- **The toolbar's Estimate menu** lists every method this view supports, with the question it answers here, or the reason it cannot. Choosing one opens the drawer on it. Toolbar options from the SDK: `estimates?: { items: { id, label, question, available, reason? }[]; run(id) }`.
- **The drawer, modal and workspace** show the label and the method, the sentence, what it rests on, a FusionCharts mini chart for a trend, a forecast or control limits (the values solid, the estimate dashed, the range dotted, with the key in words under it), Show evidence (method, inputs, formula, fit, range, assumptions, the working and the values used) and Copy brief. The host's charts are never altered: the mini chart is Lens's own, drawn with the host's FusionCharts (`msline`, in the core bundle).
- **A Lens view** shows the label and the sentence under its title; the evidence opens in the drawer.
- **The chat** shows the label on each card, and Show evidence. With AI on, each eligible method is a tool (`statistics`, `distribution`, `trend`, `forecast`, `anomalies`, `control_limits`, `correlation`, `spread`); the result carries its label, its figures and its evidence. The number guard lets an estimate's figure stand only in a sentence that says "about", "roughly", "estimate" or "would be", and never in one that says something "will" happen; otherwise Lens's own sentence replaces it.
- **`view.inspect().estimates`** lists every method with its kind and its question, or the reason it cannot run.
- **`estimates: false`** (or a list) in the configuration turns them off, for a regulated host: no menu, no tools, no answers, and the parser's questions for them are declined as turned off.

## Guarantees

- **Exact arithmetic for every checked figure.** Decimal arithmetic on integers, not floating point. Every sentence is produced from typed claims that the tests assert. Statistics are exact too; estimates are model-based, always labelled Estimate, and never stated as fact (see [Estimates](#estimates)).
- **Nothing leaves the page unless the host sends it to its own endpoint.** With `ai.mode: 'off'` (the default) there are no network requests, other than the fetch of a data URL the host passes as the data. With `ai.mode: 'host'` the chat posts only what `ai.share` allows, and only to the host's own same-origin endpoint or function; no model key is ever in the page. No storage, no telemetry. Content is copied or downloaded only when the viewer asks. The host may listen for content-free `fusionlens:activity` events (`open`, `answer`, `estimate`, `copy`, `export`, `chat`); `estimate` carries the method and how it ended, never a figure.
- **Strict Content-Security-Policy.** No `eval`, no inline scripts, no style strings.
- **Limits.** Up to 10,000 rows and 20 fields per view. Larger inputs are refused, not sampled. Text, files and responses over 50 MB are refused before they are read.
- **Charts supported for `attach`:** `line`, `column2d`, `bar2d`, `msline`, `mscolumn2d`, `msbar2d`.

## Example library

`examples/` holds 34 worked decisions across seven functions (finance, sales, supply chain, customer operations, product and growth, people, marketing). Each is a JSON file: who is deciding what, the data, three to six questions with the exact figures Lens must produce, statistics and estimates with their expected figures and labels where the data supports them, and up to three questions it must decline or narrow, each with the reason. The expected figures of the statistics and estimates are worked out without Lens, by `examples/estimate-expectations.py` (exact fractions, least squares, published t and χ² tables).

The examples are test cases. `test/examples.test.ts` runs all 295 of them (185 checks, 15 statistics and estimates, 95 limits) on every `pnpm test`, and the site renders the same files live.

To add one, copy a file in the matching function folder, follow `examples/types.ts`, and run `pnpm test`. The harness reports the first figure or phrase that does not match.

## The site

`pnpm demo` serves these pages from `demo/`, with the built bundles and FusionCharts from the same origin (see [Run it](#run-it) for the policy). Every chart on them is drawn with FusionCharts.

| Page | What it is |
| --- | --- |
| `index.html` | The home page: Lens live on the site's own charts and data: the chat, the three labels, data in other shapes, the toolbar options, how the AI wording is checked, the working, what Lens declines, the example library and the ways to install it. |
| `examples.html` | The example library, by function and by industry. |
| `example.html?id=…` | One example, live: the source, its checks, its statistics and estimates, and the questions Lens declines or narrows, each answered by Lens when asked. |
| `developers.html` | A host dashboard with Lens installed: existing charts, actions on hover, views drawn from data, a selection in a modal, a configured toolbar, the chat, statistics and estimates, data in other shapes, `inspect()` and diagnostics, and the calls. Deep links (`?open=revenue`, `?ask=…`, `?at=chat` …) are listed in `demo/demo.js`. |
| `late.html` | Lens loaded after the charts have rendered. |
| `lab.html` | The interface lab: every surface on one page, with deep links to a state (a menu open, a check run, the workspace, each toolbar option, `?lang=de`, the chat left or right), listed at the top of `demo/lab.js`. |
| `lab-frame.html` | The lab in a frame of a given size (`?w=375&h=812&q=…`, a phone's by default), to check narrow layouts in a wide window. |

## Layout

| Path | Contents |
| --- | --- |
| `src/core` | Decimal arithmetic, calendar handling, limits, snapshots. |
| `src/profile` | Column recognition and the first view. |
| `src/ops` | The four operations and their eligibility. |
| `src/estimates` | Statistics and estimates: series, methods, eligibility, wording and the mini chart's data, kept apart from the checks. |
| `src/render` | Results into sentences, working and briefs. |
| `src/intent` | The question parser and its tested phrase set. |
| `src/config` | Configuration and declaration validation, in exact parity with the schema. |
| `src/adapter` | Reading and watching FusionCharts charts; the charts Lens draws. |
| `src/table` | Reading and watching HTML tables. |
| `src/data` | Data sources: rows, columns, SQL results, CSV, TSV, JSON, NDJSON, XLSX, files, URLs and functions, read exactly. |
| `src/engine` | Binding a question to a request, selection controls, key figures, export. |
| `src/ai` | The chat: the view description and tools for a model, tool-call validation, the number guard, the transport, docking beside the chart. |
| `src/sdk` | Installations, views, sessions, the workspace controller. |
| `src/ui` | The toolbar, the drawer and modal, the chat panel, the workspace, and the design tokens. |
| `examples`, `test` | The example library and the cross-module tests. |
| `demo`, `scripts` | The site and the build and serve scripts. |

## Differences from the specification (v0.2)

The MVP specification and the later product plan are internal documents, kept outside this repository. Where this build goes beyond or departs from the specification:

- **Entry.** The default entry is a toolbar on each view (`ui.entry: 'toolbar'`), not a single "Explore" button. The single button remains as `'button'`, labelled "Check the numbers".
- **Surfaces.** `ui.surface` adds a modal beside the drawer. The workspace is a full-page surface.
- **More ways in.** `lens.table`, `lens.analyze` and `lens.workspace`, from the product plan.
- **Ranking by change** between two observations, as a second form of the ranking check.
- **Key figures, CSV export, and a review** of up to three sources with one combined brief.
- **Schema additions**, all optional and backward compatible: field `label` and `aliases`; `aggregation: 'balance'`; `additive: false` on dimensions; `ui.entry` values `toolbar` and `hover`; `ui.surface`; `schemaVersion: 2`; `ai.mode: 'customer'` (accepted, not built); `ai.mode: 'host'` with `endpoint`, `headers`, `request`, `share` and `context`; `ui.chat`; `ui.toolbar` and `ui.lang`; `estimates`.
- **Statistics and estimates**, labelled and kept apart from the checked figures, where the specification declined forecasts and averages outright.

## Not built

- Managed intent parsing (`ai.mode: 'intent'`) and the customer-account token exchange (`'customer'`). The built AI path is `'host'`: the host's own endpoint, with `scripts/ai-relay.mjs` as an example relay.
- Streaming the AI wording as it is written; the chat shows each reply once it has passed the number guard.
- A web worker and lazy loading of the panel; the product plan's 1,000-row cap (this build keeps the specification's 10,000).
- Scenarios and projected balances, a currency bridge, saved investigations.
- A breakdown between two versions (Budget to Actual by department, reconciled). The ranking by change gives the same per-group figures without the reconciliation sentence.
- A breakdown over time while holding one version of a versioned dimension.
- Highlighting a point on the host chart from an answer.
- Toolbar items with a menu of their own for a host's custom item (a custom item is one button), and a toolbar that remembers the last item chosen.
- Hovering a FusionCharts chart under a policy without `'unsafe-inline'` styles raises `style-src` reports from FusionCharts' own tooltip code (`fusioncharts.js`); Lens itself adds none. This is FusionCharts' to fix, and is recorded here as a known limitation.
- A browser extension, BI migration, a managed service, framework wrappers.
- Apache Arrow and Parquet inputs. Both are recognized by their first bytes and refused with that reason; pass CSV, JSON, XLSX or a query result instead.
- For estimates: seasonal models, exponential smoothing and technical indicators (moving averages, Bollinger bands …); derived series; percentiles and an IQR test; weighted means and overall rates; a statistic or an estimate over a range of dates, or of several groups at once; projecting a quarter or a year from monthly values. A range is not capped at 100% for a percentage: Lens cannot tell a completion rate from one that may exceed it. Trend lines and forecasts are drawn in Lens's own surfaces only, never on the host's chart (by design), and the workspace's review brief lists checked findings only.
