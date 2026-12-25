import { LAST_YEAR, SOLAR, YEARS } from "#lib/solar.ts";
import type { PageLoad } from "./$types";

/** Runs on the server for the first page, then in the browser each time the year in the address changes. */
export const load: PageLoad = ({ url }) => {
  const asked = YEARS.indexOf(Number(url.searchParams.get("year")));
  const at = asked < 0 ? YEARS.indexOf(LAST_YEAR) : asked;
  return {
    year: YEARS[at],
    rows: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[at] })),
  };
};
