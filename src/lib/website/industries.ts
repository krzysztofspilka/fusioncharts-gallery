import type { Industry } from "@/lib/website/types";

/** Home's industries. Each shows the main chart of one of the dashboards, live, with a way to the whole of it. */
export const INDUSTRIES: readonly Industry[] = [
  {
    name: "Finance",
    icon: "finance",
    dashboard: "trading-desk",
    see: "See trading desk",
    panel: "Price chart",
  },
  {
    name: "Energy",
    icon: "energy",
    dashboard: "grid-control",
    see: "See grid control room",
    panel: "Network single-line diagram",
  },
  {
    name: "Healthcare",
    icon: "health",
    dashboard: "hospital-capacity",
    see: "See hospital capacity",
    panel: "Bed census by unit",
  },
  {
    name: "Transport",
    icon: "transport",
    dashboard: "metro-control",
    see: "See metro control center",
    panel: "Line diagram",
  },
  {
    name: "Manufacturing",
    icon: "manufacturing",
    dashboard: "semiconductor-fab",
    see: "See semiconductor fab",
    panel: "SPC charts",
  },
  {
    name: "Software",
    icon: "software",
    dashboard: "gpu-cluster",
    see: "See GPU cluster",
    panel: "Data hall floor",
  },
];
