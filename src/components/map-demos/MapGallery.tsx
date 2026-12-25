import { Link } from "@/components/Link";
import { ArrowRightIcon } from "@/components/Icon";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { ShowcaseTile } from "@/components/showcase/ShowcaseTile";
import { ALL_MAPS_ART, MapDemoArt } from "@/components/map-demos/MapDemoArt";
import { prefetchMapDemo } from "@/components/map-demos/registry";

/**
 * The Map explorer on a line of its own, wider than the tiles, as the Dynamic Comparison opens the Comparisons overview:
 * its art, its name and a line about it, and a button. Its art is still until the tile is hovered, as on the tiles.
 */
function ExplorerTile() {
  return (
    <Link
      href={ROUTES.allMaps}
      data-explorer-tile=""
      className="dash-tile group relative flex flex-col items-stretch gap-5 overflow-hidden rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong sm:flex-row sm:items-center sm:gap-8 sm:p-6"
    >
      {/* A soft wash of the brand colour behind the art. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-24 size-72 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--brand)_22%,transparent),transparent)]"
      />
      <span className="relative grid aspect-[16/9] w-full shrink-0 place-items-center overflow-hidden rounded-xl bg-[#0c0b14] p-3 sm:w-72">
        <span className="h-full w-full opacity-85 transition duration-1000 ease-out group-hover:scale-[1.04] group-hover:opacity-100">
          <MapDemoArt slug={ALL_MAPS_ART} className="h-full w-full" />
        </span>
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-xl font-semibold text-ink">Map explorer</span>
        <span className="mt-1 block max-w-xl text-sm leading-6 text-muted">Click from the world down to any region, and take the code for the map you find.</span>
      </span>
      <span className="relative inline-flex items-center gap-2 self-start rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition group-hover:bg-brand/90 sm:self-center">
        Open the explorer
        <ArrowRightIcon size={15} className="transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

/**
 * The Maps overview, as plain as the Charts one: the Map explorer on its own line, then one grid of tiles, each its art
 * and its title, for every map example. A map example's crumb links to the examples as `#mh-advanced`.
 */
export function MapGallery() {
  return (
    <div className="space-y-10">
      <ExplorerTile />
      <section id="mh-advanced" aria-labelledby="mh-heading" className="scroll-mt-24">
        <h2 id="mh-heading" className="sr-only">
          Map examples
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {MAP_EXAMPLES.map((d, order) => (
            <ShowcaseTile
              key={d.slug}
              href={mapDemoHref(d.slug)}
              title={d.title}
              order={order}
              onWarm={() => prefetchMapDemo(d.slug)}
              art={<MapDemoArt slug={d.slug} className="h-full w-full" />}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
