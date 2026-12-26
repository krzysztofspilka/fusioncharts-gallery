/**
 * How the economies and the emissions of 92 big city areas changed from 2001 to 2022, or to 2021 in Japan.
 *
 * From the OECD Regions, cities and local areas database (CC BY 4.0): https://oe.cd/geostats. It has every city area with
 * 1.5 million people or more for which it gives the size of the economy in both years. A city area is the city and the
 * towns whose people commute to it. The economy is gross domestic product after inflation. The emissions are greenhouse
 * gases released inside the area, without planes and ships, which the OECD reads from the maps of the European
 * Commission's EDGAR database.
 *
 * Checks: the US Bureau of Economic Analysis has New York's economy up 41% (45% here) and that of St. Louis up 28%
 * (29%). The County of Stockholm counts 51% fewer emissions than in 1990, and so does the OECD.
 */
export type Region = "europe" | "us" | "other";

/** City, region, change of the economy in percent, change of the emissions in percent. */
export const CITIES: readonly (readonly [name: string, region: Region, economy: number, emissions: number])[] = [
  ["Leeds", "europe", 35, -67], ["St. Louis", "us", 29, -61], ["Helsinki", "europe", 33, -48], ["Birmingham", "europe", 24, -46], ["Stockholm", "europe", 67, -46],
  ["Copenhagen", "europe", 61, -44], ["Düsseldorf", "europe", 14, -44], ["Ruhr area", "europe", 18, -41], ["Nuremberg", "europe", 27, -41], ["Frankfurt", "europe", 11, -40],
  ["Amsterdam", "europe", 47, -39], ["Atlanta", "us", 62, -39], ["Kansas City", "us", 47, -38], ["Cincinnati", "us", 48, -37], ["Sofia", "europe", 182, -36],
  ["London", "europe", 49, -35], ["Berlin", "europe", 47, -34], ["Marseille", "europe", 83, -33], ["Liverpool", "europe", 36, -33], ["Detroit", "us", 5, -32],
  ["Paris", "europe", 29, -32], ["Glasgow", "europe", 30, -32], ["Lyon", "europe", 42, -31], ["Lille", "europe", 27, -30], ["Stuttgart", "europe", 17, -28],
  ["Sendai", "other", 13, -27], ["Manchester", "europe", 43, -27], ["Athens", "europe", 12, -26], ["Chicago", "us", 33, -25], ["Fukuoka", "other", 14, -25],
  ["Hamburg", "europe", 27, -24], ["Cleveland", "us", 23, -22], ["Porto", "europe", 16, -21], ["Tokyo", "other", 21, -20], ["Sapporo", "other", 4, -20],
  ["Rotterdam", "europe", 40, -19], ["Toulouse", "europe", 54, -19], ["Madrid", "europe", 46, -19], ["Lisbon", "europe", 14, -18], ["Munich", "europe", 36, -18],
  ["Bucharest", "europe", 194, -18], ["Minneapolis", "us", 46, -18], ["Vienna", "europe", 31, -18], ["Osaka", "other", 9, -17], ["Dublin", "europe", 198, -16],
  ["Nagoya", "other", 22, -16], ["Cologne", "europe", 19, -15], ["Warsaw", "europe", 148, -15], ["Rome", "europe", 8, -14], ["Washington, DC", "us", 57, -13],
  ["Naples", "europe", -5, -13], ["Houston", "us", 90, -13], ["Budapest", "europe", 87, -13], ["Tampa", "us", 53, -12], ["Seville", "europe", 34, -12],
  ["Philadelphia", "us", 38, -10], ["New York", "us", 45, -10], ["Jacksonville", "us", 76, -10], ["Charlotte", "us", 99, -6], ["Boston", "us", 55, -5],
  ["Valencia", "europe", 26, -5], ["Milan", "europe", 25, -4], ["Barcelona", "europe", 30, -4], ["Auckland", "other", 93, -3], ["Prague", "europe", 96, -2],
  ["Seattle", "us", 104, -1], ["Los Angeles", "us", 56, 0], ["Miami", "us", 72, 0], ["Indianapolis", "us", 61, 1], ["Portland", "us", 66, 3],
  ["San Francisco", "us", 97, 5], ["Nashville", "us", 117, 6], ["Denver", "us", 70, 7], ["Salt Lake City", "us", 120, 7], ["Milwaukee", "us", 21, 9],
  ["Daegu", "other", 73, 10], ["Columbus", "us", 58, 11], ["Dallas", "us", 90, 11], ["New Haven", "us", 15, 12], ["Gwangju", "other", 103, 12],
  ["Austin", "us", 157, 14], ["Sacramento", "us", 61, 16], ["San Diego", "us", 63, 18], ["Daejeon", "other", 106, 21], ["Raleigh", "us", 127, 21],
  ["San Antonio", "us", 96, 21], ["Las Vegas", "us", 83, 22], ["Orlando", "us", 96, 23], ["Turin", "europe", -4, 24], ["Busan", "other", 73, 29],
  ["Seoul", "other", 120, 43], ["Phoenix", "us", 86, 51],
];

/** Tons of greenhouse gases per person in 2024. */
export const PER_PERSON = [
  { city: "Stockholm", tons: 1.4 },
  { city: "Barcelona", tons: 2.2 },
  { city: "Copenhagen", tons: 2.2 },
  { city: "Madrid", tons: 2.3 },
  { city: "Paris", tons: 2.5 },
  { city: "London", tons: 2.6 },
  { city: "Tokyo", tons: 3.4 },
  { city: "Berlin", tons: 4.5 },
  { city: "Seoul", tons: 4.5 },
  { city: "New York", tons: 5.5 },
  { city: "Los Angeles", tons: 7 },
  { city: "Chicago", tons: 10.6 },
  { city: "Houston", tons: 11.1 },
] as const;
