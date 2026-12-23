import type { ReactNode } from "react";
import { getMapDemo, isMapChartDemo, MAP_EXAMPLES, mapDemoHref, type MapDemo } from "@/lib/map-demos";
import { neighboursIn } from "@/lib/neighbours";
import { ROUTES } from "@/lib/routes";
import { twinPath } from "@/lib/markdown/twin-path";
import { ShowcasePage } from "@/components/showcase/ShowcasePage";
import { MapDemoArt } from "@/components/map-demos/MapDemoArt";

/** One map example's page around its live part, which the route passes as `children`. Map charts keep a chart page's width. */
export function MapExamplePage({ slug, children }: { slug: string; children: ReactNode }) {
  const item = getMapDemo(slug);
  if (!item) return null;
  const index = MAP_EXAMPLES.findIndex((d) => d.slug === slug);
  const next = MAP_EXAMPLES[(index + 1) % MAP_EXAMPLES.length];
  const link = (d: MapDemo) => ({ href: mapDemoHref(d.slug), title: d.title });

  return (
    <ShowcasePage
      noun="example"
      // The Maps page lists the examples in a section of their own, under this heading.
      trail={[{ label: "Maps", href: ROUTES.maps }, { label: "Advanced examples", href: `${ROUTES.maps}#mh-advanced` }]}
      neighbours={neighboursIn(MAP_EXAMPLES, index, link)}
      wide={!isMapChartDemo(slug)}
      title={item.title}
      summary={item.summary}
      about={item.about}
      elements={item.elements}
      next={{ href: mapDemoHref(next.slug), title: next.title, label: "Next example", art: <MapDemoArt slug={next.slug} className="h-full w-full" /> }}
      // A map chart's card links to its Markdown already, beside its Docs link.
      markdown={isMapChartDemo(slug) ? undefined : twinPath(mapDemoHref(slug))}
    >
      {children}
    </ShowcasePage>
  );
}
