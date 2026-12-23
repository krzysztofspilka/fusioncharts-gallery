---
name: ui-design
description: Use when designing or restyling any part of this site's interface, such as a page layout, a control, a card, a toolbar or a panel, so it follows the site's own design system in both themes rather than a generic look.
---

# UI design on this site

The site is a showcase for charts: the chart is always the hero. Interface around it should be calm, compact and obvious to use.

## Design system

- **Tokens:** they live in `src/styles/global.css`, with light and dark values switched by `data-theme` on `<html>`. Use the semantic classes: `bg-surface`, `bg-surface2`, `border-line`, `border-line-strong`, `text-ink`, `text-muted`, `text-dim` and `text-brand`. Never use raw hex in components, and never style for one theme only.
- **Spacing:** the 4 px scale (Tailwind steps). Prefer whole steps like `gap-3`, `p-4` and `mt-6` over arbitrary values.
- **Type:** one `h1` per page, through `PageHeader`; section headings are `text-sm font-semibold text-ink`; body text is `text-base leading-7 text-muted`. Don't skip heading levels.
- **Existing components:** reuse them before writing new ones:
  - `PageHeader`, and `Crumbs` and `PrevNextLinks` in `DetailNav.tsx`;
  - `ShowcasePage` in `src/components/showcase/`;
  - the chart card in `src/components/charts/ChartFrame.tsx`. Any chart or map card takes its top bar from `FrameToolbar` in `FrameParts.tsx`, with the Preview, Code and Install tabs, the chart theme menu, share and fullscreen, so every card works the same;
  - the dashboard kit in `src/components/dashboards/kit/`, such as `Panel`, `Segmented`, `CONTROL`, `KpiTile` and `StatusBar`.
- **Choices of a theme are a menu,** as `ChartThemePicker` in `ChartTheme.tsx` is, not a row of buttons.

## Hierarchy

- Put the most important thing first and make it big: on demo and dashboard pages, that's the chart. Headers, status lines and metadata go above it only if they earn the space.
- Order elements by importance to the reader, and cut the least important rather than shrinking everything.
- Give content room: consistent gaps between panels, and no crowded rows of equal tiles.

## Controls must be obvious

- Every control needs a visible boundary, with at least 3:1 contrast against its background (WCAG 1.4.11), and an obvious selected state. It must work in both themes.
- Visible focus rings with `focus-visible`. Hit targets of at least 32 px on desktop and 40 px on touch.
- Native selects keep a visible chevron. Segmented controls show the selected segment clearly, not just as a faint tint.
- Links look like links: a clear hover state, and an underline or link colour. Every breadcrumb before the current page is a link.
- Prefer native elements (`button`, `select`, `a`, `details`). Follow the WAI-ARIA patterns for menus, tabs, listboxes and dialogs.

## Avoid the generic look

- No purple gradients, oversized cards or shadow-heavy depth.
- No identical card grids when the content has a priority order.
- No lorem-style copy. Use the copy rules in the `real-world-data` skill: sentence case, short sentences, never 3 or more items listed in one sentence.

## Check

Follow the `verify-ui` skill: real clicks, both themes, 390 px and desktop widths, keyboard Tab through new controls, no console errors, and before-and-after screenshots.
