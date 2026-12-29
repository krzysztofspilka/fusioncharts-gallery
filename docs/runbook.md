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

- **Headers.** `public/_headers` sets the security headers and the cache rules, and Astro copies it into `dist/`. After the build, `src/lib/edge/netlify-build.ts` changes that copy in two ways, set out under [The content security policy](#the-content-security-policy) and [Indexing](#indexing) below.
- **Redirects.** The build writes `dist/_redirects` from `src/lib/redirects.ts`: a forced 301 for every old address of this site and of the old fusioncharts.com. The lists for fusioncharts.com are in `src/lib/redirects/`.
- **Three edge functions,** in `netlify/edge-functions/`. Two step aside if they fail, and Netlify then serves the file the build wrote. The third, `trial.ts`, takes the free trial's sign-ups. If it fails, the page sends the visitor to the sign-up form on fusioncharts.com. Local servers run none of them.
  - `markdown.ts` serves each page's Markdown twin as `text/markdown`. It also answers a request that asks for Markdown by name with the page's twin.
  - `sample-feed.ts` answers `/docs/data/feed.txt`, which the live data source "Polling an address" polls. Each answer is a sample reading worked out from the clock, never cached. It takes no input: it reads nothing from the request but its method. The static build holds one frozen reading at that address, and the dev server answers from its own endpoint.
- **Deploy previews.** Netlify builds each pull request at its own address. Previews and branch deploys are never indexed.

CI on GitHub (`.github/workflows/ci.yml`) runs on every pull request and every push to `develop` and `main`. It checks more than Netlify does:

- that `THIRD-PARTY-NOTICES.md` is up to date, with `node scripts/third-party-notices.mjs --check`;
- critical advisories in the production dependencies, with `pnpm audit`;
- unused code, with knip;
- the whole browser suite, on desktop and phone, split over four machines. `tests/csp.spec.ts` is part of it, and tests the build under its own headers.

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
| Default branch | GitHub, the repository's general settings | `main`. On 25 December 2026 it sat on the same commit as `develop`, and nothing deploys from it. Make `develop` the default, or start using `main` for releases. A team decision |

## Accounts and owners

What a new owner needs access to, and who decides. The repository can't show most of these, so fill them in at hand-over.

| What | Where it lives today | Owner |
| --- | --- | --- |
| Netlify site | A Netlify site that builds `develop` and publishes `dist/`. The repository records neither its address nor the team that owns it | To be set by the owner |
| GitHub repository | `fusioncharts-gallery`, a public repository under a personal account. CI and Dependabot run there. Decide whether it moves to the company's organization | To be set by the owner |
| Domain | Not chosen. The site answers at its Netlify address. See the domain decision below | To be set by the owner |
| FusionCharts licence key | `PUBLIC_FUSIONCHARTS_LICENSE`, in Netlify's environment variables. The repository can't show whether it is set: without it, charts on the live site carry the trial mark | To be set by the owner, with who holds and renews the licence |
| Legal decisions | The six in [`legal-review.md`](legal-review.md). Three are rated high risk, and two of those are on the live site | To be set by the owner |
| Data refresh | [`data-refresh.md`](data-refresh.md) has one owner field for the page and one for each script | To be set by the owner |
| Security reports | Nothing yet tells a finder where to write. A `SECURITY.md` needs a contact first | To be set by the owner |

[`.env.example`](../.env.example) lists every environment variable by name, with no values.

## Environment variables

| Variable | What it does | Where it is set |
| --- | --- | --- |
| `SITE_URL` | The public origin, such as `https://www.example.com`. Every absolute link uses it, in the sitemap and in each page's head. On Netlify it falls back to Netlify's own `URL` | Set in the UI once the domain is chosen |
| `SITE_BASE` | A sub-path to serve the site under, such as `/fusion`. Empty serves it at the root | Not set on Netlify |
| `SITE_INDEXING` | `on` asks for search engines and AI crawlers to be let in | `netlify.toml`, for production builds only |
| `PUBLIC_FUSIONCHARTS_LICENSE` | The FusionCharts licence key. `src/lib/fusion.ts` applies it to every chart. Without it, charts carry the trial mark | Set in the UI, for production builds. Never in the repository |
| `TRIAL_FORM_URL` | Where the free trial's sign-ups go: an https address that takes them as a form post. Without it, the page asks each visitor to confirm on the sign-up form of fusioncharts.com | Set in the UI. Not set yet |
| `NETLIFY_NEXT_PLUGIN_SKIP` | Stops the leftover Next.js Runtime from running. Remove it with the runtime, above | `netlify.toml` |
| `CONTEXT` and `URL` | The kind of build and the site's address | Netlify sets them |

### Indexing

Indexing needs three things at once:

- `SITE_INDEXING` is `on`;
- the build is a production build;
- `SITE_URL` is an https address on the site's own domain. A Netlify address, such as `my-site.netlify.app`, is refused, so canonical links never point at one.

Then `robots.txt` lets crawlers in, and pages drop their `noindex` tag. Otherwise the build stays out of search three ways:

- `robots.txt` disallows every crawler;
- every page says `noindex`;
- `dist/_headers` sends `X-Robots-Tag: noindex, nofollow` with every address, so files with no tag of their own stay out too.

The build log says which way it went, and warns why when indexing was asked for and refused. `src/lib/discovery/indexing.ts` holds the rule.

### The content security policy

The policy is one line of `public/_headers`. Its header comment explains each host it names.

- **Fetches.** A page may fetch only from the site itself. That is why the live data sources read saved sample files.
- **Scripts.** They may come only from the site, and from the `/fusioncharts/` folder of the FusionCharts CDN, where map files live.
- **Inline scripts.** After the build, `'unsafe-inline'` in `script-src` gives way to a SHA-256 hash of each inline script the build wrote. A script injected any other way is blocked, a snippet added in the Netlify UI included.
- **A production build stops** when that swap can't be made, or when the build has no `_headers` at all. The live site then keeps its policy. Any other build only warns. The log names the cause, such as an inline event handler like `onload`, which no hash can allow.

`tests/csp.spec.ts` holds the policy. It opens one page of each kind under the headers in `dist/_headers`, and fails when anything is blocked. A page that needs another origin fails there, so change the policy first, in a pull request of its own. The spec needs the build: on the dev server it skips, and in CI it fails if the server is not serving `dist/`.

**The licence key reaches the browser.** Any key whose name starts with `PUBLIC_` is written into the shipped JavaScript, as every FusionCharts key must be. That is expected: the key works only under the licence's terms. Keep it out of the repository anyway, so a fork doesn't carry it.

## The domain decision

The site is the base of the new fusion.com, but its final address is not chosen. Until it is:

- the site answers at its Netlify address;
- `SITE_URL` stays unset, so the site stays out of search, and every production build log warns about it. Setting it to the Netlify address changes nothing: the indexing rule refuses one.

Once the domain is chosen:

1. Add it in Netlify's domain management and make it the primary domain.
2. Set `SITE_URL` to it, scoped to production.
3. Trigger a deploy, then check `/robots.txt` and a page's canonical link on the live site.

## Dependencies

A release must be three days old before it is installed, so one that is pulled back soon after it comes out never reaches the site. Two settings hold that:

- `minimumReleaseAge` in `pnpm-workspace.yaml`, for installs on a workstation. The file lists no packages: it is there for this setting.
- `cooldown` in `.github/dependabot.yml`, for the pull requests Dependabot opens. Security updates don't wait.

What it means day to day:

- `pnpm add <package>` takes the newest release that is at least three days old.
- `pnpm add <package>@<version>` stops when that version is newer, and names the way out.
- The way out is `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, for one package at a time.
- `pnpm install --frozen-lockfile` is not affected. CI runs it, and Netlify installs from the lockfile too.

A new production dependency also needs a line in `scripts/third-party-notices.mjs` and a fresh `THIRD-PARTY-NOTICES.md`. CI fails without them. [`CONTRIBUTING.md`](../CONTRIBUTING.md#dependencies-and-licences) has the steps.

## Not in the repository

Three things belong to this project and were never pushed. They live only on the workstation where the site was first built, so each needs handing over by hand.

| What | Where | What it is |
| --- | --- | --- |
| The branch `f1-real-data` | A local branch of this repository, one commit on top of an earlier `develop` | The F1 Pit Wall dashboard on real race data. It is parked: its data is under CC BY-NC-SA, which bars commercial use. Decision 5 in [`legal-review.md`](legal-review.md) covers it |
| `lens-private/` | A folder in the repository's root that git ignores | Lens, a tool taken out of the site, with its page and its tests. Its own README says how to put it back |
| `fusionlens-private/` | A folder beside the repository's folder | The plan and the specification for Lens. It was never part of this repository |

Copy the two folders as they are. The branch travels as one file: `git bundle create f1-real-data.bundle origin/develop..f1-real-data`. Keep it off the public repository until its legal decision is made.

## Branches and pull requests

- `develop` is the production branch. Every change reaches it through a pull request.
- Branch from `develop`, and open the pull request back into it.
- CI must pass before a merge.
- Dependabot opens dependency updates against `develop`. Packages come weekly and GitHub Actions monthly, each release once it is three days old.
- `main` is not deployed. See the default branch decision above.
- `astro` is the branch the move to Astro was built on. It sits on the same commit as `develop`.

## When something breaks

| Symptom | First look |
| --- | --- |
| The deploy failed | The build log in Netlify. A failed check names the file. Fix it on a branch, and the next merge deploys |
| The site is up but a page is broken | Roll back first, as above, then find the cause |
| Charts show the trial mark | `PUBLIC_FUSIONCHARTS_LICENSE` is missing from the production build. Set it in the UI and deploy again |
| The site appears in search, or doesn't | The indexing rule above. `curl -s <site>/robots.txt` shows which way the build went |
| Trial sign-ups don't arrive | `TRIAL_FORM_URL` in Netlify's environment variables, and whether that address still takes a form post. Meanwhile the page asks visitors to confirm on the old sign-up form |
| A `.md` address returns HTML | The Markdown edge function. Check it on the live site, since local servers don't run it |
| A production deploy stops with "script-src keeps 'unsafe-inline'" | The log names the cause. When it is an inline event handler, such as `onload`, it names the pages too: move the handler into a script. The live site keeps its old build until the next good one |
| A page works locally but is broken on the live site | The content security policy. Local servers send no headers. Run `pnpm test:e2e tests/csp.spec.ts --project=chromium` with no `PORT` set, which builds the site and tests it under its headers |
| "Polling an address", in the guide on live data, draws a flat line on the live site | The feed's edge function. When it fails, Netlify serves the one reading the build wrote. Check `/docs/data/feed.txt` twice: the time in it should move |

Nothing reports errors from visitors' browsers yet, so a break can go unnoticed until someone looks. Adding error reporting is on [`roadmap.md`](roadmap.md).
