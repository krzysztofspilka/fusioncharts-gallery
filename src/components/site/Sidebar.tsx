import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { SECTION_HOME, type Section } from "@/lib/sections";
import { OPEN_SIDEBAR } from "@/lib/site";
import { cn } from "@/lib/cn";
import { Link } from "@/components/Link";
import { CloseIcon, PanelLeftIcon } from "@/components/Icon";

/** Set on <html> while the desktop sidebar is collapsed. It lasts for the browser tab, as the collapse did in the old single-page app. */
const COLLAPSED = "data-sidebar-collapsed";
const COLLAPSED_KEY = "fc-sidebar-collapsed";

/** Runs in the <head> before the page paints, so a collapsed sidebar stays collapsed on the next page without a flash. */
export const sidebarInitScript = `(function(){try{if(sessionStorage.getItem('${COLLAPSED_KEY}'))document.documentElement.setAttribute('${COLLAPSED}','');}catch(e){}})();`;

function setCollapsed(collapsed: boolean) {
  document.documentElement.toggleAttribute(COLLAPSED, collapsed);
  try {
    if (collapsed) sessionStorage.setItem(COLLAPSED_KEY, "1");
    else sessionStorage.removeItem(COLLAPSED_KEY);
  } catch {
    // Without storage the sidebar still collapses, for this page only.
  }
}

const listKey = (section: Section) => `fc-sidebar-scroll:${section}`;

/**
 * Runs inline right after the sidebar's markup, before the page paints, so the list opens where the reader left it.
 * Waiting for the island to hydrate showed the top of the list for a moment, then jumped back down.
 */
export const sidebarListScript = (section: Section) =>
  `(function(){try{var n=document.querySelector('aside[data-sidebar] nav'),v=sessionStorage.getItem('${listKey(section)}');if(n&&v)n.scrollTop=+v;}catch(e){}})();`;

/** Keeps a section's list where the reader left it between pages, as it stayed put in the old single-page app. */
function useListPosition(panel: RefObject<HTMLElement | null>, section: Section) {
  useEffect(() => {
    const list = panel.current?.querySelector("nav");
    if (!list) return;
    const key = listKey(section);
    try {
      // The inline script has usually done this already; this covers a page where it couldn't run.
      const saved = Number(sessionStorage.getItem(key)) || 0;
      if (Math.abs(list.scrollTop - saved) > 1) list.scrollTop = saved;
    } catch {
      // Without storage the list starts at the top.
    }
    const save = () => {
      try {
        sessionStorage.setItem(key, String(Math.round(list.scrollTop)));
      } catch {
        // Nothing to keep without storage.
      }
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, [panel, section]);
}

/**
 * The frame around a section's list: a panel beside the page on desktop, which collapses to a single button, and a
 * drawer on phones that the header's menu button opens. `nav` draws the list, once for each.
 */
export function Sidebar({ section, nav }: { section: Section; nav: (onNavigate?: () => void) => ReactNode }) {
  const label = SECTION_HOME[section].label;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  useListPosition(panel, section);

  // The header's menu button, or a page such as Maps with its Browse maps button, opens the drawer.
  useEffect(() => {
    const open = () => setDrawerOpen(true);
    window.addEventListener(OPEN_SIDEBAR, open);
    return () => window.removeEventListener(OPEN_SIDEBAR, open);
  }, []);

  // The phone menu behaves as a modal: it takes focus and the page stops scrolling. On closing it hands focus back
  // to whatever opened it, and it closes by itself when the window widens to the desktop layout.
  useEffect(() => {
    if (!drawerOpen) return;
    const close = () => setDrawerOpen(false);
    const drawer = drawerRef.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    drawer?.querySelector<HTMLElement>('button[aria-label="Close menu"]')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onWiden = () => desktop.matches && close();
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onWiden);
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onWiden);
      root.style.overflow = "";
      const active = document.activeElement;
      const focusLost = !active || active === document.body || drawer?.contains(active);
      if (focusLost && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [drawerOpen]);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <>
      {/* Both desktop states are drawn and the attribute on <html> shows one, so the first paint is already right. */}
      <div className="sticky top-16 hidden h-[calc(100vh-4rem)] w-12 shrink-0 p-2 lg:[[data-sidebar-collapsed]_&]:block">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-muted transition hover:text-ink"
        >
          <PanelLeftIcon size={18} />
        </button>
      </div>
      <aside ref={panel} data-sidebar aria-label={label} className="sticky top-16 hidden h-[calc(100vh-4rem)] w-82 shrink-0 p-3 lg:block lg:[[data-sidebar-collapsed]_&]:hidden">
        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
          <SidebarPanel section={section} onCollapse={() => setCollapsed(true)}>
            {nav()}
          </SidebarPanel>
        </div>
      </aside>

      <div className={cn("lg:hidden", !drawerOpen && "pointer-events-none")}>
        <div
          onClick={closeDrawer}
          className={cn("fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-200", drawerOpen ? "opacity-100" : "opacity-0")}
        />
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${label} menu`}
          inert={drawerOpen ? undefined : true}
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-82 max-w-[86vw] border-r border-line bg-surface shadow-[var(--shadow-raised)] transition-[transform,visibility] duration-200 ease-out",
            drawerOpen ? "visible translate-x-0" : "invisible -translate-x-full",
          )}
        >
          <SidebarPanel section={section} onNavigate={closeDrawer} onClose={closeDrawer}>
            {nav(closeDrawer)}
          </SidebarPanel>
        </div>
      </div>
    </>
  );
}

function SidebarPanel({
  section,
  onNavigate,
  onCollapse,
  onClose,
  children,
}: {
  section: Section;
  onNavigate?: () => void;
  onCollapse?: () => void;
  onClose?: () => void;
  children: ReactNode;
}) {
  const home = SECTION_HOME[section];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 pb-2 pl-4 pr-3 pt-3">
        <Link href={home.href} onClick={onNavigate} className="text-sm font-semibold text-ink transition hover:text-brand">
          {home.label}
        </Link>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-muted transition hover:text-ink"
          >
            <PanelLeftIcon size={18} />
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close menu" className="grid h-7 w-7 place-items-center rounded-lg text-muted transition hover:text-ink">
            <CloseIcon size={16} />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
