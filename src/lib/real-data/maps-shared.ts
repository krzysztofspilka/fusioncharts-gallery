import type { Source } from "@/lib/real-data/types";

/**
 * The note and the sources of the Bubble Map, which its page and its builder both name. They stand apart from the 82
 * cities, so a page that only names the sources doesn't load the cities.
 */
export const CITIES_NOTE = "The United Nations counts a city as one connected built-up area, which can reach beyond the city limits. The populations are for July 1, 2025.";

export const CITIES_SOURCES: readonly Source[] = [
  { name: "UN DESA: The World's Cities in 2025", url: "https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2025_data-booklet_world_cities_in_2025.pdf" },
  { name: "Destatis: Urban population and megacities", url: "https://www.destatis.de/EN/Themes/Countries-Regions/International-Statistics/Data-Topic/Population-Labour-Social-Issues/DemographyMigration/UrbanPopulation.html" },
];
