---
name: deploy-netlify
description: Use only when the user says to push, deploy or "update Netlify". It covers the checks, the commit, the push to develop that Netlify builds, the password gate in front of the site, and confirming the live site.
---

# Deploying to Netlify

Netlify builds the `develop` branch automatically: it runs `pnpm build` and publishes `dist/`, as set in `netlify.toml`. Headers come from `public/_headers`. There is no manual deploy step and no Netlify plugin.

**Never deploy on your own initiative.** By default a round of work ends running on localhost, with nothing pushed. Deploy only when the user asks in that round.

## What runs on Netlify only

- **The password gate.** `netlify/edge-functions/site-gate.ts` asks for a password with HTTP Basic auth on every path, until the site goes public. Without it, every address answers 401, crawlers included.
  - To change the password, set `SITE_PASSWORD` in Netlify's environment variables, with the Functions scope, and redeploy.
  - To make the site public, delete that file and its `[[edge_functions]]` entry in `netlify.toml`.
  - Never write the password in a file, a commit, a command you save or a report.
- **Markdown twins by content type.** `netlify/edge-functions/markdown.ts` serves each `.md` twin as `text/markdown`, and answers `Accept: text/markdown` with the twin. `astro dev` and `astro preview` don't run edge functions, so check this only on the live site.
- **Indexing.** `SITE_INDEXING=on` at build time opens `robots.txt` to every crawler and drops the `noindex` tag. Any other value keeps the site out.

## Steps

1. **Finish the work**, and make sure nothing else is still editing the tree.
2. **Run every check:**
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm knip
   pnpm test:unit
   pnpm test:e2e
   ```
   All must pass. A failure you believe is flaky must pass on a rerun before you go on, and you say so in the report.
3. **Commit** with a clear message that says what changed and why, ending with the attribution lines the session asks for. Never commit `.env*` or `.claude/settings.local.json`.
4. **Push** the branch, then make `develop` match it if you worked on another branch: for example `git push origin HEAD:develop` from a fast-forwardable branch. Never force-push `develop` without the user's say-so.
5. **Watch the deploy:**
   - Without the password, check the gate: `curl -sI <live URL>` answers 401 with a `WWW-Authenticate: Basic` header.
   - Checks behind the gate need the password. Ask the user for it, or ask them to open the pages themselves. Keep it out of anything you save.
   - Behind the gate, poll the live site until it serves the new build: compare an asset hash from `dist/index.html` with the live `index.html`.
   - Then open the key pages in a browser: home, `/demos/charts`, a chart demo, `/demos/stock`, `/demos/maps`, the map explorer, a dashboard and `/tools/theme-editor`.
   - Check that there are no console errors, and spot-check the response headers with `curl -sI`. A `.md` twin answers with `Content-Type: text/markdown`.
6. **Report:** the commit, the deploy state, the live URL and anything that looked different live. If the deploy failed, read the build log the user can see in Netlify, fix it locally and repeat from step 2.
