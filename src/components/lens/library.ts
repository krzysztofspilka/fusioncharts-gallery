import type { DecisionExample, ExampleFunction } from "../../../lens/examples/types";

export type { DecisionExample, ExampleFunction };

/**
 * The index of Lens's example decisions: titles and who is deciding, for the browser and the stage tabs.
 * Each example's data, questions and limits stay in its own JSON file under lens/examples and load only
 * when it is opened, through its own import() and chunk. tests/lens.spec.ts checks this list against the folder.
 */
export interface ExampleEntry {
  id: string;
  fn: ExampleFunction;
  title: string;
  role: string;
  industry: string;
  /** "chart": a FusionCharts chart the host draws, with Lens attached. "rows": data handed to lens.explore. */
  source: "chart" | "rows";
  load: () => Promise<{ default: unknown }>;
}

export const FUNCTIONS: { id: ExampleFunction; name: string }[] = [
  { id: "finance", name: "Finance" },
  { id: "sales", name: "Sales" },
  { id: "supply-chain", name: "Supply chain" },
  { id: "customer-operations", name: "Customer operations" },
  { id: "product-growth", name: "Product and growth" },
  { id: "people", name: "People" },
  { id: "marketing", name: "Marketing" },
];

export const EXAMPLES: ExampleEntry[] = [
  { id: "fresh-produce-margin-rate", fn: "finance", title: "Fresh produce margin slipped while sales held", role: "Commercial finance analyst", industry: "Retail", source: "rows", load: () => import("../../../lens/examples/finance/fresh-produce-margin-rate.json") },
  { id: "march-revenue-by-region", fn: "finance", title: "Revenue fell in March: which region?", role: "Account manager", industry: "Logistics software", source: "rows", load: () => import("../../../lens/examples/finance/march-revenue-by-region.json") },
  { id: "october-opex-by-department", fn: "finance", title: "Operating expense rose in October: which departments?", role: "Financial controller", industry: "Professional services", source: "rows", load: () => import("../../../lens/examples/finance/october-opex-by-department.json") },
  { id: "october-spend-against-budget-by-department", fn: "finance", title: "October spend against budget: which departments?", role: "Group controller", industry: "Hospitality", source: "rows", load: () => import("../../../lens/examples/finance/october-spend-against-budget-by-department.json") },
  { id: "overdue-receivables-by-customer", fn: "finance", title: "Overdue receivables rose: which customers?", role: "Collections lead", industry: "Wholesale distribution", source: "rows", load: () => import("../../../lens/examples/finance/overdue-receivables-by-customer.json") },
  { id: "parks-budget-against-actual", fn: "finance", title: "Half-year budget against actual: which lines need a transfer?", role: "Budget manager, Parks and Recreation", industry: "Public sector", source: "chart", load: () => import("../../../lens/examples/finance/parks-budget-against-actual.json") },
  { id: "october-bookings-by-segment", fn: "sales", title: "October bookings fell: which segment?", role: "VP of Sales", industry: "Technology", source: "rows", load: () => import("../../../lens/examples/sales/october-bookings-by-segment.json") },
  { id: "open-pipeline-by-stage", fn: "sales", title: "Where is the pipeline stalling?", role: "Regional sales director", industry: "Manufacturing", source: "rows", load: () => import("../../../lens/examples/sales/open-pipeline-by-stage.json") },
  { id: "proposal-win-rate-october", fn: "sales", title: "Win rate fell in October: fewer bids or fewer wins?", role: "Managing partner", industry: "Professional services", source: "rows", load: () => import("../../../lens/examples/sales/proposal-win-rate-october.json") },
  { id: "q3-quota-attainment-by-rep", fn: "sales", title: "Two accelerator places, three reps", role: "National sales director", industry: "Pharma", source: "chart", load: () => import("../../../lens/examples/sales/q3-quota-attainment-by-rep.json") },
  { id: "cases-on-hand-by-storage-class", fn: "supply-chain", title: "One emergency inbound slot: which storage class is running down?", role: "Inventory planner", industry: "Pharma", source: "chart", load: () => import("../../../lens/examples/supply-chain/cases-on-hand-by-storage-class.json") },
  { id: "freight-cost-by-lane", fn: "supply-chain", title: "Freight cost rose in November: one lane or all of them?", role: "Transportation procurement manager", industry: "Consumer products", source: "rows", load: () => import("../../../lens/examples/supply-chain/freight-cost-by-lane.json") },
  { id: "stock-on-hand-by-location", fn: "supply-chain", title: "One inbound shipment left: which location is running down?", role: "Merchandise planner", industry: "Apparel", source: "rows", load: () => import("../../../lens/examples/supply-chain/stock-on-hand-by-location.json") },
  { id: "supplier-defect-rate", fn: "supply-chain", title: "A supplier's defect rate jumped: corrective action or noise?", role: "Supplier quality engineer", industry: "Manufacturing", source: "rows", load: () => import("../../../lens/examples/supply-chain/supplier-defect-rate.json") },
  { id: "units-shipped-by-warehouse", fn: "supply-chain", title: "Shipped units dropped on Wednesday: which warehouse?", role: "Fulfilment operations manager", industry: "Retail", source: "rows", load: () => import("../../../lens/examples/supply-chain/units-shipped-by-warehouse.json") },
  { id: "first-response-time-by-channel", fn: "customer-operations", title: "Four agents are free: which channel is slowest to answer?", role: "Contact centre manager", industry: "Banking", source: "chart", load: () => import("../../../lens/examples/customer-operations/first-response-time-by-channel.json") },
  { id: "incidents-nearing-sla-by-queue", fn: "customer-operations", title: "Which queues are sliding towards an SLA breach?", role: "Service delivery manager", industry: "Aviation", source: "rows", load: () => import("../../../lens/examples/customer-operations/incidents-nearing-sla-by-queue.json") },
  { id: "open-tickets-by-queue", fn: "customer-operations", title: "Where is the support backlog?", role: "Support operations lead", industry: "SaaS", source: "chart", load: () => import("../../../lens/examples/customer-operations/open-tickets-by-queue.json") },
  { id: "refunds-by-reason", fn: "customer-operations", title: "Refunds rose in November: which reason?", role: "Subscriber support manager", industry: "Media", source: "rows", load: () => import("../../../lens/examples/customer-operations/refunds-by-reason.json") },
  { id: "sla-resolution-rate-by-month", fn: "customer-operations", title: "Has the service-level recovery stalled?", role: "Resident services director", industry: "Public sector", source: "chart", load: () => import("../../../lens/examples/customer-operations/sla-resolution-rate-by-month.json") },
  { id: "churned-revenue-by-plan", fn: "product-growth", title: "Churned revenue rose in October: which plan?", role: "Subscriber retention lead", industry: "Media", source: "rows", load: () => import("../../../lens/examples/product-growth/churned-revenue-by-plan.json") },
  { id: "completed-orders-by-device", fn: "product-growth", title: "Orders by device: can the October drop be broken down?", role: "E-commerce product manager", industry: "Consumer products", source: "rows", load: () => import("../../../lens/examples/product-growth/completed-orders-by-device.json") },
  { id: "daily-sign-ups-by-channel", fn: "product-growth", title: "The paid budget doubled in March: did sign-ups follow?", role: "Growth lead, online programmes", industry: "Higher education", source: "rows", load: () => import("../../../lens/examples/product-growth/daily-sign-ups-by-channel.json") },
  { id: "feature-adoption-by-tier", fn: "product-growth", title: "E-refill adoption: which customer tier is furthest behind?", role: "Product manager, prescribing", industry: "Healthcare", source: "chart", load: () => import("../../../lens/examples/product-growth/feature-adoption-by-tier.json") },
  { id: "trial-conversion-by-plan", fn: "product-growth", title: "Team trial conversion rose: a better rate or just more trials?", role: "Growth product manager", industry: "Technology", source: "rows", load: () => import("../../../lens/examples/product-growth/trial-conversion-by-plan.json") },
  { id: "weekly-active-users-by-segment", fn: "product-growth", title: "Did small-business users drop off after the app redesign?", role: "Mobile app product manager", industry: "Banking", source: "chart", load: () => import("../../../lens/examples/product-growth/weekly-active-users-by-segment.json") },
  { id: "claims-attrition-by-quarter", fn: "people", title: "Attrition is up: is it Claims or everyone?", role: "Head of people analytics", industry: "Insurance", source: "chart", load: () => import("../../../lens/examples/people/claims-attrition-by-quarter.json") },
  { id: "headcount-by-department-snapshot", fn: "people", title: "Which departments shrank since June?", role: "HR business partner", industry: "Healthcare", source: "rows", load: () => import("../../../lens/examples/people/headcount-by-department-snapshot.json") },
  { id: "open-requisitions-by-team", fn: "people", title: "Where should the contract recruiter go?", role: "Talent acquisition lead", industry: "Energy", source: "rows", load: () => import("../../../lens/examples/people/open-requisitions-by-team.json") },
  { id: "overtime-hours-by-plant", fn: "people", title: "Overtime jumped in October: is it one plant?", role: "Operations HR manager", industry: "Manufacturing", source: "chart", load: () => import("../../../lens/examples/people/overtime-hours-by-plant.json") },
  { id: "cost-per-lead-by-campaign", fn: "marketing", title: "Which campaign to pause?", role: "Performance marketing lead", industry: "Telecom", source: "rows", load: () => import("../../../lens/examples/marketing/cost-per-lead-by-campaign.json") },
  { id: "landing-page-conversion-redesign", fn: "marketing", title: "Did conversion rise after the redesign?", role: "Digital acquisition manager", industry: "Insurance", source: "chart", load: () => import("../../../lens/examples/marketing/landing-page-conversion-redesign.json") },
  { id: "paid-spend-by-channel", fn: "marketing", title: "October paid spend ran over: which channel?", role: "Growth marketing manager", industry: "Retail", source: "chart", load: () => import("../../../lens/examples/marketing/paid-spend-by-channel.json") },
  { id: "qualified-leads-by-source", fn: "marketing", title: "Leads are up. Did the paid search cut cost anything?", role: "Demand generation lead", industry: "Energy", source: "rows", load: () => import("../../../lens/examples/marketing/qualified-leads-by-source.json") },
];
