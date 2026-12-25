import { getDashboard } from "@/lib/dashboards";
import { createShowcaseRegistry, type ShowcaseLoader } from "@/components/showcase/registry";

/** Every dashboard is its own chunk; see `createShowcaseRegistry`. */
const LOADERS: Record<string, ShowcaseLoader> = {
  "trading-desk": () => import("./TradingDesk"),
  "retirement-odds": () => import("./RetirementOdds"),
  "revenue-drilldown": () => import("./RevenueDrilldown"),
  "hedge-fund": () => import("./HedgeFund"),
  "payments-fraud": () => import("./PaymentsFraud"),
  "ops-center": () => import("./OpsCenter"),
  "earthquake-watch": () => import("./EarthquakeWatch"),
  "social-monitoring": () => import("./SocialMonitoring"),
  "mars-mission": () => import("./MarsMission"),
  "nuclear-plant": () => import("./NuclearPlant"),
  "warehouse-flow": () => import("./WarehouseFlow"),
  "offshore-wind": () => import("./OffshoreWind"),
  "election-night": () => import("./ElectionNight"),
  "match-day": () => import("./MatchDay"),
  "rank-race": () => import("./RankRace"),
  "chart-art": () => import("./ChartArt"),
  "gpu-cluster": () => import("./GpuCluster"),
  "security-ops": () => import("./SecurityOps"),
  "f1-pit-wall": () => import("./F1PitWall"),
  "airline-occ": () => import("./AirlineOcc"),
  "grid-control": () => import("./GridControl"),
  "hospital-capacity": () => import("./HospitalCapacity"),
  "ecommerce-ops": () => import("./EcommerceOps"),
  "taxi-fleet": () => import("./TaxiFleet"),
  "engineering-productivity": () => import("./EngineeringProductivity"),
  "ski-resort": () => import("./SkiResort"),
  "container-terminal": () => import("./ContainerTerminal"),
  "metro-control": () => import("./MetroControl"),
  "autonomous-mine": () => import("./AutonomousMine"),
  "semiconductor-fab": () => import("./SemiconductorFab"),
  "pharma-pipeline": () => import("./PharmaPipeline"),
  "ev-factory": () => import("./EvFactory"),
  "crypto-trading": () => import("./CryptoTrading"),
};

const registry = createShowcaseRegistry(LOADERS, (slug) => getDashboard(slug)?.packs, "dashboard");

/** Starts downloading a dashboard's code and chart packs. Safe to call many times. */
export const prefetchDashboard = registry.prefetch;

/** Renders a dashboard on the client only, inside the shared live-visibility context. */
export const DashboardView = registry.View;
