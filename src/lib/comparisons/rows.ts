import type { RowGroup, RowKey } from "@/lib/comparisons/types";

export interface Row {
  key: RowKey;
  group: RowGroup;
  label: string;
  /** What the row compares, in one short sentence under its label. */
  help: string;
}

/** The groups the comparison table is split into, in order, with their headings. */
export const ROW_GROUPS: readonly { key: RowGroup; label: string }[] = [
  { key: "licensing", label: "Licensing" },
  { key: "features", label: "Features" },
  { key: "adoption", label: "Adoption" },
  { key: "maturity", label: "Enterprise maturity" },
];

/** Each row's label, and what it compares, in the order the tables show them, group by group. */
export const ROWS: readonly Row[] = [
  { key: "licence", group: "licensing", label: "License", help: "The license the library's code comes under." },
  { key: "cost", group: "licensing", label: "Cost for commercial use", help: "What a company pays to use it in a product." },

  { key: "rendering", group: "features", label: "Draws with", help: "How charts reach the screen, such as SVG or Canvas." },
  { key: "chartTypes", group: "features", label: "Chart types", help: "How many kinds of chart it offers, as its makers count them." },
  { key: "maps", group: "features", label: "Maps", help: "Whether geographic maps come with it." },
  { key: "stock", group: "features", label: "Stock charts", help: "Candlestick charts with indicators, for financial data." },
  { key: "gantt", group: "features", label: "Gantt charts", help: "Project schedules with tasks and dependencies." },
  { key: "gauges", group: "features", label: "Gauges", help: "Dials and other single-value displays." },
  { key: "frameworks", group: "features", label: "Official framework support", help: "Wrappers its makers publish, for frameworks such as React." },
  { key: "typescript", group: "features", label: "TypeScript", help: "Whether type definitions ship with it." },
  { key: "accessibility", group: "features", label: "Accessibility", help: "Keyboard use and screen reader support." },
  { key: "export", group: "features", label: "Export", help: "Saving a chart as a file, such as an image or a PDF." },

  { key: "since", group: "adoption", label: "First released", help: "The year its first version came out." },
  { key: "maker", group: "adoption", label: "Made by", help: "The company or community that builds it." },
  { key: "stars", group: "adoption", label: "GitHub stars", help: "Stars on the repo that holds its code." },
  { key: "downloads", group: "adoption", label: "Weekly downloads", help: "Installs in one week, from npm or, for Python, PyPI." },

  { key: "support", group: "maturity", label: "Support services", help: "Who helps when something goes wrong, and how." },
  { key: "extendedSupport", group: "maturity", label: "Extended support", help: "Paid help beyond the standard, such as guaranteed response times." },
  { key: "securityFixes", group: "maturity", label: "Security fixes", help: "How security problems are reported and fixed." },
  { key: "consulting", group: "maturity", label: "Consulting", help: "Help from its makers, such as training or custom work." },
  { key: "largeData", group: "maturity", label: "Large datasets", help: "How it keeps charts fast with many thousands of points." },
  { key: "size", group: "maturity", label: "Download size", help: "The main package, minified and compressed." },
  { key: "hosting", group: "maturity", label: "Self-hosting and data", help: "Whether it runs from your own servers, and where data goes." },
  { key: "releases", group: "maturity", label: "Releases", help: "Stable versions published a year, on average." },
];

/** The rows of one group, in order. */
export const rowsOf = (group: RowGroup): readonly Row[] => ROWS.filter((row) => row.group === group);

/** The row that links to each product's own website. It holds no researched fact, so it isn't one of `ROWS`. */
interface SiteRow {
  key: "website";
  label: string;
  help: string;
}

/** What the tables show, top to bottom: each group with its rows, then the products' websites under "Site URL". */
export const TABLE_GROUPS: readonly { key: string; label: string; rows: readonly (Row | SiteRow)[] }[] = [
  ...ROW_GROUPS.map(({ key, label }) => ({ key, label, rows: rowsOf(key) })),
  { key: "site", label: "Site URL", rows: [{ key: "website", label: "Website", help: "The product's own site." }] },
];
