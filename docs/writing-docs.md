# Writing the docs

The docs live in `src/content/docs/<section>/<page>.md`. The table of contents is `src/lib/docs/outline.ts`: it holds every page and its address. `src/lib/docs/nav.ts` puts each page in one product and one group of its sidebar. The products are the row under the menu. The .NET guides have no place in that row: the ASP.NET integration leads to them. Say FusionStock for everything with a time axis, never FusionTime, except in a class name or an old address. For a new page, add it to both and write the file: the section's landing page, the search and the Markdown copy follow.

Read these three pages first. They set the standard:

- `src/content/docs/getting-started/quick-start.md`
- `src/content/docs/charts/column-and-bar.md`
- `src/content/docs/customization/tooltips.md`

## What a good page does

A page helps one reader do one job. Decide who that reader is, and choose one type:

| Type | The reader wants to | Example |
| --- | --- | --- |
| Tutorial | Learn by making something | `getting-started/quick-start.md` |
| How-to | Do one task | `customization/tooltips.md` |
| Reference | Look up an exact value | `api/components.md` |
| Explanation | Understand how it works | `getting-started/key-concepts.md` |

- **The opening says what the reader gets,** when to use it, when not to, and what they need first. Keep it to three short paragraphs.
- **The shortest correct path comes first.** Options, limits and rare cases follow.
- **Steps are numbered and end in a visible result.** Say what to do when it doesn't appear.
- **A live example comes early.** Say what to try before it, and which settings did the work after it.
- **Each section stands alone,** because search and AI assistants quote single sections. Name the setting instead of writing "it" or "the above".
- **Settings are in tables,** with accepted values, the default and the effect.
- **A chart's page helps the reader choose.** It has "When to use it", with better picks for other data, and a `parts` block.
- **Every sentence is tested** with the library (see "Check a claim"). Leave out what you can't confirm. Old guides are often wrong.
- **No old topic is lost.** `src/lib/redirects/old-docs.ts` names the old pages behind each new one.
- **It ends with "Common problems",** a table of what a reader sees and what to do.
- **It is as short as the subject allows.** Say each thing once. Cut praise and metaphors.

## Copy rules

- Plain English for people who may read it as a second language. Short sentences, everyday words, US spelling.
- Sentence case in headings. A heading names a task or a thing: "Sort the columns", not "Sorting".
- Speak to the reader as "you". Say what a setting does, not what it "allows you to" do.
- Never list three or more things inside one sentence. Use a list or a table.
- No long dashes and no "·". No exclamation marks.
- Not these words: simply, just, easily, seamless, powerful, leverage, robust, please, click here.
- No version numbers in advice. Say "the latest version". Release notes are the one exception.
- Nothing unfinished, planned or "coming soon". Never run down FusionCharts or another product.
- Say setting, not attribute. Say chart, not visualization. Say placeholder, not macro. Say column, slice or point, not data plot.

## The header

```md
---
title: Tooltips
line: The few words under the title, up to 70 characters, with no full stop
search: What someone would type to find this page, 35 to 45 characters, with no full stop
description: One or two full sentences for search results, 100 to 160 characters, ending in a full stop.
---
```

The title becomes the page's `h1`, so the text starts at `##`.

Search results show `search` after "FusionCharts | ". Write it for a person who has never seen these docs: name the kind of chart or the framework, and say what the page helps with. "Rotate, wrap or hide chart axis labels" is found, and "Labels" is not. A section's landing page has its own `search` and `description` in `outline.ts`.

## Live examples

````md
```js example title="Hours of sleep" height=420 try="Chart = type: bar2d|column2d" try="Values = showValues: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "How many hours a day mammals sleep", numberSuffix: " h" },
    data: [
      { label: "Horse", value: 2.9 },
      { label: "Human", value: 8 },
    ],
  },
}
```
````

The block holds one object: the options `new FusionCharts()` takes, without `renderAt`, `width` and `dataFormat`. The card draws it, lets the reader edit it, and writes it out as a whole program for JavaScript, React, Angular, Vue and Svelte.

- `title` is required, and each example on a page has its own. `height` is in pixels, 400 if left out.
- `try` adds a row of buttons that change one setting. The part before `=` is the label in plain words. A bare name is a chart setting. A path such as `dataSource.data.0.value` reaches anything else, and `type` changes the chart. Two values such as `0|1` become Off and On. Use one or two per example, for what the page is about, and give the setting its starting value in the options.
- Always set `theme: "nova-light"`. In dark mode the card swaps in `nova-dark`, so set no background or text colors that only work on white.
- **Keep charts colorful.** The Nova themes draw one series in one color, so a chart with one series needs `paletteColors`, for example `"#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E"`. Charts with several series are colorful as they are.
- Functions work, as in `events: { dataPlotClick(event, args) { console.log(args.displayValue); } }`. What they log shows in a box under the chart.
- `actions` adds buttons above the code: `actions: { "Add a day": (chart) => chart.setJSONData(…) }`. Each gets the drawn chart.
- For FusionStock use `type: "timeseries"` with `schema` and `data` beside `dataSource`. `data` holds rows, or the name of a file in `public/docs/data/`.
- For a map use `type: "maps/world"`.
- ` ```js example grid ` draws a FusionGrid. Its object holds `schema`, `data`, the grid's own options and `events`.
- An example is short enough to read: about 40 lines at most. Put longer data in a file for FusionStock, or choose fewer rows.

### Data

Every number on the site is real and confirmed by two independent sources. Take data from `src/lib/real-data/*.ts`, with its notes in `docs/real-world-data/*.md`. Never make numbers up, and never use fake sales or revenue. Code that isn't drawn may use neutral placeholders, such as `rows` or `value: 12`.

For FusionStock, save rows as JSON in `public/docs/data/<name>.json`, under 150 kB each. Reuse a file that is there before adding one.

## Other blocks

| Write | For |
| --- | --- |
| ` ```js parts title="…" ` | A chart with numbers on its parts. See "Parts of a chart" |
| ` ```js program ` | The same options as a whole program in each framework, without drawing them |
| ` ```bash tab="npm" ` | Fences right after each other with `tab` share one box |
| ` ```html title="index.html" ` | Code with a file name |
| ` ```text ` | Text that isn't code, such as an error message. It is shown without colors |
| ` ```settings column2d ` | A table of settings, one name per line. Add the part they belong to for others: ` ```settings column2d data ` |
| ` ```tiles ` | Links as tiles: `- [Title](/docs/…) One short line.` |
| ` ```source csv ` | A live data source: its demo on sample data, its code and what to install. The slugs are in `src/lib/data-sources/cards.ts`, and each has one place in the docs |
| ` ```integration nuqs ` | The running demo of FusionCharts with another tool. The slugs are in `src/lib/integrations/`, and each has one page |
| `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]` | A callout. One a page is plenty |
| `::: react vue` … `:::` | Text about those frameworks. Several in a row become tabs, so write at least two. Use it when the code differs in more than the example card shows |

Use the settings block instead of writing a table of settings by hand. Look names up first:

```bash
node scripts/docs/settings.mjs column2d tooltip
```

End a page with `## Related` and two to four tiles. Link a chart page to its demo (`/demos/charts/<slug>`) and to its settings (`/docs/api/settings/<type>`). Links have no trailing slash and stay on this site.

Install commands name packages without a version. Where code sets a license key, write `key: "YOUR_LICENSE_KEY"`, and never copy a real one.

## Parts of a chart

````md
```js parts title="The parts of a column chart" height=440
{ type: "column2d", dataSource: { … } }
---
- 616,37 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 210,232 **Column** One entry of your data. Its height is the value.
```
````

The picture is always drawn 760 pixels wide, and `height` pixels high, or 440. The two numbers say where the middle of the dot goes, from the top left corner. Put a dot beside its part, not over a word. Use six to twelve parts, in the order a reader looks at them. The text of a part can hold inline code, such as `` `showValues` ``.

## A page about another tool

Each page in `src/content/docs/integrations/` shows FusionCharts with one tool. It opens with the running demo, then says in order:

1. what the tool is, and what a reader gains from the two together;
2. how the two work together, in short points that name the files or calls that matter;
3. where the pair works best, as four or five points of `**Industry:** a use`.

A web framework has a guide in `frameworks/` instead, with its demo near the end, under "A finished app to start from".

## Check a claim

`scripts/docs/probe.mjs` runs a script in a real browser with the installed library. It can draw a chart, list its shapes, move the mouse over them and click them.

```js
// try.js
const chart = await draw({ type: "column2d", dataSource: { chart: { theme: "nova-light" }, data: [{ label: "A", value: 1 }] } });
return { tooltip: await hover([460, 300]), svg: chart.getSVGString().length };
```

```bash
node scripts/docs/probe.mjs try.js picture.jpg
```

Use it for what a method returns, what an event passes, what a default is and what a setting changes.

## Before a page is done

```bash
DOCS=charts/radar pnpm exec vitest run tests/unit/docs.test.ts
```

Then open the page and look at it at 1440 and 390 pixels wide, in light and dark. Click each `try` button and each action, and check that the browser's console has no errors.
