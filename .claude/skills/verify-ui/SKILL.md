---
name: verify-ui
description: Use before saying any UI change works on this site. It covers the shared dev server, the checks, real clicks in both themes and at phone and desktop widths, and contact sheets as evidence.
---

# Verifying UI changes

A change isn't done until you have seen it work in the browser, in both themes, on a phone width and a desktop width, with no console errors.

## Servers

- **Dev server:** one shared server on http://localhost:4321. Check for it with `curl -sI http://localhost:4321` or `pnpm exec astro dev status`, and reuse it. Never start a second one: two in one folder fight over Vite's cache. Start one with `pnpm dev` only when none answers, and stop only a server you started.
- **Playwright and `PORT`:** `PORT=4321` points the suite at the dev server. If nothing answers on the port you give, Playwright runs `pnpm build` and serves the result itself. That is a full build, so keep the dev server up when others are working.
- **Production build:** `pnpm test:e2e` builds the site and previews it on 4322 for the full suite.
- **Port 3000** may be the old Next.js site in another folder. Never touch it.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm knip
pnpm test:unit
PORT=4321 pnpm exec playwright test tests/<spec>.spec.ts --project=chromium
```

Run the full `pnpm test:e2e` only when nothing else is editing the tree, such as before a deploy.

## In the browser

- **Use real input.** Playwright `mouse.click`, `mouse.move` and drags, or the browser tool's clicks at coordinates. Never synthetic `element.click()` or dispatched events: they can report "nothing happens" on FusionCharts and on toolbars that react to pointer events. Before you write "X doesn't happen", find the code path that would make it happen.
- **Check both site themes** (the toggle sets localStorage `fc-theme`) and, for charts, both chart themes from the card's theme menu (localStorage `fc-chart-theme`; Nova Dark is the default).
- **Check widths:** 1440 or 1280 px, then 390 px; 768 and 1024 px for layouts with breakpoints.
- **Watch the console:** no errors. `tests/helpers.ts` has `collectErrors` if you script it.
- **Timing:** pages hydrate on load, so wait for the island before you interact. The `hydrated(page)` helper in `tests/helpers.ts` does this.
- **Maps:** hover real areas. A hovered area keeps its own colour with an outline, never a grey fill.

## Evidence

- Take screenshots and gather them into a contact sheet (JPEG), with before and after side by side for visual changes. Look at the sheet yourself before you report.
- Keep scratch files small and outside the repo. Disk space on this machine is tight.
- Report what you checked, at which widths and themes, and anything you could not check.
