import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import type { MapOutline, MapRow, MapSearch } from "@/lib/map-tree";
import { BROWSE, mapHref, showMap, useSelectedMap } from "@/lib/map-selection";
import { MAP_EXAMPLES, mapDemoHref, type MapDemo } from "@/lib/map-demos";
import { ChevronDownIcon, GlobeIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { toneColor } from "@/components/map-demos/art/tones";
import { FOUND } from "@/components/nav/list-filter";
import { FOLD, NAV_STEP, NavGroup, NavHeading, NavOverview, NavRow } from "@/components/nav/parts";

/** Search results stop here; a longer query narrows them. */
const LIMIT = 150;

/**
 * The catalog of 2,000+ maps, about 100 KB, loads only when the list needs it: a continent opened, a search, or the
 * Map explorer, which has loaded it already. Until then `outline` draws the closed list. Pointing at the list starts
 * the download early, so it is usually there by the click.
 */
type Tree = typeof import("@/lib/map-tree");
let treeLoad: Promise<Tree> | null = null;
const loadTree = () => (treeLoad ??= import("@/lib/map-tree"));

/** The disclosures to open so a map's place in the list shows: its continent, country and the country's maps. */
function withPath(tree: Tree, open: Set<string>, alias: string): Set<string> {
  const row = tree.BY_ALIAS.get(alias);
  if (!row) return open;
  const p = tree.pathOf(row);
  const out = new Set(open);
  if (p.continent) out.add(p.continent);
  if (p.country && p.country !== row) out.add(p.country[0]);
  if (row[2] === "country" && ((tree.VERSIONS.get(row[0])?.length ?? 0) > 0 || (tree.REGIONS.get(row[0])?.length ?? 0) > 0)) out.add(row[0]);
  if (row[2] === "world" && row !== tree.WORLD[0]) out.add("world");
  return out;
}

/**
 * Every FusionMap by continent and country, then the examples: an island in `DemoNav.astro`, which searches
 * with the box above the list. `path` is the current page's address.
 */
export function MapNav({ path, outline }: { path: string; outline: MapOutline }) {
  const onMaps = path === BROWSE;
  const selected = useSelectedMap();
  const current = onMaps ? selected : null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set(["world"]));
  const [tree, setTree] = useState<Tree | null>(null);
  const searching = query.trim() !== "";

  // A failed download is tried again on the next need.
  const retry = () => {
    treeLoad = null;
  };
  const warm = () => {
    if (!tree) loadTree().catch(retry);
  };
  const needsTree = onMaps || searching || outline.continents.some((name) => open.has(name));
  useEffect(() => {
    if (!needsTree || tree) return;
    let live = true;
    loadTree().then((loaded) => live && setTree(loaded), retry);
    return () => {
      live = false;
    };
  }, [needsTree, tree]);

  // The search box is the sidebar's. Text typed before this list hydrated, or kept by Back and Forward, counts too.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = rootRef.current?.closest("aside")?.querySelector<HTMLInputElement>("[data-nav-filter]");
    if (!box) return;
    const read = () => setQuery(box.value);
    read();
    box.addEventListener("input", read);
    window.addEventListener("pageshow", read);
    return () => {
      box.removeEventListener("input", read);
      window.removeEventListener("pageshow", read);
    };
  }, []);

  // A new map, from this list or from the explorer, opens its place in the list.
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  if (tree && current && current !== openedFor) {
    setOpenedFor(current);
    setOpen((prev) => withPath(tree, prev, current));
  }

  const results = useMemo(() => (tree ? tree.searchMaps(query) : null), [tree, query]);
  const examples = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? MAP_EXAMPLES.filter((d) => d.title.toLowerCase().includes(q)) : [];
  }, [query]);

  // The sidebar says when nothing matches, and can't count these rows itself.
  const found = !searching || !results || results.total > 0 || examples.length > 0;
  useEffect(() => {
    rootRef.current?.dispatchEvent(new Event(FOUND, { bubbles: true }));
  }, [found]);

  /** In the Map explorer a pick swaps the map in place, and drilling goes on from there; anywhere else the link opens it. */
  function pick(alias: string) {
    return (e: MouseEvent<HTMLAnchorElement>) => {
      if (!onMaps || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      showMap(alias);
    };
  }

  function toggle(key: string) {
    setOpen((prev) => {
      const out = new Set(prev);
      if (out.has(key)) out.delete(key);
      else out.add(key);
      return out;
    });
  }

  // Brings the current map into view inside the sidebar, without moving the page, once for each map. Its row joins the
  // list only when the catalog has loaded and its groups have opened, so this runs again when those change, but a map
  // already placed stays where the reader scrolled: opening or closing a group never moves the list. The first time
  // is instant, so a page that opens on a map far down the list doesn't animate there; later picks glide.
  const placed = useRef(false);
  const placedFor = useRef<string | null>(null);
  useEffect(() => {
    const nav = rootRef.current?.closest("nav");
    if (!nav || placedFor.current === current) return;
    const place = () => {
      const item = nav.querySelector<HTMLElement>("[data-current-map]");
      if (placedFor.current === current || !item || nav.clientHeight === 0) return;
      const box = item.getBoundingClientRect();
      const frame = nav.getBoundingClientRect();
      if (box.top < frame.top || box.bottom > frame.bottom) {
        nav.scrollTo({ top: nav.scrollTop + box.top - frame.top - nav.clientHeight / 3, behavior: placed.current ? "smooth" : "auto" });
      }
      placed.current = true;
      placedFor.current = current;
    };
    place();
    if (placedFor.current === current || typeof ResizeObserver === "undefined") return;
    // A collapsed sidebar has no size to measure in, so the list is placed when it shows again.
    const shown = new ResizeObserver(place);
    shown.observe(nav);
    return () => shown.disconnect();
  }, [current, open, tree, searching]);

  const row = (m: MapRow) => (
    <MapLink key={m[0]} row={m} current={current === m[0]} swaps={onMaps} onClick={pick(m[0])} />
  );

  return (
    <div ref={rootRef} data-found={found ? "" : undefined} onPointerEnter={warm} onFocus={warm}>
      <NavOverview href={ROUTES.maps} active={path === ROUTES.maps} />

      {searching ? (
        <>
          {results && <SearchResults results={results} row={row} />}
          {examples.length > 0 && <ExampleList title="Examples" items={examples} path={path} />}
        </>
      ) : (
        <>
          <div className="mb-3">
            <NavHeading>All maps</NavHeading>
            <div className={NAV_STEP}>
              {row(outline.world[0])}
              <Disclosure label="World maps" open={open.has("world")} onToggle={() => toggle("world")}>
                {outline.world.slice(1).map((m) => row(m))}
              </Disclosure>
              {outline.continents.map((name) => {
                const c = tree?.TREE.find((t) => t.name === name);
                return (
                  <Disclosure key={name} label={name} open={open.has(name)} onToggle={() => toggle(name)}>
                    {c && tree && (
                      <>
                        <GroupLabel first>Continent</GroupLabel>
                        {c.overviews.map((m) => row(m))}
                        <GroupLabel>Countries</GroupLabel>
                        {c.countries.map((m) => {
                          const versions = tree.VERSIONS.get(m[0]) ?? [];
                          const regions = tree.REGIONS.get(m[0]) ?? [];
                          const kids = versions.length + regions.length;
                          return (
                            <div key={m[0]}>
                              {/* The arrow stands inside the row, over the end of its link, so the two look and light up as one. */}
                              <div className={cn("relative", kids > 0 && "pop-row-fold")}>
                                {row(m)}
                                {kids > 0 && (
                                  <button
                                    type="button"
                                    aria-expanded={open.has(m[0])}
                                    aria-label={`${open.has(m[0]) ? "Hide" : "Show"} maps inside ${m[1]}`}
                                    onClick={() => toggle(m[0])}
                                    className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-lg text-dim transition hover:text-ink"
                                  >
                                    <ChevronDownIcon size={14} className={cn("transition", open.has(m[0]) && "rotate-180")} />
                                  </button>
                                )}
                              </div>
                              {kids > 0 && open.has(m[0]) && (
                                <div className={cn(NAV_STEP, "mb-1")}>
                                  {versions.length > 0 && <GroupLabel first>Versions</GroupLabel>}
                                  {versions.map((k) => row(k))}
                                  {versions.length > 0 && regions.length > 0 && <GroupLabel>Inside</GroupLabel>}
                                  {regions.map((k) => row(k))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </>
                    )}
                  </Disclosure>
                );
              })}
            </div>
          </div>
          <ExampleList title="Advanced examples" items={MAP_EXAMPLES} path={path} />
        </>
      )}
    </div>
  );
}

function ExampleList({ title, items, path }: { title: string; items: MapDemo[]; path: string }) {
  return (
    <NavGroup label={title}>
      {items.map((d) => (
        <NavRow
          key={d.slug}
          href={mapDemoHref(d.slug)}
          active={path === mapDemoHref(d.slug)}
          warm={d.slug}
          glyph={
            <span className="mt-0.5 grid h-4 w-6 shrink-0 place-items-center" style={{ color: toneColor(d.slug) }} aria-hidden="true">
              <GlobeIcon size={15} />
            </span>
          }
        >
          {d.title}
        </NavRow>
      ))}
    </NavGroup>
  );
}

function MapLink({
  row,
  current,
  swaps,
  onClick,
}: {
  row: MapRow;
  current: boolean;
  /** In the Map explorer a click swaps the map in place, so there is no page to fetch ahead. */
  swaps: boolean;
  onClick: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Link
      href={mapHref(row[0])}
      onClick={onClick}
      data-astro-prefetch={swaps ? "false" : "tap"}
      aria-current={current ? "page" : undefined}
      data-current-map={current ? "" : undefined}
      className={cn(
        "pop-row flex w-full min-w-0 flex-1 items-start gap-2.5 px-3 py-1.5 text-left text-sm",
        current ? "font-semibold" : "text-muted hover:text-ink",
      )}
    >
      <span className="min-w-0 flex-1 break-words">{row[1]}</span>
    </Link>
  );
}

function Disclosure({ label, open, onToggle, children }: { label: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={onToggle} className={FOLD}>
        <span className="min-w-0 flex-1 break-words">{label}</span>
        <ChevronDownIcon size={14} className={cn("shrink-0 text-dim transition", open && "rotate-180")} />
      </button>
      {open && children && <div className={cn(NAV_STEP, "mb-2 mt-0.5")}>{children}</div>}
    </div>
  );
}

function SearchResults({ results, row }: { results: MapSearch; row: (m: MapRow) => ReactNode }) {
  const offsets = results.groups.map((_, i) => results.groups.slice(0, i).reduce((sum, g) => sum + g.rows.length, 0));
  return (
    <div className="mb-3">
      {results.groups.map((g, i) => {
        const rows = g.rows.slice(0, Math.max(0, LIMIT - offsets[i]));
        if (rows.length === 0) return null;
        return (
          <div key={g.name} className="mb-1">
            <NavHeading>{g.name}</NavHeading>
            {rows.map((m) => (
              <div key={m[0]} className={cn(NAV_STEP, "flex")}>
                {row(m)}
              </div>
            ))}
          </div>
        );
      })}
      {results.total > LIMIT && <p className="px-3 py-3 text-note text-dim">Refine the search to see more</p>}
    </div>
  );
}

function GroupLabel({ children, first = false }: { children: ReactNode; first?: boolean }) {
  return <p className={cn("select-none px-3 pb-0.5 text-note font-medium text-muted", first ? "pt-1" : "pt-2.5")}>{children}</p>;
}
