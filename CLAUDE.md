@AGENTS.md

<!-- AGENTS.md is the one source of truth for every coding agent. Keep this file to notes that only Claude Code needs. -->

## Claude Code

- **Skills.** `.claude/skills/` holds the project skills from the table above. Claude Code loads one by itself when a task matches its description, and `/<name>` runs one by hand, such as `/verify-ui`. A chart change usually chains three: `chart-demo`, then `verify-ui`, then `gallery-tiles`.
- **One dev server, on 4321.** Reuse the running one. Never start a second, and never touch port 3000, which serves the old Next.js site from another folder. `pnpm exec astro dev status` shows the server.
- **Real clicks for UI checks.** Use Playwright's mouse or the browser tools' clicks at coordinates, never `element.click()` in the page. Synthetic clicks fake "nothing happens" on FusionCharts and pointer-driven toolbars.
- **Git.** No commits or pushes unless the user asks in this round. Deploys go only through the `deploy-netlify` skill, when the user says so, for example "update Netlify".
- **Settings.** Don't create `.claude/settings.json` or change permission settings. Everything in `.claude/` except `skills/` is git-ignored and personal.
- **Check what loaded.** In a new session, `/context all` lists `CLAUDE.md` and `AGENTS.md` under Memory files.
