@AGENTS.md

<!-- AGENTS.md is the one source of truth for every coding agent. Keep this file to notes that only Claude Code needs. -->

## Claude Code

- **Skills.** `.claude/skills/` holds the project skills from the table above. Claude Code loads one by itself when a task matches its description, and `/<name>` runs one by hand, such as `/verify-ui`. A chart change usually chains three: `chart-demo`, then `verify-ui`, then `gallery-tiles`.
- **One dev server.** Reuse the running one, and never start a second. `pnpm exec astro dev status` shows the server.
- **Real clicks for UI checks.** Use Playwright's mouse or the browser tools' clicks at coordinates, never `element.click()` in the page. Synthetic clicks fake "nothing happens" on FusionCharts and pointer-driven toolbars.
- **Git.** No commits or pushes unless the user asks in this round. Deploys go only through the `deploy-netlify` skill, when the user says so, for example "update Netlify".
- **Settings.** Don't create `.claude/settings.json` or change permission settings. Everything in `.claude/` except `skills/` is git-ignored and personal.
- **Check what loaded.** In a new session, `/context all` lists `CLAUDE.md` and `AGENTS.md` under Memory files.

## Local notes: the original workstation

These notes hold only on the machine where the site was first built. On any other machine, skip this section.

- **The shared dev server.** The user keeps one dev server running for this folder, at http://127.0.0.1:4321, and every agent shares it. Never stop or restart it.
- **Port 3000.** It serves the old Next.js version of the site, from a sibling folder named `fusion-test-june-26`. Never touch that folder or that port.
- **This folder is a git worktree.** Work happens on its own branch. A release brings `develop` up to that branch, as the `deploy-netlify` skill describes.
