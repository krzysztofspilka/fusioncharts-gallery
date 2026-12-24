---
name: deploy-netlify
description: Use only when the user says to push, deploy or "update Netlify". It covers the checks, the commit, the push to develop that Netlify builds, and confirming the live site.
---

# Deploying to Netlify

Netlify builds the `develop` branch automatically. As set in `netlify.toml`, it runs `pnpm typecheck && pnpm lint && pnpm test && pnpm build` and publishes `dist/`, so a failing check stops the deploy. Headers come from `public/_headers`. There is no manual deploy step and no Netlify plugin. [`docs/runbook.md`](../../../docs/runbook.md) covers rollbacks and the settings that live only in the Netlify UI.

**Never deploy on your own initiative.** By default a round of work ends running on localhost, with nothing pushed. Deploy only when the user asks in that round.

## What runs on Netlify only

- **Markdown twins by content type.** `netlify/edge-functions/markdown.ts` serves each `.md` twin as `text/markdown`, and answers `Accept: text/markdown` with the twin. `astro dev` and `astro preview` don't run edge functions, so check this only on the live site.
- **Indexing.** `netlify.toml` sets `SITE_INDEXING=on` for production builds only. It takes effect only when `SITE_URL` is an https address on a public host. Until then `robots.txt` disallows every crawler and every page says `noindex`. The build log warns about it. Deploy previews and branch deploys are never indexable.
- **Real redirects.** The build writes `dist/_redirects`, a forced 301 for each of the roughly 430 old addresses in `src/lib/redirects.ts`. Check one on the live site with `curl -sI`.
- **Script hashes.** The build replaces `'unsafe-inline'` in the `script-src` of `dist/_headers` with a hash of each inline script it wrote. A snippet injected from the Netlify UI is now blocked, so add scripts in the code instead.

## Steps

1. **Finish the work**, and make sure nothing else is still editing the tree.
2. **Run every check:**
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm knip
   pnpm test:unit
   pnpm lens:typecheck
   pnpm lens:test
   pnpm test:e2e
   ```
   All must pass. A failure you believe is flaky must pass on a rerun before you go on, and you say so in the report.
3. **Commit** with a clear message that says what changed and why, ending with the attribution lines the session asks for. Never commit `.env*` or `.claude/settings.local.json`.
4. **Push** the branch, then make `develop` match it if you worked on another branch: for example `git push origin HEAD:develop` from a fast-forwardable branch. Never force-push `develop` without the user's say-so.
5. **Watch the deploy:**
   - Poll the live site until it serves the new build: compare an asset hash from `dist/index.html` with the live `index.html`.
   - If the user has turned on Netlify's password protection, ask them to open the pages themselves, and never ask for the password.
   - Then open the key pages in a browser: home, `/demos/charts`, a chart demo, `/demos/stock`, `/demos/maps`, the map explorer, a dashboard, `/tools/theme-editor` and `/comparisons`.
   - Check that there are no console errors, and spot-check the response headers with `curl -sI`. A `.md` twin answers with `Content-Type: text/markdown`.
6. **Report:** the commit, the deploy state, the live URL and anything that looked different live. If the deploy failed, read the build log the user can see in Netlify, fix it locally and repeat from step 2.
