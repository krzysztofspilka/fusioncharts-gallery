import { ROUTES } from "@/lib/routes";
import { CART_URL } from "@/lib/site";

/**
 * FusionCharts' plans, as cart.fusioncharts.com publishes them. Home, Pricing and Report all read them from here, so
 * a new price is one edit. The buttons are the cart's own links, which put the plan straight in the basket.
 */
export type Billing = "annual" | "perpetual";
export const BILLINGS: readonly { id: Billing; label: string; per: string; updates: string }[] = [
  { id: "annual", label: "Annual", per: "/ year", updates: "Always the latest version" },
  { id: "perpetual", label: "Perpetual", per: "once", updates: "12 months of updates" },
];

export interface Plan {
  name: string;
  line: string;
  /** What one plan costs either way. The trial has one price, and Enterprise+ is by quote. */
  price: Record<Billing, string> | string;
  /** Beside a price that does not depend on the billing. */
  per?: string;
  action: string;
  href: Record<Billing, string> | string;
  /** The plan the page draws the eye to, the one the cart highlights too. */
  featured?: boolean;
  points: readonly string[];
  /** The comparison table's answers. A missing one is a dash. */
  developers?: string;
  applications: string;
  internal?: boolean;
  onPrem?: boolean;
  saas?: boolean;
  oem?: boolean;
  source?: boolean;
  support: string;
}

export const PLANS: readonly Plan[] = [
  {
    name: "Free trial",
    line: "Try it with no commitment",
    price: "$0",
    per: "for 14 days",
    action: "Try for free",
    href: ROUTES.trial,
    points: ["One application", "Help with onboarding"],
    applications: "1",
    support: "Onboarding help",
  },
  {
    name: "Pro",
    line: "For internal apps",
    price: { annual: "$1,899", perpetual: "$4,799" },
    action: "Choose Pro",
    href: { annual: `${CART_URL}product/fusioncharts-pro-subscription/?add-to-cart=60`, perpetual: `${CART_URL}?add-to-cart=65` },
    points: ["Up to 5 developers", "One application", "Standard support"],
    developers: "5",
    applications: "1",
    internal: true,
    onPrem: true,
    support: "Standard",
  },
  {
    name: "Enterprise",
    line: "For products with larger teams",
    price: { annual: "$3,399", perpetual: "$8,399" },
    action: "Choose Enterprise",
    href: { annual: `${CART_URL}product/fusioncharts-enterprise-subscription/?add-to-cart=68`, perpetual: `${CART_URL}?add-to-cart=73` },
    featured: true,
    points: ["Up to 10 developers", "One application", "Priority support"],
    developers: "10",
    applications: "1",
    internal: true,
    onPrem: true,
    saas: true,
    oem: true,
    support: "Priority",
  },
  {
    name: "Enterprise+",
    line: "For your whole organization",
    price: "Custom",
    action: "Request a quote",
    href: ROUTES.contact,
    points: ["Developers to suit you", "Applications to suit you", "Full source code"],
    developers: "Custom",
    applications: "Custom",
    internal: true,
    onPrem: true,
    saas: true,
    oem: true,
    source: true,
    support: "Professional",
  },
];

/** What a plan costs and where its button leads, for one way of paying. */
export const priceOf = (plan: Plan, billing: Billing): string => (typeof plan.price === "string" ? plan.price : plan.price[billing]);
export const hrefOf = (plan: Plan, billing: Billing): string => (typeof plan.href === "string" ? plan.href : plan.href[billing]);

export const PLATINUM = { name: "Platinum Support", price: "$499", per: "/ year", line: "Live chat, and your issues go first. Add it to Pro or Enterprise." };

/** The products in the suite. Every plan has them all, the trial too. */
export const SUITE: readonly { name: string; line: string }[] = [
  { name: "FusionCharts", line: "Over 100 chart types" },
  { name: "FusionMaps", line: "Over 2,000 maps" },
  { name: "FusionTime", line: "Fast time series" },
  { name: "FusionWidgets", line: "Gauges and live charts" },
  { name: "PowerCharts", line: "Statistical charts" },
  { name: "FusionExport", line: "Whole dashboards as PDFs" },
];
