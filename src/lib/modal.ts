/*
 * What the site's modal surfaces share: a section's menu on a phone, a chart card in fullscreen, the command menu and
 * the dialogs. Plain DOM with no imports, so the sidebar's small script can use it as well as the islands.
 */

/** Every kind of element a Tab press can land on. */
const TABBABLE = 'a[href], button, input, select, textarea, summary, iframe, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

/** True for an element that is drawn: not left out of the page, not hidden, and not inside a closed `details`. */
function isDrawn(el: HTMLElement): boolean {
  if (typeof el.checkVisibility === "function") return el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
}

/**
 * The elements inside `root` that Tab stops at, in order: drawn, enabled and not taken out of the tab order. The
 * attribute is read, not the `tabIndex` property, which browsers report as -1 for a `summary`.
 */
function tabStops(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => !(Number(el.getAttribute("tabindex")) < 0) && !el.hasAttribute("disabled") && isDrawn(el));
}

/**
 * For a keydown inside `root`: Tab on its last stop goes to its first, and Shift+Tab on its first to its last, so the
 * focus stays inside rather than moving to the browser's own controls. A root with nothing to stop at keeps the focus.
 */
export function keepTabInside(e: Pick<KeyboardEvent, "key" | "shiftKey" | "preventDefault">, root: HTMLElement): void {
  if (e.key !== "Tab") return;
  const stops = tabStops(root);
  const active = document.activeElement;
  const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
  if (stops.length && active !== edge && root.contains(active) && active !== root) return;
  e.preventDefault();
  (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
}

/**
 * Makes everything on the page but `keep` unreachable, for the keyboard and for screen readers. Returns what it changed,
 * to undo. An island with nothing in it yet is left alone: it holds an overlay that opens over everything, such as the
 * command menu, which has to stay in reach.
 */
export function inertOthers(keep: Element[]): HTMLElement[] {
  const changed: HTMLElement[] = [];
  for (let node: Element | null = keep[0]; node && node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement?.children ?? []) {
      if (sibling === node || keep.includes(sibling) || !(sibling instanceof HTMLElement) || sibling.inert) continue;
      if (sibling instanceof HTMLScriptElement || sibling instanceof HTMLStyleElement) continue;
      if (sibling.localName === "astro-island" && sibling.childElementCount === 0) continue;
      sibling.inert = true;
      changed.push(sibling);
    }
  }
  return changed;
}

let scrollLocks = 0;

/**
 * Stops the page behind an overlay from scrolling, until the function it returns is called. Overlays can stack, as the
 * command menu does over a chart in fullscreen: the page scrolls again when the last one lets go.
 */
export function lockScroll(): () => void {
  if (scrollLocks++ === 0) document.body.style.overflow = "hidden";
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--scrollLocks === 0) document.body.style.overflow = "";
  };
}
