/**
 * What a chart card shows, kept in the page's address, as in ?view=code&tab=typescript: the open tab, and the one picked
 * inside it. A link copied from the address bar or the share button opens the same view. On a page with several cards
 * the fragment names the card, as in #demo-csv.
 */
export type FrameTab = "preview" | "code" | "install";
export const FRAME_TABS: readonly FrameTab[] = ["preview", "code", "install"];

export interface FrameView {
  tab: FrameTab;
  /** A framework, a file or a package manager, by its tab's id. */
  sub: string | null;
}

const VIEW = "view";
const SUB = "tab";

/** The view an address asks a card for, or null when it asks for none or names another card. */
export function viewInAddress(address: string, anchor?: string): FrameView | null {
  const { searchParams, hash } = new URL(address);
  const tab = FRAME_TABS.find((id) => id === searchParams.get(VIEW));
  if (!tab || (anchor && hash !== `#${anchor}`)) return null;
  return { tab, sub: tab === "preview" ? null : searchParams.get(SUB) };
}

/** An address that opens a view. The preview is what a card opens with, so it needs no parameters. */
export function addressOfView(address: string, { tab, sub }: FrameView, anchor?: string): string {
  const url = new URL(address);
  url.searchParams.delete(VIEW);
  url.searchParams.delete(SUB);
  if (tab !== "preview") {
    url.searchParams.set(VIEW, tab);
    if (sub) url.searchParams.set(SUB, sub);
  }
  if (anchor) url.hash = anchor;
  return url.href;
}

/** The address the page was opened with. A card reads it once it is in the page, when another may have changed it. */
const OPENED = typeof window === "undefined" ? null : window.location.href;
export const openedView = (anchor?: string): FrameView | null => (OPENED ? viewInAddress(OPENED, anchor) : null);

/** Keeps the address bar on the view the reader sees, without a step in the browser's history. */
export const keepView = (view: FrameView, anchor?: string) => window.history.replaceState(window.history.state, "", addressOfView(window.location.href, view, anchor));
