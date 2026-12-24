import { getMapDemo } from "@/lib/map-demos";
import { createShowcaseRegistry, type ShowcaseLoader } from "@/components/showcase/registry";

/** Every map example is its own chunk; see `createShowcaseRegistry`. */
const LOADERS: Record<string, ShowcaseLoader> = {
  "air-traffic": () => import("./AirTraffic"),
  "hurricane-tracker": () => import("./HurricaneTracker"),
  "outbreak": () => import("./Outbreak"),
  "power-grid-europe": () => import("./EuropePower"),
  "follow-the-sun": () => import("./FollowTheSun"),
  "trade-chokepoints": () => import("./TradeChokepoints"),
  "wildfire-smoke": () => import("./WildfireSmoke"),
  "grand-tour": () => import("./GrandTour"),
  "song-contest": () => import("./SongContest"),
  "sales-territories": () => import("./SalesTerritories"),
  "drought-monitor": () => import("./DroughtMonitor"),
  "space-station": () => import("./SpaceStation"),
  "route-map": () => import("./RouteMap"),
  "icon-map": () => import("./IconMap"),
  "drill-down-map": () => import("./DrillDownMap"),
};

const registry = createShowcaseRegistry(LOADERS, (slug) => getMapDemo(slug)?.packs, "map");

export const prefetchMapDemo = registry.prefetch;
/** A live map example on its own; `MapDemoView` puts it in its card. */
export const MapDemoLive = registry.View;
