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
    title: "Beds ready for new patients",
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
    dashboard: "ev-factory",
    see: "See electric car factory",
    panel: "Where the line loses cars",
    title: "Electric cars on their way through the factory",
  },
  {
    name: "Software",
    icon: "software",
    dashboard: "engineering-productivity",
    see: "See engineering dashboard",
    panel: "Team timesheet",
  },
];
