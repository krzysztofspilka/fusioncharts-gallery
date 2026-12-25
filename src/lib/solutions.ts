import { getDashboard, type Dashboard } from "@/lib/dashboards";

type SolutionSlug =
  | "software-saas"
  | "government"
  | "banking-finance"
  | "energy-utilities"
  | "retail-ecommerce"
  | "education"
  | "healthcare"
  | "insurance"
  | "manufacturing"
  | "agriculture-environment"
  | "transport-logistics"
  | "media-publishing";

export interface Solution {
  slug: SolutionSlug;
  /** Tile heading, sentence case, no full stop. */
  title: string;
  /** One line under the title, at most 90 characters, no full stop. */
  description: string;
  /** Two or three short use-case tags. */
  useCases: string[];
  /** Up to two dashboards from the catalog that fit the industry. */
  dashboards?: string[];
}

/** Industries in page order, weighted by where FusionCharts is used most. */
export const SOLUTIONS: Solution[] = [
  {
    slug: "software-saas",
    title: "Software and SaaS",
    description: "Charts your customers see inside the product you ship",
    useCases: ["In-app analytics", "Usage reporting", "Service health"],
    dashboards: ["ops-center", "security-ops"],
  },
  {
    slug: "government",
    title: "Government and public sector",
    description: "Open data portals that show citizens where public money goes",
    useCases: ["Spending transparency", "Open data", "Public safety"],
    dashboards: ["election-night", "earthquake-watch"],
  },
  {
    slug: "banking-finance",
    title: "Banking and financial services",
    description: "Account and market data that clients can read at a glance",
    useCases: ["Online banking", "Market data", "Fraud monitoring"],
    dashboards: ["trading-desk", "payments-fraud"],
  },
  {
    slug: "energy-utilities",
    title: "Energy and utilities",
    description: "Usage charts that help every customer understand their bill",
    useCases: ["Customer usage", "Grid load", "Outage tracking"],
    dashboards: ["offshore-wind", "grid-control"],
  },
  {
    slug: "retail-ecommerce",
    title: "Retail and e-commerce",
    description: "Sales figures that update as orders come in",
    useCases: ["Sales reporting", "Stock levels", "Brand tracking"],
    dashboards: ["ecommerce-ops", "social-monitoring"],
  },
  {
    slug: "education",
    title: "Education",
    description: "Student progress that families can follow from home",
    useCases: ["Student progress", "Enrollment trends", "Teacher hiring"],
  },
  {
    slug: "healthcare",
    title: "Healthcare",
    description: "Bed capacity at a glance for the teams running a hospital",
    useCases: ["Patient flow", "Bed capacity", "Clinical quality"],
    dashboards: ["hospital-capacity", "pharma-pipeline"],
  },
  {
    slug: "insurance",
    title: "Insurance",
    description: "Claims that a policyholder can track in the customer portal",
    useCases: ["Customer portals", "Claims tracking", "Risk exposure"],
    dashboards: ["earthquake-watch", "retirement-odds"],
  },
  {
    slug: "manufacturing",
    title: "Manufacturing",
    description: "Line output tracked shift by shift on the plant floor",
    useCases: ["Production output", "Quality control", "Downtime"],
    dashboards: ["ev-factory", "semiconductor-fab"],
  },
  {
    slug: "agriculture-environment",
    title: "Agriculture and environment",
    description: "Field data that helps growers plan for a dry season",
    useCases: ["Drought monitoring", "Crop yields", "Sustainability"],
  },
  {
    slug: "transport-logistics",
    title: "Transportation and logistics",
    description: "Shipments tracked from the depot to the door",
    useCases: ["Fleet tracking", "On-time delivery", "Warehouse flow"],
    dashboards: ["airline-occ", "warehouse-flow"],
  },
  {
    slug: "media-publishing",
    title: "Media and publishing",
    description: "Charts that carry a story for readers on any screen",
    useCases: ["Data journalism", "Live results", "Audience insight"],
    dashboards: ["election-night", "rank-race"],
  },
];

/** The catalog dashboards linked from a solution tile. Slugs missing from the catalog are skipped. */
export function solutionDashboards(solution: Solution): Dashboard[] {
  return (solution.dashboards ?? []).map(getDashboard).filter((d): d is Dashboard => d !== undefined);
}
