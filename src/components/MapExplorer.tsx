"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import catalog from "@/lib/map-catalog.json";
import { rng } from "@/lib/data";
import { snippetFiles, type Framework } from "@/lib/chart-export";
import { loadMapWiki, type MapWiki } from "@/lib/map-wiki";
import { chartSkin, DATA_PALETTE } from "@/lib/skins";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import { Snippet } from "@/components/Snippet";
import { NextNote } from "@/components/NextNote";
import { ChevronRightIcon, GlobeIcon, SearchIcon } from "@/components/Icon";
import { SidePanel } from "@/components/SidePanel";
import { MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { prefetchMapDemo } from "@/components/map-demos/registry";

type Kind = "world" | "continent" | "country" | "region";
type Row = [alias: string, name: string, kind: Kind, parent: string];

const MAPS = catalog as Row[];
const LIMIT = 150;

const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"] as const;
type Continent = (typeof CONTINENTS)[number];

const sortName = (name: string) => name.replace(/^The /, "");
const byName = (a: Row, b: Row) => sortName(a[1]).localeCompare(sortName(b[1]));

function continentFromName(name: string): Continent {
  if (/Africa/.test(name)) return "Africa";
  if (/Asia|Middle East/.test(name)) return "Asia";
  if (/Europe/.test(name)) return "Europe";
  if (/South America/.test(name)) return "South America";
  if (/America|Caribbean/.test(name)) return "North America";
  return "Oceania";
}

const BY_ALIAS = new Map(MAPS.map((m) => [m[0], m]));
const COUNTRIES = MAPS.filter((m) => m[2] === "country");
const COUNTRY_BY_NAME = new Map(COUNTRIES.map((m) => [m[1], m]));

function rootCountry(row: Row): Row {
  const base = COUNTRIES.filter((c) => c !== row && c[3] === row[3] && row[1].startsWith(`${c[1]} `)).sort((a, b) => b[1].length - a[1].length)[0];
  return base ? rootCountry(base) : row;
}

const ROOT = new Map(COUNTRIES.map((m) => [m[0], rootCountry(m)]));
const VERSIONS = new Map<string, Row[]>();
for (const m of COUNTRIES) {
  const root = ROOT.get(m[0]);
  if (root && root !== m) VERSIONS.set(root[0], [...(VERSIONS.get(root[0]) ?? []), m]);
}
const REGIONS = new Map<string, Row[]>();
for (const m of MAPS) {
  if (m[2] !== "region") continue;
  const owner = COUNTRY_BY_NAME.get(m[3]);
  const root = owner ? (ROOT.get(owner[0]) ?? owner) : undefined;
  if (root) REGIONS.set(root[0], [...(REGIONS.get(root[0]) ?? []), m]);
}
for (const list of [...VERSIONS.values(), ...REGIONS.values()]) list.sort(byName);

const WORLD = MAPS.filter((m) => m[2] === "world");
const TREE = CONTINENTS.map((name) => ({
  name,
  overviews: MAPS.filter((m) => m[2] === "continent" && continentFromName(m[1]) === name).sort((a, b) => (a[1] === name ? -1 : b[1] === name ? 1 : byName(a, b))),
  countries: COUNTRIES.filter((m) => m[3] === name && ROOT.get(m[0]) === m).sort(byName),
}));

function pathOf(row: Row): { continent: Continent | null; country: Row | null } {
  const [, , kind, parent] = row;
  if (kind === "world") return { continent: null, country: null };
  if (kind === "continent") return { continent: continentFromName(row[1]), country: null };
  if (kind === "country") return { continent: parent as Continent, country: ROOT.get(row[0]) ?? row };
  const owner = COUNTRY_BY_NAME.get(parent);
  const country = owner ? (ROOT.get(owner[0]) ?? owner) : null;
  return { continent: (country?.[3] as Continent) ?? null, country };
}

const RAMPS: { id: string; label: string; light: string[]; dark: string[] }[] = [
  { id: "violet", label: "Violet", light: ["#ece9fb", "#6d4bff"], dark: ["#2a2546", "#9b7dff"] },
  { id: "ocean", label: "Ocean", light: ["#e0f2fe", "#0369a1"], dark: ["#0c2a3a", "#38bdf8"] },
  { id: "ember", label: "Ember", light: ["#fff1e6", "#c2410c"], dark: ["#3a1d10", "#fb923c"] },
  { id: "forest", label: "Forest", light: ["#e8f5ec", "#15803d"], dark: ["#102a1a", "#4ade80"] },
  { id: "heat", label: "Heat", light: ["#3b5bd9", "#28d9c5", "#f5a623", "#ff6b6b"], dark: ["#3b5bd9", "#28d9c5", "#f5a623", "#ff6b6b"] },
];

const SEED = 1;

const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: "react", label: "React" },
  { id: "typescript", label: "TypeScript" },
  { id: "angular", label: "Angular" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML" },
];

const noSubscription = () => () => {};
/** The map named in the address, as in /maps?map=asia. */
const linkedMap = () => new URLSearchParams(window.location.search).get("map");

export function MapExplorer() {
  const { mode } = useTheme();
  const [query, setQuery] = useState("");
  const [alias, setAliasState] = useState("world");
  const [open, setOpen] = useState<Set<string>>(() => new Set(["examples", "world"]));
  const [ramp, setRamp] = useState(RAMPS[0].id);
  const [wiki, setWiki] = useState<{ alias: string; data: MapWiki | null } | null>(null);
  const [entities, setEntities] = useState<{ alias: string; list: { id: string; label: string }[] } | null>(null);
  const [fw, setFw] = useState<Framework>("react");
  const [panelOpen, setPanelOpen] = useState(false);

  const selected = BY_ALIAS.get(alias) ?? MAPS[0];
  const path = pathOf(selected);

  /** Shows a map and opens its place in the list. */
  function select(next: string) {
    const row = BY_ALIAS.get(next);
    if (!row) return;
    const p = pathOf(row);
    setAliasState(next);
    setOpen((prev) => {
      const out = new Set(prev);
      if (p.continent) out.add(p.continent);
      if (p.country && p.country !== row) out.add(p.country[0]);
      if (row[2] === "country" && ((VERSIONS.get(row[0])?.length ?? 0) > 0 || (REGIONS.get(row[0])?.length ?? 0) > 0)) out.add(row[0]);
      return out;
    });
  }

  /** A reader's pick: shows the map and puts it in the address, so the view can be shared. */
  function setAlias(next: string) {
    if (!BY_ALIAS.has(next)) return;
    select(next);
    const url = new URL(window.location.href);
    if (next === "world") url.searchParams.delete("map");
    else url.searchParams.set("map", next);
    window.history.replaceState(window.history.state, "", url);
  }

  // A link such as /maps?map=asia opens that map. The address is read once it is known on the client.
  const linked = useSyncExternalStore(noSubscription, linkedMap, () => null);
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);
  if (linked && linked !== arrivedAt && BY_ALIAS.has(linked)) {
    setArrivedAt(linked);
    select(linked);
  }

  function pickFromList(next: string) {
    setAlias(next);
    setPanelOpen(false);
  }

  function toggle(key: string) {
    setOpen((prev) => {
      const out = new Set(prev);
      if (out.has(key)) out.delete(key);
      else out.add(key);
      return out;
    });
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const hits = MAPS.filter(([a, name]) => a.includes(q.replace(/\s+/g, "")) || name.toLowerCase().includes(q));
    const groups = new Map<string, Row[]>();
    for (const row of hits) {
      const key = pathOf(row).continent ?? "World";
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return { total: hits.length, groups: ["World", ...CONTINENTS].filter((g) => groups.has(g)).map((g) => ({ name: g, rows: (groups.get(g) ?? []).sort(byName) })) };
  }, [query]);

  const list = useMemo(() => (entities?.alias === alias ? entities.list : []), [entities, alias]);

  useEffect(() => {
    let active = true;
    loadMapWiki(alias).then((data) => active && setWiki({ alias, data }));
    return () => {
      active = false;
    };
  }, [alias]);

  const about = wiki?.alias === alias ? wiki.data : null;

  const related = useMemo(() => {
    const [a, , k, parent] = selected;
    const { continent, country } = pathOf(selected);
    const continentMap = continent ? MAPS.find((m) => m[2] === "continent" && m[1] === continent) : undefined;
    const isVersion = k === "country" && country !== null && country !== selected;
    const around = (list: Row[]) => {
      const others = list.filter((m) => m[0] !== a);
      const at = Math.max(0, list.findIndex((m) => m[0] === a));
      const start = Math.max(0, Math.min(at - 6, others.length - 12));
      return others.slice(start, start + 12);
    };
    if (k === "world") return { up: undefined, down: TREE.map((c) => MAPS.find((m) => m[2] === "continent" && m[1] === c.name)).filter((m): m is Row => !!m), side: around(WORLD) };
    if (k === "continent") return { up: WORLD[0], down: TREE.find((c) => c.name === continent)?.countries.slice(0, 12) ?? [], side: around(TREE.find((c) => c.name === continent)?.overviews ?? []) };
    if (isVersion && country) return { up: country, down: [], side: around(VERSIONS.get(country[0]) ?? []) };
    if (k === "country") {
      const kids = [...(VERSIONS.get(a) ?? []), ...(REGIONS.get(a) ?? [])].slice(0, 12);
      return { up: continentMap, down: kids, side: around(TREE.find((c) => c.name === parent)?.countries ?? []) };
    }
    return { up: country ?? undefined, down: [], side: around(country ? (REGIONS.get(country[0]) ?? []) : []) };
  }, [selected]);

  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const item = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !item) return;
    const top = item.offsetTop;
    if (top < nav.scrollTop || top + item.offsetHeight > nav.scrollTop + nav.clientHeight) nav.scrollTo({ top: top - nav.clientHeight / 3, behavior: "smooth" });
  }, [alias, open, panelOpen]);

  function pickRelated(next: string) {
    setAlias(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const colors = (RAMPS.find((r) => r.id === ramp) ?? RAMPS[0])[mode];

  const dataSource = useMemo(() => {
    const rand = rng(SEED * 7919 + alias.length);
    const data = list.map((e) => ({ id: e.id, value: String(Math.round(50 + rand() * 950)) }));
    return {
      chart: {
        ...chartSkin(mode),
        showLabels: list.length && list.length <= 20 ? "1" : "0",
        nullEntityColor: mode === "dark" ? "#222634" : "#e9edf5",
        entityFillHoverColor: DATA_PALETTE[5],
        borderColor: mode === "dark" ? "#0b0c10" : "#ffffff",
        borderThickness: "0.5",
        legendPosition: "bottom",
        entityToolText: "<b>$lName</b><br/>$value",
      },
      colorRange: {
        gradient: "1",
        minValue: "0",
        code: colors[0],
        startLabel: "Low",
        endLabel: "High",
        color: colors.slice(1).map((code, i, rest) => ({ maxValue: String(Math.round((1000 * (i + 1)) / rest.length)), code })),
      },
      data,
    };
  }, [list, mode, alias, colors]);

  const files = useMemo(
    () =>
      snippetFiles(
        { title: selected[1], type: `maps/${alias}`, packs: ["maps"], map: alias, config: { type: `maps/${alias}`, dataSource } },
        fw,
      ),
    [selected, alias, dataSource, fw],
  );

  function onRendered(event: { sender: FusionChartInstance }) {
    if (entities?.alias === alias) return;
    const found = event.sender.getEntityList?.() ?? [];
    setEntities({ alias, list: found.map((e) => ({ id: e.originalId ?? e.id, label: e.label ?? e.id })) });
  }


  return (
    <div className="grid gap-4 lg:grid-cols-[296px_minmax(0,1fr)]">
      <SidePanel label="Maps" open={panelOpen} onClose={() => setPanelOpen(false)} className="lg:h-[calc(100vh-6rem)]">
        <div className="border-b border-line p-3">
          <div className="relative">
            <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 2,154 maps"
              aria-label="Search maps"
              className="h-10 w-full rounded-lg border border-line bg-surface2 pl-9 pr-3 text-sm text-ink placeholder:text-dim focus:border-line-strong"
            />
          </div>
        </div>
        <nav ref={navRef} aria-label="Maps" className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
          {results ? (
            <SearchResults results={results} alias={alias} query={query} onPick={pickFromList} />
          ) : (
            <>
              <MapLink row={WORLD[0]} active={alias === WORLD[0][0]} onPick={pickFromList} icon />
              <Disclosure label="World maps" count={WORLD.length - 1} open={open.has("world")} onToggle={() => toggle("world")} small>
                {WORLD.slice(1).map((m) => (
                  <MapLink key={m[0]} row={m} active={alias === m[0]} onPick={pickFromList} nested />
                ))}
              </Disclosure>
              <div className="my-1.5 border-t border-line" />
              {TREE.map((c) => (
                <Disclosure key={c.name} label={c.name} count={c.countries.length} open={open.has(c.name)} onToggle={() => toggle(c.name)} current={path.continent === c.name}>
                  <GroupLabel first>Continent</GroupLabel>
                  {c.overviews.map((m) => (
                    <MapLink key={m[0]} row={m} active={alias === m[0]} onPick={pickFromList} nested />
                  ))}
                  <GroupLabel>Countries</GroupLabel>
                  {c.countries.map((m) => {
                    const versions = VERSIONS.get(m[0]) ?? [];
                    const regions = REGIONS.get(m[0]) ?? [];
                    const kids = [...versions, ...regions];
                    return (
                      <div key={m[0]}>
                        <div className="flex items-center">
                          <MapLink row={m} active={alias === m[0]} onPick={pickFromList} nested />
                          {kids.length > 0 && (
                            <button
                              type="button"
                              aria-expanded={open.has(m[0])}
                              aria-label={`${open.has(m[0]) ? "Hide" : "Show"} ${kids.length} maps inside ${m[1]}`}
                              onClick={() => toggle(m[0])}
                              className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 font-mono text-[10px] text-dim transition hover:bg-surface2 hover:text-ink"
                            >
                              {kids.length}
                              <ChevronRightIcon size={12} className={cn("transition-transform", open.has(m[0]) ? "rotate-90" : "")} />
                            </button>
                          )}
                        </div>
                        {kids.length > 0 && open.has(m[0]) && (
                          <div className="mb-1 ml-3.5 border-l border-line pl-2">
                            {versions.length > 0 && <GroupLabel first>Versions</GroupLabel>}
                            {versions.map((k) => (
                              <MapLink key={k[0]} row={k} active={alias === k[0]} onPick={pickFromList} nested />
                            ))}
                            {versions.length > 0 && regions.length > 0 && <GroupLabel>Inside</GroupLabel>}
                            {regions.map((k) => (
                              <MapLink key={k[0]} row={k} active={alias === k[0]} onPick={pickFromList} nested />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </Disclosure>
              ))}
              <div className="my-1.5 border-t border-line" />
              <Disclosure label="Advanced examples" count={MAP_DEMOS.length} open={open.has("examples")} onToggle={() => toggle("examples")} small>
                {MAP_DEMOS.map((d) => (
                  <Link
                    key={d.slug}
                    href={mapDemoHref(d.slug)}
                    onPointerEnter={() => prefetchMapDemo(d.slug)}
                    onFocus={() => prefetchMapDemo(d.slug)}
                    className="flex w-full min-w-0 items-center truncate rounded-lg px-2 py-1.5 text-sm text-ink/85 transition hover:bg-surface2 hover:text-ink"
                  >
                    <span className="truncate">{d.title}</span>
                  </Link>
                ))}
              </Disclosure>
            </>
          )}
        </nav>
      </SidePanel>

      <div className="min-w-0 space-y-4">
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          aria-expanded={panelOpen}
          className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-left text-sm font-medium text-ink transition hover:border-line-strong lg:hidden"
        >
          <SearchIcon size={16} className="text-dim" />
          <span className="flex-1">Browse maps</span>
          <span className="font-mono text-[11px] font-normal text-dim">{MAPS.length.toLocaleString("en-US")}</span>
          <ChevronRightIcon size={14} className="text-dim" />
        </button>
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <Breadcrumb selected={selected} onPick={setAlias} />
              <h2 className="truncate text-base font-semibold text-ink">{selected[1]}</h2>
            </div>
            <div role="radiogroup" aria-label="Colour theme" className="flex items-center gap-1.5">
              {RAMPS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={ramp === r.id}
                  aria-label={r.label}
                  title={r.label}
                  onClick={() => setRamp(r.id)}
                  style={{ backgroundImage: `linear-gradient(90deg, ${r[mode].join(", ")})` }}
                  className={cn("h-5 w-9 rounded-md border transition", ramp === r.id ? "border-ink ring-2 ring-brand/50" : "border-line hover:border-line-strong")}
                />
              ))}
            </div>
          </div>
          <div role="img" aria-label={`Map of ${selected[1]}`} className="relative h-[380px] p-3 sm:h-[540px]">
            <FusionRender
              key={`${alias}-${mode}`}
              packs={["maps"]}
              map={alias}
              type={`maps/${alias}`}
              width="100%"
              height="100%"
              dataFormat="json"
              dataSource={dataSource}
              events={{ rendered: onRendered }}
            />
          </div>
        </section>

        <section aria-label="Code" className="space-y-3">
          <div role="tablist" aria-label="Framework" className="flex flex-wrap gap-1">
            {FRAMEWORKS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={fw === f.id}
                onClick={() => setFw(f.id)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition",
                  fw === f.id ? "border-line bg-surface text-ink shadow-sm" : "border-transparent text-muted hover:text-ink",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          {files.map((f) => (
            <Snippet key={f.name} label={f.name} code={f.code} compact />
          ))}
          {(fw === "react" || fw === "typescript") && <NextNote />}
        </section>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="map-about" className="rounded-xl border border-line bg-surface p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">About</p>
            <h2 id="map-about" className="mt-1 text-lg font-semibold text-ink">
              {about?.title ?? selected[1]}
            </h2>
            {about ? (
              <>
                <p className="mt-2 text-sm leading-6 text-muted">{about.summary}</p>
                <div className="mt-4 rounded-lg border border-line bg-surface2 p-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">Did you know</p>
                  <p className="mt-1 text-sm leading-6 text-ink">{about.fact}</p>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-dim">{selected[3] ? `A map of ${selected[1]} in ${selected[3]}` : `A map of ${selected[1]}`}</p>
            )}
          </section>

          <section aria-labelledby="map-related" className="rounded-xl border border-line bg-surface p-5">
            <h2 id="map-related" className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
              Related maps
            </h2>
            <RelatedGroup title="Part of" items={related.up ? [related.up] : []} onPick={pickRelated} />
            <RelatedGroup title="Inside this map" items={related.down} onPick={pickRelated} />
            <RelatedGroup title="Nearby" items={related.side} onPick={pickRelated} />
            {!related.up && related.down.length === 0 && related.side.length === 0 && <p className="mt-3 text-sm text-dim">No related maps</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

function RelatedGroup({ title, items, onPick }: { title: string; items: Row[]; onPick: (alias: string) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-medium text-muted">{title}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map(([a, name]) => (
          <button
            key={a}
            type="button"
            onClick={() => onPick(a)}
            className="rounded-full border border-line px-2.5 py-1 text-xs text-muted transition hover:border-brand/50 hover:text-ink"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function MapLink({ row, active, onPick, nested = false, icon = false }: { row: Row; active: boolean; onPick: (alias: string) => void; nested?: boolean; icon?: boolean }) {
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={() => onPick(row[0])}
      className={cn(
        "flex w-full min-w-0 flex-1 items-center gap-2 truncate rounded-lg py-1.5 text-left text-sm transition",
        nested ? "px-2" : "px-2.5 font-medium",
        active ? "bg-brand/10 font-medium text-ink" : "text-ink/85 hover:bg-surface2 hover:text-ink",
      )}
    >
      {icon && <GlobeIcon size={15} className="shrink-0 text-brand" />}
      <span className="truncate">{row[1]}</span>
    </button>
  );
}

function Disclosure({
  label,
  count,
  open,
  onToggle,
  current = false,
  small = false,
  children,
}: {
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  current?: boolean;
  small?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-surface2",
          small ? "text-xs text-dim hover:text-ink" : "text-sm font-semibold text-ink",
        )}
      >
        <ChevronRightIcon size={small ? 12 : 14} className={cn("shrink-0 text-dim transition-transform", open ? "rotate-90" : "")} />
        <span className="flex-1 truncate">{label}</span>
        {current && !open && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" />}
        <span className="font-mono text-[10px] font-normal text-dim">{count}</span>
      </button>
      {open && <div className={cn("border-l border-line pl-2", small ? "ml-4" : "mb-1.5 ml-[17px]")}>{children}</div>}
    </div>
  );
}

function SearchResults({
  results,
  alias,
  query,
  onPick,
}: {
  results: { total: number; groups: { name: string; rows: Row[] }[] };
  alias: string;
  query: string;
  onPick: (alias: string) => void;
}) {
  if (results.total === 0) return <p className="px-2.5 py-6 text-sm text-dim">No map matches “{query}”</p>;
  const offsets = results.groups.map((_, i) => results.groups.slice(0, i).reduce((sum, g) => sum + g.rows.length, 0));
  return (
    <>
      {results.groups.map((g, i) => {
        const rows = g.rows.slice(0, Math.max(0, LIMIT - offsets[i]));
        if (rows.length === 0) return null;
        return (
          <div key={g.name} className="mb-1">
            <GroupLabel>{g.name}</GroupLabel>
            {rows.map((m) => (
              <div key={m[0]} className="flex">
                <MapLink row={m} active={alias === m[0]} onPick={onPick} nested />
              </div>
            ))}
          </div>
        );
      })}
      {results.total > LIMIT && <p className="px-2.5 py-3 text-xs text-dim">Refine the search to see more</p>}
    </>
  );
}

function Breadcrumb({ selected, onPick }: { selected: Row; onPick: (alias: string) => void }) {
  const { continent, country } = pathOf(selected);
  const continentMap = continent ? MAPS.find((m) => m[2] === "continent" && m[1] === continent) : undefined;
  const trail: Row[] = [];
  if (selected[0] !== "world") trail.push(WORLD[0]);
  if (continentMap && continentMap[0] !== selected[0]) trail.push(continentMap);
  if (country && country[0] !== selected[0]) trail.push(country);
  if (trail.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-dim">
      {trail.map((m, i) => (
        <span key={m[0]} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden="true">/</span>}
          <button type="button" onClick={() => onPick(m[0])} className="transition hover:text-ink">
            {m[1]}
          </button>
        </span>
      ))}
    </nav>
  );
}

function GroupLabel({ children, first = false }: { children: React.ReactNode; first?: boolean }) {
  return <p className={cn("select-none px-2 pb-0.5 text-[10px] font-normal uppercase tracking-[0.1em] text-dim", first ? "pt-1" : "pt-2.5")}>{children}</p>;
}
