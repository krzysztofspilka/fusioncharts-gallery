# Runbook

How the site reaches visitors and how to undo a bad release. It also records the settings that live outside the code. Read it before your first release.

## How a deploy works

Netlify builds the `develop` branch. Every push to `develop`, a merged pull request included, starts a production build. `netlify.toml` holds the build settings:

1. Netlify installs the packages with pnpm, on the Node and pnpm versions that `netlify.toml` names.
2. The build command, `pnpm typecheck && pnpm lint && pnpm test && pnpm build`, runs the fast checks first:
   - the type check;
   - the lint;
   - the unit tests.
3. Then `pnpm build` writes the static site to `dist/`, and Netlify publishes it.

A failed check or build stops the deploy. The live site stays on the last good build, and the build log in the Netlify UI says what failed.

Netlify reads a few things beside the pages:

- **Headers.** `public/_headers` sets the security headers and the cache rules, and Astro copies it into `dist/`. After the build, `src/lib/edge/netlify-build.ts` replaces `'unsafe-inline'` in the policy's `script-src` with a SHA-256 hash of each inline script the build wrote. A script injected any other way is blocked, a snippet added in the Netlify UI included.
- **Redirects.** The build writes `dist/_redirects` from `src/lib/redirects.ts`: a forced 301 for every old address, about 430 rules.
- **One edge function.** `netlify/edge-functions/markdown.ts` serves each page's Markdown twin as `text/markdown`. Local servers don't run it.
- **Deploy previews.** Netlify builds each pull request at its own address. Previews and branch deploys are never indexed.

CI on GitHub (`.github/workflows/ci.yml`) runs on every pull request and every push to `develop` and `main`. It checks more than Netlify does:

- unused code, with knip;
- the Lens package's types and tests;
- the whole browser suite, on desktop and phone.

Netlify doesn't wait for CI, so a push straight to `develop` can go live before CI has finished. Branch protection, below, closes that gap.

## Releasing

1. Merge a pull request into `develop` once CI passes. [`CONTRIBUTING.md`](../CONTRIBUTING.md) has the flow.
2. Watch the deploy in the Netlify UI, under Deploys.
3. Open the live site and check the pages the change touched, in light and dark. The `deploy-netlify` skill in `.claude/skills/` lists the pages worth a look after any release.

## Rolling back

Netlify keeps every earlier deploy, so a rollback takes a minute and needs no build.

1. In the Netlify UI, open the site, then Deploys.
2. Pick the last good deploy and choose Publish deploy. It goes live at once.
3. If the next push to `develop` might not hold the fix, lock auto publishing on the same page. Netlify then keeps building new pushes, but publishes none until you unlock it.
4. Fix the cause on `develop` through a pull request, usually by reverting the bad commit with `git revert`.
5. Once the fix is live and checked, unlock auto publishing.

Never rewrite `develop`'s history to roll back. A revert keeps the record and works with every open pull request.

## Settings outside the code

These live only in the Netlify UI or on GitHub. Nobody sees them in a pull request, so note here when one changes.

| Setting | Where | Today |
| --- | --- | --- |
| Visitor access: password protection | Netlify, the site's access and security settings | Decided by the owner. To keep a test copy private, turn it on there. Never write the password in the repository |
| Primary domain and its aliases | Netlify, domain management | The Netlify address, until the domain decision below |
| Production branch | Netlify, build and deploy settings | `develop` |
| Environment variables marked "set in the UI" below | Netlify, environment variables | Scope each one to the deploy contexts that need it |
| The leftover Next.js Runtime | Netlify, the site's build plugins | Netlify added it when the site was a Next.js app. Remove it there, then delete `NETLIFY_NEXT_PLUGIN_SKIP` from `netlify.toml` |
| Branch protection on `develop` and `main` | GitHub, the repository's branch rules | Require the CI checks to pass, and a pull request, before a merge |
| Default branch | GitHub, the repository's general settings | `main`, which holds only the first commit. Make `develop` the default, or start using `main` for releases. A team decision |

## Environment variables

| Variable | What it does | Where it is set |
| --- | --- | --- |
| `SITE_URL` | The public origin, such as `https://www.example.com`. Every absolute link uses it, in the sitemap and in each page's head. On Netlify it falls back to Netlify's own `URL` | Set in the UI once the domain is chosen |
| `SITE_BASE` | A sub-path to serve the site under, such as `/fusion`. Empty serves it at the root | Not set on Netlify |
| `SITE_INDEXING` | `on` asks for search engines and AI crawlers to be let in | `netlify.toml`, for production builds only |
| `PUBLIC_FUSIONCHARTS_LICENSE` | The FusionCharts licence key. `src/lib/fusion.ts` applies it to every chart. Without it, charts carry the trial mark | Set in the UI, for production builds. Never in the repository |
| `NETLIFY_NEXT_PLUGIN_SKIP` | Stops the leftover Next.js Runtime from running. Remove it with the runtime, above | `netlify.toml` |
| `CONTEXT` and `URL` | The kind of build and the site's address | Netlify sets them |

**Indexing needs three things at once:**

- `SITE_INDEXING` is `on`;
- the build is a production build;
- `SITE_URL` is an https address on a public host.

Then `robots.txt` lets crawlers in, and pages drop their `noindex` tag. Otherwise `robots.txt` disallows every crawler and every page says `noindex`. The build log warns why. `src/lib/discovery/indexing.ts` holds the rule.

**The licence key reaches the browser.** Any key whose name starts with `PUBLIC_` is written into the shipped JavaScript, as every FusionCharts key must be. That is expected: the key works only under the licence's terms. Keep it out of the repository anyway, so a fork doesn't carry it.

## The domain decision

The site is the base of the new fusion.com, but its final address is not chosen. Until it is:

- the site answers at its Netlify address;
- `SITE_URL` stays unset, so the site stays out of search, and every production build log warns about it.

Once the domain is chosen:

1. Add it in Netlify's domain management and make it the primary domain.
2. Set `SITE_URL` to it, scoped to production.
3. Trigger a deploy, then check `/robots.txt` and a page's canonical link on the live site.

## Branches and pull requests

- `develop` is the production branch. Every change reaches it through a pull request.
- Branch from `develop`, and open the pull request back into it.
- CI must pass before a merge.
- Dependabot opens dependency updates against `develop`. Packages come weekly and GitHub Actions monthly.
- `main` is not deployed. See the default branch decision above.

## When something breaks

| Symptom | First look |
| --- | --- |
| The deploy failed | The build log in Netlify. A failed check names the file. Fix it on a branch, and the next merge deploys |
| The site is up but a page is broken | Roll back first, as above, then find the cause |
| Charts show the trial mark | `PUBLIC_FUSIONCHARTS_LICENSE` is missing from the production build. Set it in the UI and deploy again |
| The site appears in search, or doesn't | The indexing rule above. `curl -s <site>/robots.txt` shows which way the build went |
| A `.md` address returns HTML | The edge function. Check it on the live site, since local servers don't run it |

Nothing reports errors from visitors' browsers yet, so a break can go unnoticed until someone looks. Adding error reporting is on [`roadmap.md`](roadmap.md).
