import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMapDemo, MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { MapDemoArt } from "@/components/map-demos/MapDemoArt";
import { MapDemoView } from "@/components/map-demos/registry";
import { ShowcasePage } from "@/components/showcase/ShowcasePage";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return MAP_DEMOS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const item = getMapDemo((await params).slug);
  return item ? { title: `${item.title} map example`, description: item.tagline } : {};
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const item = getMapDemo(slug);
  if (!item) notFound();
  const index = MAP_DEMOS.findIndex((d) => d.slug === slug);
  const next = MAP_DEMOS[(index + 1) % MAP_DEMOS.length];
  return (
    <ShowcasePage
      noun="example"
      back={{ href: "/maps", label: "Maps" }}
      title={item.title}
      summary={item.summary}
      about={item.about}
      elements={item.elements}
      next={{ href: mapDemoHref(next.slug), title: next.title, label: "Next example", art: <MapDemoArt slug={next.slug} className="h-full w-full" /> }}
    >
      <MapDemoView slug={slug} />
    </ShowcasePage>
  );
}
