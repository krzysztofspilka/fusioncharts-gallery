import { AirTrafficArt } from "./art/AirTrafficArt";
import { DroughtMonitorArt } from "./art/DroughtMonitorArt";
import { EuropePowerArt } from "./art/EuropePowerArt";
import { FollowTheSunArt } from "./art/FollowTheSunArt";
import { GrandTourArt } from "./art/GrandTourArt";
import { HurricaneTrackerArt } from "./art/HurricaneTrackerArt";
import { OutbreakArt } from "./art/OutbreakArt";
import { SalesTerritoriesArt } from "./art/SalesTerritoriesArt";
import { SongContestArt } from "./art/SongContestArt";
import { SpaceStationArt } from "./art/SpaceStationArt";
import { TradeChokepointsArt } from "./art/TradeChokepointsArt";
import { WildfireSmokeArt } from "./art/WildfireSmokeArt";

/** Tile art for each map example. Still until its tile is hovered. */
export function MapDemoArt({ slug, className }: { slug: string; className?: string }) {
  switch (slug) {
    case "air-traffic":
      return <AirTrafficArt className={className} />;
    case "hurricane-tracker":
      return <HurricaneTrackerArt className={className} />;
    case "outbreak":
      return <OutbreakArt className={className} />;
    case "power-grid-europe":
      return <EuropePowerArt className={className} />;
    case "follow-the-sun":
      return <FollowTheSunArt className={className} />;
    case "trade-chokepoints":
      return <TradeChokepointsArt className={className} />;
    case "wildfire-smoke":
      return <WildfireSmokeArt className={className} />;
    case "grand-tour":
      return <GrandTourArt className={className} />;
    case "song-contest":
      return <SongContestArt className={className} />;
    case "sales-territories":
      return <SalesTerritoriesArt className={className} />;
    case "drought-monitor":
      return <DroughtMonitorArt className={className} />;
    case "space-station":
      return <SpaceStationArt className={className} />;
    default:
      return null;
  }
}
