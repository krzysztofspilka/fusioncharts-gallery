import type { ReactNode } from "react";
import { getMapDemo, MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { demoHome } from "@/lib/sections";
import { ShowcasePage } from "@/components/showcase/ShowcasePage";
import { artTone } from "@/components/map-demos/art/tones";
import { MapDemoArt } from "@/components/map-demos/MapDemoArt";

/** One map example's page around its live part, which the route passes as `children`. */
export function MapExamplePage({ slug, children }: { slug: string; children: ReactNode }) {
  const item = getMapDemo(slug);
  if (!item) return null;
  const index = MAP_EXAMPLES.findIndex((d) => d.slug === slug);
  const next = MAP_EXAMPLES[(index + 1) % MAP_EXAMPLES.length];

  return (
    <ShowcasePage
      noun="example"
      // The Maps page lists the examples in a section of their own, under this heading.
      trail={[demoHome("maps"), { label: "Advanced examples", href: `${ROUTES.maps}#mh-advanced` }]}
      title={item.title}
      summary={item.summary}
      about={item.about}
      bestFor={item.bestFor}
      fit={item.fit}
      elements={item.elements}
      next={{ href: mapDemoHref(next.slug), title: next.title, label: "Next example", tone: artTone(next.slug), art: <MapDemoArt slug={next.slug} className="h-full w-full" /> }}
      // A map chart's card links to its Markdown already, beside its Docs link.
      path={mapDemoHref(slug)}
    >
      {children}
    </ShowcasePage>
  );
}
