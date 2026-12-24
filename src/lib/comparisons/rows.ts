import type { RowKey } from "@/lib/comparisons/types";

/** Each row's label, and what it compares, in the order the tables show them. */
export const ROWS: readonly { key: RowKey; label: string; help: string }[] = [
  { key: "licence", label: "License", help: "The license the library's code comes under." },
  { key: "cost", label: "Cost for commercial use", help: "What a company pays to use it in a product." },
  { key: "rendering", label: "Draws with", help: "How charts reach the screen: SVG, Canvas or WebGL." },
  { key: "chartTypes", label: "Chart types", help: "How many kinds of chart it offers, as its makers count them." },
  { key: "maps", label: "Maps", help: "Whether geographic maps come with it." },
  { key: "stock", label: "Stock charts", help: "Candlesticks, indicators and a time navigator for financial data." },
  { key: "gantt", label: "Gantt charts", help: "Project schedules with tasks and dependencies." },
  { key: "gauges", label: "Gauges", help: "Dials, bullet graphs and other single-value displays." },
  { key: "frameworks", label: "Official framework support", help: "Wrappers its makers publish for React, Vue, Angular and others." },
  { key: "typescript", label: "TypeScript", help: "Whether type definitions ship with it." },
  { key: "accessibility", label: "Accessibility", help: "Keyboard use, screen reader support and other built-in help." },
  { key: "export", label: "Export", help: "Saving a chart as an image, a PDF or a spreadsheet." },
  { key: "size", label: "Download size", help: "The main package, minified and compressed." },
];

/** The rows the overview table shows for every library at once. */
export const OVERVIEW_ROWS: readonly RowKey[] = ["licence", "cost", "rendering", "maps", "stock", "gantt"];
