import type { ChartContent } from "@/lib/catalog/types";

export const mapsContent: Record<string, ChartContent> = {
  "world-choropleth": {
    description:
      "A choropleth world map shades each region by a measure, turning a geographic distribution into an instant read. This demo uses a smooth gradient from low to high revenue across the six continents.",
    bestFor: {
      intro: "Best for showing how a measure varies across continents or world regions, in a single glance.",
      points: [
        "Data: one value per world region, such as continent",
        "Sales: revenue by region",
        "Marketing: market share or campaign reach by region",
        "Operations: capacity or presence by region",
        "Leadership: global summaries at a glance",
      ],
    },
  },
  "world-region-heat": {
    description:
      "The same world geography mapped to a warm-to-cool scale, emphasising where activity concentrates. Hover any region for its exact figure; the legend doubles as a quick scale reference. Choose a heat scale when relative intensity matters more than exact values.",
    bestFor: {
      intro: "Useful for finding where activity concentrates, using a warm-to-cool scale so hot spots stand out.",
      points: [
        "Data: one value per region, where relative intensity matters",
        "Product: active users by continent",
        "Support: ticket volume by region",
        "Marketing: engagement by market",
        "Security: incident counts by region",
      ],
    },
  },
  "world-market-tiers": {
    description:
      "Instead of a continuous scale, this map sorts regions into labelled bands — Tier 1 to Tier 3 — so categorical status reads at a glance. Ideal for go-to-market coverage.",
    bestFor: {
      intro: "Best when regions fall into named categories, such as tiers or phases, rather than a continuous scale.",
      points: [
        "Data: one category label per region, such as tier 1 or tier 2",
        "Sales: go-to-market priority by region",
        "Product: rollout phases by region",
        "Operations: service availability or coverage level",
        "Compliance: regions grouped by risk level",
      ],
    },
  },
  "world-countries": {
    description:
      "This map draws the world with every country drawn separately, shading each country by a value so that a geographic pattern shows at a glance. It covers 244 countries. Hover an area to read its figure; the legend explains the colour scale. FusionCharts ships 2,000+ maps, via the fusionmaps package or the FusionCharts CDN. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Best when you need country-level detail worldwide, such as showing how a measure varies from one country to the next.",
      points: [
        "Data: one value per country, matched by country code or name",
        "Sales: revenue or customers by country",
        "Marketing: reach or signups by country",
        "Supply chain: suppliers or shipments by country of origin",
        "Public sector: indicators such as population or emissions by country",
      ],
    },
  },
  "usa-choropleth": {
    description:
      "A state-level choropleth of the United States with a gradient scale — the standard way to show a metric distributed across all fifty states plus DC. Every state carries a hover tooltip with its value.",
    bestFor: {
      intro: "Best for showing how a measure varies across all US states in a single glance.",
      points: [
        "Data: one value per US state",
        "Sales: revenue by state",
        "Healthcare: patient volumes or rates by state",
        "Politics: results or turnout by state",
        "Retail: store count or sales per capita by state",
      ],
    },
  },
  "usa-state-heat": {
    description:
      "The US states map on a warm-to-cool density scale, surfacing where customers concentrate. A clean base for territory planning, where relative density matters more than exact figures. Hover a state for its exact value.",
    bestFor: {
      intro: "Useful for finding where customers or activity concentrate across the US, on a warm-to-cool scale.",
      points: [
        "Data: one value per US state, where relative density matters",
        "Sales: customer density for territory planning",
        "Marketing: lead volume by state",
        "Logistics: delivery volume by state",
        "Insurance: claims or policies by state",
      ],
    },
  },
  "usa-coverage-tiers": {
    description:
      "A categorical view of the US map: states fall into labelled coverage bands rather than a gradient, making support tiers unmistakable. Use it when the question is which group a state belongs to, not how large its value is.",
    bestFor: {
      intro: "Best when states fall into named categories, such as coverage or support tiers, rather than a continuous scale.",
      points: [
        "Data: one category label per US state",
        "Sales: territories grouped by coverage level",
        "Operations: service availability by state",
        "Compliance: states grouped by regulatory status",
        "Product: rollout status by state",
      ],
    },
  },
  "europe-map": {
    description:
      "This map draws Europe, shading each country by a value so that a geographic pattern shows at a glance. It covers 47 countries. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing countries across Europe, such as sales markets.",
      points: [
        "Data: one value per European country",
        "Sales: revenue or pipeline by country",
        "Marketing: campaign reach by market",
        "Logistics: shipments or depots by country",
        "Public sector: indicators such as GDP or energy use by country",
      ],
    },
  },
  "asia-map": {
    description:
      "This map draws Asia, shading each country by a value so that a geographic pattern shows at a glance. It covers 49 countries. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing countries across Asia, such as market size.",
      points: [
        "Data: one value per Asian country",
        "Sales: revenue or market share by country",
        "Expansion: market-entry priority by country",
        "Supply chain: sourcing or manufacturing by country",
        "Travel: visitor numbers by country of origin",
      ],
    },
  },
  "africa-map": {
    description:
      "This map draws Africa, shading each country by a value so that a geographic pattern shows at a glance. It covers 56 countries. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing countries across Africa, such as programme reach.",
      points: [
        "Data: one value per African country",
        "Non-profit: programme reach or funding by country",
        "Telecom: subscribers or coverage by country",
        "Sales: market potential or distribution by country",
        "Public health: vaccination or incidence rates by country",
      ],
    },
  },
  "north-america-map": {
    description:
      "This map draws North America, shading each country by a value so that a geographic pattern shows at a glance. It covers 26 countries. Hover an area to read its figure; the legend explains the colour scale. FusionCharts ships 2,000+ maps, via the fusionmaps package or the FusionCharts CDN. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing countries across the continent, from Canada to the Caribbean.",
      points: [
        "Data: one value per North American country",
        "Sales: revenue by country across the continent",
        "Logistics: shipments or depots by country",
        "Tourism: visitors by destination country",
        "Banking: customers or branches by country",
      ],
    },
  },
  "south-america-map": {
    description:
      "This map draws South America, shading each country by a value so that a geographic pattern shows at a glance. It covers 16 countries. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing countries across South America, such as market size.",
      points: [
        "Data: one value per South American country",
        "Sales: revenue or customers by country",
        "Agriculture: crop output by country",
        "Mining and energy: production by country",
        "Expansion: market-entry priority by country",
      ],
    },
  },
  "oceania-map": {
    description:
      "This map draws Oceania, shading each country by a value so that a geographic pattern shows at a glance. It covers 15 countries. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Australia and the Pacific island nations on one map.",
      points: [
        "Data: one value per country in the region",
        "Tourism: visitor numbers by country",
        "Aid: programme funding or reach by country",
        "Shipping: ports or volumes by country",
        "Sales: revenue by country across the Pacific",
      ],
    },
  },
  "uk-map": {
    description:
      "This map draws the United Kingdom, shading each nation by a value so that a geographic pattern shows at a glance. It covers 4 nations. Hover an area to read its figure; the legend explains the colour scale. FusionCharts ships 2,000+ maps, via the fusionmaps package or the FusionCharts CDN, which also cover finer UK areas. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing the four UK nations, such as sales per nation.",
      points: [
        "Data: one value per UK nation",
        "Retail: sales or stores by nation",
        "Public sector: health or education indicators by nation",
        "Utilities: customers or outages by nation",
        "Media: audience reach by nation",
      ],
    },
  },
  "germany-map": {
    description:
      "This map draws Germany, shading each state by a value so that a geographic pattern shows at a glance. It covers 16 states. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing the German states, such as sales regions.",
      points: [
        "Data: one value per German state (Bundesland)",
        "Sales: revenue by state",
        "Manufacturing: plant output or suppliers by state",
        "Real estate: prices or demand by state",
        "Public sector: unemployment or population by state",
      ],
    },
  },
  "france-map": {
    description:
      "This map draws France, shading each region by a value so that a geographic pattern shows at a glance. It covers 27 regions, including overseas regions. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing French regions, including the overseas regions, such as sales per region.",
      points: [
        "Data: one value per French region",
        "Retail: sales or store count by region",
        "Healthcare: capacity or case rates by region",
        "Logistics: deliveries by region",
        "Public sector: population or employment by region",
      ],
    },
  },
  "india-map": {
    description:
      "This map draws India, shading each state or union territory by a value so that a geographic pattern shows at a glance. It covers 37 states and union territories. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Indian states and union territories, such as distribution reach.",
      points: [
        "Data: one value per state or union territory",
        "FMCG: sales or distribution reach by state",
        "Banking: branches or customers by state",
        "Telecom: subscribers by circle or state",
        "Public sector: literacy or scheme coverage by state",
      ],
    },
  },
  "china-map": {
    description:
      "This map draws China, shading each province or region by a value so that a geographic pattern shows at a glance. It covers 27 provinces and regions. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Chinese provinces and regions, such as sales.",
      points: [
        "Data: one value per province or region",
        "Sales: revenue or customers by province",
        "Manufacturing: factory output by province",
        "E-commerce: orders or delivery volume by province",
        "Public sector: GDP or population by province",
      ],
    },
  },
  "japan-map": {
    description:
      "This map draws Japan, shading each prefecture by a value so that a geographic pattern shows at a glance. It covers 47 prefectures. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Japanese prefectures, such as sales.",
      points: [
        "Data: one value per prefecture",
        "Retail: sales or store count by prefecture",
        "Tourism: visitors or stays by prefecture",
        "Manufacturing: plant output by prefecture",
        "Public sector: population or ageing indicators by prefecture",
      ],
    },
  },
  "brazil-map": {
    description:
      "This map draws Brazil, shading each state by a value so that a geographic pattern shows at a glance. It covers 27 states. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Brazilian states, such as sales.",
      points: [
        "Data: one value per Brazilian state, including the Federal District",
        "Sales: revenue or customers by state",
        "Agriculture: crop output by state",
        "Logistics: delivery volume by state",
        "Public sector: population or health indicators by state",
      ],
    },
  },
  "canada-map": {
    description:
      "This map draws Canada, shading each province or territory by a value so that a geographic pattern shows at a glance. It covers 13 provinces and territories. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Canadian provinces and territories, such as sales.",
      points: [
        "Data: one value per province or territory",
        "Retail: sales or stores by province",
        "Energy and mining: output by province",
        "Banking: customers or branches by province",
        "Public sector: health or population indicators by province",
      ],
    },
  },
  "australia-map": {
    description:
      "This map draws Australia, shading each state or territory by a value so that a geographic pattern shows at a glance. It covers 7 states and territories. Hover an area to read its figure; the legend explains the colour scale. Use a map when location is the question; if exact comparisons matter more than geography, a bar chart is clearer.",
    bestFor: {
      intro: "Useful for comparing Australian states and territories, such as sales.",
      points: [
        "Data: one value per state or territory",
        "Retail: sales or stores by state",
        "Mining: output by state",
        "Property: prices or demand by state",
        "Public sector: population or health indicators by state",
      ],
    },
  },
};
