/**
 * People who got the right to live in the United States for good (lawful permanent residents), from the Office of
 * Homeland Security Statistics' Yearbook of Immigration Statistics: https://ohss.dhs.gov/topics/immigration/yearbook.
 * A work of the US government, so it is in the public domain.
 */
export const DECADES = ["1820s", "1830s", "1840s", "1850s", "1860s", "1870s", "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020 to 24"];

/**
 * Where they came from, as a share of each decade's total. The decades to the 2010s are from Table 2 of the 2022
 * edition, by country of last residence (before 1906, of origin). The last column adds up 2020 to 2024 from Table 3 of
 * the 2024 edition, by country of birth, because the last residence is missing for a third of the people of 2024.
 */
export const ORIGINS = {
  /** Ireland, the United Kingdom, Germany, France, the Low Countries, Switzerland and the Nordic countries. */
  NorthwestEurope: [74.7, 77.5, 95.6, 92.4, 89, 75.8, 72.6, 50.4, 22.1, 17.5, 30, 37, 42.5, 40.5, 19.7, 6.8, 5.5, 4.2, 4.1, 3, 2.3],
  /** The rest of Europe, and all of the Russian Empire and the Soviet Union. */
  SouthEastEurope: [2.9, 1.1, 0.3, 0.8, 1.4, 6.3, 15.7, 46.4, 70.2, 61, 29.6, 26.6, 12.6, 15.7, 15.6, 12.6, 5.2, 9.6, 9, 5.5, 4.9],
  Americas: [7.5, 5.9, 3.5, 3, 6.3, 12.6, 10.1, 1, 3.4, 16.9, 37, 32.9, 38.3, 36.9, 52.1, 44.8, 43.2, 52.6, 43.1, 41.7, 46],
  Asia: [0, 0, 0, 1.3, 2.6, 4.9, 1.4, 1.7, 3.7, 4.2, 3, 2.8, 4, 5.4, 11.2, 33.1, 38.3, 29.3, 33.7, 38.2, 37.1],
  AfricaOceania: [0, 0, 0, 0, 0, 0.3, 0.2, 0.1, 0.2, 0.3, 0.4, 0.8, 2.4, 1, 1.5, 2.6, 2.9, 4.1, 8, 10.3, 9.6],
  NotRecorded: [14.9, 15.5, 0.5, 2.5, 0.7, 0, 0, 0.4, 0.4, 0, 0, 0, 0, 0.5, 0, 0, 4.9, 0.3, 2.1, 1.3, 0.1],
} as const satisfies Record<string, readonly number[]>;

export const FIRST = 1820;
export const LAST = 2025;

/**
 * New permanent residents per 1,000 people in the country, each fiscal year. Counts from Table 1 of the 2024 edition,
 * which ends in 2024. Population from the Census Bureau: its yearly estimates since 1900, and before that its counts
 * every ten years with even growth in between.
 */
export const PACE: readonly (number | null)[] = [0.9, 0.9, 0.7, 0.6, 0.7, 0.9, 0.9, 1.6, 2.3, 1.8, 1.8, 1.7, 4.4, 4.2, 4.5, 3.1, 5, 5.1, 2.4, 4.1, 4.9, 4.6, 5.8, 2.8, 4.1, 5.7, 7.5, 11.1, 10.4, 13.2, 16, 15.9, 15.1, 14.5, 16.3, 7.4, 7.2, 8.8, 4.2, 4, 4.9, 2.9, 2.8, 5.3, 5.7, 7.1, 9, 8.7, 3.8, 9.3, 10, 8.1, 10, 11, 7.3, 5.2, 3.8, 3.1, 2.9, 3.6, 9.1, 13, 15, 11.2, 9.4, 7, 5.8, 8.3, 9.1, 7.2, 7.2, 8.7, 8.9, 6.6, 4.2, 3.7, 4.9, 3.2, 3.1, 4.2, 5.9, 6.3, 8.2, 10.6, 9.9, 12.2, 12.9, 14.8, 8.8, 8.3, 11.3, 9.4, 8.8, 12.3, 12.3, 3.2, 2.9, 2.9, 1.1, 1.4, 4, 7.4, 2.8, 4.7, 6.2, 2.5, 2.6, 2.8, 2.5, 2.3, 2, 0.8, 0.3, 0.2, 0.2, 0.3, 0.3, 0.4, 0.5, 0.6, 0.5, 0.4, 0.2, 0.2, 0.2, 0.3, 0.8, 1, 1.2, 1.3, 1.6, 1.3, 1.7, 1.1, 1.3, 1.4, 1.9, 1.9, 1.4, 1.5, 1.5, 1.5, 1.5, 1.6, 1.5, 1.5, 1.6, 1.8, 2.3, 1.8, 1.8, 1.8, 1.8, 1.9, 1.8, 1.8, 2.3, 2.1, 2.6, 1.8, 2.3, 2.6, 2.3, 2.4, 2.3, 2.4, 2.5, 2.5, 2.6, 4.4, 6.2, 7.2, 3.8, 3.5, 3.1, 2.7, 3.5, 3, 2.4, 2.4, 3, 3.7, 3.7, 2.4, 3.3, 3.8, 4.2, 3.5, 3.6, 3.7, 3.4, 3.4, 3.3, 3.1, 3.2, 3.3, 3.6, 3.4, 3.3, 3.1, 2.1, 2.2, 3, 3.5, 4, null];

/**
 * Everyone who came minus everyone who left, whatever their papers, per 1,000 people, from 2023 to 2025. Estimates of
 * the Congressional Budget Office (3.5, 2.3 and 0.41 million people): https://www.cbo.gov/publication/61994.
 */
export const NET_2023 = [10.4, 6.8, 1.2];
