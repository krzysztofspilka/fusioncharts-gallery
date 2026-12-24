import { OPEN_SIDEBAR } from "@/lib/site";
import { COLLAPSED, COLLAPSED_KEY, listKey } from "@/components/nav/sidebar-state";

/**
 * Everything a section's sidebar does in the browser, for the static markup of `Sidebar.astro`. The list itself is
 * plain HTML, so the only code here is for the moments the reader acts: collapsing the panel, the phone menu, the
 * filter box, keeping the list's place and warming the next page's code.
 */

/** Starts downloading a page's code before the click. Each loads with the first row the pointer or focus reaches. */
const WARMERS: Record<string, () => Promise<(slug: string) => void>> = {
  dashboards: () => import("@/components/dashboards/registry").then((m) => m.prefetchDashboard),
  maps: () => import("@/components/map-demos/registry").then((m) => m.prefetchMapDemo),
};

function setCollapsed(collapsed: boolean) {
  document.documentElement.toggleAttribute(COLLAPSED, collapsed);
  try {
    if (collapsed) sessionStorage.setItem(COLLAPSED_KEY, "1");
    else sessionStorage.removeItem(COLLAPSED_KEY);
  } catch {
    // Without storage the sidebar still collapses, for this page only.
  }
}

/** Makes everything on the page but `keep` unreachable while the phone menu is open. Returns what it changed. */
function inertOthers(keep: Element[]): HTMLElement[] {
  const changed: HTMLElement[] = [];
  for (let node: Element | null = keep[0]; node && node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement?.children ?? []) {
      if (sibling === node || keep.includes(sibling) || !(sibling instanceof HTMLElement) || sibling.inert) continue;
      if (sibling instanceof HTMLScriptElement || sibling instanceof HTMLStyleElement) continue;
      sibling.inert = true;
      changed.push(sibling);
    }
  }
  return changed;
}

export function initSidebar() {
  const aside = document.querySelector<HTMLElement>("aside[data-sidebar]");
  const panel = aside?.querySelector<HTMLElement>("[data-sidebar-panel]");
  if (!aside || !panel) return;
  const section = aside.dataset.sidebar ?? "";
  const label = aside.getAttribute("aria-label") ?? "";
  const backdrop = document.querySelector<HTMLElement>("[data-sidebar-backdrop]");
  const collapseButton = aside.querySelector<HTMLElement>("[data-sidebar-collapse]");
  const expandButton = document.querySelector<HTMLElement>("[data-sidebar-expand]");
  const closeButton = aside.querySelector<HTMLElement>("[data-sidebar-close]");
  const desktop = window.matchMedia("(min-width: 1024px)");

  // The desktop panel collapses to a single button, and the choice holds on the next page. Focus follows the button.
  collapseButton?.addEventListener("click", () => {
    setCollapsed(true);
    expandButton?.focus({ preventScroll: true });
  });
  expandButton?.addEventListener("click", () => {
    setCollapsed(false);
    collapseButton?.focus({ preventScroll: true });
  });

  // On phones the same panel is a modal menu: the header's menu button, or a page such as the Map explorer with its
  // Browse maps button, opens it. It takes focus, the rest of the page goes inert and stops scrolling, and on closing
  // focus goes back to whatever opened it.
  let opener: HTMLElement | null = null;
  let inerted: HTMLElement[] = [];
  const isOpen = () => aside.hasAttribute("data-open");
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };

  function open() {
    if (desktop.matches || isOpen()) return;
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    aside!.inert = false;
    aside!.setAttribute("data-open", "");
    backdrop?.setAttribute("data-open", "");
    panel!.setAttribute("role", "dialog");
    panel!.setAttribute("aria-modal", "true");
    panel!.setAttribute("aria-label", `${label} menu`);
    inerted = inertOthers(backdrop ? [aside!, backdrop] : [aside!]);
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    // The menu shows at once on opening, and hides only once it has slid away, so focus can move in right now.
    closeButton?.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen()) return;
    document.removeEventListener("keydown", onKey);
    aside!.removeAttribute("data-open");
    backdrop?.removeAttribute("data-open");
    panel!.removeAttribute("role");
    panel!.removeAttribute("aria-modal");
    panel!.removeAttribute("aria-label");
    for (const el of inerted) el.inert = false;
    inerted = [];
    document.documentElement.style.overflow = "";
    const active = document.activeElement;
    const focusLost = !active || active === document.body || aside!.contains(active);
    // Out of reach while it slides away, and until it opens again.
    if (!desktop.matches) aside!.inert = true;
    if (focusLost && opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }

  window.addEventListener(OPEN_SIDEBAR, open);
  closeButton?.addEventListener("click", close);
  backdrop?.addEventListener("click", close);
  // A pick in the menu closes it, a link or a map swapped in place alike. This runs after the list's own handlers.
  aside.addEventListener("click", (e) => {
    if (isOpen() && e.target instanceof Element && e.target.closest("a[href]")) close();
  });
  // Widening to the desktop layout closes the menu and shows the panel beside the page.
  desktop.addEventListener("change", () => {
    if (!desktop.matches) return;
    close();
    aside.inert = false;
  });

  // The filter box hides the rows that don't match, then any group left empty.
  const filter = aside.querySelector<HTMLInputElement>("input[data-nav-filter]");
  if (filter) {
    const rows = [...aside.querySelectorAll<HTMLElement>("[data-q]")];
    const groups = [...aside.querySelectorAll<HTMLElement>("[data-nav-group]")];
    const empty = aside.querySelector<HTMLElement>("[data-nav-empty]");
    const apply = () => {
      const q = filter.value.trim().toLowerCase();
      let shown = 0;
      for (const row of rows) {
        const hit = !q || (row.dataset.q ?? "").includes(q);
        row.hidden = !hit;
        if (hit) shown++;
      }
      for (const group of groups) group.hidden = !group.querySelector("[data-q]:not([hidden])");
      if (empty) {
        empty.hidden = shown > 0;
        const echo = empty.querySelector("[data-nav-query]");
        if (echo) echo.textContent = filter.value;
      }
    };
    filter.addEventListener("input", apply);
    // Back and Forward can bring the page back with the box still filled in.
    if (filter.value) apply();
    window.addEventListener("pageshow", () => filter.value && apply());
  }

  // The list keeps its place for the next page; the inline script after the markup puts it back.
  window.addEventListener("pagehide", () => {
    const list = aside.querySelector("nav");
    if (!list) return;
    try {
      sessionStorage.setItem(listKey(section), String(Math.round(list.scrollTop)));
    } catch {
      // Nothing to keep without storage.
    }
  });

  const warmer = WARMERS[section];
  if (warmer) {
    const warmed = new Set<string>();
    const warm = (e: Event) => {
      const slug = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-warm]")?.dataset.warm : undefined;
      if (!slug || warmed.has(slug)) return;
      warmed.add(slug);
      warmer().then((prefetch) => prefetch(slug), () => warmed.delete(slug));
    };
    aside.addEventListener("pointerover", warm, { passive: true });
    aside.addEventListener("focusin", warm);
  }
}
