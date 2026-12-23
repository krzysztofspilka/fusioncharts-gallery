import { getMapDemo } from "@/lib/map-demos";
import { MapDemoLive } from "./registry";
import { MapFrame } from "./MapFrame";

/** A live map example in the card every chart page has: Preview, Code and Install, the chart theme, share and fullscreen. */
export function MapDemoView({ slug }: { slug: string }) {
  return (
    <MapFrame title={getMapDemo(slug)?.title ?? slug}>
      <MapDemoLive slug={slug} />
    </MapFrame>
  );
}
