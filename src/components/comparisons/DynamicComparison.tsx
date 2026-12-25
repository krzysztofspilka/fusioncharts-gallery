import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { CheckIcon, CloseIcon, ExternalIcon, PlusIcon, SearchIcon } from "@/components/Icon";
import { withBase } from "@/lib/base-path";
import { cn } from "@/lib/cn";
import { FUSIONCHARTS, KINDS, RIVALS, getLibrary } from "@/lib/comparisons";
import { externalRel } from "@/lib/comparisons/links";
import { comparisonHref } from "@/lib/comparisons/paths";
import { ROW_GROUPS, rowsOf } from "@/lib/comparisons/rows";
import { DYNAMIC_PARAM, parseDynamic } from "@/lib/comparisons/dynamic";
import type { Fact, Library } from "@/lib/comparisons/types";

/*
 * Dynamic Comparison: FusionCharts in the first column, held in place, and any libraries the reader adds to its right.
 * When they don't fit, the table scrolls sideways inside its frame, keeping the row names and FusionCharts in view, the
 * library names on top as it scrolls down, and the button that adds a library pinned to the right. The choice lives in
 * the address, `?with=highcharts,echarts`, so it can be shared; the server draws the default and the browser then
 * reads the address.
 */

const CHANGE = "dynamic:change";
/** The address has no `with` parameter at all, which means the default libraries, unlike an empty list. */
const UNSET = "\u0000";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

const dynamicInAddress = () => new URLSearchParams(window.location.search).get(DYNAMIC_PARAM) ?? UNSET;

/** Writes the libraries into the address, keeping its commas readable, without adding a history entry. */
function writeDynamic(slugs: readonly string[]): void {
  const url = new URL(window.location.href);
  url.searchParams.delete(DYNAMIC_PARAM);
  url.search = [url.searchParams.toString(), `${DYNAMIC_PARAM}=${slugs.join(",")}`].filter(Boolean).join("&");
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(CHANGE));
}

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const matches = (library: Library, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || [library.name, library.tagline].join(" ").toLowerCase().includes(q);
};

/** A library's logo on a white chip, as on the overview's tiles: square, or wide for a wordmark. */
function LogoChip({ library, size = "md" }: { library: Library; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8" : "h-10";
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-lg bg-white shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]",
        box,
        library.logoWide ? (size === "sm" ? "w-16 px-1.5" : "w-20 px-2") : size === "sm" ? "w-8" : "w-10",
      )}
    >
      <img src={withBase(library.logo)} alt="" width={library.logoWide ? 64 : 24} height={library.logoWide ? 16 : 24} className="max-h-full object-contain" />
    </span>
  );
}

/** One answer: the short value, its note, and a small link to the page that confirms it. */
function FactView({ fact }: { fact?: Fact }) {
  if (!fact) return <span className="text-dim">Not checked yet</span>;
  const [source] = fact.sources;
  return (
    <>
      <span className="block font-medium text-ink">{fact.value}</span>
      {fact.note && <span className="mt-1 block text-[13px] leading-5 text-muted">{fact.note}</span>}
      {source && (
        <a
          href={source.url}
          target="_blank"
          rel={externalRel(source.url)}
          title={source.name}
          className="mt-1 inline-flex min-h-7 items-center gap-1 text-xs text-dim underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-current"
        >
          <span className="sr-only">Source: </span>
          {host(source.url)}
          <ExternalIcon size={11} className="shrink-0" />
        </a>
      )}
    </>
  );
}

/** The picker: every library in its group, each a toggle, with a search box. A modal dialog, so focus stays in it. */
function Picker({ dialog, picked, onToggle, onClose }: { dialog: RefObject<HTMLDialogElement | null>; picked: readonly string[]; onToggle: (slug: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const titleId = useId();
  const groups = KINDS.map((k) => ({ ...k, libraries: RIVALS.filter((l) => l.kind === k.kind && matches(l, query)) })).filter((g) => g.libraries.length > 0);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => {
        setQuery("");
        onClose();
      }}
      // A press on the backdrop, outside the panel, closes it.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-raised)] backdrop:bg-black/55 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[min(42rem,calc(100dvh-2rem))] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            Add libraries
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink">
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="px-5 pt-4">
          <div className="relative">
            <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
            <input
              type="search"
              data-dynamic-search=""
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search libraries"
              aria-label="Search libraries"
              className="h-10 w-full rounded-lg border border-line bg-surface2 pl-9 pr-3 text-sm text-ink placeholder:text-dim focus:border-line-strong"
            />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {groups.map((group) => (
            <div key={group.kind} className="mb-2">
              <h3 className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-dim">{group.label}</h3>
              <ul className="space-y-0.5">
                {group.libraries.map((library) => {
                  const on = picked.includes(library.slug);
                  return (
                    <li key={library.slug}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onToggle(library.slug)}
                        className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-surface2", on && "bg-surface2/70")}
                      >
                        <LogoChip library={library} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-ink">{library.name}</span>
                          <span className="block truncate text-xs text-muted">{library.tagline}</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn("grid size-5 shrink-0 place-items-center rounded-md border transition", on ? "border-brand bg-brand text-white" : "border-line-strong")}
                        >
                          {on && <CheckIcon size={13} strokeWidth={2.5} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {groups.length === 0 && <p className="px-2 py-6 text-sm text-dim">No libraries match “{query}”.</p>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
          <span className="text-sm text-dim" aria-live="polite">
            {picked.length === 0 ? "None picked yet" : `${picked.length} picked`}
          </span>
          <button type="button" onClick={() => dialog.current?.close()} className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand/90">
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function DynamicComparison() {
  const raw = useSyncExternalStore(subscribe, dynamicInAddress, () => UNSET);
  const slugs = useMemo(() => parseDynamic(raw === UNSET ? null : raw), [raw]);
  const picked = useMemo(() => slugs.flatMap((slug) => getLibrary(slug) ?? []), [slugs]);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // The column added last, which the table scrolls into view once the picker closes.
  const added = useRef<string | null>(null);
  const [more, setMore] = useState(false);

  const toggle = useCallback(
    (slug: string) => {
      if (slugs.includes(slug)) writeDynamic(slugs.filter((s) => s !== slug));
      else {
        writeDynamic([...slugs, slug]);
        added.current = slug;
      }
    },
    [slugs],
  );

  // A column's own button removes it, and the button goes with it. The focus then moves to the button that takes its
  // place: the next library's, or the one before it, or Add library when none is left ("" here; null moves nothing).
  const focusAfter = useRef<string | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const remove = (slug: string) => {
    const shown = picked.map((library) => library.slug);
    const at = shown.indexOf(slug);
    focusAfter.current = shown[at + 1] ?? shown[at - 1] ?? "";
    toggle(slug);
  };
  useEffect(() => {
    const next = focusAfter.current;
    if (next === null) return;
    focusAfter.current = null;
    const target = next ? scroller.current?.querySelector<HTMLElement>(`[data-remove="${next}"]`) : addButton.current;
    target?.focus();
  }, [slugs]);

  const openPicker = (e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLInputElement>("[data-dynamic-search]")?.focus();
  };

  const showAdded = useCallback(() => {
    const slug = added.current;
    added.current = null;
    if (!slug) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() =>
      scroller.current?.querySelector(`[data-column="${slug}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: smooth ? "smooth" : "auto" }),
    );
  }, []);

  // Whether columns sit past the right edge, under the pinned column, whose edge then casts a shadow.
  const measure = useCallback(() => {
    const el = scroller.current;
    if (el) setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);
  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, picked.length]);

  const fc = FUSIONCHARTS;
  if (!fc) return null;
  // The row names, FusionCharts, each library, and the column that adds one.
  const span = picked.length + 3;
  const caption = picked.length === 0 ? "FusionCharts" : `FusionCharts and ${picked.length} ${picked.length === 1 ? "library" : "libraries"}`;

  // Cells that stay put, with solid fills: the header row on top, the row names on the left and FusionCharts beside them.
  // On a phone the names column steps aside for a line above each row.
  const W_NAME = "sm:w-[13rem] sm:min-w-[13rem]";
  const W_FC = "w-[11rem] min-w-[11rem] sm:w-[15rem] sm:min-w-[15rem]";
  const W_COL = "w-[15rem] min-w-[13rem]";
  const head = "sticky top-0 border-b border-line-strong px-4 py-3";
  // The column that adds a library is pinned to the right edge on wider screens, in every row, so it stays empty and
  // in reach however far the table scrolls; a shadow on its edge shows while columns pass beneath it.
  const addCol = cn("w-[10rem] min-w-[10rem] border-l border-line sm:sticky sm:right-0", more && "sm:shadow-[-14px_0_16px_-14px_rgb(0_0_0/0.4)]");

  return (
    <div style={{ "--dynamic-fc": "color-mix(in oklab, var(--brand) 7%, var(--surface))", "--dynamic-band": "color-mix(in oklab, var(--brand) 16%, var(--surface))",
          "--dynamic-hover": "color-mix(in oklab, var(--text) 4%, var(--surface))",
          "--dynamic-fc-hover": "color-mix(in oklab, var(--brand) 12%, var(--surface))" } as CSSProperties}>
      <div className="relative">
        <div
          ref={scroller}
          onScroll={measure}
          role="region"
          aria-label="Dynamic Comparison table"
          tabIndex={0}
          data-dynamic-scroller=""
          // Positioned, so the row names hidden on a phone, which screen readers keep, stay inside the frame.
          className="relative max-h-[calc(100dvh-6rem)] overflow-auto overscroll-x-contain rounded-xl border border-line bg-surface"
        >
          <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
            <caption className="sr-only">{caption}, fact by fact</caption>
            <thead>
              <tr>
                <th scope="col" className={cn(head, W_NAME, "z-30 border-r bg-surface text-left align-middle max-sm:sr-only sm:left-0")}>
                  <span className="sr-only">Fact</span>
                </th>
                <th scope="col" data-column={fc.slug} className={cn(head, W_FC, "left-0 z-30 border-r bg-[var(--dynamic-fc)] align-middle sm:left-[13rem]")}>
                  <div className="flex items-center gap-3">
                    <LogoChip library={fc} />
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{fc.name}</span>
                      <span className="block text-xs font-normal text-brand">The one to beat</span>
                    </span>
                  </div>
                </th>
                {picked.map((library) => (
                  <th key={library.slug} scope="col" data-column={library.slug} className={cn(head, W_COL, "z-20 bg-surface align-middle motion-safe:animate-[dynamic-in_220ms_ease-out]")}>
                    <div className="flex items-center gap-3">
                      <LogoChip library={library} />
                      <span className="min-w-0 flex-1">
                        <a
                          href={withBase(comparisonHref(library.slug))}
                          title={`FusionCharts vs ${library.name}, in full`}
                          className="block font-semibold text-ink underline decoration-transparent underline-offset-4 transition hover:decoration-current"
                        >
                          {library.name}
                        </a>
                        <span className="block truncate text-xs font-normal text-dim" title={library.facts.licence.value}>
                          {library.facts.licence.value}
                        </span>
                      </span>
                      <button
                        type="button"
                        data-remove={library.slug}
                        onClick={() => remove(library.slug)}
                        aria-label={`Remove ${library.name}`}
                        title={`Remove ${library.name}`}
                        className="grid size-8 shrink-0 place-items-center rounded-lg text-dim transition hover:bg-surface2 hover:text-ink pointer-coarse:size-10"
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  </th>
                ))}
                <th scope="col" className={cn(head, addCol, "z-30 bg-surface align-middle")}>
                  <span className="sr-only">Add a library</span>
                  <button
                    ref={addButton}
                    type="button"
                    onClick={openPicker}
                    aria-haspopup="dialog"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-brand2 px-3 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <PlusIcon size={16} strokeWidth={2.25} />
                    Add library
                  </button>
                </th>
              </tr>
            </thead>
            {ROW_GROUPS.map((group) => (
              <tbody key={group.key} data-row-group={group.key}>
                <tr>
                  <th scope="rowgroup" colSpan={span - 1} className="border-b border-line bg-[var(--dynamic-band)] p-0 text-left">
                    <span className="sticky left-0 inline-block px-4 py-3.5 text-sm font-semibold uppercase tracking-[0.1em] text-brand">{group.label}</span>
                  </th>
                  <td aria-hidden="true" className={cn(addCol, "z-10 border-b bg-[var(--dynamic-band)]")} />
                </tr>
                {rowsOf(group.key).flatMap((row) => [
                  // On a phone the row's name gets a line of its own above its answers, as the names column would leave
                  // too little room. Screen readers read the name from the row's own header instead.
                  <tr key={`${row.key}-name`} aria-hidden="true" className="sm:hidden">
                    <td colSpan={span} className="p-0 pt-3">
                      <span className="sticky left-0 block w-[calc(100vw-4rem)] px-4 text-xs font-semibold text-ink">{row.label}</span>
                    </td>
                  </tr>,
                  <tr key={row.key} className="group/row">
                    <th scope="row" className={cn(W_NAME, "z-10 border-b border-r border-line bg-surface px-4 py-3 transition-colors group-hover/row:bg-[var(--dynamic-hover)] text-left align-top font-semibold text-ink max-sm:sr-only sm:sticky sm:left-0")}>
                      {row.label}
                      <span className="mt-0.5 block text-xs font-normal leading-5 text-dim">{row.help}</span>
                    </th>
                    <td className={cn(W_FC, "sticky left-0 z-10 border-b border-r border-line bg-[var(--dynamic-fc)] px-4 py-3 align-top transition-colors group-hover/row:bg-[var(--dynamic-fc-hover)] sm:left-[13rem]")}>
                      <FactView fact={fc.facts[row.key]} />
                    </td>
                    {picked.map((library) => (
                      <td key={library.slug} className={cn(W_COL, "border-b border-line px-4 py-3 align-top transition-colors group-hover/row:bg-[var(--dynamic-hover)]")}>
                        <FactView fact={library.facts[row.key]} />
                      </td>
                    ))}
                    <td aria-hidden="true" className={cn(addCol, "z-10 border-b bg-surface transition-colors group-hover/row:bg-[var(--dynamic-hover)]")} />
                  </tr>,
                ])}
              </tbody>
            ))}
          </table>
        </div>
      </div>

      <Picker
        dialog={dialog}
        picked={slugs}
        onToggle={toggle}
        onClose={() => {
          opener.current?.focus();
          showAdded();
        }}
      />
    </div>
  );
}
