import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { goTo, withoutBase } from "@/lib/base-path";
import { sectionOf } from "@/lib/sections";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { cn } from "@/lib/cn";
import { keepTabInside, lockScroll } from "@/lib/modal";
import { SHOW_SHORTCUTS } from "@/components/site/shortcut-keys";
import { OPEN_SEARCH } from "@/lib/site";
import { useTheme } from "@/components/theme";
import { ArrowRightIcon, CommandIcon, SearchIcon } from "@/components/Icon";
import { CustomBadge } from "@/components/CustomBadge";
import type { PageResult } from "@/components/site/command-search";

type Item = ({ kind: "page" } & PageResult) | { kind: "action"; id: string; label: string; hint: string; run: () => void };

type Search = (query: string) => PageResult[];

/**
 * The page search, loaded once, the first time the menu opens. A load that fails, such as a chunk an older deploy
 * named, is forgotten, so the next opening tries again.
 */
let searchModule: Promise<Search> | null = null;
const loadSearch = () =>
  (searchModule ??= Promise.all([import("@/components/site/command-search"), import("@/components/site/docs-search").then((m) => m.loadDocsSearch())]).then(
    ([{ searchPages }, searchDocs]) => (query: string) => {
      const [pages, docs] = [searchPages(query), searchDocs(query)];
      return sectionOf(withoutBase(location.pathname)) === "docs" ? [...docs, ...pages] : [...pages, ...docs];
    },
    (error: unknown) => {
      searchModule = null;
      throw error;
    },
  ));

/**
 * The command menu, opened with Cmd+K or Ctrl+K: a search box over a list of pages and actions, in the ARIA combobox
 * pattern. Focus stays in the box while the arrow keys move through the list, and goes back where it was on close. `themed` says
 * whether the page follows the reader's theme, which the website's own pages don't.
 */
export function CommandMenu({ themed }: { themed: boolean }) {
  const { mode, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [search, setSearch] = useState<{ run: Search } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-option-${i}`;

  const show = useCallback(() => {
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery("");
    setActive(0);
    setOpen(true);
    // Without the page search the menu still lists its actions.
    void loadSearch().then(
      (run) => setSearch({ run }),
      () => undefined,
    );
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    const back = returnTo.current;
    returnTo.current = null;
    // Once the dialog has gone, so the focus lands back on the page.
    requestAnimationFrame(() => {
      if (back?.isConnected) back.focus();
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else show();
      } else if (e.key === "Escape" && open) {
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH, show);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH, show);
    };
  }, [open, show, close]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  // The page behind stays put while the menu is open: the wheel scrolls the list of results and nothing else.
  useEffect(() => {
    if (open) return lockScroll();
  }, [open]);

  const actions = useMemo<Item[]>(
    () => [
      ...(themed ? [{ kind: "action", id: "theme", label: `Switch to ${mode === "dark" ? "light" : "dark"} theme`, hint: "Action", run: toggle } satisfies Item] : []),
      ...WEBSITE_PAGES.map(({ path, name }): Item => ({ kind: "action", id: `website-${path.slice(1)}`, label: `Open ${name}`, hint: "Page", run: () => goTo(path) })),
      { kind: "action", id: "gallery", label: "Go to gallery", hint: "Page", run: () => goTo(ROUTES.charts) },
      { kind: "action", id: "dashboards", label: "Open Dashboards", hint: "Page", run: () => goTo(ROUTES.dashboards) },
      { kind: "action", id: "comparisons", label: "Open Comparisons", hint: "Page", run: () => goTo(ROUTES.comparisons) },
      { kind: "action", id: "data-sources", label: "Open Data sources", hint: "Page", run: () => goTo(ROUTES.dataSources) },
      { kind: "action", id: "integrations", label: "Open Integrations", hint: "Page", run: () => goTo(ROUTES.integrations) },
      { kind: "action", id: "maps", label: "Open Maps", hint: "Page", run: () => goTo(ROUTES.maps) },
      { kind: "action", id: "stock", label: "Open Stock", hint: "Page", run: () => goTo(ROUTES.stock) },
      { kind: "action", id: "builder", label: "Open Editor", hint: "Page", run: () => goTo(ROUTES.themeEditor) },
      { kind: "action", id: "solutions", label: "Open Solutions", hint: "Page", run: () => goTo(ROUTES.solutions) },
      // The sheet also turns the single-key shortcuts on and off, so it has a way in that needs none of them.
      { kind: "action", id: "shortcuts", label: "Keyboard shortcuts", hint: "Action", run: () => window.dispatchEvent(new Event(SHOW_SHORTCUTS)) },
    ],
    [mode, themed, toggle],
  );

  // Dashboards, demos and comparisons first, then the actions.
  const itemsFor = useCallback(
    (run: Search | null, q: string): Item[] => {
      const ql = q.trim().toLowerCase();
      const pages: Item[] = run ? run(q).map((p) => ({ kind: "page", ...p })) : [];
      return [...pages, ...(ql ? actions.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(ql)) : actions)];
    },
    [actions],
  );
  const items = useMemo(() => itemsFor(search?.run ?? null, query), [itemsFor, search, query]);
  const activeIndex = items.length ? Math.min(active, items.length - 1) : -1;
  const activeId = activeIndex >= 0 ? optionId(activeIndex) : undefined;

  // The list scrolls to keep the active option in view as the arrow keys move it.
  useEffect(() => {
    if (open && activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeId]);

  if (!open) return null;

  const choose = (item: Item) => {
    close();
    if (item.kind === "page") goTo(item.href);
    else item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (search) {
        if (items[activeIndex]) choose(items[activeIndex]);
        return;
      }
      // Enter before the page search has loaded picks from the whole list once it has.
      const at = Math.max(0, activeIndex);
      void loadSearch().then(
        (run) => {
          const list = itemsFor(run, query);
          if (list.length) choose(list[Math.min(at, list.length - 1)]);
        },
        () => undefined,
      );
    }
  };

  // Tab and Shift+Tab stay inside the dialog.
  const trapFocus = (e: React.KeyboardEvent<HTMLDivElement>) => keepTabInside(e, e.currentTarget);

  const empty = search ? "No results" : "Loading";
  const status = items.length ? `${items.length} ${items.length === 1 ? "result" : "results"}` : empty;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={close} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        onKeyDown={trapFocus}
        className="relative w-full max-w-xl pop-card overflow-hidden"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 focus-within:border-brand2">
          <SearchIcon size={18} className="text-dim" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Command menu search"
            aria-expanded={items.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search docs, charts and pages…"
            className="h-12 w-full bg-transparent text-sm text-ink placeholder:text-dim outline-none focus-visible:shadow-none"
          />
        </div>
        <p role="status" className="sr-only">
          {status}
        </p>
        {/* Options take the pointer too, but never the focus, which stays in the search box. */}
        <ul id={listId} role="listbox" aria-label="Results" onMouseDown={(e) => e.preventDefault()} className="max-h-[50vh] overflow-y-auto overscroll-contain p-1.5 empty:hidden">
          {items.map((item, i) => (
            <li
              key={`${item.kind}-${item.id}`}
              id={optionId(i)}
              role="option"
              aria-selected={i === activeIndex}
              onMouseMove={() => i !== activeIndex && setActive(i)}
              onClick={() => choose(item)}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition",
                i === activeIndex ? "bg-surface2 text-ink" : "text-muted",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                {item.kind === "action" ? <CommandIcon size={15} className="shrink-0" /> : <ArrowRightIcon size={15} className="shrink-0" />}
                {item.label}
                {item.kind === "page" && item.custom && <CustomBadge />}
              </span>
              <span className="min-w-0 max-w-[45%] truncate text-note text-dim">{item.hint}</span>
            </li>
          ))}
        </ul>
        {!items.length && (
          <p aria-hidden="true" className="px-3 py-6 text-center text-sm text-dim">
            {empty}
          </p>
        )}
      </div>
    </div>
  );
}
