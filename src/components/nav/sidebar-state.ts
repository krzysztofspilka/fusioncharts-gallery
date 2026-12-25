/**
 * What a section's sidebar remembers between pages, and the two small scripts that put it back before the page paints.
 * Shared by the layout's <head>, the frame in `Sidebar.astro` and its script in `sidebar.ts`. Keep this file free of
 * imports: it is bundled into every page with a sidebar.
 */

/** Set on <html> while the desktop sidebar is collapsed. It lasts for the browser tab. */
export const COLLAPSED = "data-sidebar-collapsed";
export const COLLAPSED_KEY = "fc-sidebar-collapsed";

/** Where a section's list was scrolled to, kept for the browser tab. */
export const listKey = (section: string) => `fc-sidebar-scroll:${section}`;

/** Runs in the <head> before the page paints, so a collapsed sidebar stays collapsed on the next page without a flash. */
export const sidebarInitScript = `(function(){try{if(sessionStorage.getItem('${COLLAPSED_KEY}'))document.documentElement.setAttribute('${COLLAPSED}','');}catch(e){}})();`;

/**
 * Runs inline right after the sidebar's markup, before the page paints: the list opens where the reader left it, and
 * if the current page's row is out of sight, the list moves so it shows a third of the way down. The two steps fail
 * apart: a browser that blocks storage throws on the first, and the list still moves to the current page's row.
 */
export const sidebarListScript = (section: string) =>
  `(function(){var n=document.querySelector('aside[data-sidebar] nav');if(!n)return;try{var v=sessionStorage.getItem('${listKey(section)}');if(v)n.scrollTop=+v;}catch(e){}try{var a=n.querySelector('[aria-current="page"]');if(!a||!n.clientHeight)return;var b=a.getBoundingClientRect(),f=n.getBoundingClientRect();if(b.top<f.top||b.bottom>f.bottom)n.scrollTop+=b.top-f.top-n.clientHeight/3;}catch(e){}})();`;
