---
title: WCAG and your report
line: The rules that apply to charts, and who takes care of each
search: WCAG and Section 508 rules for charts
description: Which rules of WCAG and Section 508 apply to a chart, who takes care of each, and what to write in your report.
---

This page is for teams that have to show how accessible their product is, for a contract or for a law. It says [which rules touch a chart](#the-rules-that-matter-for-charts) and who takes care of each. It then shows [how to write your report](#write-your-own-report).

No chart library makes a page meet a standard. WCAG, the standard behind most rules, judges [whole pages](https://www.w3.org/TR/WCAG22/#cc2), with your text and your data.

This page explains the standards in plain words and isn't legal advice. Ask your legal team which rules apply to you.

## What we say about FusionCharts

- The accessibility extension is built to follow Section 508 and WCAG 2.0.
- The extension is in beta. It covers the [most common chart types](/docs/accessibility/screen-readers#chart-types-with-sentences), not all of them.
- This documentation doesn't claim that FusionCharts meets a standard.

If you need a report about the product itself for a purchase, ask us through the [accessibility page](/enterprise/accessibility).

## Which rules apply where

Many laws point to WCAG instead of writing rules of their own. WCAG has three levels. These laws ask for levels A and AA. Level AAA goes further.

| Name | What it is | WCAG it builds on |
| --- | --- | --- |
| [WCAG](https://www.w3.org/TR/WCAG22/) | Guidelines of W3C, for any web page | The newest is 2.2. A page that meets it also meets 2.0 and 2.1 |
| [Section 508](https://www.section508.gov/manage/laws-and-policies/) | US law for what federal agencies build, buy or use | [2.0, levels A and AA](https://www.access-board.gov/ict/#E205.4) |
| [EN 301 549](https://www.etsi.org/deliver/etsi_en/301500_301599/301549/) | European standard for digital products, also outside the web | 2.1 in the edition of 2021, 2.2 in the one of 2026 |
| [European Accessibility Act](https://eur-lex.europa.eu/eli/dir/2019/882/oj) | EU directive for products and services sold to consumers | Its own list of goals, which EN 301 549 turns into details |

Aim for WCAG 2.2 at level AA. It includes the older versions, and the newest European standard builds on it.

Two points about the European rules:

- **The European Accessibility Act** covers services that consumers get after 28 June 2025, such as online shops and consumer banking. Each EU country has written it into a law of its own, so look at the law of your country. Very small firms that provide services are exempt.
- **EN 301 549** has several editions. Only an edition that the European Commission names in its Official Journal lets you presume that you meet the law. The [Commission's page](https://digital-strategy.ec.europa.eu/en/policies/web-accessibility-directive-standards-and-harmonisation) says which one that is.

## The rules that matter for charts

These are the places where WCAG applies to a chart:

```js parts title="Where WCAG touches a chart" height=440
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nights spent in Finland, 2025",
      subcaption: "Hotels and other places to stay, in thousands",
      formatNumberScale: 0,
      lineThickness: 3,
      anchorAlpha: 100,
      anchorRadius: 5,
      exportEnabled: 1,
    },
    categories: [
      { category: [{ label: "Feb" }, { label: "Apr" }, { label: "Jun" }, { label: "Aug" }, { label: "Oct" }, { label: "Dec" }] },
    ],
    dataset: [
      { seriesName: "Finnish residents", data: [{ value: 1124 }, { value: 1152 }, { value: 1743 }, { value: 1593 }, { value: 1312 }, { value: 951 }] },
      { seriesName: "Visitors from abroad", dashed: 1, data: [{ value: 710 }, { value: 317 }, { value: 590 }, { value: 763 }, { value: 396 }, { value: 989 }] },
    ],
  },
}
---
- 40,40 **1.1.1 Non-text Content** The whole chart needs a text that says the same thing.
- 46,110 **1.4.3 Contrast** The text needs a contrast of 4.5 to 1.
- 300,150 **1.4.11 Non-text Contrast** The lines need a contrast of 3 to 1.
- 300,270 **1.4.1 Use of Color** A dash tells the lines apart without color.
- 430,210 **2.1.1 Keyboard** Every point can be reached with keys.
- 230,385 **4.1.2 Name, Role, Value** Each legend entry has a name, and says it is a button.
- 700,18 **2.4.7 Focus Visible** The focus on the menu button can be seen.
```

WCAG 2.2 has dozens of criteria. The three tables below have the ones that a chart can fail. The last column says who does the work. That is you, unless the accessibility extension or a Nova theme does it.

### What people see and hear

| Criterion | Level | For a chart this means | Who does it |
| --- | --- | --- | --- |
| [1.1.1 Non-text Content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html) | A | A text says what the chart shows | You, with a [sentence and a table](/docs/accessibility/text-and-tables). The extension names each point |
| [1.3.1 Info and Relationships](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) | A | The table beside it has real headers | You |
| [1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | A | Series differ by more than color | You, with [patterns, dashes or names](/docs/accessibility/color-and-contrast#never-rely-on-color-alone) |
| [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | AA | Text has 4.5 to 1 | The Nova themes. You, for colors of your own |
| [1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) | AA | Text can be read at 200 percent | You, with a [chart that fits](/docs/accessibility/motion-and-zoom#zoom-in-to-400-percent) |
| [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | AA | The page works at 320 pixels | You |
| [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | AA | Shapes and the focus ring have 3 to 1 | The Nova themes for shapes. You, for the ring and your own colors |
| [1.4.13 Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) | AA | What pops up can be closed, and stays while the pointer is on it | You. The safest way is to [need no tooltip](/docs/accessibility/text-and-tables#keep-facts-out-of-tooltips) |

### What people do

| Criterion | Level | For a chart this means | Who does it |
| --- | --- | --- | --- |
| [2.1.1 Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) | A | Keys do all that a mouse does | The extension, for [its types](/docs/accessibility/screen-readers#chart-types-with-sentences). You, for the others |
| [2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html) | A | People can always leave again | You, on a chart with an export menu, with the function [`keepPageOrder`](/docs/accessibility/keyboard#keep-the-order-of-your-page). Tell people that Esc closes the menu |
| [2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) | A | A live chart can be paused | You, with a [button](/docs/accessibility/motion-and-zoom#give-live-charts-a-pause-button) |
| [2.4.3 Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) | A | Tab follows the page | You, with the function [`keepPageOrder`](/docs/accessibility/keyboard#keep-the-order-of-your-page) |
| [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) | AA | People see where they are | The browser. You, for an [outline that stands out](/docs/accessibility/keyboard#show-where-the-focus-is) |
| [2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | AA | Things to tap have 24 by 24 pixels, or room around them | You, with larger markers |

### What programs read

| Criterion | Level | For a chart this means | Who does it |
| --- | --- | --- | --- |
| [3.1.2 Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html) | AA | Sentences are in the language of the page, or marked | You, with [your own sentences](/docs/accessibility/screen-readers#speak-another-language) |
| [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) | A | Each button has a name and says what it is | The extension. Listen to the legend, and [say in text](/docs/accessibility/text-and-tables#charts-that-change) which series are on |
| [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | AA | A change is spoken without moving the focus | You, with [`role="status"`](/docs/accessibility/text-and-tables#charts-that-change) |

Laws rarely ask for level AAA. One AAA rule is quick to meet: [2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) needs [one line of code](/docs/accessibility/motion-and-zoom#respect-the-wish-for-less-motion).

## Write your own report

Buyers of the US government ask for an [Accessibility Conformance Report](https://www.section508.gov/sell/acr/), or ACR. It says for each criterion how well your product meets it. The usual form for it is the VPAT, a template you fill in. In the EU, a service explains in its terms, or in a similar document, how it meets the requirements.

1. **List your charts,** with the type and the page of each.
2. **Test each kind** with [the routine](/docs/accessibility/test-your-charts#the-routine). Write down the date, and the programs you used.
3. **Go through the tables above,** criterion by criterion, and choose one of the four answers.
4. **Give the reason** for every answer that isn't "Supports", and say how else people can get the same facts.
5. **Say how to reach you** when something doesn't work.
6. **Test again** after you change your charts or update the library.

The [four answers](https://www.section508.gov/sell/how-to-create-acr-with-vpat/) have fixed meanings:

| Answer | Means |
| --- | --- |
| Supports | It works, without known defects |
| Partially Supports | Some of it doesn't |
| Does Not Support | Most of it doesn't |
| Not Applicable | You don't have such a thing |

Choose "Partially Supports" with a clear reason over a "Supports" that a test can disprove. These remarks are examples. Write what is true for your product:

| Criterion | Answer | Remark |
| --- | --- | --- |
| 1.1.1 | Supports | Each chart has a sentence above it and a table with its numbers below |
| 1.4.3 | Partially Supports | Text on two charts in the "Traffic" report is too faint. The table has the same numbers |
| 2.1.1 | Partially Supports | The map has no keyboard support. A list of regions below it opens the same pages |
| 2.2.2 | Not Applicable | No chart updates by itself |

## Common questions

| Question | Short answer |
| --- | --- |
| Does FusionCharts make my site compliant? | No library does. The page as a whole is judged |
| Is a table enough? | For the facts, yes. If people can also filter or open something in the chart, they need that by keyboard too |
| Do we need this inside a company? | Laws and contracts differ. Some of your colleagues may need it either way |
| Our checker reports nothing. Are we done? | No. [A checker can't judge](/docs/accessibility/test-your-charts#know-what-a-tool-misses) whether the sentences make sense |

## Related

```tiles
- [Test your charts](/docs/accessibility/test-your-charts) The routine behind each answer.
- [Make a chart accessible](/docs/accessibility/overview) The setup and the checklist.
- [Text and tables](/docs/accessibility/text-and-tables) The other way to the same facts.
- [Color and contrast](/docs/accessibility/color-and-contrast) The numbers, and how to measure them.
```
