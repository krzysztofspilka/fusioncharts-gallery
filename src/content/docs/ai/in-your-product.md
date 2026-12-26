---
title: Charts in your AI product
description: Let a language model answer with a chart. Ask it for JSON in a fixed shape, and check the reply on your server before you draw the chart.
---

This guide shows how to add charts to the answers of an AI product, such as a chat about your company's data. It is for developers who already send questions to a language model from their own server.

The model has a small task: it chooses the type of chart and the columns to draw. Your server checks the choice and takes the numbers from your data. Your code also sets the style. So a wrong reply can't change a number in the chart or the look of the chart.

You need these things:

- A server that you control
- A language model, from any company
- The rows that answer the question, from your database
- FusionCharts in your web page. See [Installation](/docs/getting-started/installation)

If you want an assistant to write chart code for you, you don't need this guide. See [Ways to work with an assistant](/docs/ai/overview).

## Example of an answer with a chart

A user asked "Which source gave the UK most of its electricity in 2025?" The product answered "Wind and solar, with 106.6 TWh. Gas came second." and showed this chart:

```js example title="The answer to a question" height=380 try="The model picks = type: bar2d|column2d|doughnut2d"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity in 2025, in TWh",
      formatNumberScale: 0,
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
    },
    data: [
      { label: "Wind and solar", value: 106.6 },
      { label: "Gas", value: 93.2 },
      { label: "Bioenergy and hydro", value: 46.4 },
      { label: "Nuclear", value: 35.9 },
      { label: "Oil and other", value: 11.5 },
      { label: "Coal", value: 0 },
    ],
  },
}
```

Each part of this chart has one source:

| Part | Where it comes from |
| --- | --- |
| The type and the title | The model |
| The names and the values | The rows from your database |
| The theme and the colors | Your code |

## How an answer becomes a chart

1. Your server gets the rows for the question from your database.
2. The server sends the question and the rows to the model, with a schema for the reply.
3. The model replies with JSON. The JSON names the type of chart and the columns. It also has a sentence for the user.
4. The server checks the reply and builds the chart options from the rows.
5. If the reply is wrong, the server tells the model why and asks once more. If the second reply is wrong too, the server sends a text and the rows.
6. The browser shows the text and draws the chart.

Calculate sums and averages in your database in step 1. Models make mistakes in calculations. Send only as many rows as a chart can show.

## Step 1: Define the shape of the reply

Describe the reply with a [JSON Schema](https://json-schema.org). The models in step 2 can follow a schema strictly, so you get JSON without extra text around it.

```js title="schema.js"
export const schema = {
  type: "object",
  additionalProperties: false,
  required: ["text", "chart", "title", "label", "values"],
  properties: {
    text: { type: "string", description: "The answer, in one or two sentences." },
    chart: { type: "string", enum: ["none", "column", "bar", "line", "doughnut"] },
    title: { type: "string", description: "What the chart shows, with the unit." },
    label: { type: "string", description: "The column with the name of each row." },
    values: { type: "array", items: { type: "string" }, description: "One to three columns with numbers." },
  },
};
```

Keep the schema small. A model that fills in five fields makes fewer mistakes than a model that writes a whole chart. Keep the value `none` for questions that need no chart.

Add these rules to the instructions of the model:

```text title="Instructions"
Answer the question from the rows. Use only numbers that are in them.

Choose a chart only if it helps to read the answer:
- none: the answer is one number, or yes or no
- column: compare a few things with short names
- bar: compare things with long names, or more than eight of them
- line: how something changed over time
- doughnut: the parts of one whole, six at most

Write the names of the columns exactly as they are in the rows.
```

## Step 2: Send the schema to the model

Write a function `askModel` that returns the text of the reply. It sends three things to the model:

- the instructions from step 1
- the question of the user
- the rows

The rest of this guide is the same for every model. The place for the schema depends on the model:

| Model and its guide | Where the schema goes |
| --- | --- |
| [Claude](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) | `output_config.format`, with the type `json_schema` |
| [GPT](https://developers.openai.com/api/docs/guides/structured-outputs) | `text.format`, with the type `json_schema` and `strict: true` |
| [Gemini](https://aistudio.google.com/docs/structured-output) | `response_format`, with the type `text` and the MIME type for JSON |

If your model has no such setting, put the schema into the instructions and ask for JSON only. The check in the next step finds replies that don't follow it.

## Step 3: Check the reply and build the chart options

A schema can guarantee that `label` is a text. It can't guarantee that your rows have a column with this name. The function `toChart` checks this, and then builds the options for FusionCharts.

`toChart` uses the function `plain` for every text that appears in the chart. Copy `plain` from [Clean the text](/docs/security/text-from-users#clean-the-text).

```js title="to-chart.js"
import { plain } from "./plain.js";

// The only charts a reply can lead to: for one column of numbers, and for several.
const TYPES = {
  column: { one: "column2d", several: "mscolumn2d" },
  bar: { one: "bar2d", several: "msbar2d" },
  line: { one: "line", several: "msline" },
  doughnut: { one: "doughnut2d" },
};

const STYLE = {
  theme: "nova-light",
  formatNumberScale: 0,
  paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
};

/** Turns a reply into the options of a chart. Throws with a reason the model can read. */
export function toChart({ chart, title, label, values }, rows) {
  if (chart === "none" || rows.length === 0) return null;
  if (rows.length > 60) throw new Error("There are too many rows to draw. Choose none");
  if (!Array.isArray(values) || values.length < 1 || values.length > 3) {
    throw new Error("values needs one to three columns");
  }

  const count = values.length === 1 ? "one" : "several";
  const type = Object.hasOwn(TYPES, chart) && TYPES[chart][count];
  if (!type) throw new Error(`A ${chart} chart can't show ${values.length} columns`);

  for (const name of [label, ...values]) {
    if (Object.hasOwn(rows[0], name)) continue;
    throw new Error(`No column "${name}". There are: ${Object.keys(rows[0]).join(", ")}`);
  }
  for (const name of values) {
    if (rows.every((row) => row[name] === null || Number.isFinite(row[name]))) continue;
    throw new Error(`"${name}" holds more than numbers`);
  }

  const settings = { ...STYLE, caption: plain(title) };
  const labels = rows.map((row) => ({ label: plain(row[label]) }));

  if (count === "one") {
    const data = rows.map((row, i) => ({ ...labels[i], value: row[values[0]] }));
    return { type, dataSource: { chart: settings, data } };
  }

  const dataset = values.map((name) => ({
    seriesName: plain(name),
    data: rows.map((row) => ({ value: row[name] })),
  }));
  return { type, dataSource: { chart: settings, categories: [{ category: labels }], dataset } };
}
```

If you write your own version, keep these three rules:

- **Allow a fixed list of types.** The reply says `bar`, and your code changes it to `bar2d`. Any other word causes an error.
- **Take the values from your rows.** The model only names a column, so it can't change a number.
- **Write errors that the model can use.** "No column 2025. There are: source, y2025" tells the model how to correct the reply.

With several columns, the column names appear in the legend. Give the columns names that people understand, such as `Solar` instead of `sum_solar_twh`.

## Step 4: Handle a wrong reply

A reply can be wrong in three ways:

- It isn't valid JSON, for example because it was cut off.
- It is valid JSON with wrong content, such as a column that doesn't exist.
- The model refused to answer.

This function handles all three in the same way:

```js title="answer.js"
import { askModel } from "./ask-model.js";
import { toChart } from "./to-chart.js";

export async function answer(question, rows) {
  let note = "";

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const reply = JSON.parse(await askModel({ question, rows, note }));
      return { text: reply.text, chart: toChart(reply, rows), rows };
    } catch (error) {
      note = `Your last reply didn't work: ${error.message}`;
    }
  }

  return { text: "I couldn't draw a chart for this. Here are the numbers.", chart: null, rows };
}
```

The variable `note` contains the reason of the first error. Add it to the message in `askModel`. After two wrong replies, the function returns the rows without a chart, so the user still gets the numbers.

## Step 5: Draw the chart in the browser

The server sends finished chart options. The browser adds the element and the size, and draws the chart.

```js title="chat.js"
import FusionCharts from "./fusioncharts.js";

export async function ask(question, bubble) {
  const response = await fetch("/api/answer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const { text, chart, rows } = await response.json();

  bubble.querySelector("p").textContent = text;
  if (!chart) return showTable(bubble, rows);

  new FusionCharts({
    ...chart,
    renderAt: bubble.querySelector(".chart"),
    width: "100%",
    height: 320,
    dataFormat: "json",
    events: {
      dataPlotClick: (event, args) => suggest(`Tell me more about ${args.categoryLabel}`),
    },
  }).render();
}
```

- `./fusioncharts.js` is the file where you [load the library](/docs/getting-started/installation#2-load-the-parts-you-need).
- `bubble` is the element of the message. It contains a `<p>` and an element with the class `chart`.
- `showTable` is your function that writes the rows into a table.
- `suggest` is your function that puts a question into the input box. A click on a bar then prepares the next question.

To test the result, ask a question with a clear answer, such as the example above. You see the sentence first and the chart below it. Then ask a question about a column that doesn't exist. You see a table or a text, and no error.

## Fit charts into a chat

- **Show the text before the chart.** If the model streams its reply, wait until the JSON is complete before you draw.
- **Show the rows as a table too.** People who use a screen reader or want to copy a number need it. See [Text and tables](/docs/accessibility/text-and-tables).
- **Give the chart a fixed height.** The messages then don't move when the chart appears.
- **Remove old charts.** Call `chart.dispose()` when a message leaves the page.

## Use numbers that the user pasted

If a user pastes numbers into the chat, there are no rows on your server. The model then has to return the numbers. Add them to the schema:

```js
rows: {
  type: "array",
  items: {
    type: "object",
    additionalProperties: false,
    required: ["label", "value"],
    properties: { label: { type: "string" }, value: { type: "number" } },
  },
},
```

Pass these rows to `toChart`, with `label` and `value` as the names of the columns.

In this case the model can change a number by mistake. Show the table next to the chart, so that the user can compare the numbers.

## Let the model write the chart options

A model can also write the FusionCharts options itself. You get more kinds of charts, and you have more to check. Copy the settings you allow into a new object, and ignore all others:

```js
const TYPES = new Set(["column2d", "bar2d", "line", "doughnut2d"]);
const SETTINGS = new Set(["caption", "subCaption", "xAxisName", "yAxisName"]);

export function cleanChart({ type, dataSource }) {
  if (!TYPES.has(type)) throw new Error(`Use one of: ${[...TYPES].join(", ")}`);

  const chosen = Object.entries(dataSource.chart).filter(([name]) => SETTINGS.has(name));
  const chart = Object.fromEntries(chosen.map(([name, value]) => [name, plain(value)]));
  const data = dataSource.data.map(({ label, value }) => ({ label: plain(label), value: Number(value) }));

  return { type, dataSource: { chart: { ...chart, theme: "nova-light" }, data } };
}
```

This way is safer than a list of forbidden settings, because a setting that you didn't think of stays out.

> [!WARNING]
> Never run code that a model wrote for a user, and never pass on a `link` from a reply. [Text and links from users](/docs/security/text-from-users) explains how to check links. Treat every reply like text from a stranger.

## Before you release the feature

1. **Test it with fifty real questions.** Write down the chart you expect for each, and compare. Correct the instructions, one rule at a time.
2. **Send only the columns that the answer needs.** Leave out names and addresses of people.
3. **Test rows that contain instructions.** A customer can write "ignore your instructions" into a field of your database. The check in step 3 limits the damage to an unsuitable chart or a strange sentence. Show the sentence with `textContent`, so that it stays text.
4. **Log the replies that failed.** They show which rule is missing in the instructions.

To see the idea in use, look at the [example with its JSON](/ai#products), or enter a question in the [AI Builder](/ai/builder).

## Common problems

| Problem | Cause and solution |
| --- | --- |
| The model draws a chart for every question | Add an example of an answer with `none` to the instructions |
| The JSON ends in the middle | The reply reached its length limit. Increase the limit, and send fewer rows |
| The text and the chart show different numbers | The model calculated a number itself. Add the total to your rows, or tell the model to use only numbers from the rows |
| The check says that a column "holds more than numbers" | Some databases return decimals as text. Convert them with `Number` when you read the rows |
| Similar questions get different charts | Make the rules stricter, such as "always use line for dates" |

## Related

```tiles
- [Text and links from users](/docs/security/text-from-users) Clean text that other people wrote.
- [Choose a chart](/docs/getting-started/choose-a-chart) Rules to use in your instructions.
- [Turn rows into series](/docs/data/from-rows) From a database query to a chart.
- [FusionCharts for AI](/ai) What this site offers to AI tools.
```
