# Writing the text of a demo

Every demo has a short text under it. The text tells a professional what the chart is, what it is made of and where it works best. It is reference text, so it is formal, exact and brief. The docs pages follow [writing-docs.md](writing-docs.md) instead.

## Charts and stock

The text is in `src/lib/catalog/content/*.ts`, one entry per demo:

```ts
"column-2d": {
  description:
    "A column chart compares values across categories with vertical bars. The height of each column represents one value, measured from a common baseline.\n\nThis example compares the highest peaks of the seven continents. Mount Everest is nearly 1,900 m higher than Aconcagua, the second highest.\n\nA column chart is suitable for up to about 12 categories. A bar chart is a better choice for long names, and a line chart for dates.",
  components: [
    "Columns: one for each category, with a height that represents the value",
    "Category axis: the names of the categories along the bottom",
    "Value axis: the scale that the heights are read against",
    "Data labels: the exact value above each column",
  ],
  bestFor: [
    "Retail: sales by product line in one quarter",
    "Healthcare: admissions by hospital department",
    "Manufacturing: output by plant or production line",
    "Education: enrollment by faculty",
    "Government: spending by department",
  ],
},
```

- `description` has two or three paragraphs, each with one to three sentences:
  1. **What the chart is.** Its first sentence names the chart type and defines it: "A Pareto chart ranks ...". The rest says how the chart is read.
  2. **What this example shows.** It starts with "This example", and gives one or two findings from the data on the screen.
  3. **When to use another chart**, if there is something to say. It names the limit, then the better choice.
- `components` has three to six typical parts of the chart, each as `Part: what it stands for`. List only what this demo draws. Start with the marks that carry the data, then the axes, then labels, legends and controls.
- `bestFor` has four to six points, each as `Industry: use case`. Name a real industry or a department, and a concrete use case with its measure. Every industry in a list is different.

A demo that shows a feature, such as rotated labels or a trend line, defines the feature in its first sentence and names the chart type it belongs to.

## Maps

The text is in `src/lib/map-demos.ts`: `about` has two or three paragraphs in the same order, `elements` lists the layers and charts, and `bestFor` lists the industries. `fit` says in one or two sentences what FusionCharts provides for this kind of map.

## Integrations and data sources

The text is in `src/lib/integrations/about.ts` and `src/lib/data-sources/pages.ts`:

```ts
nuqs: {
  what: "nuqs is a state library for React that stores values in the address of a page. It allows a component to use each value as ordinary React state, with a type and a default.",
  gain: "Thanks to the integration with FusionCharts, users can share a chart as a link because the whole view is part of the address. Everyone who opens the link sees the same chart.",
  bestFor: [
    "Finance: a filtered report that a colleague opens from a message",
    "Customer support: a link to the exact view a customer sees",
    "Sales: a saved view for each region",
    "Journalism: a chart that opens on the figures an article quotes",
  ],
},
```

## Voice

- **Third person.** Never "you", "your", "we", "our" or "let's". Say "users", "readers", "analysts" or name the thing: "The chart shows", "Selecting a bar opens".
- **No orders to the reader** in descriptions. "The legend hides a line when its entry is selected", not "Click the legend to hide a line".
- **Name the subject.** No sentence starts with "It", "This one" or "They". Say "The chart", "A radar chart", "The upper line".
- **Formal, not stiff.** Whole words, not contractions: "does not", "cannot". No jokes, no chat, no questions, no exclamation marks. No figures of speech: a chart has no "price", and a line does not "tell a story".
- **Short sentences** of up to 25 words, with one idea in each. Active voice. Present tense for the chart.
- **Never three or more things in one sentence.** Two are fine. A longer list belongs in `components` or `bestFor`.
- **Exact and true.** Every number comes from the demo's data. Do not add facts that the data does not show, and round as the chart does.
- US spelling, sentence case. No long dashes, no "·", no version numbers. No full stop at the end of a point in a list.
- Not these words: simply, just, easily, seamless, powerful, leverage, robust, perfect, great, nice, story, eye.

`tests/unit/demo-texts.test.ts` checks the rules that a machine can check.
