import { OPEN_SIDEBAR } from "@/lib/site";

/** How long a panel waits for the pointer, in milliseconds: before it opens, and before it closes behind it. */
const OPEN_AFTER = 60;
/** Before another panel takes over, so the pointer can cross the next name on its way down into the open panel. */
const SWITCH_AFTER = 120;
const CLOSE_AFTER = 180;

/**
 * What the bar at the top does in the browser: its panels, the phone's menu and the buttons that open the search and the
 * section's list. A panel opens under a mouse, and on a click or a key; Escape closes it.
 */
export function initHeader() {
  const bar = document.querySelector<HTMLElement>(".bar")!;
  const drops = [...bar.querySelectorAll<HTMLElement>("[data-drop]")];
  const button = (drop: HTMLElement) => drop.querySelector<HTMLButtonElement>("button")!;
  const isOpen = (drop: HTMLElement) => drop.hasAttribute("data-open");
  const set = (drop: HTMLElement, open: boolean) => {
    drop.toggleAttribute("data-open", open);
    button(drop).setAttribute("aria-expanded", String(open));
  };
  const only = (drop: HTMLElement | null) => drops.forEach((other) => set(other, other === drop));

  let timer = 0;
  const later = (run: () => void, wait: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(run, wait);
  };
  for (const drop of drops) {
    /** A click right after the pointer opened the panel is meant to open it, not to close it again. */
    let hovered = 0;
    drop.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      later(() => {
        if (!isOpen(drop)) hovered = performance.now();
        only(drop);
      }, drops.some(isOpen) ? SWITCH_AFTER : OPEN_AFTER);
    });
    drop.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && later(() => set(drop, false), CLOSE_AFTER));
    button(drop).addEventListener("click", () => {
      window.clearTimeout(timer);
      only(isOpen(drop) && performance.now() - hovered > 500 ? null : drop);
    });
    drop.addEventListener("focusout", (e) => !drop.contains(e.relatedTarget as Node | null) && e.relatedTarget && set(drop, false));
    drop.addEventListener("keydown", (e) => {
      const links = [...drop.querySelectorAll<HTMLAnchorElement>(".bar-panel a")];
      const at = links.indexOf(document.activeElement as HTMLAnchorElement);
      if (e.key === "Escape" && isOpen(drop)) {
        e.stopPropagation();
        set(drop, false);
        button(drop).focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        only(drop);
        // A panel that has just opened can take the focus once it shows.
        requestAnimationFrame(() => links[Math.min(at + 1, links.length - 1)].focus());
      } else if (e.key === "ArrowUp" && at >= 0) {
        e.preventDefault();
        (links[at - 1] ?? button(drop)).focus();
      }
    });
  }
  document.addEventListener("pointerdown", (e) => !(e.target as Element).closest("[data-drop]") && only(null));

  // A dialog of the browser's own: it keeps the focus inside, and Escape closes it.
  const menu = document.querySelector<HTMLDialogElement>(".bar-menu");
  bar.querySelector("[data-bar-menu]")?.addEventListener("click", () => menu?.showModal());
  menu?.querySelector("[data-bar-close]")?.addEventListener("click", () => menu.close());
  // A link to the page already open only jumps, so the menu has to get out of the way.
  menu?.addEventListener("click", (e) => (e.target as Element).closest("a") && menu.close());

  bar.querySelector("[data-bar-list]")?.addEventListener("click", () => window.dispatchEvent(new Event(OPEN_SIDEBAR)));

  // On a phone the open name of the second row may stand past the edge, so the row starts at it.
  const open = bar.querySelector<HTMLElement>(".bar-tabs [aria-current]");
  if (open) open.closest("ul")!.scrollLeft = open.offsetLeft - 16;

  // The bar gets its line once the page moves under it, and over a website page its ground too.
  const mark = () => bar.toggleAttribute("data-moved", window.scrollY > 24);
  window.addEventListener("scroll", mark, { passive: true });
  mark();
}
