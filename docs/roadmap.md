# Roadmap

What could come next for the site. This replaces the temporary Draft page.

## Next

- **Three demos with one publisher.** Their numbers come from a single source. Each research file in `docs/real-world-data/` says why.
- **Group the builders by family.** One folder per family of demo builders in `src/lib/builders/`.
- **Rename the Theme Editor code.** Its folder, `src/lib/builder`, is easy to mix up with `src/lib/builders`.
- **Choose the final domain.** The site is on Netlify, and old addresses already answer with 301s. Once fusion.com's address is settled, set `SITE_URL` to it and the site opens to search. [`runbook.md`](runbook.md) has the steps.
- **Protect the branches.** Require CI and a pull request before a merge into `develop` and `main`. It is a GitHub setting, and the runbook lists it.
- **Report errors from visitors.** Nothing tells the team when a chart breaks in a visitor's browser. A light error reporter, with Core Web Vitals, would.
- **A licence for the code samples.** The repository keeps all rights today. Developers, and their assistants, should know which snippets they may reuse.

## Ideas

- **Stock chart toolbar.** Switch the price chart's type and add indicators from a menu.
- **Exchange time zones.** Show a market in its own local time for every visitor.
