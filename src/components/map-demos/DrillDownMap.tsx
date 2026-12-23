import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { CONTROL, KpiGrid, KpiTile, LiveChart, Panel, Segmented, useNarrow, usePusher } from "@/components/dashboards/kit";
import type { FusionRenderProps } from "@/lib/fusion";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { getMapDemo } from "@/lib/map-demos";
import { CONTINENT_BY_ID, CONTINENT_BY_WORLD, CONTINENTS, COUNTRIES, WORLD_TOTAL, type ContinentId, type CountryRow } from "./DrillDownMap.data";
import { barsSource, continentSource, continentSums, countOf, RAMP, SEA, TYPE_NAME, typesSource, worldSource, type Filter } from "./DrillDownMap.charts";
import { eventId, Fact, plotIndex, MapChart, ResetButton, Sources, useMapFeed } from "./ExampleKit";

const CHART_PACKS: Pack[] = ["charts"];
const ENTRY = getMapDemo("drill-down-map");
const FILTERS: { value: Filter; label: string }[] = (["all", "cultural", "natural", "mixed"] as Filter[]).map((f) => ({ value: f, label: TYPE_NAME[f] }));
const TYPES = ["cultural", "natural", "mixed"] as const;

export default function DrillDownMap() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [continentId, setContinentId] = useState<ContinentId | null>(null);
  const [countryId, setCountryId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const continent = continentId ? CONTINENT_BY_ID.get(continentId)! : null;
  const rows = continentId ? COUNTRIES[continentId] : [];
  const country = rows.find((r) => r.id === countryId) ?? null;

  const open = useCallback((id: ContinentId) => {
    setContinentId(id);
    setCountryId(null);
  }, []);
  /** A country from a list: open the continent it counts with, then the country. */
  const openCountry = (row: CountryRow) => {
    const home = CONTINENTS.find((c) => COUNTRIES[c.id].some((r) => r.name === row.name && !r.away));
    if (!home) return;
    setContinentId(home.id);
    setCountryId(COUNTRIES[home.id].find((r) => r.name === row.name)!.id);
  };
  const back = () => {
    if (countryId) setCountryId(null);
    else setContinentId(null);
  };
  const reset = () => {
    setContinentId(null);
    setCountryId(null);
    setFilter("all");
  };

  /* The map: the world, or one continent's own map. A new level mounts a new map; colours and picks go in as frames. */
  const alias = continentId ?? "world";
  const height = narrow ? 300 : 470;
  const feed = useMapFeed();
  const level = useRef(alias);
  useEffect(() => {
    level.current = alias;
  });
  const events = useMemo<FusionRenderProps["events"]>(() => {
    const on = () => feed.hold(true);
    const off = () => feed.hold(false);
    return {
      entityClick: (_e, args) => {
        const id = eventId(args);
        const at = level.current;
        if (at === "world") {
          const c = CONTINENT_BY_WORLD.get(id.toUpperCase());
          if (c) open(c.id);
        } else if (COUNTRIES[at as ContinentId].some((r) => r.id === id && !r.away)) setCountryId(id);
      },
      entityRollOver: on,
      entityRollOut: off,
    };
  }, [feed, open]);
  const build = () => (continentId ? continentSource(continentId, filter, countryId, mode) : worldSource(filter, mode, narrow));
  const mapKey = `${alias}|${filter}|${countryId}|${mode}|${narrow}`;
  useEffect(() => {
    feed.pusher.push(mapKey, build, true);
  }, [mapKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Linked charts. */
  const bars = usePusher();
  const types = usePusher();
  useEffect(() => {
    bars.push(`${continentId}|${filter}|${countryId}|${mode}|${narrow}`, () => barsSource(continent, filter, countryId, mode, narrow), true);
  }, [continentId, filter, countryId, mode, narrow, bars, continent]);
  useEffect(() => {
    types.push(`${continentId}|${filter}|${mode}`, () => typesSource(continent, filter, mode), true);
  }, [continentId, filter, mode, types, continent]);
  // What each bar stands for, in the chart's order, for clicks.
  const barKeys = useMemo(
    () =>
      continentId
        ? COUNTRIES[continentId]
            .filter((r) => !r.away)
            .slice(0, narrow ? 8 : 12)
            .map((r) => r.id)
        : [...CONTINENTS].sort((a, b) => countOf(continentSums(b.id), "all") - countOf(continentSums(a.id), "all")).map((c) => c.id as string),
    [continentId, narrow],
  );
  const barRows = useRef(barKeys);
  useEffect(() => {
    barRows.current = barKeys;
  });
  const barEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const key = barRows.current[plotIndex(args)];
        if (!key) return;
        if (level.current === "world") open(key as ContinentId);
        else setCountryId(key);
      },
    }),
    [open],
  );
  const typeEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const t = TYPES[plotIndex(args)];
        if (t) setFilter((cur) => (cur === t ? "all" : t));
      },
    }),
    [],
  );

  /* Headline numbers for the level on screen. */
  const sums = continent ? continentSums(continent.id) : null;
  const scopeTotal = sums ? sums.cultural + sums.natural + sums.mixed : WORLD_TOTAL.properties;
  const ranked = continent ? COUNTRIES[continent.id].filter((r) => !r.away) : CONTINENTS.flatMap((c) => COUNTRIES[c.id].filter((r) => !r.away)).sort((a, b) => countOf(b, "all") - countOf(a, "all"));
  const top = ranked[0];
  const filtered = ranked.filter((r) => countOf(r, filter) > 0).length;
  const label = continent ? `Map of ${continent.name}, countries shaded by ${TYPE_NAME[filter].toLowerCase()} World Heritage sites` : `World map, continents shaded by ${TYPE_NAME[filter].toLowerCase()} World Heritage sites`;

  return (
    <div className="space-y-4">
      <Panel
        title="World Heritage, from continents to countries"
        subtitle={`${WORLD_TOTAL.properties.toLocaleString("en-US")} sites after the 2026 session`}
        aside={<ResetButton onReset={reset} />}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Map level" className="flex min-w-0 items-center gap-1.5 text-sm">
            <button type="button" onClick={() => setContinentId(null)} disabled={!continent} className={cn("rounded px-1 transition focus-visible:outline-2 focus-visible:outline-brand", continent ? "text-brand underline decoration-brand/40 underline-offset-2 hover:decoration-brand" : "font-medium text-ink")}>
              World
            </button>
            {continent && (
              <>
                <span className="text-dim" aria-hidden="true">
                  /
                </span>
                <button type="button" onClick={() => setCountryId(null)} disabled={!country} className={cn("rounded px-1 transition focus-visible:outline-2 focus-visible:outline-brand", country ? "text-brand underline decoration-brand/40 underline-offset-2 hover:decoration-brand" : "font-medium text-ink")}>
                  {continent.name}
                </button>
              </>
            )}
            {country && (
              <>
                <span className="text-dim" aria-hidden="true">
                  /
                </span>
                <span className="truncate px-1 font-medium text-ink">{country.name}</span>
              </>
            )}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            {continent && (
              <button type="button" onClick={back} className={CONTROL}>
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 3.5 5.5 8l4.5 4.5" />
                </svg>
                Back
              </button>
            )}
            <Segmented label="Kind of site" options={narrow ? FILTERS.map((f) => ({ ...f, label: f.value === "all" ? "All" : f.label })) : FILTERS} value={filter} onChange={setFilter} />
          </div>
        </div>
        <div className="relative w-full overflow-hidden rounded-xl" style={{ height, backgroundColor: SEA[mode] }}>
          <MapChart alias={alias} label={label} width="100%" height={height} build={build} onReady={feed.attach} events={events} />
        </div>
        <p className="mt-2 text-xs text-muted">{continent ? "Click a country for its sites. Back or World returns to the whole map" : "Click a continent to open its countries. A kind of site recolours every level"}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-xs text-muted" aria-label="Legend">
          <span>Fewer sites</span>
          <span className="h-2.5 w-40 rounded-full" style={{ background: `linear-gradient(90deg, ${RAMP[filter][0][mode]}, ${RAMP[filter][1][mode]})` }} aria-hidden="true" />
          <span>More</span>
          <span className="ml-2 inline-flex items-center gap-2">
            <span className="h-3 w-5 rounded-sm bg-surface2 ring-1 ring-line" aria-hidden="true" />
            {filter === "all" ? "No site" : `No ${TYPE_NAME[filter].toLowerCase()} site`}
          </span>
        </div>
      </Panel>

      <KpiGrid count={4}>
        <KpiTile label={continent ? `Sites in ${continent.name}` : "Sites in the world"} value={scopeTotal.toLocaleString("en-US")} note={continent ? "A shared site counts for each country" : "Each counted once"} />
        <KpiTile label="Countries with a site" value={String(continent ? sums!.countries : WORLD_TOTAL.countries)} note={filter === "all" ? "Of any kind" : `${filtered} with a ${TYPE_NAME[filter].toLowerCase()} site`} />
        <KpiTile label="Most sites" value={String(countOf(top, "all"))} note={top.name} />
        <KpiTile label={filter === "all" ? "Natural share" : `${TYPE_NAME[filter]} share`} value={`${Math.round((100 * (filter === "all" ? (sums?.natural ?? WORLD_TOTAL.natural) : (sums?.[filter] ?? WORLD_TOTAL[filter]))) / scopeTotal)}%`} note={continent ? continent.name : "Worldwide"} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title={country ? country.name : continent ? continent.name : "The world"} subtitle={country ? `${continent!.name}, rank ${ranked.findIndex((r) => r.id === country.id) + 1}` : continent ? `${sums!.countries} countries with sites` : `${WORLD_TOTAL.countries} countries with sites`} className="lg:col-span-4">
          {country ? <CountryDetail row={country} /> : <TopList rows={ranked.slice(0, 6)} onPick={(r) => openCountry(r)} />}
          {!continent && (
            <>
              <h4 className="mt-4 text-xs font-semibold text-ink">Open a continent</h4>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {CONTINENTS.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => open(c.id)} className="inline-flex h-8 items-center rounded-md border border-control-line bg-control px-2.5 text-xs text-muted transition hover:border-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand pointer-coarse:h-10">
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
        <Panel title={continent ? `Most sites in ${continent.name}` : "Sites by continent"} subtitle="By kind of site" className="lg:col-span-5">
          <LiveChart
            packs={CHART_PACKS}
            type="stackedbar2d"
            label={continent ? `World Heritage sites of the countries of ${continent.name} with the most, by kind` : "World Heritage sites by continent, by kind"}
            className={narrow ? "h-[320px] w-full" : "h-[380px] w-full"}
            interactive
            build={() => barsSource(continent, filter, countryId, mode, narrow)}
            onReady={bars.attach}
            events={barEvents}
          />
          <p className="mt-2 text-xs text-muted">{continent ? "Click a bar for that country" : "Click a bar to open that continent"}</p>
        </Panel>
        <Panel title="Kinds of site" subtitle={continent ? continent.name : "Worldwide, each counted once"} className="lg:col-span-3">
          <LiveChart
            packs={CHART_PACKS}
            type="doughnut2d"
            label="World Heritage sites by kind"
            className="h-[300px] w-full"
            interactive
            build={() => typesSource(continent, filter, mode)}
            onReady={types.attach}
            events={typeEvents}
          />
          <p className="mt-2 text-xs text-muted">Click a slice to show only that kind</p>
        </Panel>
      </div>
      <Sources sources={ENTRY?.sources ?? []} note={ENTRY?.note} />
    </div>
  );
}

function CountryDetail({ row }: { row: CountryRow }) {
  return (
    <>
      <dl className="grid grid-cols-2 gap-2">
        <Fact label="All sites" value={String(countOf(row, "all"))} />
        <Fact label="Cultural" value={String(row.cultural)} />
        <Fact label="Natural" value={String(row.natural)} />
        <Fact label="Mixed" value={String(row.mixed)} />
      </dl>
      {row.example && (
        <p className="mt-3 text-sm leading-6 text-muted">
          One of them: <span className="text-ink">{row.example}</span>
        </p>
      )}
    </>
  );
}

function TopList({ rows, onPick }: { rows: CountryRow[]; onPick: (row: CountryRow) => void }) {
  return (
    <ol className="space-y-1">
      {rows.map((r, i) => (
        <li key={r.id + r.name}>
          <button
            type="button"
            onClick={() => onPick(r)}
            className="flex w-full items-center justify-between gap-3 rounded-lg border border-transparent px-2 py-1.5 text-left text-sm text-ink transition hover:border-line hover:bg-control-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span className="truncate">
              <span className="mr-2 font-mono text-xs text-dim">{i + 1}</span>
              {r.name}
            </span>
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted">{countOf(r, "all")}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
