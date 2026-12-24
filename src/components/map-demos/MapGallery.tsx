import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { ShowcaseTile } from "@/components/showcase/ShowcaseTile";
import { ALL_MAPS_ART, MapDemoArt } from "@/components/map-demos/MapDemoArt";
import { prefetchMapDemo } from "@/components/map-demos/registry";

/**
 * The Maps overview, as plain as the Charts one: one grid of tiles, each its art and its title, the Map explorer first
 * and then every map example. A map example's crumb links to the examples as `#mh-advanced`.
 */
export function MapGallery() {
  const items = [
    { href: ROUTES.allMaps, title: "Map explorer", art: ALL_MAPS_ART, slug: undefined as string | undefined },
    ...MAP_EXAMPLES.map((d) => ({ href: mapDemoHref(d.slug), title: d.title, art: d.slug, slug: d.slug as string | undefined })),
  ];
  return (
    <section id="mh-advanced" aria-labelledby="mh-heading" className="scroll-mt-24">
      <h2 id="mh-heading" className="sr-only">
        Maps and map examples
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item, order) => (
          <ShowcaseTile
            key={item.href}
            href={item.href}
            title={item.title}
            order={order}
            onWarm={item.slug ? () => prefetchMapDemo(item.slug ?? "") : undefined}
            art={<MapDemoArt slug={item.art} className="h-full w-full" />}
          />
        ))}
      </div>
    </section>
  );
}
