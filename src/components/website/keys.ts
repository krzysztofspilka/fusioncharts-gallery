import type { KeyboardEvent } from "react";

/** What a chart with FusionCharts' accessibility extension needs from the page around it. */

const MOVES = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]);

/** Without this, the keys that move through the chart scroll the page as well. */
export const holdPage = (event: KeyboardEvent) => {
  if (MOVES.has(event.key)) event.preventDefault();
};

/**
 * Gives each stop of the chart its place in the page's own order. The extension numbers them from 1, and a browser
 * visits numbered stops before everything else. It writes the numbers again on every draw, so this keeps watching.
 * The docs explain it at /docs/accessibility/keyboard.
 */
export function keepPageOrder(box: HTMLElement): () => void {
  const fix = () => {
    for (const part of box.querySelectorAll<SVGElement | HTMLElement>("[tabindex]")) if (part.tabIndex > 0) part.setAttribute("tabindex", "0");
  };
  const observer = new MutationObserver(fix);
  observer.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["tabindex"] });
  fix();
  return () => observer.disconnect();
}

/** Adds the extension to FusionCharts. Only charts that ask for it, with `accessibility: 1`, use it. */
export async function loadAccessibility() {
  const [{ fusionCore }, extension] = await Promise.all([import("@/lib/fusion"), import("fusioncharts/fusioncharts.accessibility")]);
  (extension.default as unknown as (core: unknown) => void)(await fusionCore());
}
