---
title: Report a problem
line: Tell us in private, and get the fix
search: Report a security problem in private
description: How to tell us in private about a security problem in FusionCharts, and how the fix reaches your site.
---

Use this page when you found a security problem in FusionCharts or on this website. Send it to us in private, so that we can fix it before others learn about it.

You don't need to be sure, and you don't need to find the cause. A short message is enough to start.

## Where to write

| You want to report | Go to |
| --- | --- |
| A security problem in FusionCharts, one of its products or this website | [support@fusioncharts.com](mailto:support@fusioncharts.com), with "Security" in the subject |
| The same, and you have an account | The [support portal](https://support.fusioncharts.com) |
| A chart that looks or works wrong | [Get help](/docs/help/support) |
| A question for a security review | [Contact](/contact), after a look at the [papers below](#for-your-own-review) |

> [!WARNING]
> Don't use the forum or a public code page for a security problem. Everyone can read them, also people who would misuse the problem.

## Before you write

1. **Install the latest version** and see if the problem is still there. The [changelog](/docs/changelog/version-4) says what each release changed.
2. **Find out where the problem starts.** Try it on an empty page with only a chart. If the problem doesn't appear there, the cause is probably in how your page treats its data. See [Text and links from users](/docs/security/text-from-users).
3. **Look at the package name** if `npm audit` or another scanner reported the problem. Write to us about FusionCharts and the packages inside it. For other packages in your project, write to their authors.

Test on a page of your own and with data of your own. Never try a problem on somebody else's site, not even on one that uses FusionCharts.

## What to put in the message

- **What somebody could do** with the problem, in one or two sentences
- **The steps** that lead to it, from an empty page to the result
- **A small page that shows it,** or the chart's options as text
- **The version** of FusionCharts, and how you load it
- **The browser** and the operating system
- **How to reach you,** if we have a question

To read the version, run this in the browser's console on your page:

```js
FusionCharts.getVersion("fcs");
```

Copy this message and fill it in:

```text title="Your message"
Subject: Security

What somebody could do:
How to get there, step by step:
A page or the chart's options that show it:
FusionCharts version, and how it is loaded (npm, CDN, own files):
Browser and system:
You can reach me at:
```

Before you send it, take out:

- your license key
- passwords
- your customers' data

Replace the data with two or three made-up rows.

## How a fix reaches you

1. Our team finds the cause. If you have support, you can get a temporary fix while the full one is made.
2. The full fix goes into a new release, on npm and on the CDN.
3. The [changelog](/docs/changelog/version-4) says what the release changed. It also lists updates of the open source libraries inside FusionCharts.
4. You update. New releases cost nothing extra while your [subscription or maintenance](/enterprise/support) runs.

A fix protects your visitors only after step 4. How you update depends on where your files come from:

| Your files come from | To get the fix |
| --- | --- |
| npm | `npm install fusioncharts@latest`, then build and publish your site |
| The CDN, with `latest` in the address | Nothing. The address gives your visitors the new file |
| The CDN, with a version number in the address | Change the number, and the [hash](/docs/security/host-the-files#check-files-from-the-cdn) if you use one |
| A folder on your server | Copy the files of the new version into it |

## Hear about new releases

- Look at the [releases page](/enterprise/releases) or the [changelog](/docs/changelog/version-4) once a month.
- Run `npm outdated` in your project. It names every package with a newer version.
- Let [a tool such as Dependabot](/docs/security/host-the-files#keep-it-up-to-date) watch your repository. It opens a pull request when a new version is out.

## For your own review

If your company sends a security questionnaire before it buys a library, start here. FusionCharts follows the security program of its parent company, Idera. The [security page](/enterprise/security) of this site describes it:

| Topic | What we do |
| --- | --- |
| The program | It follows guidance from NIST and OWASP. We review it every year |
| Tests | Independent experts run a penetration test each year. Scans run all year round |
| Code | Code and security reviews are part of how the software is built |
| Components | An inventory tracks every one, open source included |
| If a breach affects your data | We tell you without undue delay |

These points describe the company's program. They are not a certificate for FusionCharts or for your site.

| You need | Where to get it |
| --- | --- |
| Our security statement and other papers | The [security page](/enterprise/security), without a form |
| Answers to the SIG Lite and CAIQ questionnaires | [Ask sales](/contact) for a copy |
| What the library does with your data | [Answers for a privacy review](/docs/security/requests-and-data#answers-for-a-privacy-review) |

## Related

```tiles
- [Host the files yourself](/docs/security/host-the-files) Update packages and check them.
- [Version 4](/docs/changelog/version-4) What each release changed.
- [Get help](/docs/help/support) For everything that isn't about security.
- [Security in short](/docs/security/overview) What to set up before you ship.
```
