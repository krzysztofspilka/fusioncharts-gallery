import type { Tint } from "@/lib/tint";

export const DOCS_TITLE = "FusionCharts docs";
export const DOCS_TAGLINE = "Guides, live examples and the full API.";
export const DOCS_DESCRIPTION = "Guides with live examples you can edit, and the full API of FusionCharts, FusionTime, FusionMaps, FusionGrid and FusionExport.";

/** The frameworks the home page starts with, by the name of their page. */
export const HOME_FRAMEWORKS = ["javascript", "react", "angular", "vue", "svelte", "nextjs"];

/** The home page's tiles: sections in groups, with a color each. */
export const HOME_GROUPS: { title: string; tint: Tint; sections: string[] }[] = [
  { title: "Learn", tint: "violet", sections: ["getting-started", "ai", "charts", "gauges", "data", "customization", "themes", "interactivity", "dashboards"] },
  { title: "Before you ship", tint: "teal", sections: ["accessibility", "security", "advanced", "export", "frameworks", "api", "changelog", "help"] },
  { title: "More products", tint: "orange", sections: ["fusiontime", "fusionmaps", "fusiongrid", "fusionexport", "dotnet"] },
];

/** The color of a section's own tiles: the one its tile has on the home page. */
export const sectionTint = (slug: string): Tint => HOME_GROUPS.find(({ sections }) => sections.includes(slug))?.tint ?? "sky";
