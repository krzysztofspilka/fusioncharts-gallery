import { Link } from "@/components/Link";
import { ArrowRightIcon } from "@/components/Icon";
import { withBase } from "@/lib/base-path";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { ShowcaseTile } from "@/components/showcase/ShowcaseTile";
import { artTone } from "@/components/map-demos/art/tones";
import { MapDemoArt } from "@/components/map-demos/MapDemoArt";
import { prefetchMapDemo } from "@/components/map-demos/registry";

/**
 * The Map explorer on a line of its own, wider than the tiles, as the Dynamic Comparison opens the Comparisons overview:
 * a globe, its name and a line about it, and a button. The globe is Home's, and comes a little closer under the mouse.
 */
function ExplorerTile() {
  return (
    <Link
      href={ROUTES.allMaps}
      data-explorer-tile=""
      className="pop-tile group relative flex flex-col items-stretch gap-5 p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-6"
    >
      <span className="globe-panel relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl sm:w-72">
        <img src={withBase("/home/shapes/globe.webp")} alt="" width="675" height="675" className="absolute left-1/2 top-[-14%] w-[112%] max-w-none -translate-x-1/2 transition-[scale] duration-700 ease-out group-hover:scale-105" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-5 xl:flex-row xl:items-center xl:justify-between xl:gap-8">
        <span className="min-w-0">
          <span className="block pop-heading">Map explorer</span>
          <span className="mt-1.5 block max-w-md text-base leading-7 text-muted">Click from the world down to any region, and take the code for the map.</span>
        </span>
        <span className="pop-button shrink-0">
          Open the explorer
          <ArrowRightIcon size={15} className="transition group-hover:translate-x-0.5" />
        </span>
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
      <section id="mh-advanced" aria-labelledby="mh-heading">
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
              tone={artTone(d.slug)}
              art={<MapDemoArt slug={d.slug} className="h-full w-full" />}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
