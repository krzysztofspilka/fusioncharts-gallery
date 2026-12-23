/**
 * UNESCO World Heritage properties by country, as inscribed after the 48th session of the World Heritage Committee
 * (Busan, July 2026), for the Drill-down Map example. Counts are UNESCO's own, checked country by country against
 * Wikipedia's lists; see the entry's sources in `src/lib/map-demos.ts`.
 *
 * A property shared by two countries counts for each, as UNESCO's country table does, so continent sums run higher than
 * the world total of 1,273. Russia and Türkiye appear on both the Europe and Asia maps and count with Europe.
 */

export type ContinentId = "africa" | "asia" | "europe" | "northamerica" | "southamerica" | "oceania";
export type SiteType = "cultural" | "natural" | "mixed";

export interface CountryRow {
  /** Entity id on the continent's FusionMaps map. */
  id: string;
  name: string;
  cultural: number;
  natural: number;
  mixed: number;
  /** One famous property, for the countries with the most. */
  example?: string;
  /** Drawn on this continent's map but counted with another. */
  away?: true;
}

export interface Continent {
  id: ContinentId;
  name: string;
  /** Entity id on the world map. */
  world: string;
}

export const CONTINENTS: Continent[] = [
  { id: "europe", name: "Europe", world: "EU" },
  { id: "asia", name: "Asia", world: "AS" },
  { id: "africa", name: "Africa", world: "AF" },
  { id: "northamerica", name: "North America", world: "NA" },
  { id: "southamerica", name: "South America", world: "SA" },
  { id: "oceania", name: "Oceania", world: "AU" },
];

export const CONTINENT_BY_ID = new Map(CONTINENTS.map((c) => [c.id, c]));
export const CONTINENT_BY_WORLD = new Map(CONTINENTS.map((c) => [c.world, c]));

/** UNESCO's world figures: each property counted once. */
export const WORLD_TOTAL = { properties: 1273, cultural: 991, natural: 240, mixed: 42, countries: 173, shared: 51 };

/** Countries with at least one property, by the continent map they are drawn on, most first. */
export const COUNTRIES: Record<ContinentId, CountryRow[]> = {
  africa: [
    { id: "018", name: "Ethiopia", cultural: 10, natural: 2, mixed: 0, example: "Rock-Hewn Churches, Lalibela" },
    { id: "045", name: "South Africa", cultural: 7, natural: 4, mixed: 1, example: "Robben Island" },
    { id: "051", name: "Tunisia", cultural: 9, natural: 1, mixed: 0, example: "Archaeological Site of Carthage" },
    { id: "032", name: "Morocco", cultural: 9, natural: 0, mixed: 0, example: "Medina of Fez" },
    { id: "023", name: "Kenya", cultural: 5, natural: 3, mixed: 0 },
    { id: "001", name: "Algeria", cultural: 6, natural: 0, mixed: 1 },
    { id: "015", name: "Egypt", cultural: 6, natural: 1, mixed: 0 },
    { id: "041", name: "Senegal", cultural: 5, natural: 2, mixed: 0 },
    { id: "048", name: "Tanzania", cultural: 3, natural: 3, mixed: 1 },
    { id: "012", name: "Côte d'Ivoire", cultural: 2, natural: 3, mixed: 0 },
    { id: "013", name: "Democratic Republic of the Congo", cultural: 0, natural: 5, mixed: 0 },
    { id: "026", name: "Libya", cultural: 5, natural: 0, mixed: 0 },
    { id: "055", name: "Zimbabwe", cultural: 3, natural: 2, mixed: 0 },
    { id: "005", name: "Burkina Faso", cultural: 3, natural: 1, mixed: 0 },
    { id: "029", name: "Mali", cultural: 3, natural: 0, mixed: 1 },
    { id: "003", name: "Benin", cultural: 2, natural: 1, mixed: 0 },
    { id: "007", name: "Cameroon", cultural: 1, natural: 2, mixed: 0 },
    { id: "027", name: "Madagascar", cultural: 1, natural: 2, mixed: 0 },
    { id: "028", name: "Malawi", cultural: 2, natural: 1, mixed: 0 },
    { id: "035", name: "Niger", cultural: 1, natural: 2, mixed: 0 },
    { id: "046", name: "Sudan", cultural: 2, natural: 1, mixed: 0 },
    { id: "052", name: "Uganda", cultural: 1, natural: 2, mixed: 0 },
    { id: "004", name: "Botswana", cultural: 1, natural: 1, mixed: 0 },
    { id: "009", name: "Central African Republic", cultural: 0, natural: 2, mixed: 0 },
    { id: "010", name: "Chad", cultural: 0, natural: 1, mixed: 1 },
    { id: "057", name: "Congo", cultural: 0, natural: 2, mixed: 0 },
    { id: "019", name: "Gabon", cultural: 0, natural: 1, mixed: 1 },
    { id: "056", name: "Gambia", cultural: 2, natural: 0, mixed: 0 },
    { id: "020", name: "Ghana", cultural: 2, natural: 0, mixed: 0 },
    { id: "030", name: "Mauritania", cultural: 1, natural: 1, mixed: 0 },
    { id: "058", name: "Mauritius", cultural: 2, natural: 0, mixed: 0 },
    { id: "033", name: "Mozambique", cultural: 1, natural: 1, mixed: 0 },
    { id: "034", name: "Namibia", cultural: 1, natural: 1, mixed: 0 },
    { id: "036", name: "Nigeria", cultural: 2, natural: 0, mixed: 0 },
    { id: "038", name: "Rwanda", cultural: 1, natural: 1, mixed: 0 },
    { id: "042", name: "Seychelles", cultural: 0, natural: 2, mixed: 0 },
    { id: "002", name: "Angola", cultural: 1, natural: 0, mixed: 0 },
    { id: "008", name: "Cabo Verde", cultural: 1, natural: 0, mixed: 0 },
    { id: "011", name: "Comoros", cultural: 1, natural: 0, mixed: 0 },
    { id: "017", name: "Eritrea", cultural: 1, natural: 0, mixed: 0 },
    { id: "021", name: "Guinea", cultural: 0, natural: 1, mixed: 0 },
    { id: "022", name: "Guinea-Bissau", cultural: 0, natural: 1, mixed: 0 },
    { id: "024", name: "Lesotho", cultural: 0, natural: 0, mixed: 1 },
    { id: "040", name: "Sao Tome and Principe", cultural: 1, natural: 0, mixed: 0 },
    { id: "043", name: "Sierra Leone", cultural: 0, natural: 1, mixed: 0 },
    { id: "060", name: "South Sudan", cultural: 0, natural: 1, mixed: 0 },
    { id: "049", name: "Togo", cultural: 1, natural: 0, mixed: 0 },
    { id: "054", name: "Zambia", cultural: 0, natural: 1, mixed: 0 },
  ],
  asia: [
    { id: "010", name: "China", cultural: 42, natural: 15, mixed: 4, example: "The Great Wall" },
    { id: "014", name: "India", cultural: 37, natural: 7, mixed: 1, example: "Taj Mahal" },
    { id: "016", name: "Iran", cultural: 28, natural: 2, mixed: 0, example: "Persepolis" },
    { id: "019", name: "Japan", cultural: 22, natural: 5, mixed: 0, example: "Fujisan, sacred place and source of artistic inspiration" },
    { id: "036", name: "Russia", cultural: 22, natural: 11, mixed: 0, example: "Kremlin and Red Square, Moscow", away: true },
    { id: "052", name: "Türkiye", cultural: 20, natural: 0, mixed: 2, example: "Historic Areas of Istanbul", away: true },
    { id: "023", name: "South Korea", cultural: 15, natural: 2, mixed: 0, example: "Seokguram Grotto and Bulguksa Temple" },
    { id: "015", name: "Indonesia", cultural: 6, natural: 4, mixed: 0, example: "Borobudur Temple Compounds" },
    { id: "063", name: "Israel", cultural: 9, natural: 0, mixed: 0, example: "Masada" },
    { id: "042", name: "Thailand", cultural: 6, natural: 3, mixed: 0, example: "Historic City of Ayutthaya" },
    { id: "047", name: "Viet Nam", cultural: 6, natural: 2, mixed: 1, example: "Ha Long Bay - Cat Ba Archipelago" },
    { id: "062", name: "Jordan", cultural: 6, natural: 1, mixed: 1 },
    { id: "055", name: "Saudi Arabia", cultural: 7, natural: 1, mixed: 0 },
    { id: "039", name: "Sri Lanka", cultural: 6, natural: 2, mixed: 0 },
    { id: "046", name: "Uzbekistan", cultural: 6, natural: 2, mixed: 0 },
    { id: "021", name: "Kazakhstan", cultural: 4, natural: 3, mixed: 0 },
    { id: "064", name: "Lebanon", cultural: 7, natural: 0, mixed: 0 },
    { id: "030", name: "Mongolia", cultural: 5, natural: 2, mixed: 0 },
    { id: "054", name: "Iraq", cultural: 5, natural: 0, mixed: 1 },
    { id: "028", name: "Malaysia", cultural: 4, natural: 2, mixed: 0 },
    { id: "033", name: "Pakistan", cultural: 6, natural: 0, mixed: 0 },
    { id: "034", name: "Philippines", cultural: 3, natural: 3, mixed: 0 },
    { id: "053", name: "Syria", cultural: 6, natural: 0, mixed: 0 },
    { id: "003", name: "Azerbaijan", cultural: 4, natural: 1, mixed: 0 },
    { id: "009", name: "Cambodia", cultural: 5, natural: 0, mixed: 0 },
    { id: "057", name: "Oman", cultural: 5, natural: 0, mixed: 0 },
    { id: "041", name: "Tajikistan", cultural: 3, natural: 2, mixed: 0 },
    { id: "044", name: "Turkmenistan", cultural: 4, natural: 1, mixed: 0 },
    { id: "056", name: "Yemen", cultural: 4, natural: 1, mixed: 0 },
    { id: "013", name: "Georgia", cultural: 3, natural: 1, mixed: 0 },
    { id: "026", name: "Laos", cultural: 3, natural: 1, mixed: 0 },
    { id: "031", name: "Nepal", cultural: 2, natural: 2, mixed: 0 },
    { id: "002", name: "Armenia", cultural: 3, natural: 0, mixed: 0 },
    { id: "060", name: "Bahrain", cultural: 3, natural: 0, mixed: 0 },
    { id: "005", name: "Bangladesh", cultural: 2, natural: 1, mixed: 0 },
    { id: "025", name: "Kyrgyzstan", cultural: 2, natural: 1, mixed: 0 },
    { id: "022", name: "North Korea", cultural: 2, natural: 0, mixed: 1 },
    { id: "058", name: "United Arab Emirates", cultural: 2, natural: 1, mixed: 0 },
    { id: "001", name: "Afghanistan", cultural: 2, natural: 0, mixed: 0 },
    { id: "008", name: "Myanmar", cultural: 2, natural: 0, mixed: 0 },
    { id: "059", name: "Qatar", cultural: 1, natural: 0, mixed: 0 },
    { id: "038", name: "Singapore", cultural: 1, natural: 0, mixed: 0 },
  ],
  europe: [
    { id: "019", name: "Italy", cultural: 56, natural: 6, mixed: 0, example: "Venice and its Lagoon" },
    { id: "013", name: "France", cultural: 47, natural: 7, mixed: 2, example: "Palace and Park of Versailles" },
    { id: "014", name: "Germany", cultural: 52, natural: 3, mixed: 0, example: "Cologne Cathedral" },
    { id: "038", name: "Spain", cultural: 44, natural: 4, mixed: 2, example: "Alhambra, Generalife and Albayzín, Granada" },
    { id: "042", name: "United Kingdom", cultural: 29, natural: 5, mixed: 1, example: "Stonehenge, Avebury and Associated Sites" },
    { id: "046", name: "Russia", cultural: 22, natural: 11, mixed: 0, example: "Kremlin and Red Square, Moscow" },
    { id: "045", name: "Türkiye", cultural: 20, natural: 0, mixed: 2, example: "Historic Areas of Istanbul" },
    { id: "015", name: "Greece", cultural: 18, natural: 0, mixed: 3, example: "Acropolis, Athens" },
    { id: "031", name: "Poland", cultural: 16, natural: 2, mixed: 0, example: "Historic Centre of Kraków" },
    { id: "009", name: "Czechia", cultural: 16, natural: 1, mixed: 0, example: "Historic Centre of Prague" },
    { id: "032", name: "Portugal", cultural: 16, natural: 1, mixed: 0, example: "Monastery of the Hieronymites and Tower of Belém in Lisbon" },
    { id: "005", name: "Belgium", cultural: 15, natural: 1, mixed: 0, example: "La Grand-Place, Brussels" },
    { id: "039", name: "Sweden", cultural: 13, natural: 1, mixed: 1, example: "Hanseatic Town of Visby" },
    { id: "010", name: "Denmark", cultural: 8, natural: 5, mixed: 0, example: "Kronborg Castle" },
    { id: "029", name: "Netherlands", cultural: 12, natural: 1, mixed: 0, example: "Seventeenth-Century Canal Ring Area of Amsterdam inside the Singelgracht" },
    { id: "040", name: "Switzerland", cultural: 9, natural: 4, mixed: 0, example: "Swiss Alps Jungfrau-Aletsch" },
    { id: "003", name: "Austria", cultural: 11, natural: 1, mixed: 0, example: "Historic Centre of Vienna" },
    { id: "033", name: "Romania", cultural: 9, natural: 2, mixed: 0, example: "Danube Delta" },
    { id: "007", name: "Bulgaria", cultural: 7, natural: 3, mixed: 0, example: "Rila Monastery" },
    { id: "008", name: "Croatia", cultural: 8, natural: 2, mixed: 0, example: "Old City of Dubrovnik" },
    { id: "012", name: "Finland", cultural: 7, natural: 1, mixed: 0 },
    { id: "016", name: "Hungary", cultural: 7, natural: 1, mixed: 0 },
    { id: "030", name: "Norway", cultural: 7, natural: 1, mixed: 0 },
    { id: "036", name: "Slovakia", cultural: 6, natural: 2, mixed: 0 },
    { id: "041", name: "Ukraine", cultural: 7, natural: 1, mixed: 0 },
    { id: "006", name: "Bosnia and Herzegovina", cultural: 3, natural: 2, mixed: 0 },
    { id: "022", name: "Lithuania", cultural: 5, natural: 0, mixed: 0 },
    { id: "035", name: "Serbia", cultural: 5, natural: 0, mixed: 0 },
    { id: "037", name: "Slovenia", cultural: 3, natural: 2, mixed: 0 },
    { id: "001", name: "Albania", cultural: 2, natural: 1, mixed: 1 },
    { id: "004", name: "Belarus", cultural: 3, natural: 1, mixed: 0 },
    { id: "028", name: "Montenegro", cultural: 3, natural: 1, mixed: 0 },
    { id: "044", name: "Cyprus", cultural: 3, natural: 0, mixed: 0 },
    { id: "017", name: "Iceland", cultural: 1, natural: 2, mixed: 0 },
    { id: "020", name: "Latvia", cultural: 3, natural: 0, mixed: 0 },
    { id: "025", name: "Malta", cultural: 3, natural: 0, mixed: 0 },
    { id: "011", name: "Estonia", cultural: 2, natural: 0, mixed: 0 },
    { id: "018", name: "Ireland", cultural: 2, natural: 0, mixed: 0 },
    { id: "024", name: "North Macedonia", cultural: 0, natural: 1, mixed: 1 },
    { id: "043", name: "Vatican City", cultural: 2, natural: 0, mixed: 0 },
    { id: "002", name: "Andorra", cultural: 1, natural: 0, mixed: 0 },
    { id: "023", name: "Luxembourg", cultural: 1, natural: 0, mixed: 0 },
    { id: "026", name: "Moldova", cultural: 1, natural: 0, mixed: 0 },
    { id: "034", name: "San Marino", cultural: 1, natural: 0, mixed: 0 },
  ],
  northamerica: [
    { id: "016", name: "Mexico", cultural: 28, natural: 6, mixed: 2, example: "Pre-Hispanic City of Chichen-Itza" },
    { id: "023", name: "United States", cultural: 13, natural: 13, mixed: 1, example: "Grand Canyon National Park" },
    { id: "005", name: "Canada", cultural: 10, natural: 11, mixed: 1, example: "Canadian Rocky Mountain Parks" },
    { id: "007", name: "Cuba", cultural: 7, natural: 2, mixed: 0, example: "Old Havana and its Fortification System" },
    { id: "018", name: "Panama", cultural: 2, natural: 3, mixed: 0 },
    { id: "006", name: "Costa Rica", cultural: 1, natural: 3, mixed: 0 },
    { id: "012", name: "Guatemala", cultural: 3, natural: 0, mixed: 1 },
    { id: "014", name: "Honduras", cultural: 1, natural: 1, mixed: 0 },
    { id: "015", name: "Jamaica", cultural: 1, natural: 0, mixed: 1 },
    { id: "017", name: "Nicaragua", cultural: 2, natural: 0, mixed: 0 },
    { id: "001", name: "Antigua and Barbuda", cultural: 1, natural: 0, mixed: 0 },
    { id: "003", name: "Barbados", cultural: 1, natural: 0, mixed: 0 },
    { id: "004", name: "Belize", cultural: 0, natural: 1, mixed: 0 },
    { id: "008", name: "Dominica", cultural: 0, natural: 1, mixed: 0 },
    { id: "009", name: "Dominican Republic", cultural: 1, natural: 0, mixed: 0 },
    { id: "010", name: "El Salvador", cultural: 1, natural: 0, mixed: 0 },
    { id: "013", name: "Haiti", cultural: 1, natural: 0, mixed: 0 },
    { id: "019", name: "Saint Kitts and Nevis", cultural: 1, natural: 0, mixed: 0 },
    { id: "020", name: "Saint Lucia", cultural: 0, natural: 1, mixed: 0 },
  ],
  southamerica: [
    { id: "003", name: "Brazil", cultural: 16, natural: 9, mixed: 1, example: "Rio de Janeiro: Carioca Landscapes between the Mountain and the Sea" },
    { id: "011", name: "Peru", cultural: 9, natural: 2, mixed: 2, example: "Historic Sanctuary of Machu Picchu" },
    { id: "001", name: "Argentina", cultural: 7, natural: 5, mixed: 0, example: "Los Glaciares National Park" },
    { id: "005", name: "Colombia", cultural: 6, natural: 2, mixed: 1, example: "Port, Fortresses and Group of Monuments, Cartagena" },
    { id: "002", name: "Bolivia", cultural: 6, natural: 1, mixed: 0 },
    { id: "004", name: "Chile", cultural: 7, natural: 0, mixed: 0 },
    { id: "006", name: "Ecuador", cultural: 3, natural: 2, mixed: 0 },
    { id: "012", name: "Suriname", cultural: 2, natural: 1, mixed: 0 },
    { id: "013", name: "Uruguay", cultural: 3, natural: 0, mixed: 0 },
    { id: "014", name: "Venezuela", cultural: 2, natural: 1, mixed: 0 },
    { id: "010", name: "Paraguay", cultural: 1, natural: 0, mixed: 0 },
  ],
  oceania: [
    { id: "001", name: "Australia", cultural: 5, natural: 12, mixed: 4, example: "Great Barrier Reef" },
    { id: "007", name: "New Zealand", cultural: 0, natural: 2, mixed: 1 },
    { id: "002", name: "Fiji", cultural: 1, natural: 0, mixed: 0 },
    { id: "003", name: "Kiribati", cultural: 0, natural: 1, mixed: 0 },
    { id: "004", name: "Marshall Islands", cultural: 1, natural: 0, mixed: 0 },
    { id: "005", name: "Micronesia", cultural: 1, natural: 0, mixed: 0 },
    { id: "008", name: "Palau", cultural: 0, natural: 0, mixed: 1 },
    { id: "009", name: "Papua New Guinea", cultural: 1, natural: 0, mixed: 0 },
    { id: "011", name: "Solomon Islands", cultural: 0, natural: 1, mixed: 0 },
    { id: "014", name: "Vanuatu", cultural: 1, natural: 0, mixed: 0 },
  ],
};
