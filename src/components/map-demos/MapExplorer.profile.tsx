import { useEffect, useState } from "react";
import { areaProfile, loadProfiles, mapProfile, type Profile } from "@/lib/map-profiles";
import type { MapRow } from "@/lib/map-tree";
import { CloseIcon, ExternalIcon } from "@/components/Icon";
import type { AreaClick } from "./MapExplorer.map";

type Profiles = Awaited<ReturnType<typeof loadProfiles>>;

const people = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n.toLocaleString("en-US"));

/** What a map is when the data has no kind for it. */
function kindOf(row: MapRow, main: boolean): string {
  if (row[2] === "world") return "The whole world";
  if (row[2] === "continent") return main ? "Continent" : "Part of a continent";
  return row[2] === "country" ? "Country" : "Region";
}

/** "Region of Tanzania, in Africa": the kind, then the places above it that the kind doesn't already name. */
function placeLine(kind: string, above: string[]): string {
  const rest = above.filter((name) => !kind.toLowerCase().includes(name.toLowerCase()));
  return rest.length ? `${kind}, in ${rest.join(", ")}` : kind;
}

/**
 * The side panel's profile: the map on screen, or the area last clicked on it that has no map of its own. What and
 * where it is, its capital, population and area from the World Bank or Wikidata, and how many areas its map has.
 */
export function PlaceProfile({ trail, areas, picked, onClear }: { trail: MapRow[]; areas: number | null; picked: AreaClick | null; onClear: () => void }) {
  const [data, setData] = useState<Profiles | null>(null);
  const row = trail.at(-1);
  const alias = row?.[0];
  // Loaded once. If the load fails, the panel shows what the map itself knows, and the next map tries again.
  useEffect(() => {
    if (data) return;
    let active = true;
    loadProfiles().then(
      (d) => active && setData(d),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [data, alias]);

  if (!row) return null;
  const places = trail.slice(1).map((m) => m[1]).reverse();
  const profile: Profile | null = data ? (picked ? areaProfile(data, picked.map, picked.id) : mapProfile(data, row[0])) : null;
  const name = picked ? picked.label : row[1];
  const kind = profile?.kind ?? (picked ? "Area" : kindOf(row, trail.length === 2));
  const line = placeLine(kind, picked ? places : places.slice(1));

  const facts: [string, string][] = [];
  if (profile?.capital) facts.push(["Capital", profile.capital]);
  if (profile?.population) facts.push(["Population", `${people(profile.population)}${profile.year ? ` (${profile.year})` : ""}`]);
  if (profile?.area) facts.push(["Area", `${profile.area.toLocaleString("en-US")} km²`]);
  if (picked) facts.push(["Id on the map", picked.id]);
  else if (areas) facts.push(["Its map", `${areas.toLocaleString("en-US")} areas`]);

  return (
    <section aria-labelledby="map-profile" aria-live="polite" className="shrink-0 px-4 py-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-dim">{line}</p>
          <h2 id="map-profile" className="mt-0.5 truncate text-lg font-semibold tracking-tight text-ink" title={name}>
            {name}
          </h2>
        </div>
        {picked && (
          <button
            type="button"
            onClick={onClear}
            aria-label={`Show ${row[1]}`}
            title={`Show ${row[1]}`}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line text-muted transition hover:border-line-strong hover:text-ink"
          >
            <CloseIcon size={14} />
          </button>
        )}
      </div>
      {profile?.context && <p className="mt-1 text-sm leading-5 text-muted">{profile.context}</p>}
      {facts.length > 0 && (
        <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          {facts.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-muted">{term}</dt>
              <dd className="truncate text-right font-medium tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {profile && (
        <p className="mt-3 text-[11px] text-dim">
          Source:{" "}
          <a href={profile.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline decoration-line-strong underline-offset-2 hover:text-ink">
            {profile.source.name}
            <ExternalIcon size={10} aria-hidden="true" />
          </a>
        </p>
      )}
    </section>
  );
}
