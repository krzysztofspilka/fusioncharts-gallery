import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import { BY_ALIAS, MAPS, pathOf, REGIONS, searchMaps, TREE, VERSIONS, WORLD, type MapRow, type MapSearch } from "@/lib/map-tree";
import { BROWSE, mapHref, showMap, useSelectedMap } from "@/lib/map-selection";
import { MAP_EXAMPLES, mapDemoHref, type MapDemo } from "@/lib/map-demos";
import { prefetchMapDemo } from "@/components/map-demos/registry";
import { ChevronRightIcon, GlobeIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { Sidebar } from "@/components/site/Sidebar";
import { NavEmpty, NavHeading, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";

/** Search results stop here; a longer query narrows them. */
const LIMIT = 150;

/** The disclosures to open so a map's place in the list shows: its continent, country and the country's maps. */
function withPath(open: Set<string>, alias: string): Set<string> {
  const row = BY_ALIAS.get(alias);
  if (!row) return open;
  const p = pathOf(row);
  const out = new Set(open);
  if (p.continent) out.add(p.continent);
  if (p.country && p.country !== row) out.add(p.country[0]);
  if (row[2] === "country" && ((VERSIONS.get(row[0])?.length ?? 0) > 0 || (REGIONS.get(row[0])?.length ?? 0) > 0)) out.add(row[0]);
  if (row[2] === "world" && row !== WORLD[0]) out.add("world");
  return out;
}

/** The Maps sidebar, an island on every Maps page. `path` is the current page's address. */
export function MapSidebar({ path }: { path: string }) {
  return <Sidebar section="maps" nav={(onNavigate) => <MapNav path={path} onNavigate={onNavigate} />} />;
}

/** Every FusionMap by continent and country, then the examples. */
function MapNav({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  const onMaps = path === BROWSE;
  const selected = useSelectedMap();
  const current = onMaps ? selected : null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set(["world"]));

  // A new map, from this list or from the explorer, opens its place in the list.
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  if (current && current !== openedFor) {
    setOpenedFor(current);
    setOpen((prev) => withPath(prev, current));
  }

  const results = useMemo(() => searchMaps(query), [query]);
  const examples = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? MAP_EXAMPLES.filter((d) => d.title.toLowerCase().includes(q)) : [];
  }, [query]);

  /** In the Map explorer a pick swaps the map in place, and drilling goes on from there; anywhere else the link opens it. */
  function pick(alias: string) {
    return (e: MouseEvent<HTMLAnchorElement>) => {
      if (onMaps) {
        e.preventDefault();
        showMap(alias);
      }
      onNavigate?.();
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

  // Keeps the current map in view inside the sidebar, without moving the page. The first time is instant, so a page
  // that opens on a map far down the list doesn't animate there; later picks glide.
  const listRef = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  useEffect(() => {
    const nav = listRef.current?.closest("nav");
    const item = nav?.querySelector<HTMLElement>("[data-current-map]");
    if (!nav || !item || nav.clientHeight === 0) return;
    const box = item.getBoundingClientRect();
    const frame = nav.getBoundingClientRect();
    if (box.top < frame.top || box.bottom > frame.bottom) {
      nav.scrollTo({ top: nav.scrollTop + box.top - frame.top - nav.clientHeight / 3, behavior: placed.current ? "smooth" : "auto" });
    }
    placed.current = true;
  }, [current, open]);

  const row = (m: MapRow, nested = true, icon = false) => (
    <MapLink key={m[0]} row={m} current={current === m[0]} nested={nested} icon={icon} onClick={pick(m[0])} />
  );

  return (
    <>
      <NavSearch value={query} onChange={setQuery} placeholder={`Search ${MAPS.length.toLocaleString("en-US")} maps`} label="Search maps" />
      <nav aria-label="Maps" className="flex-1 overflow-y-auto overscroll-contain px-2 pb-6">
        <div ref={listRef}>
          <NavOverview href={ROUTES.maps} active={path === ROUTES.maps} onClick={onNavigate} />

          {results ? (
            <>
              <SearchResults results={results} query={query} row={row} />
              {examples.length > 0 && <ExampleList title="Examples" items={examples} path={path} onNavigate={onNavigate} />}
            </>
          ) : (
            <>
              <div className="mb-3">
                <NavHeading>All maps</NavHeading>
                {row(WORLD[0], false, true)}
                <Disclosure label="World maps" open={open.has("world")} onToggle={() => toggle("world")}>
                  {WORLD.slice(1).map((m) => row(m))}
                </Disclosure>
                {TREE.map((c) => (
                  <Disclosure key={c.name} label={c.name} open={open.has(c.name)} onToggle={() => toggle(c.name)}>
                    <GroupLabel first>Continent</GroupLabel>
                    {c.overviews.map((m) => row(m))}
                    <GroupLabel>Countries</GroupLabel>
                    {c.countries.map((m) => {
                      const versions = VERSIONS.get(m[0]) ?? [];
                      const regions = REGIONS.get(m[0]) ?? [];
                      const kids = versions.length + regions.length;
                      return (
                        <div key={m[0]}>
                          <div className="flex items-center">
                            {row(m)}
                            {kids > 0 && (
                              <button
                                type="button"
                                aria-expanded={open.has(m[0])}
                                aria-label={`${open.has(m[0]) ? "Hide" : "Show"} maps inside ${m[1]}`}
                                onClick={() => toggle(m[0])}
                                className="ml-1 inline-flex shrink-0 items-center rounded-md px-1.5 py-1 text-dim transition hover:bg-surface2 hover:text-ink"
                              >
                                <ChevronRightIcon size={12} className={cn("transition-transform", open.has(m[0]) ? "rotate-90" : "")} />
                              </button>
                            )}
                          </div>
                          {kids > 0 && open.has(m[0]) && (
                            <div className="mb-1 ml-3.5 border-l border-line pl-2">
                              {versions.length > 0 && <GroupLabel first>Versions</GroupLabel>}
                              {versions.map((k) => row(k))}
                              {versions.length > 0 && regions.length > 0 && <GroupLabel>Inside</GroupLabel>}
                              {regions.map((k) => row(k))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </Disclosure>
                ))}
              </div>
              <ExampleList title="Advanced examples" items={MAP_EXAMPLES} path={path} onNavigate={onNavigate} />
            </>
          )}
        </div>
      </nav>
    </>
  );
}

function ExampleList({ title, items, path, onNavigate }: { title: string; items: MapDemo[]; path: string; onNavigate?: () => void }) {
  return (
    <div className="mb-3">
      <NavHeading>{title}</NavHeading>
      <ul className="space-y-0.5">
        {items.map((d) => (
          <li key={d.slug}>
            <NavRow
              href={mapDemoHref(d.slug)}
              active={path === mapDemoHref(d.slug)}
              glyph={
                <span className="mt-0.5 grid h-4 w-6 shrink-0 place-items-center text-brand" aria-hidden="true">
                  <GlobeIcon size={15} />
                </span>
              }
              onClick={onNavigate}
              onWarm={() => prefetchMapDemo(d.slug)}
            >
              {d.title}
            </NavRow>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MapLink({ row, current, nested, icon, onClick }: { row: MapRow; current: boolean; nested: boolean; icon: boolean; onClick: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <Link
      href={mapHref(row[0])}
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      data-current-map={current ? "" : undefined}
      className={cn(
        "flex w-full min-w-0 flex-1 items-center gap-2.5 truncate rounded-lg py-1.5 text-left text-sm transition",
        nested ? "px-2" : "px-3 font-medium",
        current ? "bg-brand/10 font-medium text-ink" : "text-muted hover:bg-surface2/60 hover:text-ink",
      )}
    >
      {icon && (
        <span className="grid h-4 w-6 shrink-0 place-items-center text-brand" aria-hidden="true">
          <GlobeIcon size={15} />
        </span>
      )}
      <span className="truncate">{row[1]}</span>
    </Link>
  );
}

function Disclosure({
  label,
  open,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm font-medium text-ink transition hover:bg-surface2/60"
      >
        <ChevronRightIcon size={14} className={cn("shrink-0 text-dim transition-transform", open ? "rotate-90" : "")} />
        <span className="flex-1 truncate">{label}</span>
      </button>
      {open && <div className="mb-1.5 ml-[19px] border-l border-line pl-2">{children}</div>}
    </div>
  );
}

function SearchResults({ results, query, row }: { results: MapSearch; query: string; row: (m: MapRow) => ReactNode }) {
  if (results.total === 0) return <NavEmpty>No map matches “{query}”</NavEmpty>;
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
              <div key={m[0]} className="flex">
                {row(m)}
              </div>
            ))}
          </div>
        );
      })}
      {results.total > LIMIT && <p className="px-3 py-3 text-xs text-dim">Refine the search to see more</p>}
    </div>
  );
}

function GroupLabel({ children, first = false }: { children: ReactNode; first?: boolean }) {
  return <p className={cn("select-none px-2 pb-0.5 text-[10px] font-normal uppercase tracking-[0.1em] text-dim", first ? "pt-1" : "pt-2.5")}>{children}</p>;
}
