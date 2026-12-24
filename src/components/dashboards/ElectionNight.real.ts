/**
 * The pages Election Night names under its charts. The certified result itself is in ElectionNight.data.ts, written
 * by scripts/election-night-data.mjs, whose header says how the two agree and what settles the rest.
 */
export const SOURCES = [
  { name: "FEC", url: "https://www.fec.gov/documents/5645/2024presgeresults.xlsx" },
  { name: "Clerk of the House", url: "https://clerk.house.gov/member_info/electionInfo/2024/statistics2024.pdf" },
] as const;
