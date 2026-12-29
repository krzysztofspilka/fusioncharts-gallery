---
title: Browser and framework support
line: Where FusionCharts runs
search: Supported browsers and framework versions
description: The browsers FusionCharts runs in, and the versions of React, Angular and other frameworks that its components accept.
---

Use this page to check that FusionCharts works with your readers' browsers and with your framework. FusionCharts runs in the current version of every common browser, on computers and on phones. It draws charts as SVG, a format for drawings that these browsers understand, so your readers install nothing.

## Browsers

| Browser | Works |
| --- | --- |
| Chrome and Edge | Yes |
| Firefox | Yes |
| Safari, on Mac, iPhone and iPad | Yes |
| Chrome on Android | Yes |
| Internet Explorer | No |

The same files work in all of them. You don't load another file for Safari or for a phone.

### Older browsers

The FusionCharts files are written in modern JavaScript (ES2015), which Internet Explorer can't read. Most other browsers update themselves, so many sites have nothing to do here.

If your readers use browsers from before 2020, for example on managed computers, do this:

1. **For FusionStock, load a polyfill for `String.prototype.replaceAll`** before the FusionStock file. Browsers got this function in 2020.
2. **Translate the FusionCharts package to older JavaScript** with your bundler, as it does with your own code. Most bundlers skip `node_modules`, so tell yours to include `fusioncharts`.
3. **Open a page with your real charts in the oldest browser you support.** The charts should draw, and the console should show no red lines.

## Phones and tablets

Charts work with a finger as they do with a mouse. A tap on a column shows its tooltip, and a tap on a name in the legend hides that series. These settings make a chart fit a small screen:

- **Set `width: "100%"`.** The chart then follows its container when the reader turns the phone.
- **Set the height in pixels.** 300 to 400 pixels leaves room for the axis and the legend.
- **Show less.** Thirty labels fit on a desktop screen and not on a phone. [Size and responsive charts](/docs/customization/size) shows how to draw a simpler chart on small screens.

In a native app, charts run in a web view, which is a browser inside the app. These guides show how:

- [React Native](/docs/frameworks/react-native)
- [Flutter](/docs/frameworks/flutter)
- [Ionic](/docs/frameworks/ionic)

## Frameworks

A component is a small package that connects FusionCharts to a framework. Each component accepts certain versions of its framework. For most of them, npm warns you when yours doesn't fit.

| Framework | Package | Framework versions |
| --- | --- | --- |
| [React](/docs/frameworks/react) | `react-fusioncharts` | 16.3 to 19 |
| [Angular](/docs/frameworks/angular) | `angular-fusioncharts` | 20, 21 and 22 |
| [Vue](/docs/frameworks/vue) | `vue-fusioncharts` | 3 |
| [Svelte](/docs/frameworks/svelte) | `svelte-fusioncharts` | 4 and 5 |
| [React Native](/docs/frameworks/react-native) | `react-native-fusioncharts` | 0.75 to 0.87, with React 18 or 19 |

- **Angular 17 to 19** need the previous component. Install it with `npm install angular-fusioncharts@4`.
- **[Next.js](/docs/frameworks/nextjs)** uses the React component.
- **[Nuxt](/docs/frameworks/nuxt)** uses the Vue component.

Any other framework can call the [JavaScript library](/docs/frameworks/javascript) directly, in any version. The library needs three things from the framework:

- An element to draw in
- A moment when that element is on the page, to call `render()`
- A moment when the element goes away, to call `dispose()`

## Servers

Your server doesn't draw charts. It sends files and data, so it can run any language that writes JSON, in any version. There are guides for the common ones, such as [PHP](/docs/frameworks/php) and [Java](/docs/frameworks/java).

FusionCharts itself needs a page to draw on. When a server loads it, for example in a Next.js page, the code stops with "document is not defined". [Server rendering](/docs/advanced/server-rendering) shows how to load FusionCharts only in the browser.

To make images without a reader's browser, use [FusionExport](/docs/fusionexport/overview). It brings a browser of its own.

## Content security policy

A content security policy tells the browser which scripts and styles a site may run. Charts work under such a policy. [Content security policy](/docs/security/content-security-policy) says what yours needs to allow.

## Common problems

| What you see | What to do |
| --- | --- |
| An empty place in one old browser, and charts everywhere else | Open the console of that browser. A "syntax error" means it can't read modern JavaScript. See [older browsers](#older-browsers) |
| "replaceAll is not a function" | Load a polyfill for `String.prototype.replaceAll` before FusionStock |
| npm stops with `ERESOLVE` when you install a component | Your framework's version is outside the range in [the table](#frameworks). Update the framework, or install an older version of the component |
| The chart is cut off on a phone | Its width is a fixed number. Use `"100%"` |
| Styles are missing, and the console mentions a policy | Your content security policy blocks them. [Change the policy](/docs/security/content-security-policy) |

## Related

```tiles
- [Install FusionCharts](/docs/getting-started/quick-start) npm, the CDN or your own server.
- [Content security policy](/docs/security/content-security-policy) The rules a strict site needs.
- [Accessibility](/docs/accessibility/overview) Keyboards and screen readers.
```
