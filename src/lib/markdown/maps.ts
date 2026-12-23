import { getChart, mapAlias } from "@/lib/catalog";
import { getMapDemo, isMapChartDemo, MAP_CHART_DEMOS, MAP_DEMOS, MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { mapHref } from "@/lib/map-selection";
import { BY_ALIAS, MAPS, TREE, WORLD, type MapRow } from "@/lib/map-tree";
import { ROUTES } from "@/lib/routes";
import { chartFacts, chartSections } from "@/lib/markdown/charts";
import { count, heading, inline, itemLine, link, section, table, twin, type MarkdownSite } from "@/lib/markdown/format";

/** The Markdown twins of the Maps section: the overview, the Map explorer and each map example. */

/**
 * The map each live example opens on, by slug. The examples choose it inside their own components, so it is named
 * here; `tests/unit/markdown.test.ts` checks each alias against the map catalogue and the example's own code.
 */
export const EXAMPLE_MAPS: Record<string, string> = {
  "air-traffic": "europe",
  "hurricane-tracker": "usa",
  outbreak: "worldwithcountries",
  "power-grid-europe": "europe",
  "follow-the-sun": "worldwithcountries",
  "trade-chokepoints": "worldwithcountries",
  "wildfire-smoke": "california",
  "grand-tour": "francedepartment",
  "song-contest": "europe",
  "sales-territories": "usa",
  "drought-monitor": "usa",
  "space-station": "worldwithcountries",
  "route-map": "worldwithcountries",
  "icon-map": "worldwithcountries",
  "drill-down-map": "world",
};

/** The alias of the map an example opens on: a map chart's own type, or the live example's first map. */
function exampleMap(slug: string): string | null {
  const chart = isMapChartDemo(slug) ? getChart(slug) : undefined;
  return chart ? mapAlias(chart) : (EXAMPLE_MAPS[slug] ?? null);
}

const mapName = (alias: string) => BY_ALIAS.get(alias)?.[1] ?? alias;

/** "World with Countries, FusionCharts type `maps/worldwithcountries`". */
const mapLine = (alias: string) => `${mapName(alias)}, FusionCharts type \`maps/${alias}\` (alias \`${alias}\`)`;

/** The twin of one map example: a map chart, with its data and code, or a larger live example. */
export function mapExampleTwin(slug: string, site: MarkdownSite): string {
  const item = getMapDemo(slug);
  if (!item) throw new Error(`No map example "${slug}"`);
  const path = mapDemoHref(slug);
  const alias = exampleMap(slug);
  const chart = isMapChartDemo(slug);
  const facts = [
    `- Live example: ${link(item.title, site.url(path))}`,
    ...(alias ? [`- Main map: ${mapLine(alias)}`] : []),
    `- FusionCharts modules: ${item.packs.map((p) => `\`${p}\``).join(", ")}`,
    // A live example with sources says its data is real; the others say in their notes that they are simulations.
    ...(chart
      ? chartFacts(slug).filter((line) => !line.startsWith("- FusionCharts type"))
      : item.sources?.length
        ? ["- Data: real, confirmed by the sources listed below."]
        : []),
  ];
  const sources =
    !chart && (item.note || item.sources?.length)
      ? section("Sources", ...(item.note ? [item.note] : []), ...(item.note && item.sources?.length ? [""] : []), ...(item.sources ?? []).map((s) => `- ${link(s.name, s.url)}`))
      : [];
  // The live examples open with what they show, then say how to use them. Map charts keep both paragraphs together.
  const [shows, ...use] = item.about;
  const notes = chart
    ? [section("About this example", item.about.join("\n\n"))]
    : [section("About this example", shows), ...(use.length ? [section("How to interact", use.join("\n\n"))] : [])];
  const elements = section("What matters most", ...item.elements.map((e) => `- **${inline(e.name)}.** ${e.text}`));
  const code = chart
    ? chartSections(slug, site)
    : [
        section(
          "Code",
          "The page's Code tab prints the main map's code as it is on screen, with its data at that moment.",
          ...(alias ? ["", `To start from the empty map, open it in the ${link("Map explorer", site.url(mapHref(alias)))}.`] : []),
        ),
      ];
  return twin(
    { title: item.title, description: item.summary, path, type: "map-example" },
    site,
    [item.summary, "", ...facts],
    [...notes, elements, sources, ...code, moreExamples(slug, site)],
  );
}

function moreExamples(slug: string, site: MarkdownSite): string[] {
  const others = MAP_EXAMPLES.filter((d) => d.slug !== slug);
  return section("More map examples", ...others.map((d) => itemLine(d.title, d.tagline, mapDemoHref(d.slug), site)));
}

/** The Maps overview: the explorer, then every example, as the page lists them. */
export function mapsTwin(site: MarkdownSite): string {
  return twin(
    { title: "Maps", description: "Every FusionCharts map, with chart and advanced map examples.", path: ROUTES.maps, type: "gallery" },
    site,
    ["Over 2,000 maps, ready for your data.", "", `- Live page: ${link("Maps", site.url(ROUTES.maps))}`],
    [
      section(
        "Every map",
        `All ${count(MAPS.length, "map")}, from the world down to regions.`,
        "",
        itemLine("Map explorer", "Click from the world down to a region", ROUTES.allMaps, site),
      ),
      section(
        "Advanced examples",
        "Live examples built on maps, with their code.",
        "",
        heading(3, "Live examples"),
        "",
        ...MAP_DEMOS.map((d) => itemLine(d.title, d.tagline, mapDemoHref(d.slug), site)),
        "",
        heading(3, "Map charts"),
        "",
        "Single maps in a chart card, with their data and code.",
        "",
        ...MAP_CHART_DEMOS.map((d) => itemLine(d.title, d.tagline, mapDemoHref(d.slug), site)),
      ),
    ],
  );
}

const mapRow = (row: MapRow, site: MarkdownSite) => [link(row[1], site.url(mapHref(row[0]))), `\`maps/${row[0]}\``];

/**
 * The Map explorer's twin. The explorer shows one map at a time, chosen in the address, which a static file can't
 * follow; the twin lists the main maps instead, each with the address that opens it and its FusionCharts type.
 */
export function mapExplorerTwin(site: MarkdownSite): string {
  const head = ["Map", "FusionCharts type"];
  return twin(
    {
      title: "Map explorer",
      description: "Click from the world down to any region, across 2,000+ FusionCharts maps.",
      path: ROUTES.allMaps,
      type: "map-explorer",
    },
    site,
    ["Click your way from the world down to a single region.", "", `- Live page: ${link("Map explorer", site.url(ROUTES.allMaps))}`],
    [
      section(
        "How to open a map",
        `The explorer opens on the world map. Click an area to open its own map, or add \`?map=<alias>\` to the address to open any of the ${count(MAPS.length, "map")} directly, such as ${link("Europe", site.url(mapHref("europe")))}.`,
        "",
        "The tables below list the main maps, continent by continent. In the explorer, each country also opens its regions and its other versions.",
        "",
        "In FusionCharts, a map is a chart whose type is `maps/` followed by its alias. The world and USA maps ship with `fusioncharts`, and the rest come from the `fusionmaps` package.",
      ),
      section("World maps", table(head, WORLD.map((row) => mapRow(row, site)))),
      ...TREE.map((continent) => section(continent.name, table(head, [...continent.overviews, ...continent.countries].map((row) => mapRow(row, site))))),
    ],
  );
}
