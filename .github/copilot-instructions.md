# Copilot instructions

This repository's instructions for every coding agent live in [`AGENTS.md`](../AGENTS.md) at the root. Read it before you change anything. Copilot's cloud agent and code review read `AGENTS.md` on their own; this file points Copilot Chat there.

The rules that matter most, in case you can't open it:

- Astro 7.5 with React islands, fully static. Never import `fusioncharts` statically: load it only through `src/lib/fusion.ts`.
- Take addresses from `ROUTES` in `src/lib/routes.ts` and the href helpers, never as hand-written paths.
- Before you propose a change, run the checks CI runs:
  - `pnpm typecheck`
  - `pnpm lint`
  - `pnpm knip`
  - `pnpm test:unit`
  - `pnpm lens:typecheck` and `pnpm lens:test`, when the change touches `lens/`
- Pull requests go into `develop`. [`CONTRIBUTING.md`](../CONTRIBUTING.md) has the flow.
- Never commit secrets, and never write the site's password anywhere.
