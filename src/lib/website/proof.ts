import { ROUTES } from "@/lib/routes";

/** What others say about FusionCharts, each with the page that shows it. Sources are in docs/website-claims.md. */
export interface Fact {
  value: string;
  /** A rating out of five, drawn as stars. */
  stars?: number;
  /** A small mark beside the number. */
  mark?: "github";
  name: string;
  detail: string;
  href: string;
}

export const FACTS: readonly Fact[] = [
  { value: "4.4", stars: 4.4, name: "G2", detail: "35 reviews", href: "https://www.g2.com/products/fusioncharts/reviews" },
  { value: "4.3", stars: 4.3, name: "Capterra", detail: "25 reviews", href: "https://www.capterra.com/p/76391/FusionCharts/" },
  { value: "800K+", mark: "github", name: "Developers", detail: "since 2002", href: ROUTES.customers },
];

/** What people gave FusionCharts on the sites that collect reviews. */
export const RATINGS = FACTS.filter((fact) => fact.stars !== undefined);

/** A fact in one line, for the places that have no room for its picture. */
export const factLine = ({ value, stars, name, detail }: Fact): string => (stars ? `${value} out of 5 on ${name}, from ${detail}` : `${value} ${name === "Developers" ? "developers" : name} ${detail}`);

/** Companies on the customer list at fusioncharts.com. Only those with a mark in Simple Icons. */
export const BRANDS: readonly string[] = [
  "Google", "Boeing", "Nike", "Siemens", "Shell", "Intel", "McDonald's", "FedEx", "HSBC", "Sony", "Ford", "GE", "Airbus", "eBay", "John Deere", "Nikon",
  "Cisco", "Coca-Cola", "Honda", "Goldman Sachs", "UPS", "Nokia", "American Express", "DHL", "Volvo", "VMware", "NBC", "HP", "Wells Fargo", "Nissan", "Intuit", "Facebook",
];
/** The eight best known of them, for a row that stands still. */
export const LEADING_BRANDS: readonly string[] = ["Google", "Coca-Cola", "Boeing", "Nike", "Intel", "McDonald's", "Sony", "Ford"];
