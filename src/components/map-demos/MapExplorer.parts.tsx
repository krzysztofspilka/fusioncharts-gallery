import { useCallback, useMemo, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { snippetFiles, sourceInstallSteps, type Framework, type PkgManager, type SnippetSource } from "@/lib/chart-export";
import type { DrillArea } from "@/lib/map-drill";
import { mapHref } from "@/lib/map-selection";
import { pathOf, REGIONS, TREE, VERSIONS, WORLD, type MapRow } from "@/lib/map-tree";
import type { ChartMode } from "@/lib/skins";
import { ChevronRightIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { CodePanel, InstallPanel } from "@/components/charts/FrameParts";
import { mapSource, TONES } from "./MapExplorer.map";

type Open = (alias: string) => void;

/** A plain click opens the map in place; a click that asks for a new tab or window keeps the link's own behaviour. */
function inPlace(open: Open, alias: string) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(alias);
  };
}

/**
 * The maps above the current one, World then Europe then Germany, each a link back up. The current map's name follows
 * as the heading, on the same line, so the trail and the name never repeat each other and the map never moves.
 */
export function Trail({ above, onOpen }: { above: MapRow[]; onOpen: Open }) {
  if (above.length === 0) return null;
  return (
    <nav aria-label="Map trail" className="min-w-0 shrink-[4]">
      <ol className="flex min-w-0 items-center gap-0.5 text-sm">
        {above.map((m, i) => (
          // On a phone the levels between the world and the parent fold into an ellipsis, so the names stay readable.
          <li key={m[0]} className={cn("flex min-w-0 items-center gap-0.5", i > 0 && i < above.length - 1 && "max-sm:hidden")} title={m[1]}>
            <Link
              href={mapHref(m[0])}
              onClick={inPlace(onOpen, m[0])}
              className="truncate rounded-md px-1 py-0.5 text-muted underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-brand"
            >
              {m[1]}
            </Link>
            <ChevronRightIcon size={13} className="shrink-0 text-dim" aria-hidden="true" />
            {i === 0 && above.length > 2 && (
              <span className="flex items-center gap-0.5 px-1 text-dim sm:hidden" aria-hidden="true">
                …<ChevronRightIcon size={13} className="shrink-0" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The current map's areas that open a map of their own, as links: the way in for keyboards and small screens. */
export function AreaList({ name, areas, mode, up, onOpen }: { name: string; areas: DrillArea[]; mode: ChartMode; up?: MapRow; onOpen: Open }) {
  return (
    <section aria-labelledby="map-areas" className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line px-4 py-3">
        <h3 id="map-areas" className="text-sm font-semibold text-ink">
          Inside {name}
        </h3>
      </div>
      {areas.length > 0 ? (
        <ul className="max-h-72 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 lg:max-h-none">
          {areas.map((a) => (
            <li key={a.id}>
              <Link
                href={mapHref(a.alias)}
                onClick={inPlace(onOpen, a.alias)}
                className="group flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-ink transition hover:bg-surface2"
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: TONES[mode].open }} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{a.name}</span>
                <ChevronRightIcon size={14} className="shrink-0 text-dim transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-4 py-4 text-sm leading-6 text-muted">
          <p>This is the most detailed map of the area.</p>
          {up && (
            <Link href={mapHref(up[0])} onClick={inPlace(onOpen, up[0])} className="mt-2 inline-flex items-center gap-1 font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-brand">
              Back to {up[1]}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

function Swatch({ color }: { color: string }) {
  return <span className="h-3 w-3 shrink-0 rounded-[3px] ring-1 ring-inset ring-black/10" style={{ backgroundColor: color }} aria-hidden="true" />;
}

/** The key under the map, and a line that answers a click on an area without a map of its own. */
export function MapKey({ mode, status }: { mode: ChartMode; status?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line px-4 py-2.5 text-xs text-muted">
      <ul aria-label="Map key" className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <li className="flex items-center gap-1.5">
          <Swatch color={TONES[mode].open} />
          Opens a map
        </li>
        <li className="flex items-center gap-1.5">
          <Swatch color={TONES[mode].plain} />
          No deeper map
        </li>
      </ul>
      <p role="status" className="text-right empty:hidden max-sm:text-left">
        {status}
      </p>
    </div>
  );
}

/** The other maps a reader may want next: other versions of this map and its neighbours. */
function relatedOf(row: MapRow): { title: string; items: MapRow[] }[] {
  const [alias, , kind, parent] = row;
  const around = (list: MapRow[]) => {
    const others = list.filter((m) => m[0] !== alias);
    const at = Math.max(0, list.findIndex((m) => m[0] === alias));
    const start = Math.max(0, Math.min(at - 6, others.length - 12));
    return others.slice(start, start + 12);
  };
  const { continent, country } = pathOf(row);
  if (kind === "world") return [{ title: "Other world maps", items: WORLD.filter((m) => m[0] !== alias) }];
  if (kind === "continent") return [{ title: `Other maps of ${continent}`, items: around(TREE.find((c) => c.name === continent)?.overviews ?? []) }];
  if (kind === "country" && country) {
    const versions = [country, ...(VERSIONS.get(country[0]) ?? [])].filter((m) => m[0] !== alias);
    const nearby = country[0] === alias ? around(TREE.find((c) => c.name === parent)?.countries ?? []) : [];
    return [
      { title: "Other versions", items: versions },
      { title: "Nearby", items: nearby },
    ];
  }
  return [{ title: `More of ${country?.[1] ?? "this country"}`, items: around(country ? (REGIONS.get(country[0]) ?? []) : []) }];
}

export function RelatedMaps({ row, onOpen }: { row: MapRow; onOpen: Open }) {
  const groups = useMemo(() => relatedOf(row).filter((g) => g.items.length > 0), [row]);
  return (
    <section aria-labelledby="map-related" className="rounded-xl border border-line bg-surface p-5">
      <h2 id="map-related" className="text-sm font-semibold text-ink">
        Related maps
      </h2>
      {groups.length === 0 && <p className="mt-2 text-sm text-muted">No related maps</p>}
      {groups.map((g) => (
        <div key={g.title} className="mt-3">
          <h3 className="text-xs font-medium text-muted">{g.title}</h3>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {g.items.map(([a, name]) => (
              <li key={a}>
                <Link
                  href={mapHref(a)}
                  onClick={inPlace(onOpen, a)}
                  className="inline-flex rounded-full border border-line px-2.5 py-1 text-xs text-muted transition hover:border-brand/50 hover:text-ink"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function AboutMap({ title, summary }: { title: string; summary: string | null }) {
  return (
    <section aria-labelledby="map-about" className="rounded-xl border border-line bg-surface p-5">
      <h2 id="map-about" className="text-sm font-semibold text-ink">
        About {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">{summary ?? `A FusionCharts map of ${title}.`}</p>
    </section>
  );
}

/** The code and install steps for the map on screen, shaded as the explorer shades it, behind the Code and Install tabs. */
export function MapSource({ row, mode, tab }: { row: MapRow; mode: ChartMode; tab: "code" | "install" }) {
  const [alias, name] = row;
  const src = useMemo<SnippetSource>(
    () => ({ title: name, type: `maps/${alias}`, packs: ["maps"], map: alias, config: { type: `maps/${alias}`, dataSource: mapSource(alias, mode, { forCode: true }) } }),
    [alias, name, mode],
  );
  const files = useCallback((fw: Framework) => snippetFiles(src, fw), [src]);
  const steps = useCallback((pm: PkgManager) => sourceInstallSteps(src, pm), [src]);
  return tab === "code" ? <CodePanel files={files} /> : <InstallPanel steps={steps} />;
}
