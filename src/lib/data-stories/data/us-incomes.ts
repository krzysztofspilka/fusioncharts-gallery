/**
 * What households in the United States earn in a year, before taxes, from the Census Bureau. A work of the US government,
 * so it is in the public domain. Every household is lined up by income and the line is cut into five equal parts; each
 * number is the average income of one part.
 */

/**
 * The country in 1967 and in 2025, both in the prices of 2025. From Table H-3 of the Current Population Survey:
 * https://www.census.gov/data/tables/time-series/demo/income-poverty/historical-income-households.html.
 */
export const FIFTHS = [
  { fifth: "Lowest fifth", then: 12600, now: 19100 },
  { fifth: "Second", then: 34900, now: 51700 },
  { fifth: "Middle", then: 55710, now: 88250 },
  { fifth: "Fourth", then: 77950, now: 142500 },
  { fifth: "Highest fifth", then: 140300, now: 331800 },
] as const;

/**
 * Each state's id on the map, its name, and the average income of its lowest and its highest fifth in 2025. From Table
 * B19081 of the American Community Survey, another survey than the one above. For the whole country it gives 17,551 and
 * 306,210 dollars, which is 17.4 to 1, as in the table above.
 */
export const STATES: readonly (readonly [id: string, name: string, lowest: number, highest: number])[] = [
  ["AL", "Alabama", 13110, 238986],
  ["AK", "Alaska", 22686, 296391],
  ["AZ", "Arizona", 18120, 281883],
  ["AR", "Arkansas", 13783, 236451],
  ["CA", "California", 19800, 377891],
  ["CO", "Colorado", 21694, 331601],
  ["CT", "Connecticut", 20914, 382911],
  ["DE", "Delaware", 20652, 284078],
  ["DC", "District of Columbia", 12982, 422481],
  ["FL", "Florida", 17619, 296879],
  ["GA", "Georgia", 17373, 285181],
  ["HI", "Hawaii", 23808, 339682],
  ["ID", "Idaho", 20036, 262761],
  ["IL", "Illinois", 17071, 303830],
  ["IN", "Indiana", 17540, 241158],
  ["IA", "Iowa", 17795, 247594],
  ["KS", "Kansas", 19450, 259869],
  ["KY", "Kentucky", 13269, 232680],
  ["LA", "Louisiana", 11820, 234887],
  ["ME", "Maine", 18230, 269611],
  ["MD", "Maryland", 20680, 347340],
  ["MA", "Massachusetts", 19593, 385402],
  ["MI", "Michigan", 16165, 260637],
  ["MN", "Minnesota", 21561, 297498],
  ["MS", "Mississippi", 11814, 206882],
  ["MO", "Missouri", 16835, 257449],
  ["MT", "Montana", 17781, 254502],
  ["NE", "Nebraska", 19618, 267989],
  ["NV", "Nevada", 18750, 291117],
  ["NH", "New Hampshire", 24861, 332062],
  ["NJ", "New Jersey", 22684, 381474],
  ["NM", "New Mexico", 13679, 248681],
  ["NY", "New York", 15153, 364472],
  ["NC", "North Carolina", 17163, 269534],
  ["ND", "North Dakota", 18970, 256585],
  ["OH", "Ohio", 16312, 251667],
  ["OK", "Oklahoma", 15035, 236137],
  ["OR", "Oregon", 17483, 281501],
  ["PA", "Pennsylvania", 17109, 282670],
  ["RI", "Rhode Island", 17550, 310187],
  ["SC", "South Carolina", 15600, 256284],
  ["SD", "South Dakota", 19218, 251417],
  ["TN", "Tennessee", 16755, 268906],
  ["TX", "Texas", 17794, 296279],
  ["UT", "Utah", 23611, 300551],
  ["VT", "Vermont", 18541, 280080],
  ["VA", "Virginia", 20797, 339283],
  ["WA", "Washington", 22038, 357541],
  ["WV", "West Virginia", 12356, 210822],
  ["WI", "Wisconsin", 19020, 256580],
  ["WY", "Wyoming", 19558, 279676],
];
