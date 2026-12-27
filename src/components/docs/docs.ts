import "@/components/docs/framework-tabs";
import { copyText } from "@/lib/clipboard";

/** What a docs page does besides its live examples: tabs, copy buttons and the list of headings. */
const TAB_KEY = "fc-docs-tab";

const all = <T extends HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];

/** Shows the tab named `label` in every box that has one, so a reader who picks pnpm once gets pnpm everywhere. */
function showTab(label: string) {
  for (const box of all("[data-code]")) {
    const tabs = all<HTMLButtonElement>("[data-tab]", box);
    if (!tabs.some((tab) => tab.dataset.tab === label)) continue;
    for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.tab === label));
    for (const panel of all("[data-panel]", box)) panel.hidden = panel.dataset.panel !== label;
  }
}

async function copyFrom(button: HTMLElement, text: string) {
  if (!(await copyText(text))) return;
  const [idle, done] = [button.querySelector<HTMLElement>("[data-idle]"), button.querySelector<HTMLElement>("[data-done]")];
  if (!idle || !done) return;
  idle.hidden = true;
  done.hidden = false;
  setTimeout(() => {
    idle.hidden = false;
    done.hidden = true;
  }, 1600);
}

/** Marks the heading being read in the "On this page" list. */
function followHeadings() {
  const links = new Map(all<HTMLAnchorElement>("[data-toc] a").map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
  const headings = [...links.keys()].map((id) => document.getElementById(id)).filter((heading) => heading !== null);
  if (!headings.length) return;
  let waiting = false;
  const mark = () => {
    waiting = false;
    const passed = headings.filter((heading) => heading.getBoundingClientRect().top < 180);
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const now = atEnd ? headings.at(-1) : passed.at(-1);
    for (const [id, link] of links) {
      if (id === now?.id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  };
  addEventListener("scroll", () => {
    if (!waiting) requestAnimationFrame(mark);
    waiting = true;
  }, { passive: true });
  mark();
}

/** The filter box of a reference page. Rows without the words go, and so do groups left empty. */
function filterRows(box: HTMLInputElement) {
  const words = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rows = all("[data-row]");
  for (const row of rows) row.hidden = !words.every((word) => row.dataset.row!.includes(word));
  const none = words.length > 0 && rows.every((row) => row.hidden);
  for (const group of all("[data-filter-group]")) group.hidden = words.length > 0 && !group.querySelector("[data-row]:not([hidden])");
  document.querySelector<HTMLElement>("[data-filter-empty]")!.hidden = !none;
}

document.addEventListener("click", (event) => {
  const target = event.target as Element;
  const tab = target.closest<HTMLElement>("[data-tab]")?.dataset.tab;
  if (tab) {
    showTab(tab);
    try {
      localStorage.setItem(TAB_KEY, tab);
    } catch {
      // The choice then lasts for this page.
    }
    return;
  }
  const copy = target.closest<HTMLElement>("[data-copy]");
  if (copy) {
    const shown = all("[data-panel]", copy.closest("[data-code]")!).find((panel) => panel.offsetParent !== null);
    void copyFrom(copy, all("pre", shown).map((pre) => pre.textContent).join("\n\n"));
    return;
  }
  const page = target.closest<HTMLElement>("[data-copy-page]");
  if (page) void fetch(page.dataset.copyPage!).then((response) => response.text()).then((text) => copyFrom(page, text));
});

// Tabs move with the arrow keys, as tabs do.
document.addEventListener("keydown", (event) => {
  const tab = (event.target as Element).closest<HTMLElement>("[data-tab]");
  if (!tab || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  const tabs = all("[data-tab]", tab.parentElement!);
  const next = tabs[(tabs.indexOf(tab) + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
  next.focus();
  next.click();
});

try {
  const tab = localStorage.getItem(TAB_KEY);
  if (tab) showTab(tab);
} catch {
  // No storage: the first tab shows.
}
const box = document.querySelector<HTMLInputElement>("[data-filter]");
box?.addEventListener("input", () => filterRows(box));
if (box?.value) filterRows(box);
followHeadings();
