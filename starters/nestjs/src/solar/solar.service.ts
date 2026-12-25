import { Injectable, NotFoundException } from "@nestjs/common";
import { SOLAR, YEARS } from "./solar.js";

export interface Ranking {
  year: number;
  /** Solar electricity made that year, in terawatt-hours, from the most to the least. */
  countries: { name: string; twh: number }[];
}

@Injectable()
export class SolarService {
  /** Swap this for your database. The controller and the chart stay as they are. */
  ranking(year: number): Ranking {
    const at = YEARS.indexOf(year);
    if (at < 0) throw new NotFoundException(`There is no data for ${year}`);
    const countries = SOLAR.map(({ name, twh }) => ({ name, twh: twh[at] })).sort((a, b) => b.twh - a.twh);
    return { year, countries };
  }
}
