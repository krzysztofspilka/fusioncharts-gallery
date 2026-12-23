/**
 * A time series listens for the wheel on its plot, to zoom, and cancels the page's scroll under the pointer. This stops
 * the wheel on its way down, in the capture phase, so the page always scrolls. The chart keeps its own zoom controls:
 * the navigator under the plot and the range buttons.
 */
function toPage(e: WheelEvent) {
  e.stopPropagation();
}

/** Lets the page scroll over a chart's box. Safe on every render: the browser adds the same listener only once. */
export function keepWheelForPage(el: HTMLElement | null) {
  el?.addEventListener("wheel", toPage, { capture: true, passive: true });
}
