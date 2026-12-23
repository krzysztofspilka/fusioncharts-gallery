import { MAP_EXAMPLES, mapDemoHref, type MapDemo } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { ShowcaseTile } from "@/components/showcase/ShowcaseTile";
import { ALL_MAPS_ART, MapDemoArt } from "@/components/map-demos/MapDemoArt";
import { prefetchMapDemo } from "@/components/map-demos/registry";

/** The Maps overview: the Map explorer first, then every map example, as tiles. */
export function MapGallery({ mapCount }: { mapCount: number }) {
  const sections: { id: string; label: string; note?: string; items: { href: string; title: string; tagline: string; art: string; slug?: string }[] }[] = [
    {
      id: "browse",
      label: "Every map",
      note: `All ${mapCount.toLocaleString("en-US")} maps, from the world down to regions.`,
      items: [{ href: ROUTES.allMaps, title: "Map explorer", tagline: "Click from the world down to a region", art: ALL_MAPS_ART }],
    },
    { id: "advanced", label: "Advanced examples", note: "Live examples built on maps, with their code.", items: MAP_EXAMPLES.map(tile) },
  ];

  let order = 0;
  return (
    <div className="space-y-12">
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={`mh-${s.id}`}>
          <div className="mb-4 border-b border-line pb-2.5">
            <h2 id={`mh-${s.id}`} className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
              {s.label}
            </h2>
            {s.note && <p className="mt-1 text-sm text-muted">{s.note}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {s.items.map((item) => (
              <ShowcaseTile
                key={item.href}
                href={item.href}
                title={item.title}
                tagline={item.tagline}
                order={order++}
                onWarm={item.slug ? () => prefetchMapDemo(item.slug ?? "") : undefined}
                art={<MapDemoArt slug={item.art} className="h-full w-full" />}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function tile(d: MapDemo) {
  return { href: mapDemoHref(d.slug), title: d.title, tagline: d.tagline, art: d.slug, slug: d.slug };
}
