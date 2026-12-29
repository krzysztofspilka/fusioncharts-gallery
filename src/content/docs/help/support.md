---
title: Get help
line: Where to ask when you are stuck
search: Get help from support or the community
description: Where to ask when you are stuck with FusionCharts, and what to send so that support can start at once.
---

This page says where to ask for help with FusionCharts and what to put in your message. The most useful part is a small page that shows the problem. Support can open it and look for the cause at once.

## Before you ask

1. Look for what you see on the screen in [troubleshooting](/docs/help/troubleshooting). For other questions, try the [questions and answers](/docs/help/faq).
2. Install the latest version, and check if the problem is still there. The [changelog](/docs/changelog/version-4) lists what was fixed.
3. Ask your [AI assistant](/docs/ai/overview), and give it the docs page of your chart to read.

## Where to ask

With a license, start with the support portal.

| You need | Go to |
| --- | --- |
| A fix for a chart, with a license | [Support portal](https://support.fusioncharts.com) |
| An email address or a phone number | [Contact](/contact) |
| Ideas from other developers | [Forum](https://forum.fusioncharts.com/) |
| Your downloads and older versions | [Update center](https://puc.fusioncharts.com), with the email you bought the license with |
| A quote or a bigger plan | [Pricing](/pricing), or [ask sales](/contact) |

> [!WARNING]
> The forum is public. Don't write about your customers or their data there.

If you think you found a security problem, don't write about it in the forum either. [Report a problem](/docs/security/report-a-problem) says how to tell us in private.

## What to send

Include these parts, so that support doesn't have to ask for them:

- **What you see, and what you expected.** One sentence for each.
- **A page that shows the problem.** [Make one](#make-a-small-page-that-shows-the-problem) in a few steps.
- **Your versions.** Name the version of FusionCharts and of your framework, and the browser you use.
- **The message in the console.** Copy it as text, with the lines under it.
- **A picture**, if the problem is how the chart looks.

### Find your version of FusionCharts

If you installed FusionCharts from npm, ask npm in your project's folder:

```bash
npm ls fusioncharts
```

If you load FusionCharts with script tags, open your page and run this in the browser's console:

```js
FusionCharts.getVersion("fcs");
```

### An example message

This message has all the parts. Copy it and put your own words in:

```text title="Your message"
What I see: the labels under my column chart overlap when the page is narrow.
What I expected: labels that turn or wrap, as in the docs.

Page that shows it: https://stackblitz.com/edit/…
Versions: FusionCharts …, react-fusioncharts …, React …
Browser: Chrome on Windows
Console: no message
```

## Make a small page that shows the problem

1. Find an example in these docs that looks like your chart. Open **Code**, choose your framework, and press **StackBlitz**. You get a project that runs.
2. Put your settings in, a few at a time, until the problem appears.
3. Take out everything that doesn't matter for the problem.
4. Take out every secret, such as your license key and your customers' data. Two or three made-up rows are enough.
5. Save the project, and send its address.

If the problem never appears there, the cause is in a part you haven't copied yet. Look at your page's styles and at the way your data arrives.

## What your plan includes

Support comes with every plan you buy.

| You have | You get |
| --- | --- |
| A free trial | Help with your first charts |
| Pro | Standard support |
| Enterprise | Priority support |
| Platinum, added to Pro or Enterprise | Live chat, and your issues go first |

New versions cost nothing extra while your subscription or maintenance runs. [Support plans](/enterprise/support) compares the details.

## Suggest a change to these docs

If a page is wrong or something is missing, tell us through [Contact](/contact). Name the page, and say what you were trying to do.

## Related

```tiles
- [Troubleshooting](/docs/help/troubleshooting) From what you see to the cause.
- [Questions and answers](/docs/help/faq) Short answers with links.
- [Support plans](/enterprise/support) What each plan includes.
```
