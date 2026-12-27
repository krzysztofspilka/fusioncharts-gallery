# Docs

What each document in this folder is for. Start with the spec. The repository's root holds the rest:

- [`README.md`](../README.md) explains how the site is built and how to add each kind of demo;
- [`CONTRIBUTING.md`](../CONTRIBUTING.md) is how the team works, from setup to pull requests;
- [`AGENTS.md`](../AGENTS.md) is the brief for coding agents;
- [`LICENSE`](../LICENSE) and [`THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md) hold the licence terms.

## The site

| Document | What it holds |
| --- | --- |
| [`astro/SPEC.md`](astro/SPEC.md) | The spec: what the site is and where its pages live. It also covers how pages are built, and the rules every change follows |
| [`runbook.md`](runbook.md) | How a release goes out and how to roll one back. It lists the settings that live only in Netlify and on GitHub, and explains the security policy and the rules for dependencies |
| [`astro/PLAN.md`](astro/PLAN.md) | How the move from Next.js to Astro was split up and what each part delivered. It ends with the follow-ups and their status |
| [`roadmap.md`](roadmap.md) | What could come next, and ideas that wait for a decision |
| [`health-check.md`](health-check.md) | Where the codebase stands before hand-over: what is in place and what is left |
| [`legal-review.md`](legal-review.md) | Licence, terms and attribution for every real-data source, with the decisions the owner needs to make |
| [`writing-docs.md`](writing-docs.md) | How to write a page of the docs: the copy rules, the blocks and live examples, and how to check a claim with the library |
| [`writing-demos.md`](writing-demos.md) | How to write the text under a demo: what the chart is, its components and where it works best, in a formal voice |
| [`website-claims.md`](website-claims.md) | Every number and promise on the website's pages, with its source |
| [`data-refresh.md`](data-refresh.md) | Every data script: what it reads and writes, what it needs and how often to run it |
| [`ai-readiness.md`](ai-readiness.md) | How ready the site and the repository are for AI, part by part, and how to check each part |
| [`showcase/STORY.md`](showcase/STORY.md) | The design contract for the scroll story at `/showcase` |

## Demo data

| Document | What it holds |
| --- | --- |
| [`real-world-data/README.md`](real-world-data/README.md) | How real data reaches the Charts and Stock demos, and the rules every chart follows. Read it first |
| [`real-world-data/dashboards.md`](real-world-data/dashboards.md) | What each real-data dashboard shows, its sources, their terms and its refresh script |
| [`real-world-data/column-bar.md`](real-world-data/column-bar.md) | Research for the Column & Bar demos |
| [`real-world-data/custom.md`](real-world-data/custom.md) | Research for the Custom demos, with Advanced Heat Map in its appendix |
| [`real-world-data/line-combination.md`](real-world-data/line-combination.md) | Research for the Line & Area and Combination demos |
| [`real-world-data/scroll-pie-xy.md`](real-world-data/scroll-pie-xy.md) | Research for the Scrollable, Pie & Donut and XY demos |
| [`real-world-data/relationship-gauges-interactive.md`](real-world-data/relationship-gauges-interactive.md) | Research for the Relationship, Gauges & KPI and Interactive demos |
| [`real-world-data/realtime-time-project.md`](real-world-data/realtime-time-project.md) | Research for the Real-time, Time & Finance and Project demos |
| [`real-world-data/market.md`](real-world-data/market.md) | Research for the Market & Economy demos on the Stock page, with each source's licence |
| [`real-world-data/stock.md`](real-world-data/stock.md) | Research for the Stock & Trading demos: which draw real open prices, and why the rest stay simulated |

## Dashboards

| Document | What it holds |
| --- | --- |
| [`dashboards/DESIGN.md`](dashboards/DESIGN.md) | The design contract every dashboard follows: what comes first, spacing and controls |
| [`dashboards/AUDIT.md`](dashboards/AUDIT.md) | The work brief behind the dashboards' rework: what each of the 30 had to move and what to cut. A historical record, not a to-do list |
