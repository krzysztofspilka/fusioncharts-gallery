/**
 * Geography for the Outbreak time-lapse: the countries the model follows, where their case
 * circles sit on the FusionMaps `worldwithcountries` map, and how strongly travel links them.
 *
 * The world map is a Miller cylindrical projection. `project` turns latitude and longitude
 * into the map's own units, fitted to its coastlines: good to a few units at map scale.
 * Populations are rounded real-world figures; every case number in the example is fictional.
 */

export const WORLD_ALIAS = "worldwithcountries";

/**
 * The world map's own space is 2560 by 1120 units, but land ends near x = 2140: the rest is
 * open Pacific. The page draws the map a little wider than its box and clips that strip, so
 * the continents fill the width.
 */
const WORLD_BASE: [w: number, h: number] = [2560, 1120];
const WORLD_VISIBLE_W = 2140;

/** Chart size that shows the land at `width` pixels wide. */
export function worldSize(width: number): { chartWidth: number; height: number } {
  const chartWidth = Math.round((width * WORLD_BASE[0]) / WORLD_VISIBLE_W);
  return { chartWidth, height: Math.ceil((chartWidth * WORLD_BASE[1]) / WORLD_BASE[0]) + 2 };
}

const RAD = Math.PI / 180;

function project(lat: number, lon: number): { x: number; y: number } {
  return { x: 1007.1 + 5.889 * lon, y: 726.8 - 424.75 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD)) };
}

export type Region = "ea" | "sea" | "sa" | "ca" | "me" | "eu" | "af" | "na" | "la" | "oc";

export interface Country {
  /** Entity id on the `worldwithcountries` map. */
  id: string;
  name: string;
  /** Short name for the bar chart. */
  short: string;
  /** Where the case circle sits: the population centre, not always the capital. */
  lat: number;
  lon: number;
  /** Population, millions. */
  pop: number;
  region: Region;
  /** Share of international travel, 0 to 1. */
  hub: number;
  /** FusionMaps alias of the country's own map, for the drill-down. */
  alias: string | null;
  /** Map position, filled in below. */
  x: number;
  y: number;
}

type Row = [id: string, name: string, short: string, lat: number, lon: number, pop: number, region: Region, hub: number, alias: string | null];

const ROWS: Row[] = [
  ["101", "China", "China", 33.5, 112, 1410, "ea", 0.85, "china"],
  ["107", "Japan", "Japan", 35.7, 139.2, 124, "ea", 0.8, "japan"],
  ["110", "South Korea", "S. Korea", 36.8, 127.6, 51.7, "ea", 0.75, "southkorea"],
  ["114", "Mongolia", "Mongolia", 47.9, 106.9, 3.4, "ea", 0.15, "mongolia"],
  ["119", "Singapore", "Singapore", 1.35, 103.8, 5.9, "sea", 1, "singapore"],
  ["113", "Malaysia", "Malaysia", 3.6, 101.9, 34, "sea", 0.6, "malaysia"],
  ["105", "Indonesia", "Indonesia", -6.6, 107.4, 279, "sea", 0.55, "indonesia"],
  ["122", "Thailand", "Thailand", 14.6, 100.9, 71.7, "sea", 0.7, "thailand"],
  ["125", "Vietnam", "Vietnam", 16.2, 107.2, 100, "sea", 0.5, "vietnam"],
  ["117", "Philippines", "Philippines", 13.4, 121.8, 117, "sea", 0.55, "philippines"],
  ["100", "Cambodia", "Cambodia", 12.2, 104.9, 17, "sea", 0.25, "cambodia"],
  ["112", "Laos", "Laos", 18.6, 102.9, 7.6, "sea", 0.15, "laos"],
  ["99", "Myanmar", "Myanmar", 19.8, 96.1, 54, "sea", 0.2, "burma"],
  ["104", "India", "India", 22.8, 79.2, 1440, "sa", 0.7, "india"],
  ["116", "Pakistan", "Pakistan", 30.4, 70.6, 245, "sa", 0.4, "pakistan"],
  ["96", "Bangladesh", "Bangladesh", 23.8, 90.3, 173, "sa", 0.35, "bangladesh"],
  ["120", "Sri Lanka", "Sri Lanka", 7.6, 80.7, 22, "sa", 0.3, "srilanka"],
  ["115", "Nepal", "Nepal", 28.2, 84.1, 30.9, "sa", 0.2, "nepal"],
  ["93", "Afghanistan", "Afghanistan", 34.2, 66.4, 42, "ca", 0.1, "afghanistan"],
  ["108", "Kazakhstan", "Kazakhstan", 48.2, 67.5, 20, "ca", 0.25, "kazakhstan"],
  ["124", "Uzbekistan", "Uzbekistan", 41.2, 64.4, 36, "ca", 0.2, "uzbekistan"],
  ["200", "United Arab Emirates", "UAE", 24.2, 54.6, 10, "me", 0.95, "uae"],
  ["198", "Saudi Arabia", "Saudi Arabia", 24.2, 45.1, 33, "me", 0.5, "saudiarabia"],
  ["197", "Qatar", "Qatar", 25.3, 51.2, 2.7, "me", 0.75, "qatar"],
  ["106", "Iran", "Iran", 33.1, 53.7, 90, "me", 0.35, "iran"],
  ["191", "Iraq", "Iraq", 33.2, 43.7, 45, "me", 0.25, "iraq"],
  ["192", "Israel", "Israel", 31.5, 34.9, 9.8, "me", 0.5, "israel"],
  ["193", "Jordan", "Jordan", 31.2, 36.5, 11.3, "me", 0.3, "jordan"],
  ["195", "Lebanon", "Lebanon", 33.9, 35.9, 5.4, "me", 0.3, "lebanon"],
  ["194", "Kuwait", "Kuwait", 29.3, 47.6, 4.3, "me", 0.4, "kuwait"],
  ["196", "Oman", "Oman", 21.5, 57, 4.6, "me", 0.3, "oman"],
  ["173", "Turkey", "Turkey", 39.2, 33.5, 85.5, "eu", 0.8, "turkey"],
  ["170", "United Kingdom", "UK", 52.6, -1.6, 68, "eu", 0.95, "uk"],
  ["141", "France", "France", 46.6, 2.4, 68, "eu", 0.9, "france"],
  ["142", "Germany", "Germany", 51, 10.3, 84, "eu", 0.95, "germany"],
  ["147", "Italy", "Italy", 42.8, 12.6, 59, "eu", 0.8, "italy"],
  ["166", "Spain", "Spain", 40.2, -3.6, 48, "eu", 0.85, "spain"],
  ["160", "Portugal", "Portugal", 39.6, -8.1, 10.4, "eu", 0.6, "portugal"],
  ["157", "Netherlands", "Netherlands", 52.2, 5.4, 17.9, "eu", 0.9, "netherlands"],
  ["133", "Belgium", "Belgium", 50.6, 4.6, 11.8, "eu", 0.7, "belgium"],
  ["168", "Switzerland", "Switzerland", 46.8, 8.2, 8.9, "eu", 0.75, "switzerland"],
  ["131", "Austria", "Austria", 47.6, 14.4, 9.1, "eu", 0.6, "austria"],
  ["159", "Poland", "Poland", 52.1, 19.4, 37, "eu", 0.55, "poland"],
  ["137", "Czech Republic", "Czechia", 49.8, 15.5, 10.9, "eu", 0.5, "czechrepublic"],
  ["167", "Sweden", "Sweden", 60.6, 15.2, 10.5, "eu", 0.55, "sweden"],
  ["158", "Norway", "Norway", 60.9, 9.2, 5.5, "eu", 0.5, "norway"],
  ["138", "Denmark", "Denmark", 55.9, 9.4, 5.9, "eu", 0.6, "denmark"],
  ["140", "Finland", "Finland", 62.4, 25.9, 5.6, "eu", 0.45, "finland"],
  ["146", "Ireland", "Ireland", 53.2, -7.9, 5.3, "eu", 0.65, "ireland"],
  ["143", "Greece", "Greece", 39.3, 22, 10.3, "eu", 0.55, "greece"],
  ["144", "Hungary", "Hungary", 47.2, 19.4, 9.6, "eu", 0.45, "hungary"],
  ["161", "Romania", "Romania", 45.9, 24.9, 19, "eu", 0.45, "romania"],
  ["135", "Bulgaria", "Bulgaria", 42.7, 25.3, 6.4, "eu", 0.35, "bulgaria"],
  ["163", "Serbia", "Serbia", 44, 20.9, 6.6, "eu", 0.35, "serbia"],
  ["136", "Croatia", "Croatia", 45.3, 15.8, 3.9, "eu", 0.35, "croatia"],
  ["169", "Ukraine", "Ukraine", 49, 31.4, 37, "eu", 0.35, "ukraine"],
  ["132", "Belarus", "Belarus", 53.6, 28, 9.1, "eu", 0.25, "belarus"],
  ["118", "Russia", "Russia", 56.2, 42, 144, "eu", 0.6, "russia"],
  ["164", "Slovakia", "Slovakia", 48.7, 19.6, 5.4, "eu", 0.35, "slovakia"],
  ["150", "Lithuania", "Lithuania", 55.2, 23.9, 2.9, "eu", 0.3, "lithuania"],
  ["148", "Latvia", "Latvia", 56.9, 24.6, 1.9, "eu", 0.3, "latvia"],
  ["139", "Estonia", "Estonia", 58.7, 25.5, 1.4, "eu", 0.3, "estonia"],
  ["165", "Slovenia", "Slovenia", 46.1, 14.8, 2.1, "eu", 0.3, "slovenia"],
  ["145", "Iceland", "Iceland", 64.9, -18.6, 0.39, "eu", 0.35, "iceland"],
  ["151", "Luxembourg", "Luxembourg", 49.8, 6.1, 0.67, "eu", 0.45, "luxembourg"],
  ["53", "Egypt", "Egypt", 28.8, 30.8, 114, "af", 0.5, "egypt"],
  ["69", "Morocco", "Morocco", 32.2, -6.6, 37.8, "af", 0.45, "morocco"],
  ["39", "Algeria", "Algeria", 33.8, 3.2, 45.6, "af", 0.3, "algeria"],
  ["85", "Tunisia", "Tunisia", 34.6, 9.6, 12.4, "af", 0.35, "tunisia"],
  ["64", "Libya", "Libya", 29.5, 16.8, 7, "af", 0.15, "libya"],
  ["73", "Nigeria", "Nigeria", 9.3, 8.1, 228, "af", 0.45, "nigeria"],
  ["58", "Ghana", "Ghana", 7.4, -1.2, 34, "af", 0.35, "ghana"],
  ["76", "Senegal", "Senegal", 14.5, -14.6, 18, "af", 0.3, "senegal"],
  ["50", "Ivory Coast", "Ivory Coast", 7.6, -5.6, 31, "af", 0.3, "cotedivoire"],
  ["45", "Cameroon", "Cameroon", 5.4, 12.2, 29, "af", 0.25, "cameroon"],
  ["67", "Mali", "Mali", 15.6, -4.2, 23, "af", 0.12, "mali"],
  ["43", "Burkina Faso", "Burkina Faso", 12.3, -1.6, 23, "af", 0.12, "burkinafaso"],
  ["72", "Niger", "Niger", 16.4, 8.4, 27, "af", 0.08, "niger"],
  ["48", "Chad", "Chad", 14.6, 18.6, 18, "af", 0.08, "chad"],
  ["81", "Sudan", "Sudan", 15.6, 30.3, 50, "af", 0.15, "sudan"],
  ["56", "Ethiopia", "Ethiopia", 8.9, 39.6, 129, "af", 0.5, "ethiopia"],
  ["61", "Kenya", "Kenya", 0.2, 37.6, 56, "af", 0.5, "kenya"],
  ["86", "Uganda", "Uganda", 1.4, 32.4, 49, "af", 0.25, "uganda"],
  ["74", "Rwanda", "Rwanda", -1.95, 29.9, 14, "af", 0.25, "rwanda"],
  ["83", "Tanzania", "Tanzania", -6.3, 35, 68, "af", 0.3, "tanzania"],
  ["51", "DR Congo", "DR Congo", -3.2, 23.4, 109, "af", 0.15, "democraticrepublicofcongo"],
  ["40", "Angola", "Angola", -11.6, 17.6, 37, "af", 0.2, "angola"],
  ["88", "Zambia", "Zambia", -13.5, 27.9, 21, "af", 0.15, "zambia"],
  ["66", "Malawi", "Malawi", -13.4, 34, 21, "af", 0.12, "malawi"],
  ["70", "Mozambique", "Mozambique", -17.9, 35.4, 34, "af", 0.15, "mozambique"],
  ["89", "Zimbabwe", "Zimbabwe", -19.2, 29.8, 16.7, "af", 0.15, "zimbabwe"],
  ["65", "Madagascar", "Madagascar", -19.4, 46.7, 31, "af", 0.15, "madagascar"],
  ["71", "Namibia", "Namibia", -22.4, 17.4, 2.6, "af", 0.15, "namibia"],
  ["42", "Botswana", "Botswana", -22.3, 24.5, 2.7, "af", 0.15, "botswana"],
  ["80", "South Africa", "South Africa", -28.6, 25.6, 63, "af", 0.6, "southafrica"],
  ["23", "United States", "US", 39, -97, 340, "na", 1, "usa"],
  ["05", "Canada", "Canada", 53.5, -102, 41, "na", 0.8, "canada"],
  ["16", "Mexico", "Mexico", 22.6, -101.8, 130, "la", 0.65, "mexico"],
  ["12", "Guatemala", "Guatemala", 15.6, -90.3, 18, "la", 0.25, "guatemala"],
  ["14", "Honduras", "Honduras", 14.8, -86.6, 10.6, "la", 0.2, "honduras"],
  ["10", "El Salvador", "El Salvador", 13.7, -88.9, 6.3, "la", 0.2, "elsalvador"],
  ["17", "Nicaragua", "Nicaragua", 12.8, -85.1, 7, "la", 0.15, "nicaragua"],
  ["06", "Costa Rica", "Costa Rica", 9.9, -84.1, 5.2, "la", 0.3, "costarica"],
  ["18", "Panama", "Panama", 8.6, -80.1, 4.5, "la", 0.55, "panama"],
  ["07", "Cuba", "Cuba", 21.8, -79.4, 11, "la", 0.25, "cuba"],
  ["09", "Dominican Republic", "Dominican Rep.", 18.8, -70.4, 11.3, "la", 0.35, "dominicanrepublic"],
  ["13", "Haiti", "Haiti", 19, -72.6, 11.8, "la", 0.1, "haiti"],
  ["15", "Jamaica", "Jamaica", 18.1, -77.3, 2.8, "la", 0.3, "jamaica"],
  ["22", "Trinidad and Tobago", "Trinidad", 10.5, -61.3, 1.5, "la", 0.25, "trinidadandtobago"],
  ["29", "Colombia", "Colombia", 4.6, -74.2, 52.7, "la", 0.5, "colombia"],
  ["38", "Venezuela", "Venezuela", 7.6, -66.2, 28.3, "la", 0.25, "venezuela"],
  ["30", "Ecuador", "Ecuador", -1.4, -78.4, 18.2, "la", 0.3, "ecuador"],
  ["35", "Peru", "Peru", -9.6, -75.2, 34.4, "la", 0.4, "peru"],
  ["26", "Bolivia", "Bolivia", -16.6, -64.8, 12.4, "la", 0.2, "bolivia"],
  ["27", "Brazil", "Brazil", -14.6, -48.6, 216, "la", 0.7, "brazil"],
  ["34", "Paraguay", "Paraguay", -23.3, -58.2, 6.9, "la", 0.2, "paraguay"],
  ["37", "Uruguay", "Uruguay", -32.7, -56, 3.4, "la", 0.3, "uruguay"],
  ["25", "Argentina", "Argentina", -33.2, -63.4, 46, "la", 0.5, "argentina"],
  ["28", "Chile", "Chile", -33.6, -70.8, 19.7, "la", 0.45, "chile"],
  ["175", "Australia", "Australia", -28.6, 142.8, 27, "oc", 0.7, "australia"],
  ["181", "New Zealand", "New Zealand", -40.6, 174.4, 5.2, "oc", 0.45, "newzealand"],
  ["183", "Papua New Guinea", "PNG", -6.4, 145.2, 10.3, "oc", 0.12, "papuanewguinea"],
  ["176", "Fiji", "Fiji", -17.8, 178.1, 0.93, "oc", 0.2, "fiji"],
];

export const COUNTRIES: Country[] = ROWS.map(([id, name, short, lat, lon, pop, region, hub, alias]) => {
  const p = project(lat, lon);
  return { id, name, short, lat, lon, pop, region, hub, alias, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
});

export const COUNTRY_INDEX: Record<string, number> = Object.fromEntries(COUNTRIES.map((c, i) => [c.id, i]));

const indexOf = (name: string) => COUNTRIES.findIndex((c) => c.name === name);

/** Where the outbreak begins: one city, a busy travel hub. */
export const ORIGIN = { country: indexOf("Singapore"), city: "Singapore" };

/** Where the scenario's variant is first identified. */
export const VARIANT_HUB = { country: indexOf("Germany"), city: "Frankfurt", lat: 50.11, lon: 8.68 };

/** Regions that trade a lot of travellers. */
const NEAR: [Region, Region][] = [
  ["ea", "sea"],
  ["sea", "sa"],
  ["sea", "oc"],
  ["sa", "me"],
  ["sa", "ca"],
  ["ca", "eu"],
  ["me", "eu"],
  ["me", "af"],
  ["eu", "af"],
  ["eu", "na"],
  ["na", "la"],
  ["eu", "la"],
  ["ea", "na"],
];

function affinity(a: Region, b: Region): number {
  if (a === b) return 2.6;
  return NEAR.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? 1.3 : 0.7;
}

function distanceKm(a: Country, b: Country): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLon = (b.lon - a.lon) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Travel between every pair of countries, a simple gravity model. TRAVEL[a][b] is symmetric. */
export const TRAVEL: number[][] = COUNTRIES.map((a, i) =>
  COUNTRIES.map((b, j) => {
    if (i === j) return 0;
    const size = Math.pow(a.pop * b.pop, 0.12);
    return (a.hub * b.hub * affinity(a.region, b.region) * size) / (1 + distanceKm(a, b) / 2500);
  }),
);
