/** Electricity made by solar panels each year, in terawatt-hours. Source: Ember, checked against IRENA. */
export const YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];

export interface Country {
  name: string;
  /** Its two-letter country code. */
  code: string;
  twh: number[];
}

export const SOLAR: Country[] = [
  { name: "China", code: "CN", twh: [23.5, 39.5, 66.5, 117.8, 176.9, 224, 261.1, 327, 427.3, 584.2, 839] },
  { name: "United States", code: "US", twh: [28.9, 39, 54.9, 77.3, 93.4, 106.9, 130.7, 164.4, 205.1, 238.9, 303.8] },
  { name: "Japan", code: "JP", twh: [23.5, 34.5, 43.3, 53.5, 61.2, 67.4, 75.7, 84.2, 91.1, 96.4, 96.8] },
  { name: "Germany", code: "DE", twh: [35.5, 38.1, 37.6, 38.8, 44.3, 45.2, 49.5, 49.3, 60.3, 63.9, 74.1] },
  { name: "Brazil", code: "BR", twh: [0, 0.1, 0.1, 0.8, 3.5, 6.7, 10.7, 16.8, 30.1, 50.6, 70.7] },
  { name: "Spain", code: "ES", twh: [13.7, 13.9, 13.6, 14.4, 12.7, 15.1, 20.7, 27.1, 35.7, 48.6, 58.3] },
  { name: "Italy", code: "IT", twh: [22.3, 22.9, 22.1, 24.4, 22.7, 23.7, 24.9, 25, 28.1, 30.7, 36] },
  { name: "France", code: "FR", twh: [6.4, 7.8, 8.7, 8.9, 11.2, 12, 13.1, 15.3, 19.3, 22.6, 25.1] },
];

export const LAST_YEAR = YEARS[YEARS.length - 1];

export const solarIn = (country: string) => SOLAR.find((item) => item.name === country) ?? SOLAR[0];
